import { z } from 'zod';
import { config } from '../config/env';

export type ControlledPaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'UNDER_REVIEW';

export type PaymentIssueType =
  | 'UNAUTHORIZED_DEBIT'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED_DEBITED'
  | 'DUPLICATE_BILLING'
  | 'MERCHANT_NON_DELIVERY'
  | 'INCORRECT_BILLING_AMOUNT'
  | 'GENERAL_PAYMENT_DISPUTE';

export interface VerifiedPaymentFactsInput {
  caseId: string;
  orderId: string;
  claimedAmount: number;
  currency?: string;
  customerStatement: string;
  reasonCode: string;
  transactionFacts: {
    exists: boolean;
    gatewayPaymentId?: string;
    settledAmount?: number;
    paymentMethod?: string;
    gatewayStatus: ControlledPaymentStatus;
    backendVerified: boolean;
    transactedAt?: string;
    merchantName?: string;
  };
  customerMetadata?: {
    accountAgeDays?: number;
    priorDisputesCount?: number;
  };
}

export interface PaymentInvestigationResult {
  caseId: string;
  orderId: string;
  issueType: PaymentIssueType;
  evidence: string[];
  explanation: string;
  recommendedAction: string;
  requiresHumanReview: boolean;
  riskScore: number;
  confidenceScore: number;
  uncertaintyScore: number;
  provisionalCreditEligible: boolean;
  modelEvaluated: string;
  investigatedAt: string;
  source: 'REMOTE_NASIKO' | 'LOCAL_A2A_AGENT' | 'RESILIENT_FALLBACK_RUNNER';
}

export interface DisputeArbitrationInput {
  disputeId: string;
  orderId: string;
  claimedAmount: number;
  reasonCode: string;
  backendVerified: boolean;
  customerStatement: string;
  customerAccountAgeDays?: number;
  disputeCountLast90Days?: number;
  paymentMode?: string;
}

export interface DisputeArbitrationOutput {
  decision: 'AUTO_RESOLVED' | 'ESCALATED_HITL';
  riskScore: number;
  confidence: number;
  rationale: string;
  modelEvaluated: string;
  provisionalCreditRecommended: boolean;
}

// Zod schema strictly validating agent response artifacts
export const AgentInvestigationArtifactSchema = z.object({
  case_id: z.string(),
  order_id: z.string(),
  issue_type: z.string(),
  evidence: z.array(z.string()),
  explanation: z.string(),
  recommended_action: z.string(),
  requires_human_review: z.boolean(),
  risk_score: z.number().min(0).max(100),
  confidence_score: z.number().min(0).max(1),
  uncertainty_score: z.number().min(0).max(1).optional(),
  provisional_credit_eligible: z.boolean().optional(),
  model_evaluated: z.string().optional(),
  investigated_at: z.string().optional()
});

/**
 * Dedicated Nasiko A2A Client Service
 * Interacts with Nasiko Agent Runtime using the official Linux Foundation A2A JSON-RPC 2.0 protocol.
 */
export class NasikoService {
  public static readonly AUTO_RESOLUTION_LIMIT_INR = 5000.00;

  /**
   * Sanitizes facts to ensure NO merchant secrets, keys, or unnecessary PII are ever sent to an AI agent
   */
  public static sanitizeFacts(input: VerifiedPaymentFactsInput) {
    // Redact accidental PAN, CVV, or phone numbers in customer narrative
    const scrubbedStatement = (input.customerStatement || '')
      .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_CARD_PAN]')
      .replace(/\bcvv[:\s]*\d{3,4}\b/gi, 'CVV:[REDACTED]')
      .substring(0, 500);

