import request from 'supertest';
import app from '../src/index';
import { query } from '../src/config/db';
import { PaytmService } from '../src/services/paytm.service';

describe('Paytm Staging Payment Gateway Integration Test Suite', () => {
  let createdOrderId = '';

  // 1. Signature & Checksum Tests
  describe('HMAC-SHA256 Checksum & Security', () => {
    it('Generates and verifies cryptographic signatures with merchant key', () => {
      const mockPayload = JSON.stringify({ mid: 'STAGE_MID_123', orderId: 'ORD_991' });
      const secretKey = 'mock_secret_key_server_only';

      const sig = PaytmService.generateSignature(mockPayload, secretKey);
      expect(sig).toBeDefined();
      expect(typeof sig).toBe('string');
      expect(sig.length).toBeGreaterThan(10);

      const isValid = PaytmService.verifySignature(mockPayload, secretKey, sig);
      expect(isValid).toBe(true);
    });

    it('Never exposes the PAYTM_MERCHANT_KEY in any API response', async () => {
      const res = await request(app)
        .post('/api/v1/payments/paytm/initiate')
        .send({
          amount: 1999.00,
          merchantName: 'Electronics Hub Staging'
        });

      const rawResponse = JSON.stringify(res.body);
      expect(rawResponse).not.toContain('MERCHANT_KEY');
      expect(rawResponse).not.toContain('YOUR_PAYTM_STAGE_MERCHANT_KEY');
    });
  });

  // 2. Initiate Payment Checkout
  describe('Payment Order Initiation', () => {
    it('POST /api/v1/payments/paytm/initiate - creates order and returns checkout token', async () => {
      const res = await request(app)
        .post('/api/v1/payments/paytm/initiate')
        .send({
          amount: 2500.00,
          merchantName: 'Electronics Hub Staging',
          customerId: 'CUST_TEST_01',
          paymentMode: 'UPI'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.orderId).toBeDefined();
      expect(res.body.data.txnToken).toBeDefined();
      expect(res.body.data.checkoutUrl).toContain(res.body.data.txnToken);
      expect(res.body.data.status).toBe('PENDING');
      expect(res.body.data.backendVerified).toBe(false);

      createdOrderId = res.body.data.orderId;

      // Verify that transaction in PostgreSQL starts as PENDING and unverified
      const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [createdOrderId]);
      expect(dbTxn.rowCount).toBe(1);
      expect(dbTxn.rows[0].status).toBe('PENDING');
      expect(dbTxn.rows[0].backend_verified).toBe(false);
    });

    it('POST /api/v1/payments/paytm/initiate - rejects non-positive amount with 400', async () => {
      const res = await request(app)
        .post('/api/v1/payments/paytm/initiate')
        .send({
          amount: -50.00
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // 3. Payment Success Verification (Server-to-Server)
  describe('Payment Success Flow & Backend Proof', () => {
    it('POST /api/v1/payments/paytm/callback - verifies successful payment server-to-server and updates DB', async () => {
      const callbackPayload = {
        ORDERID: createdOrderId,
        TXNAMOUNT: '2500.00',
        TXNID: `TXN_PTM_STG_${Date.now()}`,
        STATUS: 'TXN_SUCCESS',
        RESPCODE: '01',
        RESPMSG: 'Txn Success',
        PAYMENTMODE: 'UPI'
      };

      const res = await request(app)
        .post('/api/v1/payments/paytm/callback')
        .send(callbackPayload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verified).toBe(true);
      expect(res.body.data.status).toBe('SUCCESSFUL');
      expect(res.body.data.orderId).toBe(createdOrderId);

      // PROOF: Verify the backend database is updated to SUCCESSFUL and backend_verified = TRUE
      const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [createdOrderId]);
      expect(dbTxn.rowCount).toBe(1);
      expect(dbTxn.rows[0].status).toBe('SUCCESSFUL');
      expect(dbTxn.rows[0].backend_verified).toBe(true);
      expect(dbTxn.rows[0].gateway_payment_id).toBeDefined();

      // Verify order status updated to PAID
      const dbOrder = await query('SELECT * FROM orders WHERE order_number = $1', [createdOrderId]);
      expect(dbOrder.rowCount).toBe(1);
      expect(dbOrder.rows[0].status).toBe('PAID');
    });

    it('POST /api/v1/payments/paytm/callback - handles duplicate callbacks idempotently', async () => {
      // Re-send the exact same callback
      const callbackPayload = {
        ORDERID: createdOrderId,
        STATUS: 'TXN_SUCCESS'
      };

      const res = await request(app)
        .post('/api/v1/payments/paytm/callback')
        .send(callbackPayload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.idempotent).toBe(true);
      expect(res.body.data.status).toBe('SUCCESSFUL');
      expect(res.body.data.message).toContain('already processed');
    });
  });

  // 4. Payment Failure Handling
  describe('Payment Failure Flow', () => {
    it('POST /api/v1/payments/paytm/callback - records failed payment and marks status as FAILED', async () => {
      // Initiate a new order to fail
      const initRes = await request(app)
        .post('/api/v1/payments/paytm/initiate')
        .send({
          amount: 899.00,
          merchantName: 'Electronics Hub Staging'
        });

      const failedOrderId = initRes.body.data.orderId;

      // Simulate a failed callback from gateway
      const failCallback = {
        ORDERID: failedOrderId,
        TXNAMOUNT: '899.00',
        STATUS: 'TXN_FAILURE',
        RESPCODE: '227',
        RESPMSG: 'Payment failed due to card decline or bank timeout'
      };

      const res = await request(app)
        .post('/api/v1/payments/paytm/callback')
        .send(failCallback);

      expect(res.status).toBe(200);
      expect(res.body.data.verified).toBe(false);
      expect(res.body.data.status).toBe('FAILED');

      // Verify backend database record
      const dbTxn = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [failedOrderId]);
      expect(dbTxn.rowCount).toBe(1);
      expect(dbTxn.rows[0].status).toBe('FAILED');
      expect(dbTxn.rows[0].backend_verified).toBe(false);

      // Verify order status updated to CANCELLED
      const dbOrder = await query('SELECT * FROM orders WHERE order_number = $1', [failedOrderId]);
      expect(dbOrder.rowCount).toBe(1);
      expect(dbOrder.rows[0].status).toBe('CANCELLED');
    });
  });
});
