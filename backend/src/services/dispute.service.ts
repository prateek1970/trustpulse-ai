import { query } from '../config/db';
import { NotFoundError } from '../errors/app-error';
import { ReportDisputeInput, InvestigateDisputeInput } from '../validation/dispute.validation';
import { NasikoService } from './nasiko.service';

export class DisputeService {
  /**
   * 8. Report payment issue (Create Dispute)
   */
  public static async reportDispute(data: ReportDisputeInput, userId?: string) {
    // 1. Locate the transaction (by order_id or transaction id)
    let txnResult = await query('SELECT * FROM transactions WHERE order_id = $1', [data.orderId]);
    if (txnResult.rowCount === 0) {
      txnResult = await query('SELECT * FROM transactions WHERE id = $1', [data.orderId]);
    }

    if (txnResult.rowCount === 0) {
      throw new NotFoundError(`Transaction '${data.orderId}' not found. Cannot report dispute on non-existent transaction.`);
    }

    const transaction = txnResult.rows[0];

    // Check if a dispute already exists for this transaction
    const existingDisputeResult = await query('SELECT * FROM disputes WHERE transaction_id = $1', [transaction.id]);
    if (existingDisputeResult.rowCount > 0) {
      const existing = existingDisputeResult.rows[0];
      return {
        disputeId: existing.id,
        transactionId: transaction.id,
        orderId: transaction.order_id,
        claimedAmount: Number(existing.claimed_amount),
        currency: existing.currency,
        reasonCode: existing.reason_code,
        status: existing.status,
        customerStatement: existing.customer_statement,
        createdAt: existing.created_at,
        simulated: true,
        alreadyExisted: true
      };
    }

    // 2. Insert new dispute
    const insertResult = await query(
      `INSERT INTO disputes (transaction_id, claimed_amount, reason_code, customer_statement, voice_session_id, user_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        transaction.id,
        data.claimedAmount,
        data.reasonCode,
        data.customerStatement || 'Customer initiated dispute',
        data.voiceSessionId || null,
        userId || 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d'
      ]
    );

    const dispute = insertResult.rows[0];

    // 3. Write initial immutable audit log
    await query(
      `INSERT INTO audit_logs (dispute_id, actor_type, actor_id, action, previous_state, new_state, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        dispute.id,
        'USER',
        userId || 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
        'DISPUTE_SUBMITTED',
        'NONE',
        'SUBMITTED',
        JSON.stringify({
          orderId: transaction.order_id,
          amount: data.claimedAmount,
          reasonCode: data.reasonCode
        })
      ]
    );

    return {
      disputeId: dispute.id,
      transactionId: transaction.id,
      orderId: transaction.order_id,
      claimedAmount: Number(dispute.claimed_amount),
      currency: dispute.currency,
      reasonCode: dispute.reason_code,
      status: dispute.status,
      customerStatement: dispute.customer_statement,
      createdAt: dispute.created_at,
      simulated: true
    };
  }

