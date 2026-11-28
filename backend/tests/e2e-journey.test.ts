import request from 'supertest';
import app from '../src/index';
import { query } from '../src/config/db';

describe('Step 18: Complete TRUSTPULSE Customer Journey E2E Test Suite', () => {
  let authToken: string;
  let orderId: string;
  let disputeId: string;

  beforeAll(async () => {
    // Authenticate user
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'cardholder@trustpulse.ai',
        password: 'password123'
      });
    authToken = loginRes.body.data.token;
  });

  // =========================================================================
  // STEP 1: Customer opens TRUSTPULSE
  // =========================================================================
  it('Step 1: Customer opens TRUSTPULSE dashboard and loads transaction history', async () => {
    const res = await request(app)
      .get('/api/v1/payments/transactions')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);

    // Verify system health
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('HEALTHY');
  });

  // =========================================================================
  // STEP 2: Customer initiates a Paytm sandbox payment
  // =========================================================================
  it('Step 2: Customer initiates a Paytm sandbox payment order on backend', async () => {
    const initRes = await request(app)
      .post('/api/v1/payments/paytm/initiate')
      .send({
        amount: 1499.00,
        merchantName: 'Electronics Hub Staging',
        paymentMode: 'UPI'
      });

    expect(initRes.status).toBe(200);
    expect(initRes.body.success).toBe(true);
    expect(initRes.body.data.orderId).toBeDefined();
    expect(initRes.body.data.txnToken).toBeDefined();
    expect(initRes.body.data.checkoutUrl).toBeDefined();
    expect(initRes.body.data.status).toBe('PENDING');
    expect(initRes.body.data.backendVerified).toBe(false);

    // Security check: Merchant key must NEVER be leaked
    expect(JSON.stringify(initRes.body)).not.toContain('stage_merchant_key');
    expect(JSON.stringify(initRes.body)).not.toContain('MERCHANT_KEY');

    orderId = initRes.body.data.orderId;

    // Verify transaction record created in PostgreSQL as PENDING
    const txnDb = await query('SELECT * FROM transactions WHERE transaction_reference = $1 OR order_id = $1', [orderId]);
    expect(txnDb.rowCount).toBeGreaterThanOrEqual(1);
    expect(txnDb.rows[0].status).toBe('PENDING');
    expect(txnDb.rows[0].backend_verified).toBe(false);
  });

  // =========================================================================
  // STEP 3: Backend receives and verifies the gateway result
  // =========================================================================
  it('Step 3: Backend receives callback, verifies checksum & S2S status, and updates DB', async () => {
    // 1. Simulate server-to-server gateway callback confirmation
    const callbackPayload = {
      ORDERID: orderId,
      TXNAMOUNT: '1499.00',
      TXNID: `TXN_PTM_STG_${Date.now()}`,
      STATUS: 'TXN_SUCCESS',
      RESPCODE: '01',
      RESPMSG: 'Txn Success',
      PAYMENTMODE: 'UPI'
    };

    const verifyRes = await request(app)
      .post('/api/v1/payments/paytm/callback')
      .send(callbackPayload);

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.data.orderId).toBe(orderId);
    expect(verifyRes.body.data.verified).toBe(true);
    expect(verifyRes.body.data.status).toBe('SUCCESSFUL');

    // 2. Confirm database reflects verified status
    const txnDb = await query('SELECT * FROM transactions WHERE transaction_reference = $1 OR order_id = $1', [orderId]);
    expect(txnDb.rows[0].status).toBe('SUCCESSFUL');
    expect(txnDb.rows[0].backend_verified).toBe(true);
  });

  // =========================================================================
  // STEP 4: Customer reports a payment issue (Voice or Form)
  // =========================================================================
  it('Step 4: Customer reports a transaction issue using Talk-N-Ops voice statement', async () => {
    // 1. Customer voice parsing
    const voiceRes = await request(app)
      .post('/api/v1/voice/parse')
      .send({
        statement: `I was debited ₹1,499 for order ${orderId} but I did not authorize this charge.`
      });
    expect(voiceRes.status).toBe(200);
    expect(voiceRes.body.data.inferredReasonCode).toBe('UNAUTHORIZED_TRANSACTION');

    // 2. File dispute
    const disputeRes = await request(app)
      .post('/api/v1/disputes/report')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId,
        reasonCode: voiceRes.body.data.inferredReasonCode,
        claimedAmount: 1499.00,
        customerStatement: 'I was debited ₹1,499 unauthorized while my phone was locked.'
      });

    expect(disputeRes.status).toBe(201);
    expect(disputeRes.body.success).toBe(true);
    expect(disputeRes.body.data.disputeId).toBeDefined();
    expect(disputeRes.body.data.orderId).toBe(orderId);
    expect(disputeRes.body.data.status).toBeDefined();

    disputeId = disputeRes.body.data.disputeId;
  });

  // =========================================================================
  // STEP 5, 6, 7: Backend facts -> Nasiko -> Payment Investigator Agent
  // =========================================================================
  it('Steps 5, 6, 7: Backend supplies verified facts to Nasiko Agent and receives structured forensic verdict', async () => {
    const invRes = await request(app)
      .post('/api/v1/disputes/investigate')
      .send({ disputeId });

    expect(invRes.status).toBe(200);
    expect(invRes.body.success).toBe(true);
    expect(invRes.body.data.disputeId).toBe(disputeId);

    // Verify structured output requirements from PROJECT_SPEC
    expect(invRes.body.data.status).toBe('AUTO_RESOLVED');
    expect(invRes.body.data.decision).toBe('AUTO_RESOLVED');
    expect(invRes.body.data.issueType).toBe('UNAUTHORIZED_DEBIT');
    expect(invRes.body.data.requiresHumanReview).toBe(false);
    expect(invRes.body.data.provisionalCreditEligible).toBe(true);
    expect(invRes.body.data.riskScore).toBeLessThanOrEqual(25.0);
    expect(invRes.body.data.confidenceScore).toBeGreaterThanOrEqual(0.85);
    expect(invRes.body.data.evidence.some((e: string) => e.includes('exists'))).toBe(true);
    expect(invRes.body.data.explanation).toContain('Straight-through processing approved');
    expect(invRes.body.data.recommendedAction).toBeDefined();

    // Verify persistence in PostgreSQL investigations table
    const invDb = await query('SELECT * FROM investigations WHERE support_case_id = $1', [disputeId]);
    expect(invDb.rowCount).toBeGreaterThanOrEqual(1);
    expect(invDb.rows[0].recommendation).toBe('AUTO_RESOLVED');
    expect(invDb.rows[0].agent_name).toBe('payment-investigator');

    // Verify forensic telemetry in agent_logs table
    const logsDb = await query('SELECT * FROM agent_logs WHERE support_case_id = $1', [disputeId]);
    expect(logsDb.rowCount).toBeGreaterThanOrEqual(1);
    expect(logsDb.rows[0].action).toBe('PAYMENT_INVESTIGATION_COMPLETED');
    expect(logsDb.rows[0].execution_time_ms).toBeGreaterThanOrEqual(0);
  });

  // =========================================================================
  // STEP 8: Customer sees resolution recommendation and hears voice verdict
  // =========================================================================
  it('Step 8: Customer views resolution and triggers spoken AI response via ElevenLabs', async () => {
    // 1. Fetch final dispute report
    const getRes = await request(app)
      .get(`/api/v1/disputes/${disputeId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.success).toBe(true);
    expect(getRes.body.data.dispute.status).toBe('AUTO_RESOLVED');
    expect(getRes.body.data.dispute.resolutionSummary).toBeDefined();

    // 2. Synthesize Spoken AI Response
    const speechRes = await request(app)
      .post('/api/v1/voice/synthesize')
      .send({
        text: getRes.body.data.dispute.resolutionSummary
      });

    expect(speechRes.status).toBe(200);
    expect(speechRes.body.success).toBe(true);
    expect(speechRes.body.data.mimeType).toBeDefined();
    expect(speechRes.body.data.voiceId).toBeDefined();
  });
});
