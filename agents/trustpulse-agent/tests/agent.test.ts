import request from 'supertest';
import app from '../server';
import { PaymentInvestigator } from '../src/investigator';
import { PaymentInvestigationInput } from '../src/types';

describe('Payment Investigator Agent Test Suite (A2A Protocol)', () => {
  // 1. Core Logic & Output Structure Tests
  describe('Investigation & Evidence Classification', () => {
    it('1. Correctly classifies PAYMENT_PENDING with structured evidence and human review', () => {
      const input: PaymentInvestigationInput = {
        case_id: 'CASE-1001',
        order_id: 'ORD_PTM_20261128_PENDING',
        claimed_amount: 1499.00,
        customer_statement: 'My account was debited but the merchant site says pending.',
        transaction_facts: {
          exists: true,
          gateway_status: 'PENDING',
          backend_verified: false,
          payment_method: 'UPI'
        }
      };

      const result = PaymentInvestigator.investigate(input);

      expect(result.case_id).toBe('CASE-1001');
      expect(result.issue_type).toBe('PAYMENT_PENDING');
      expect(Array.isArray(result.evidence)).toBe(true);
      expect(result.evidence).toContain("Order 'ORD_PTM_20261128_PENDING' exists in database");
      expect(result.evidence).toContain('Final payment confirmation not received from payment gateway');
      expect(result.explanation).toContain('Payment is currently in-flight');
      expect(result.recommended_action).toContain('Check final gateway status');
      expect(result.requires_human_review).toBe(true);
      expect(result.confidence_score).toBeGreaterThanOrEqual(0.9);
      expect(result.uncertainty_score).toBeCloseTo(1 - result.confidence_score, 2);
    });

    it('2. Low-risk claim (<= ₹5,000) is auto-resolved without human review requirement', () => {
      const input: PaymentInvestigationInput = {
        case_id: 'CASE-1002',
        order_id: 'ORD_PTM_20261128_STP',
        claimed_amount: 1499.00,
        customer_statement: 'Unauthorized debit on my card.',
        reason_code: 'UNAUTHORIZED_TRANSACTION',
        transaction_facts: {
          exists: true,
          gateway_status: 'SUCCESSFUL',
          backend_verified: true,
          gateway_payment_id: 'TXN_PTM_99182',
          payment_method: 'UPI'
        },
        customer_metadata: {
          account_age_days: 400,
          prior_disputes_count: 0
        }
      };

      const result = PaymentInvestigator.investigate(input);

      expect(result.issue_type).toBe('UNAUTHORIZED_DEBIT');
      expect(result.requires_human_review).toBe(false);
      expect(result.provisional_credit_eligible).toBe(true);
      expect(result.risk_score).toBeLessThanOrEqual(25.0);
      expect(result.confidence_score).toBeGreaterThanOrEqual(0.95);
      expect(result.model_evaluated).toBe('gpt-4o-mini');
    });

    it('3. High-value claim (> ₹5,000) escalates to human review', () => {
      const input: PaymentInvestigationInput = {
        case_id: 'CASE-1003',
        order_id: 'ORD_PTM_20261128_HIGH',
        claimed_amount: 7850.00,
        customer_statement: 'High value charge on travel site not recognized.',
        reason_code: 'UNAUTHORIZED_TRANSACTION',
        transaction_facts: {
          exists: true,
          gateway_status: 'SUCCESSFUL',
          backend_verified: true,
          gateway_payment_id: 'TXN_PTM_99183',
          payment_method: 'CREDIT_CARD'
        }
      };

      const result = PaymentInvestigator.investigate(input);

      expect(result.issue_type).toBe('UNAUTHORIZED_DEBIT');
      expect(result.requires_human_review).toBe(true);
      expect(result.provisional_credit_eligible).toBe(false);
      expect(result.risk_score).toBeGreaterThan(25.0);
      expect(result.evidence.some(e => e.includes('exceeds ₹5000.00 STP threshold'))).toBe(true);
      expect(result.model_evaluated).toBe('gpt-4o');
    });

    it('4. Classifies PAYMENT_FAILED_DEBITED when gateway status is FAILED', () => {
      const input: PaymentInvestigationInput = {
        case_id: 'CASE-1004',
        order_id: 'ORD_PTM_20261128_FAIL',
        claimed_amount: 950.00,
        customer_statement: 'Transaction failed at merchant checkout.',
        transaction_facts: {
          exists: true,
          gateway_status: 'FAILED',
          backend_verified: false,
          payment_method: 'NET_BANKING'
        }
      };

      const result = PaymentInvestigator.investigate(input);

      expect(result.issue_type).toBe('PAYMENT_FAILED_DEBITED');
      expect(result.explanation).toContain('declined or timed out');
      expect(result.recommended_action).toContain('automatically refunded');
    });
  });

  // 2. A2A Wire Protocol Tests (JSON-RPC 2.0)
  describe('A2A Protocol Compliance', () => {
    it('GET /AgentCard.json - returns agent card with skills declaration', async () => {
      const res = await request(app).get('/AgentCard.json');
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('payment-investigator');
      expect(res.body.protocolVersion).toBe('1.0');
      expect(res.body.preferredTransport).toBe('JSONRPC');
      expect(res.body.skills.length).toBeGreaterThanOrEqual(1);
    });

    it('POST / - accepts SendMessage RPC and returns A2A task artifacts', async () => {
      const rpcPayload = {
        jsonrpc: '2.0',
        id: 'req_a2a_001',
        method: 'SendMessage',
        params: {
          message: {
            messageId: 'msg_001',
            role: 'ROLE_USER',
            parts: [
              { text: 'Investigate order ORD_PTM_20261128_01 for pending status with amount ₹1499.00' }
            ]
          }
        }
      };

      const res = await request(app)
        .post('/')
        .send(rpcPayload);

      expect(res.status).toBe(200);
      expect(res.body.jsonrpc).toBe('2.0');
      expect(res.body.id).toBe('req_a2a_001');
      expect(res.body.result.task).toBeDefined();
      expect(res.body.result.task.status.state).toBe('TASK_STATE_INPUT_REQUIRED'); // Because pending requires verification

      const artifact = res.body.result.task.artifacts.find((a: any) => a.name === 'payment-investigation');
      expect(artifact).toBeDefined();
      expect(artifact.data.issue_type).toBe('PAYMENT_PENDING');
      expect(artifact.data.requires_human_review).toBe(true);
    });
  });

  // 3. Security Requirements Verification
  describe('Security & Isolation Guarantees', () => {
    it('Agent never receives or references the Paytm Merchant Key', async () => {
      const rpcPayload = {
        jsonrpc: '2.0',
        id: 'sec_001',
        method: 'SendMessage',
        params: {
          message: {
            parts: [{ text: 'Examine order ORD_PTM_20261128_01' }]
          }
        }
      };

      const res = await request(app).post('/').send(rpcPayload);
      const dumpedResponse = JSON.stringify(res.body);

      expect(dumpedResponse).not.toContain('MERCHANT_KEY');
      expect(dumpedResponse).not.toContain('PAYTM_MERCHANT_KEY');
    });
  });
});
