import { PaymentInvestigationInput, PaymentInvestigationOutput, PaymentIssueType } from './types';

export class PaymentInvestigator {
  public static readonly AUTO_RESOLUTION_LIMIT_INR = 5000.00;

  /**
   * Main investigation method: analyzes supplied transaction facts and customer claim.
   * Strictly read-only forensic analysis; never mutates payment gateways or issues refunds.
   */
  public static investigate(input: PaymentInvestigationInput): PaymentInvestigationOutput {
    const caseId = input.case_id || `CASE-${Date.now().toString().slice(-4)}`;
    const orderId = input.order_id;
    const claimedAmount = input.claimed_amount;
    const facts = input.transaction_facts;
    const metadata = input.customer_metadata || {};

    const evidence: string[] = [];
    let issueType: PaymentIssueType = 'GENERAL_PAYMENT_DISPUTE';
    let explanation = '';
    let recommendedAction = '';
    let requiresHumanReview = false;
    let riskScore = 20.0;
    let confidenceScore = 0.90;
    let provisionalCreditEligible = false;
    let modelEvaluated = 'gpt-4o-mini';

    // 1. Check Order Existence
    if (!facts || !facts.exists) {
      evidence.push('Order identifier not found in merchant or banking transaction records');
      issueType = 'GENERAL_PAYMENT_DISPUTE';
      explanation = `Order '${orderId}' does not correspond to any known order in the system.`;
      recommendedAction = 'Verify the order reference number on your payment receipt and resubmit.';
      requiresHumanReview = true;
      riskScore = 85.0;
      confidenceScore = 0.70;

      return this.formatOutput({
        caseId,
        orderId,
        issueType,
        evidence,
        explanation,
        recommendedAction,
        requiresHumanReview,
        riskScore,
        confidenceScore,
        provisionalCreditEligible: false,
        modelEvaluated: 'gpt-4o'
      });
    }

    evidence.push(`Order '${orderId}' exists in database`);

    // 2. Case: Payment Failed at Gateway but Customer Reports Debit
    if (facts.gateway_status === 'FAILED') {
      evidence.push('Gateway recorded transaction as FAILED');
      evidence.push(`Settled amount is ₹0.00; claimed amount is ₹${claimedAmount.toFixed(2)}`);
      issueType = 'PAYMENT_FAILED_DEBITED';
      explanation = 'The transaction was declined or timed out. Any deducted funds remain with your bank intermediary.';
      recommendedAction = 'Deducted funds are automatically refunded by your issuing bank within 3 to 5 business days. If unreversed after 5 days, submit bank statement.';
      requiresHumanReview = false;
      riskScore = 18.0;
      confidenceScore = 0.94;
      provisionalCreditEligible = false;
      modelEvaluated = 'gpt-4o-mini';

      return this.formatOutput({
        caseId,
        orderId,
        issueType,
        evidence,
        explanation,
        recommendedAction,
        requiresHumanReview,
        riskScore,
        confidenceScore,
        provisionalCreditEligible,
        modelEvaluated
      });
    }

    // 3. Case: Payment Still Pending (In-Flight)
    if (facts.gateway_status === 'PENDING' || !facts.backend_verified) {
      evidence.push('Final payment confirmation not received from payment gateway');
      evidence.push(`Gateway status is currently '${facts.gateway_status}'`);
      issueType = 'PAYMENT_PENDING';
      explanation = 'Payment is currently in-flight or awaiting final settlement confirmation from the issuing bank.';
      recommendedAction = 'Check final gateway status via backend verification before filing a formal dispute.';
      requiresHumanReview = true;
      riskScore = 30.0;
      confidenceScore = 0.92;
      provisionalCreditEligible = false;
      modelEvaluated = 'gpt-4o-mini';

      return this.formatOutput({
        caseId,
        orderId,
        issueType,
        evidence,
        explanation,
        recommendedAction,
        requiresHumanReview,
        riskScore,
        confidenceScore,
        provisionalCreditEligible,
        modelEvaluated
      });
    }

    // 4. Case: Payment SUCCESSFUL — Classify specific dispute claims
    evidence.push(`Payment settled successfully via ${facts.payment_method || 'UPI'}`);
    evidence.push(`Server-to-server gateway verification confirmed (ID: ${facts.gateway_payment_id || 'VERIFIED'})`);

    const reason = (input.reason_code || '').toUpperCase();

    if (reason === 'DUPLICATE_CHARGE') {
      issueType = 'DUPLICATE_BILLING';
      evidence.push('Customer reports identical charge for the same commercial order');
      explanation = 'Potential double-debit detected for single order settlement.';
    } else if (reason === 'GOODS_NOT_RECEIVED') {
      issueType = 'MERCHANT_NON_DELIVERY';
      evidence.push('Payment verified, but fulfillment not confirmed by merchant');
      explanation = 'Customer reports non-receipt of purchased items following successful debit.';
    } else if (reason === 'INCORRECT_AMOUNT') {
      issueType = 'INCORRECT_BILLING_AMOUNT';
      evidence.push(`Settled amount (₹${(facts.settled_amount || claimedAmount).toFixed(2)}) differs from customer expectation`);
      explanation = 'Discrepancy identified between billed total and agreed invoice amount.';
    } else {
      issueType = 'UNAUTHORIZED_DEBIT';
      evidence.push('Cardholder claims transaction was not authorized');
      explanation = 'Claim filed under unauthorized debit / card-not-present fraud policy.';
    }

    // 5. Threshold & Risk Arbitration Policy
    const isUnderThreshold = claimedAmount <= this.AUTO_RESOLUTION_LIMIT_INR;
    const hasCleanHistory = (metadata.prior_disputes_count || 0) === 0;

    if (isUnderThreshold && hasCleanHistory) {
      evidence.push(`Claimed amount (₹${claimedAmount.toFixed(2)}) is within ₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)} auto-approval limit`);
      evidence.push('Zero prior dispute claims in account history');
      explanation = 'Transaction verified as SUCCESSFUL via Paytm gateway. Straight-through processing approved based on low risk score & clean dispute history.';
      requiresHumanReview = false;
      riskScore = 12.5;
      confidenceScore = 0.96;
      provisionalCreditEligible = true;
      recommendedAction = 'Instant provisional credit auto-approved. Awaiting standard merchant representation window (14 days).';
      modelEvaluated = 'gpt-4o-mini';
    } else {
      if (!isUnderThreshold) {
        evidence.push(`Claimed amount (₹${claimedAmount.toFixed(2)}) exceeds ₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)} STP threshold`);
        explanation = `Transaction amount (₹${claimedAmount.toFixed(2)}) exceeds automatic threshold (₹${this.AUTO_RESOLUTION_LIMIT_INR.toFixed(2)}). Escalated for Human-in-the-Loop review.`;
      }
      if (!hasCleanHistory) {
        evidence.push(`Customer has ${metadata.prior_disputes_count} prior disputes on file`);
        explanation = `Customer dispute frequency exceeds automatic threshold (${metadata.prior_disputes_count} prior disputes). Escalated for Human-in-the-Loop review.`;
      }
      requiresHumanReview = true;
      riskScore = !isUnderThreshold ? 38.0 : 55.0;
      confidenceScore = 0.88;
      provisionalCreditEligible = false;
      recommendedAction = 'Case escalated to Human-in-the-Loop Operations Analyst for manual review and evidence validation.';
      modelEvaluated = 'gpt-4o';
    }

    return this.formatOutput({
      caseId,
      orderId,
      issueType,
      evidence,
      explanation,
      recommendedAction,
      requiresHumanReview,
      riskScore,
      confidenceScore,
      provisionalCreditEligible,
      modelEvaluated
    });
  }

  private static formatOutput(params: {
    caseId: string;
    orderId: string;
    issueType: PaymentIssueType;
    evidence: string[];
    explanation: string;
    recommendedAction: string;
    requiresHumanReview: boolean;
    riskScore: number;
    confidenceScore: number;
    provisionalCreditEligible: boolean;
    modelEvaluated: string;
  }): PaymentInvestigationOutput {
    const uncertainty = Number((1.0 - params.confidenceScore).toFixed(4));
    return {
      case_id: params.caseId,
      order_id: params.orderId,
      issue_type: params.issueType,
      evidence: params.evidence,
      explanation: params.explanation,
      recommended_action: params.recommendedAction,
      requires_human_review: params.requiresHumanReview,
      risk_score: params.riskScore,
      confidence_score: params.confidenceScore,
      uncertainty_score: uncertainty,
      provisional_credit_eligible: params.provisionalCreditEligible,
      model_evaluated: params.modelEvaluated,
      investigated_at: new Date().toISOString(),
      simulated: true
    };
  }
}
