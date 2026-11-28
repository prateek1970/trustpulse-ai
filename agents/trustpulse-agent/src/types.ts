/**
 * Payment Investigator Agent — Domain Models & Schemas
 * Standardized for Linux Foundation A2A Protocol v1.0
 */

export type ControlledPaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'UNDER_REVIEW';

export type PaymentIssueType = 
  | 'UNAUTHORIZED_DEBIT'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED_DEBITED'
  | 'DUPLICATE_BILLING'
  | 'MERCHANT_NON_DELIVERY'
  | 'INCORRECT_BILLING_AMOUNT'
  | 'GENERAL_PAYMENT_DISPUTE';

export interface PaymentInvestigationInput {
  case_id?: string;
  order_id: string;
  claimed_amount: number;
  currency?: string;
  customer_statement: string;
  reason_code?: string;
  // Verified backend facts (supplied by TrustPulse backend, NEVER from client claims)
  transaction_facts: {
    exists: boolean;
    gateway_payment_id?: string;
    settled_amount?: number;
    payment_method?: string;
    gateway_status: ControlledPaymentStatus;
    backend_verified: boolean;
    transacted_at?: string;
    merchant_name?: string;
  };
  customer_metadata?: {
    account_age_days?: number;
    prior_disputes_count?: number;
  };
}

export interface PaymentInvestigationOutput {
  case_id: string;
  order_id: string;
  issue_type: PaymentIssueType;
  evidence: string[];
  explanation: string;
  recommended_action: string;
  requires_human_review: boolean;
  risk_score: number;        // 0.0 to 100.0
  confidence_score: number;  // 0.0 to 1.0
  uncertainty_score: number; // 0.0 to 1.0 (1 - confidence)
  provisional_credit_eligible: boolean;
  model_evaluated: string;
  investigated_at: string;
  simulated: boolean;
}