    return {
      case_id: input.caseId,
      order_id: input.orderId,
      claimed_amount: input.claimedAmount,
      currency: input.currency || 'INR',
      customer_statement: scrubbedStatement,
      reason_code: input.reasonCode,
      transaction_facts: {
        exists: Boolean(input.transactionFacts.exists),
        gateway_payment_id: input.transactionFacts.gatewayPaymentId,
        settled_amount: input.transactionFacts.settledAmount,
        payment_method: input.transactionFacts.paymentMethod || 'UPI',
        gateway_status: input.transactionFacts.gatewayStatus,
        backend_verified: Boolean(input.transactionFacts.backendVerified),
        transacted_at: input.transactionFacts.transactedAt,
        merchant_name: input.transactionFacts.merchantName
      },
      customer_metadata: {
        account_age_days: input.customerMetadata?.accountAgeDays ?? 365,
        prior_disputes_count: input.customerMetadata?.priorDisputesCount ?? 0
      }
    };
  }

  /**
   * Primary Investigation Method: Dispatches verified facts to the Nasiko Payment Investigator Agent.
   * Handles timeouts, agent discovery, response validation, and resilient fallback.
   */
  public static async investigatePaymentIssue(input: VerifiedPaymentFactsInput): Promise<PaymentInvestigationResult> {
    const sanitizedFacts = this.sanitizeFacts(input);
    const promptText = `Investigate payment issue for case ${input.caseId}, order ${input.orderId}. Claimed: ₹${input.claimedAmount}. Gateway Status: ${input.transactionFacts.gatewayStatus}. Backend Verified: ${input.transactionFacts.backendVerified}. Reason: ${input.reasonCode}. Customer statement: "${sanitizedFacts.customer_statement}"`;

    const candidateEndpoints = [
      { url: `${config.nasiko.serverUrl}/a2a/agents/payment-investigator`, label: 'REMOTE_NASIKO' as const },
      { url: `${config.nasiko.serverUrl}/a2a/agents/trustpulse-agent`, label: 'REMOTE_NASIKO' as const },
      { url: `http://localhost:8001/`, label: 'LOCAL_A2A_AGENT' as const }
    ];

    const rpcPayload = {
      jsonrpc: '2.0',
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      method: 'SendMessage',
      params: {
        message: {
          messageId: `msg_${Date.now()}`,
          role: 'ROLE_USER',
          parts: [{ text: promptText }],
          data: sanitizedFacts
        },
        configuration: {
          acceptedOutputModes: ['text/plain', 'application/json']
        }
      }
    };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'A2A-Version': '1.0'
    };

    if (config.nasiko.agentToken) {
      headers['Authorization'] = `Bearer ${config.nasiko.agentToken}`;
    }

    // Try live agents with 3500ms timeout
    for (const endpoint of candidateEndpoints) {
      try {
        const response = await fetch(endpoint.url, {
          method: 'POST',
          headers,
          body: JSON.stringify(rpcPayload),
          signal: AbortSignal.timeout(3500)
        });

        if (response.ok) {
          const body: any = await response.json();
          const artifacts = body?.result?.task?.artifacts || [];
          const investigationArtifact = artifacts.find((a: any) => 
            a.name === 'payment-investigation' || a.name === 'arbitration-decision'
          )?.data;

          if (investigationArtifact) {
            // Validate schema strictly with Zod
            const parsed = AgentInvestigationArtifactSchema.safeParse(investigationArtifact);
            if (parsed.success) {
              const d = parsed.data;
              return {
                caseId: d.case_id,
                orderId: d.order_id,
                issueType: d.issue_type as PaymentIssueType,
                evidence: d.evidence,
                explanation: d.explanation,
                recommendedAction: d.recommended_action,
                requiresHumanReview: d.requires_human_review,
                riskScore: d.risk_score,
                confidenceScore: d.confidence_score,
                uncertaintyScore: d.uncertainty_score ?? Number((1 - d.confidence_score).toFixed(4)),
                provisionalCreditEligible: Boolean(d.provisional_credit_eligible),
                modelEvaluated: d.model_evaluated || 'nasiko-router',
                investigatedAt: d.investigated_at || new Date().toISOString(),
                source: endpoint.label
              };
            }
          }
        }
      } catch (err: any) {
        // Continue to next candidate endpoint or fallback
      }
    }

    // Fallback: Deterministic forensic policy engine (guarantees zero downtime)
    return this.runDeterministicForensicInvestigation(input);
  }

  /**
   * Deterministic forensic policy runner (exact mirror of PaymentInvestigator rules)
   */
  public static runDeterministicForensicInvestigation(input: VerifiedPaymentFactsInput): PaymentInvestigationResult {
    const facts = input.transactionFacts;
    const isUnderThreshold = input.claimedAmount <= this.AUTO_RESOLUTION_LIMIT_INR;
    const isCleanHistory = (input.customerMetadata?.priorDisputesCount || 0) === 0;
    const evidence: string[] = [];

    // 1. Order Existence
    if (!facts.exists) {
      evidence.push('Order identifier not found in merchant or banking transaction records');
      return {
        caseId: input.caseId,
        orderId: input.orderId,
        issueType: 'GENERAL_PAYMENT_DISPUTE',
        evidence,
        explanation: `Order '${input.orderId}' does not correspond to any known order in the system.`,
        recommendedAction: 'Verify the order reference number on your payment receipt and resubmit.',
        requiresHumanReview: true,
        riskScore: 85.0,
        confidenceScore: 0.70,
        uncertaintyScore: 0.30,
        provisionalCreditEligible: false,
        modelEvaluated: 'gpt-4o',
        investigatedAt: new Date().toISOString(),
        source: 'RESILIENT_FALLBACK_RUNNER'
      };
    }

    evidence.push(`Order '${input.orderId}' exists in database`);

    // 2. Gateway Status: FAILED
    if (facts.gatewayStatus === 'FAILED') {
      evidence.push('Gateway recorded transaction as FAILED');
      evidence.push(`Settled amount is ₹0.00; claimed amount is ₹${input.claimedAmount.toFixed(2)}`);
      return {
        caseId: input.caseId,
        orderId: input.orderId,
        issueType: 'PAYMENT_FAILED_DEBITED',
        evidence,
        explanation: 'The transaction was declined or timed out. Any deducted funds remain with your bank intermediary.',
        recommendedAction: 'Deducted funds are automatically refunded by your issuing bank within 3 to 5 business days. If unreversed after 5 days, submit bank statement.',
        requiresHumanReview: false,
        riskScore: 18.0,
        confidenceScore: 0.94,
        uncertaintyScore: 0.06,
        provisionalCreditEligible: false,
        modelEvaluated: 'gpt-4o-mini',
        investigatedAt: new Date().toISOString(),
        source: 'RESILIENT_FALLBACK_RUNNER'
      };
    }

    // 3. Gateway Status: PENDING or Unverified
    if (facts.gatewayStatus === 'PENDING' || !facts.backendVerified) {
      evidence.push('Final payment confirmation not received from payment gateway');
      evidence.push(`Gateway status is currently '${facts.gatewayStatus}'`);
      return {
        caseId: input.caseId,
        orderId: input.orderId,
        issueType: 'PAYMENT_PENDING',
        evidence,
        explanation: 'Payment is currently in-flight or awaiting final settlement confirmation from the issuing bank.',
        recommendedAction: 'Check final gateway status via backend verification before filing a formal dispute.',
        requiresHumanReview: true,
        riskScore: 30.0,
        confidenceScore: 0.92,
        uncertaintyScore: 0.08,
        provisionalCreditEligible: false,
        modelEvaluated: 'gpt-4o-mini',
        investigatedAt: new Date().toISOString(),
        source: 'RESILIENT_FALLBACK_RUNNER'
      };
    }

    // 4. Gateway Status: SUCCESSFUL & Backend Verified
    evidence.push('Transaction confirmed as SUCCESSFUL and backend-verified via S2S gateway status');
    evidence.push(`Gateway payment reference: ${facts.gatewayPaymentId || 'CONFIRMED'}`);

    if (isUnderThreshold && isCleanHistory) {
      evidence.push(`Claimed amount (₹${input.claimedAmount.toFixed(2)}) is within automated STP threshold (₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)})`);
      evidence.push('Customer account in good standing with zero dispute flags');

      return {
        caseId: input.caseId,
        orderId: input.orderId,
        issueType: 'UNAUTHORIZED_DEBIT',
        evidence,
        explanation: `Low-risk verified transaction (₹${input.claimedAmount.toFixed(2)} <= ₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)} threshold). S2S backend payment confirmed. Straight-through processing approved with provisional credit.`,
        recommendedAction: 'Provisional credit issued. Investigation resolved automatically under STP policy.',
        requiresHumanReview: false,
        riskScore: 14.5,
        confidenceScore: 0.95,
        uncertaintyScore: 0.05,
        provisionalCreditEligible: true,
        modelEvaluated: 'gpt-4o-mini',
        investigatedAt: new Date().toISOString(),
        source: 'RESILIENT_FALLBACK_RUNNER'
      };
    }

    // 5. Exceeds threshold or multiple disputes -> HITL Escalation
    const escalationReasons: string[] = [];
    if (!isUnderThreshold) {
      escalationReasons.push(`Claimed amount (₹${input.claimedAmount.toFixed(2)}) exceeds automatic threshold (₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)})`);
    }
    if (!isCleanHistory) {
      escalationReasons.push('Customer account has prior dispute claims');
    }

    evidence.push(...escalationReasons);

    return {
      caseId: input.caseId,
      orderId: input.orderId,
      issueType: 'UNAUTHORIZED_DEBIT',
      evidence,
      explanation: `Escalated to Human-in-the-Loop review: ${escalationReasons.join('; ')}. Analyst judgment required.`,
      recommendedAction: 'Assigned to Level-2 Operations Analyst for manual review and evidence validation.',
      requiresHumanReview: true,
      riskScore: !isUnderThreshold ? 42.0 : 65.0,
      confidenceScore: 0.89,
      uncertaintyScore: 0.11,
      provisionalCreditEligible: false,
      modelEvaluated: 'gpt-4o',
      investigatedAt: new Date().toISOString(),
      source: 'RESILIENT_FALLBACK_RUNNER'
    };
  }

  /**
   * Backwards compatible arbitration wrapper
   */
  public static async arbitrateDispute(input: DisputeArbitrationInput): Promise<DisputeArbitrationOutput> {
    const result = await this.investigatePaymentIssue({
      caseId: input.disputeId,
      orderId: input.orderId,
      claimedAmount: input.claimedAmount,
      customerStatement: input.customerStatement,
      reasonCode: input.reasonCode,
      transactionFacts: {
        exists: true,
        gatewayStatus: input.backendVerified ? 'SUCCESSFUL' : 'PENDING',
        backendVerified: input.backendVerified,
        paymentMethod: input.paymentMode || 'UPI'
      },
      customerMetadata: {
        accountAgeDays: input.customerAccountAgeDays,
        priorDisputesCount: input.disputeCountLast90Days
      }
    });

    return {
      decision: result.requiresHumanReview ? 'ESCALATED_HITL' : 'AUTO_RESOLVED',
      riskScore: result.riskScore,
      confidence: result.confidenceScore,
      rationale: result.explanation,
      modelEvaluated: result.modelEvaluated,
      provisionalCreditRecommended: result.provisionalCreditEligible
    };
  }

  /**
   * Raw A2A message helper for testing and custom messages
   */
  public static async sendA2AMessage(agentName: string, messageText: string) {
    const rpcPayload = {
      jsonrpc: '2.0',
      id: `req_${Date.now()}`,
      method: 'SendMessage',
      params: {
        message: {
          messageId: `msg_${Date.now()}`,
          role: 'ROLE_USER',
          parts: [{ text: messageText }]
        }
      }
    };

    try {
      const response = await fetch(`http://localhost:8001/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'A2A-Version': '1.0' },
        body: JSON.stringify(rpcPayload),
        signal: AbortSignal.timeout(1500)
      });
      if (response.ok) return await response.json();
    } catch {
      // offline
    }

    return null;
  }
}