  /**
   * 9. Create investigation case & trigger autonomous arbitration
   */
  public static async investigateDispute(data: InvestigateDisputeInput) {
    const disputeData = await this.getDisputeById(data.disputeId);
    if (!disputeData) {
      throw new NotFoundError(`Dispute '${data.disputeId}' not found`);
    }

    const { dispute, transaction } = disputeData;

    // Check if already finalized
    if (['AUTO_RESOLVED', 'MANUAL_APPROVED', 'MANUAL_REJECTED'].includes(dispute.status)) {
      return {
        disputeId: dispute.id,
        status: dispute.status,
        riskScore: dispute.riskScore,
        confidenceScore: dispute.confidenceScore,
        resolutionSummary: dispute.resolutionSummary,
        investigationCompleted: true,
        notice: 'Dispute has already been finalized.'
      };
    }

    // Retrieve full transaction facts directly from database for backend verification
    let txnGatewayStatus: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'UNDER_REVIEW' = 'PENDING';
    let isBackendVerified = Boolean(transaction.backendVerified);
    let gatewayTxnId = (transaction as any).paytmTxnId || (transaction as any).gateway_payment_id;

    const rawTxnResult = await query('SELECT * FROM transactions WHERE order_id = $1 OR transaction_reference = $1 OR id = $1', [transaction.orderId]);
    if (rawTxnResult.rowCount > 0) {
      const dbTxn = rawTxnResult.rows[0];
      txnGatewayStatus = dbTxn.status === 'TXN_SUCCESS' ? 'SUCCESSFUL' : dbTxn.status;
      isBackendVerified = Boolean(dbTxn.backend_verified);
      gatewayTxnId = dbTxn.gateway_payment_id || dbTxn.paytm_txn_id || gatewayTxnId;
    }

    // Call Nasiko AI Agent (Payment Investigator) for forensic analysis
    const startTime = Date.now();
    const investigationResult = await NasikoService.investigatePaymentIssue({
      caseId: dispute.id,
      orderId: transaction.orderId,
      claimedAmount: Number(dispute.claimedAmount),
      currency: dispute.currency || 'INR',
      customerStatement: dispute.customerStatement || 'Customer reported payment issue',
      reasonCode: dispute.reasonCode,
      transactionFacts: {
        exists: true,
        gatewayPaymentId: gatewayTxnId,
        settledAmount: Number(transaction.amount || dispute.claimedAmount),
        paymentMethod: transaction.paymentMode || 'UPI',
        gatewayStatus: txnGatewayStatus,
        backendVerified: isBackendVerified,
        merchantName: transaction.merchantName
      },
      customerMetadata: {
        accountAgeDays: 450,
        priorDisputesCount: 0
      }
    });
    const executionDurationMs = Date.now() - startTime;

    const previousState = dispute.status;
    const recommendation = investigationResult.requiresHumanReview ? 'ESCALATED_HITL' : 'AUTO_RESOLVED';
    const newState = recommendation;

    // 1. Save investigation record in PostgreSQL investigations table
    const invResult = await query(
      `INSERT INTO investigations (support_case_id, agent_name, risk_score, confidence_score, recommendation, findings, model_evaluated, provisional_credit_issued)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        dispute.id,
        'payment-investigator',
        investigationResult.riskScore,
        investigationResult.confidenceScore,
        recommendation,
        `${investigationResult.issueType}: ${investigationResult.explanation} (Recommended: ${investigationResult.recommendedAction})`,
        investigationResult.modelEvaluated,
        investigationResult.provisionalCreditEligible
      ]
    );
    const investigationId = invResult.rows[0]?.id;

    // 2. Save immutable agent execution details in agent_logs table
    await query(
      `INSERT INTO agent_logs (support_case_id, investigation_id, agent_name, action, input_data, output_data, execution_time_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        dispute.id,
        investigationId || null,
        'payment-investigator',
        'PAYMENT_INVESTIGATION_COMPLETED',
        JSON.stringify({
          orderId: transaction.orderId,
          claimedAmount: dispute.claimedAmount,
          gatewayStatus: txnGatewayStatus,
          backendVerified: isBackendVerified
        }),
        JSON.stringify(investigationResult),
        executionDurationMs
      ]
    );

    // 3. Update dispute record with AI investigation result
    await query(
      `UPDATE disputes 
       SET status = $1, risk_score = $2, confidence_score = $3, resolution_summary = $4
       WHERE id = $5`,
      [newState, investigationResult.riskScore, investigationResult.confidenceScore, investigationResult.explanation, dispute.id]
    );

    // 4. Record agent decision in immutable audit log (legacy compatibility)
    await query(
      `INSERT INTO audit_logs (dispute_id, actor_type, actor_id, action, previous_state, new_state, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        dispute.id,
        'AGENT',
        'payment-investigator',
        newState,
        previousState,
        newState,
        JSON.stringify({
          model: investigationResult.modelEvaluated,
          riskScore: investigationResult.riskScore,
          confidence: investigationResult.confidenceScore,
          issueType: investigationResult.issueType,
          rationale: investigationResult.explanation,
          source: investigationResult.source
        })
      ]
    );

    return {
      disputeId: dispute.id,
      orderId: transaction.orderId,
      status: newState,
      decision: recommendation,
      issueType: investigationResult.issueType,
      evidence: investigationResult.evidence,
      explanation: investigationResult.explanation,
      recommendedAction: investigationResult.recommendedAction,
      requiresHumanReview: investigationResult.requiresHumanReview,
      riskScore: investigationResult.riskScore,
      confidenceScore: investigationResult.confidenceScore,
      uncertaintyScore: investigationResult.uncertaintyScore,
      provisionalCreditEligible: investigationResult.provisionalCreditEligible,
      resolutionSummary: investigationResult.explanation,
      modelUsed: investigationResult.modelEvaluated,
      investigatedAt: investigationResult.investigatedAt,
      source: investigationResult.source,
      executionTimeMs: executionDurationMs,
      simulated: true
    };
  }

  /**
   * 10. Get investigation results & dispute details
   */
  public static async getDisputeById(id: string) {
    const disputeResult = await query('SELECT * FROM disputes WHERE d.id = $1 OR id = $1', [id]);
    if (disputeResult.rowCount === 0) {
      throw new NotFoundError(`Dispute '${id}' not found`);
    }

    const dispute = disputeResult.rows[0];
    const auditLogsResult = await query('SELECT * FROM audit_logs WHERE dispute_id = $1', [id]);
    const invResult = await query('SELECT * FROM investigations WHERE support_case_id = $1', [id]);
    const agentLogsResult = await query('SELECT * FROM agent_logs WHERE support_case_id = $1', [id]);

    return {
      dispute: {
        id: dispute.id,
        transactionId: dispute.transaction_id,
        orderId: dispute.order_id,
        claimedAmount: Number(dispute.claimed_amount),
        currency: dispute.currency,
        reasonCode: dispute.reason_code,
        status: dispute.status,
        riskScore: dispute.risk_score,
        confidenceScore: dispute.confidence_score,
        customerStatement: dispute.customer_statement,
        resolutionSummary: dispute.resolution_summary,
        createdAt: dispute.created_at,
        updatedAt: dispute.updated_at
      },
      transaction: {
        orderId: dispute.order_id,
        merchantName: dispute.merchant_name,
        amount: Number(dispute.transaction_amount || dispute.claimed_amount),
        paymentMode: dispute.payment_mode,
        backendVerified: dispute.backend_verified
      },
      investigation: invResult.rows[0] || null,
      agentLogs: agentLogsResult.rows,
      auditLogs: auditLogsResult.rows,
      simulated: true
    };
  }

  /**
   * Resolve an escalated dispute by Human-in-the-Loop Operations Analyst
   */
  public static async resolveHITL(disputeId: string, decision: 'APPROVED' | 'REJECTED', notes: string, operatorId: string) {
    const disputeData = await this.getDisputeById(disputeId);
    if (!disputeData) {
      throw new NotFoundError(`Dispute '${disputeId}' not found`);
    }

    const newState = decision === 'APPROVED' ? 'MANUAL_APPROVED' : 'MANUAL_REJECTED';
    const resolutionSummary = `HITL ${decision}: ${notes}`;

    await query(
      `UPDATE disputes SET status = $1, resolution_summary = $2 WHERE id = $3`,
      [newState, resolutionSummary, disputeId]
    );

    await query(
      `INSERT INTO audit_logs (dispute_id, actor_type, actor_id, action, previous_state, new_state, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        disputeId,
        'OPERATOR',
        operatorId,
        newState,
        disputeData.dispute.status,
        newState,
        JSON.stringify({ notes, decision, operatorId })
      ]
    );

    return {
      disputeId,
      status: newState,
      decision,
      notes,
      operatorId,
      resolvedAt: new Date().toISOString()
    };
  }

  /**
   * List all disputes
   */
  public static async getAllDisputes() {
    const result = await query('SELECT * FROM disputes');
    return result.rows.map(d => ({
      id: d.id,
      transactionId: d.transaction_id,
      orderId: d.order_id,
      claimedAmount: Number(d.claimed_amount),
      currency: d.currency,
      reasonCode: d.reason_code,
      status: d.status,
      riskScore: d.risk_score,
      confidenceScore: d.confidence_score,
      resolutionSummary: d.resolution_summary,
      createdAt: d.created_at,
      simulated: true
    }));
  }
}
