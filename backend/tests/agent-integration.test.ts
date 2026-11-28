import request from 'supertest';
import app from '../src/index';
import { NasikoService } from '../src/services/nasiko.service';
import { query } from '../src/config/db';

describe('Step 16: TrustPulse Backend <-> Nasiko AI Agent Integration Test Suite', () => {
  let authToken = '';

  beforeAll(async () => {
    // Authenticate user to obtain JWT token
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'cardholder@trustpulse.ai',
        password: 'password123'
      });
    authToken = res.body.data.token;
  });

  // --------------------------------------------------------------------------
  // Test 1: STP Flow (Amount <= ₹5,000, Backend Verified)
  // --------------------------------------------------------------------------
  it('E2E Flow: Investigates low-risk verified payment under ₹5,000 via AI Agent and resolves via STP', async () => {
    // 1. Create a payment order under ₹5,000
    const orderRes = await request(app)
      .post('/api/v1/payments/create-order')
      .send({
        amount: 1499.00,
        merchantName: 'Electronics Hub Staging',
        paymentMode: 'UPI'
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.data.orderId;

    // 2. Verify payment via server-to-server check
    const verifyRes = await request(app)
      .post('/api/v1/payments/verify')
      .send({ orderId });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.backendVerified).toBe(true);

    // 3. Customer reports transaction issue
    const disputeRes = await request(app)
      .post('/api/v1/disputes/report')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId,
        reasonCode: 'UNAUTHORIZED_TRANSACTION',
        claimedAmount: 1499.00,
        customerStatement: 'Unrecognized debit on my UPI statement for earbuds'
      });
    expect(disputeRes.status).toBe(201);
    const disputeId = disputeRes.body.data.disputeId;

    // 4. Backend triggers autonomous agent investigation
    const invRes = await request(app)
      .post('/api/v1/disputes/investigate')
      .send({ disputeId });

    expect(invRes.status).toBe(200);
    expect(invRes.body.success).toBe(true);
    expect(invRes.body.data.disputeId).toBe(disputeId);
    expect(invRes.body.data.status).toBe('AUTO_RESOLVED');
    expect(invRes.body.data.decision).toBe('AUTO_RESOLVED');
    expect(invRes.body.data.requiresHumanReview).toBe(false);
    expect(invRes.body.data.provisionalCreditEligible).toBe(true);
    expect(invRes.body.data.riskScore).toBeLessThanOrEqual(25);
    expect(invRes.body.data.confidenceScore).toBeGreaterThanOrEqual(0.85);
    expect(Array.isArray(invRes.body.data.evidence)).toBe(true);
    expect(invRes.body.data.evidence.length).toBeGreaterThanOrEqual(2);

    // 5. Verify database records in investigations table
    const invDb = await query('SELECT * FROM investigations WHERE support_case_id = $1', [disputeId]);
    expect(invDb.rowCount).toBeGreaterThanOrEqual(1);
    const savedInv = invDb.rows[0];
    expect(savedInv.agent_name).toBe('payment-investigator');
    expect(savedInv.recommendation).toBe('AUTO_RESOLVED');
    expect(savedInv.provisional_credit_issued).toBe(true);

    // 6. Verify forensic audit logs in agent_logs table
    const logsDb = await query('SELECT * FROM agent_logs WHERE support_case_id = $1', [disputeId]);
    expect(logsDb.rowCount).toBeGreaterThanOrEqual(1);
    const savedLog = logsDb.rows[0];
    expect(savedLog.agent_name).toBe('payment-investigator');
    expect(savedLog.action).toBe('PAYMENT_INVESTIGATION_COMPLETED');
    expect(savedLog.execution_time_ms).toBeGreaterThanOrEqual(0);
    expect(savedLog.output_data).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // Test 2: HITL Escalation (> ₹5,000 threshold)
  // --------------------------------------------------------------------------
  it('E2E Flow: Escalates high-value payment (> ₹5,000) to Human-in-the-Loop review', async () => {
    // 1. Create a high-value order
    const orderRes = await request(app)
      .post('/api/v1/payments/create-order')
      .send({
        amount: 8500.00,
        merchantName: 'Luxury Travel Desk',
        paymentMode: 'NET_BANKING'
      });
    const orderId = orderRes.body.data.orderId;

    // 2. Verify payment
    await request(app)
      .post('/api/v1/payments/verify')
      .send({ orderId });

    // 3. Report dispute
    const disputeRes = await request(app)
      .post('/api/v1/disputes/report')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId,
        reasonCode: 'UNAUTHORIZED_TRANSACTION',
        claimedAmount: 8500.00,
        customerStatement: 'Large unauthorized luxury suite booking debit.'
      });
    const disputeId = disputeRes.body.data.disputeId;

    // 4. Trigger investigation
    const invRes = await request(app)
      .post('/api/v1/disputes/investigate')
      .send({ disputeId });

    expect(invRes.status).toBe(200);
    expect(invRes.body.data.status).toBe('ESCALATED_HITL');
    expect(invRes.body.data.requiresHumanReview).toBe(true);
    expect(invRes.body.data.provisionalCreditEligible).toBe(false);
    expect(invRes.body.data.riskScore).toBeGreaterThanOrEqual(35);
    expect(invRes.body.data.explanation).toContain('exceeds automatic threshold');

    // 5. Verify escalation recorded in investigations table
    const invDb = await query('SELECT * FROM investigations WHERE support_case_id = $1', [disputeId]);
    expect(invDb.rowCount).toBeGreaterThanOrEqual(1);
    expect(invDb.rows[0].recommendation).toBe('ESCALATED_HITL');
  });

  // --------------------------------------------------------------------------
  // Test 3: Gateway FAILED Transaction Debited Flow
  // --------------------------------------------------------------------------
  it('Classifies PAYMENT_FAILED_DEBITED when gateway recorded transaction as FAILED', async () => {
    const facts = {
      caseId: 'CASE-FAIL-01',
      orderId: 'ORD_FAIL_9901',
      claimedAmount: 2100.00,
      currency: 'INR',
      customerStatement: 'Payment failed at merchant checkout but amount was debited from account.',
      reasonCode: 'PAYMENT_FAILED_DEBITED',
      transactionFacts: {
        exists: true,
        gatewayStatus: 'FAILED' as const,
        backendVerified: true,
        settledAmount: 0.00,
        paymentMethod: 'UPI'
      }
    };

    const result = await NasikoService.investigatePaymentIssue(facts);
    expect(result.issueType).toBe('PAYMENT_FAILED_DEBITED');
    expect(result.requiresHumanReview).toBe(false);
    expect(result.explanation).toContain('declined or timed out');
    expect(result.recommendedAction).toContain('refunded by your issuing bank within 3 to 5 business days');
    expect(result.evidence).toContain('Gateway recorded transaction as FAILED');
  });

  // --------------------------------------------------------------------------
  // Test 4: Gateway PENDING (In-Flight) Transaction Flow
  // --------------------------------------------------------------------------
  it('Classifies PAYMENT_PENDING when transaction confirmation is unverified or in-flight', async () => {
    const facts = {
      caseId: 'CASE-PEND-02',
      orderId: 'ORD_PEND_9902',
      claimedAmount: 950.00,
      currency: 'INR',
      customerStatement: 'Order status shows waiting for payment on app.',
      reasonCode: 'PAYMENT_PENDING',
      transactionFacts: {
        exists: true,
        gatewayStatus: 'PENDING' as const,
        backendVerified: false,
        paymentMethod: 'UPI'
      }
    };

    const result = await NasikoService.investigatePaymentIssue(facts);
    expect(result.issueType).toBe('PAYMENT_PENDING');
    expect(result.requiresHumanReview).toBe(true);
    expect(result.explanation).toContain('Payment is currently in-flight');
    expect(result.recommendedAction).toContain('Check final gateway status');
  });

  // --------------------------------------------------------------------------
  // Test 5: Security & Sanitization
  // --------------------------------------------------------------------------
  it('Security: Never sends merchant keys, secret tokens, or customer PII to the agent', () => {
    const rawInput: any = {
      caseId: 'CASE-SEC-01',
      orderId: 'ORD_SEC_01',
      claimedAmount: 1499.00,
      currency: 'INR',
      customerStatement: 'Investigate charge',
      reasonCode: 'UNAUTHORIZED_TRANSACTION',
      transactionFacts: {
        exists: true,
        gatewayStatus: 'SUCCESSFUL',
        backendVerified: true
      },
      // Leaked sensitive fields that must NOT be passed to agent
      paytmMerchantKey: 'MOCK_SECRET_KEY_NEVER_SEND_XYZ',
      cardNumber: '4111222233334444',
      cardCvv: '123',
      userPasswordHash: 'secret_hash_value',
      userPhone: '+91 98765 43210'
    };

    const sanitized = NasikoService.sanitizeFacts(rawInput) as any;

    expect(sanitized.paytmMerchantKey).toBeUndefined();
    expect(sanitized.cardNumber).toBeUndefined();
    expect(sanitized.cardCvv).toBeUndefined();
    expect(sanitized.userPasswordHash).toBeUndefined();
    expect(sanitized.userPhone).toBeUndefined();
    expect(sanitized.case_id).toBe('CASE-SEC-01');
    expect(sanitized.order_id).toBe('ORD_SEC_01');
    expect(sanitized.transaction_facts.exists).toBe(true);
    expect(sanitized.transaction_facts.backend_verified).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Test 6: Fallback Resilience
  // --------------------------------------------------------------------------
  it('Resilience: Recovers gracefully with deterministic policy when remote agent is offline', async () => {
    const fallbackFacts = {
      caseId: 'CASE-OFFLINE-01',
      orderId: 'ORD_OFFLINE_01',
      claimedAmount: 1200.00,
      customerStatement: 'Autonomous arbitration test under offline agent network',
      reasonCode: 'UNAUTHORIZED_TRANSACTION',
      transactionFacts: {
        exists: true,
        gatewayStatus: 'SUCCESSFUL' as const,
        backendVerified: true,
        paymentMethod: 'UPI'
      }
    };

    // NasikoService will attempt ports, catch connection/timeout, and use resilient runner
    const result = await NasikoService.investigatePaymentIssue(fallbackFacts);

    expect(result).toBeDefined();
    expect(result.caseId).toBe('CASE-OFFLINE-01');
    expect(result.orderId).toBe('ORD_OFFLINE_01');
    expect(result.issueType).toBe('UNAUTHORIZED_DEBIT');
    expect(result.provisionalCreditEligible).toBe(true);
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0.9);
  });
});
