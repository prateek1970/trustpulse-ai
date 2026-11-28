import request from 'supertest';
import app from '../src/index';

describe('TrustPulse AI Backend API Test Suite', () => {
  let authToken = '';
  let testOrderId = '';
  let testDisputeId = '';

  // Health Check
  it('GET /health - returns HEALTHY status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('HEALTHY');
    expect(res.body.service).toBe('trustpulse-backend');
  });

  // 1. User Registration
  it('POST /api/v1/auth/register - registers a new user with validation', async () => {
    const testEmail = `newuser_${Date.now()}@trustpulse.ai`;
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: 'password123',
        fullName: 'Test Developer',
        phone: '+91 99999 88888',
        role: 'CARDHOLDER'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testEmail);
    expect(res.body.data.token).toBeDefined();
    authToken = res.body.data.token;
  });

  it('POST /api/v1/auth/register - rejects invalid email with validation error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'not-an-email',
        password: '123', // too short
        fullName: ''
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  // 2. User Login
  it('POST /api/v1/auth/login - authenticates seed user successfully', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'cardholder@trustpulse.ai',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('cardholder@trustpulse.ai');
    expect(res.body.data.token).toBeDefined();
    authToken = res.body.data.token;
  });

  it('POST /api/v1/auth/login - rejects wrong password with 401 Unauthorized', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'cardholder@trustpulse.ai',
        password: 'wrongpassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 3. Dashboard Statistics
  it('GET /api/v1/dashboard/stats - returns operational statistics and STP metrics', async () => {
    const res = await request(app).get('/api/v1/dashboard/stats');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overview.totalTransactions).toBeGreaterThanOrEqual(1);
    expect(res.body.data.overview.straightThroughProcessingRate).toBeDefined();
    expect(res.body.data.simulatedNotice).toContain('sandbox/simulation mode');
  });

  // 4. Transaction History
  it('GET /api/v1/payments/transactions - returns transaction list', async () => {
    const res = await request(app).get('/api/v1/payments/transactions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  // 5. Transaction Details
  it('GET /api/v1/payments/transactions/:id - returns single transaction facts', async () => {
    const res = await request(app).get('/api/v1/payments/transactions/ORD_PTM_20261128_01');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.orderId).toBe('ORD_PTM_20261128_01');
    expect(res.body.data.backendVerified).toBe(true);
    expect(res.body.data.amount).toBe(1499);
  });

  // 6. Create Payment Order
  it('POST /api/v1/payments/create-order - creates simulated payment order', async () => {
    const res = await request(app)
      .post('/api/v1/payments/create-order')
      .send({
        amount: 2499.00,
        merchantName: 'Cloud Gadgets Demo',
        paymentMode: 'UPI'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.orderId).toBeDefined();
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.backendVerified).toBe(false);
    testOrderId = res.body.data.orderId;
  });

  // 7. Verify Payment
  it('POST /api/v1/payments/verify - verifies payment via server-to-server check', async () => {
    const res = await request(app)
      .post('/api/v1/payments/verify')
      .send({
        orderId: testOrderId
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('TXN_SUCCESS');
    expect(res.body.data.backendVerified).toBe(true);
    expect(res.body.data.verificationSource).toBe('S2S_PAYMENT_GATEWAY_STAGING');
  });

  // 8. Report Payment Issue (Create Dispute)
  it('POST /api/v1/disputes/report - files a new dispute on verified order', async () => {
    const res = await request(app)
      .post('/api/v1/disputes/report')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId: testOrderId,
        reasonCode: 'UNAUTHORIZED_TRANSACTION',
        claimedAmount: 2499.00,
        customerStatement: 'I was charged for a product I did not order while traveling.'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.disputeId).toBeDefined();
    expect(res.body.data.claimedAmount).toBe(2499);
    testDisputeId = res.body.data.disputeId;
  });

  // 9. Create Investigation Case
  it('POST /api/v1/disputes/investigate - executes autonomous AI agent investigation', async () => {
    const res = await request(app)
      .post('/api/v1/disputes/investigate')
      .send({
        disputeId: testDisputeId
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.disputeId).toBe(testDisputeId);
    expect(res.body.data.status).toBe('AUTO_RESOLVED'); // Under ₹5,000 threshold and verified
    expect(res.body.data.riskScore).toBeDefined();
    expect(res.body.data.confidenceScore).toBeGreaterThanOrEqual(0.8);
    expect(res.body.data.resolutionSummary).toContain('Straight-through processing approved');
  });

  // 10. Get Investigation Results
  it('GET /api/v1/disputes/:id - retrieves final investigation report and audit logs', async () => {
    const res = await request(app).get(`/api/v1/disputes/${testDisputeId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.dispute.id).toBe(testDisputeId);
    expect(res.body.data.dispute.status).toBe('AUTO_RESOLVED');
    expect(Array.isArray(res.body.data.auditLogs)).toBe(true);
    expect(res.body.data.auditLogs.length).toBeGreaterThanOrEqual(1);
  });
});
