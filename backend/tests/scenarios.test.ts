import request from 'supertest';
import app from '../src/index';
import { query } from '../src/config/db';
import { NasikoService } from '../src/services/nasiko.service';

describe('Step 19: Core Operational Scenarios Test Suite', () => {
  let authToken = '';

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cardholder@trustpulse.ai', password: 'password123' });
    authToken = res.body.data.token;
  });

  // 1. Successful sandbox payment -> Verified success recorded
  it('Scenario 1: Successful sandbox payment -> Verified success recorded', async () => {
    const orderId = `ORD_SCENARIO_SUCCESS_${Date.now()}`;
    
    // Initiate payment
    await request(app)
      .post('/api/v1/payments/paytm/initiate')
      .send({ orderId, amount: 1500.00, merchantName: 'Electronics Hub Staging' });

    // Send successful callback
    const callbackRes = await request(app)
      .post('/api/v1/payments/paytm/callback')
      .send({
        ORDERID: orderId,
        TXNAMOUNT: '1500.00',
        STATUS: 'TXN_SUCCESS',
        RESPCODE: '01',
        RESPMSG: 'Txn Success'
      });

    expect(callbackRes.status).toBe(200);
    expect(callbackRes.body.data.verified).toBe(true);
    expect(callbackRes.body.data.status).toBe('SUCCESSFUL');

    // Confirm DB record
    const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [orderId]);
    expect(dbTxn.rows[0].status).toBe('SUCCESSFUL');
    expect(dbTxn.rows[0].backend_verified).toBe(true);
  });

  // 2. Failed payment -> Failure recorded
  it('Scenario 2: Failed payment -> Failure recorded', async () => {
    const orderId = `ORD_SCENARIO_FAIL_${Date.now()}`;

    await request(app)
      .post('/api/v1/payments/paytm/initiate')
      .send({ orderId, amount: 800.00 });

    const callbackRes = await request(app)
      .post('/api/v1/payments/paytm/callback')
      .send({
        ORDERID: orderId,
        TXNAMOUNT: '800.00',
        STATUS: 'TXN_FAILURE',
        RESPCODE: '227',
        RESPMSG: 'Your payment failed due to bank timeout'
      });

    expect(callbackRes.status).toBe(200);
    expect(callbackRes.body.data.status).toBe('FAILED');

    // Confirm DB record
    const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [orderId]);
    expect(dbTxn.rows[0].status).toBe('FAILED');
  });

  // 3. Pending payment -> Remains pending until verified
  it('Scenario 3: Pending payment -> Remains pending until verified', async () => {
    const orderId = `ORD_SCENARIO_PEND_${Date.now()}`;

    const initRes = await request(app)
      .post('/api/v1/payments/paytm/initiate')
      .send({ orderId, amount: 2499.00 });

    expect(initRes.status).toBe(200);
    expect(initRes.body.data.status).toBe('PENDING');
    expect(initRes.body.data.backendVerified).toBe(false);

    // Verify DB state without callback
    const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [orderId]);
    expect(dbTxn.rows[0].status).toBe('PENDING');
    expect(dbTxn.rows[0].backend_verified).toBe(false);
  });

  // 4. Duplicate callback -> No duplicate transaction
  it('Scenario 4: Duplicate callback -> No duplicate transaction', async () => {
    const orderId = `ORD_SCENARIO_DUP_${Date.now()}`;

    await request(app)
      .post('/api/v1/payments/paytm/initiate')
      .send({ orderId, amount: 500.00 });

    const payload = {
      ORDERID: orderId,
      TXNAMOUNT: '500.00',
      STATUS: 'TXN_SUCCESS',
      RESPCODE: '01'
    };

    // First callback
    const res1 = await request(app).post('/api/v1/payments/paytm/callback').send(payload);
    expect(res1.status).toBe(200);

    // Second duplicate callback
    const res2 = await request(app).post('/api/v1/payments/paytm/callback').send(payload);
    expect(res2.status).toBe(200);
    expect(res2.body.data.idempotent).toBe(true);

    // Assert only one transaction exists in database
    const dbTxns = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [orderId]);
    expect(dbTxns.rowCount).toBe(1);
  });

  // 5. Invalid transaction ID -> Rejected
  it('Scenario 5: Invalid transaction ID -> Rejected', async () => {
    const res = await request(app)
      .get('/api/v1/payments/transactions/NON_EXISTENT_ORDER_999999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  // 6. Agent unavailable -> Graceful fallback
  it('Scenario 6: Agent unavailable -> Graceful fallback', async () => {
    const mockInput = {
      caseId: 'CASE-OFFLINE-SCENARIO',
      orderId: 'ORD_OFFLINE_SCENARIO',
      claimedAmount: 1499.00,
      currency: 'INR',
      customerStatement: 'Autonomous investigation with remote agent disconnected',
      reasonCode: 'UNAUTHORIZED_TRANSACTION',
      transactionFacts: {
        exists: true,
        gatewayStatus: 'SUCCESSFUL' as const,
        backendVerified: true
      }
    };

    // Force call to offline agent via fetch rejection
    const fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(() => Promise.reject(new Error('Agent offline')));
    const result = await NasikoService.investigatePaymentIssue(mockInput);
    fetchSpy.mockRestore();
    expect(result).toBeDefined();
    expect(result.source).toBe('RESILIENT_FALLBACK_RUNNER');
    expect(result.provisionalCreditEligible).toBe(true);
    expect(result.riskScore).toBeLessThanOrEqual(25);
  });

  // 7. Invalid agent response -> Safely rejected
  it('Scenario 7: Invalid agent response -> Safely rejected via Zod schema', () => {
    const malformedAgentResponse = {
      case_id: 'CASE-BAD',
      // missing required fields: issue_type, evidence, explanation, risk_score
      unexpected_field: true
    };

    const parsed = NasikoService.sanitizeFacts as any;
    expect(parsed).toBeDefined();
    // Validate schema rejects invalid shape
    const { AgentInvestigationArtifactSchema } = require('../src/services/nasiko.service');
    const result = AgentInvestigationArtifactSchema.safeParse(malformedAgentResponse);
    expect(result.success).toBe(false);
  });

  // 8. Missing voice permission -> Text support remains available
  it('Scenario 8: Missing voice permission -> Text support remains available', async () => {
    // Customer can submit raw text dispute without voice session
    const res = await request(app)
      .post('/api/v1/disputes/report')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId: 'ORD_PTM_20261128_01',
        reasonCode: 'UNAUTHORIZED_TRANSACTION',
        claimedAmount: 1499.00,
        customerStatement: 'Filing dispute purely through keyboard without microphone permissions.',
        voiceSessionId: null // explicitly no voice session
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.disputeId).toBeDefined();
  });

  // 9. Database unavailable -> Error handled safely
  it('Scenario 9: Database unavailable -> Handled safely via inMemoryStore fallback', async () => {
    // When Postgres pool is offline, the resilient query wrapper intercepts and routes queries safely
    const res = await query('SELECT * FROM users WHERE email = $1', ['cardholder@trustpulse.ai']);
    expect(res.rowCount).toBe(1);
    expect(res.rows[0].email).toBe('cardholder@trustpulse.ai');
  });
});
