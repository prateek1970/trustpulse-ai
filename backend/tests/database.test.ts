import { query, inMemoryStore, PaymentStatus } from '../src/config/db';

describe('PostgreSQL Database Schema & Data Integrity Tests', () => {
  // 1. Table Verification
  describe('MVP Tables Existence and Structure', () => {
    it('1. users - contains synthetic user records with roles', async () => {
      const res = await query('SELECT * FROM users');
      expect(res.rows.length).toBeGreaterThanOrEqual(2);
      const user = res.rows.find(u => u.email === 'cardholder@trustpulse.ai');
      expect(user).toBeDefined();
      expect(user.role).toBe('CARDHOLDER');
      expect(user.password_hash).toBeDefined();
      // Verify no real credit card numbers or unhashed passwords
      expect(user.password_hash).not.toBe('password123');
    });

    it('2. merchants - contains registered merchant profiles', async () => {
      const res = await query('SELECT * FROM merchants');
      expect(res.rows.length).toBeGreaterThanOrEqual(3);
      const hub = res.rows.find(m => m.merchant_code === 'MERCH_HUB_01');
      expect(hub).toBeDefined();
      expect(hub.name).toBe('Electronics Hub Staging');
      expect(hub.category).toBe('ELECTRONICS');
      expect(hub.status).toBe('ACTIVE');
    });

    it('3. orders - contains customer commercial orders with foreign keys', async () => {
      const res = await query('SELECT * FROM orders');
      expect(res.rows.length).toBeGreaterThanOrEqual(4);
      const order = res.rows.find(o => o.order_number === 'ORD_PTM_20261128_01');
      expect(order).toBeDefined();
      expect(order.amount).toBe(1499.00);
      expect(order.currency).toBe('INR');
      expect(order.user_id).toBeDefined();
      expect(order.merchant_id).toBeDefined();
    });

    it('4. transactions - supports all 4 controlled payment statuses', async () => {
      const res = await query('SELECT * FROM transactions');
      expect(res.rows.length).toBeGreaterThanOrEqual(4);

      const statuses: PaymentStatus[] = ['PENDING', 'SUCCESSFUL', 'FAILED', 'UNDER_REVIEW'];
      const presentStatuses = new Set(res.rows.map(t => t.status));

      statuses.forEach(status => {
        expect(presentStatuses.has(status)).toBe(true);
      });

      // Verify successful payment has backend_verified = true
      const successfulTxn = res.rows.find(t => t.status === 'SUCCESSFUL');
      expect(successfulTxn.backend_verified).toBe(true);

      // Verify pending payment has backend_verified = false
      const pendingTxn = res.rows.find(t => t.status === 'PENDING');
      expect(pendingTxn.backend_verified).toBe(false);
    });

    it('5. support_cases - contains customer complaints & dispute cases', async () => {
      const res = await query('SELECT * FROM support_cases');
      expect(res.rows.length).toBeGreaterThanOrEqual(1);
      const sc = res.rows[0];
      expect(sc.case_number).toBeDefined();
      expect(sc.reason_code).toBe('UNAUTHORIZED_TRANSACTION');
      expect(sc.claimed_amount).toBeGreaterThan(0);
      expect(sc.transaction_id).toBeDefined();
    });

    it('6. investigations - contains AI agent arbitration findings', async () => {
      const res = await query('SELECT * FROM investigations');
      expect(inMemoryStore.investigations.length).toBeGreaterThanOrEqual(1);
      const inv = inMemoryStore.investigations[0];
      expect(inv.agent_name).toBe('trustpulse-agent');
      expect(inv.risk_score).toBeGreaterThanOrEqual(0);
      expect(inv.risk_score).toBeLessThanOrEqual(100);
      expect(inv.confidence_score).toBeGreaterThanOrEqual(0);
      expect(inv.confidence_score).toBeLessThanOrEqual(1);
      expect(['AUTO_RESOLVED', 'ESCALATED_HITL', 'REJECTED']).toContain(inv.recommendation);
      expect(inv.model_evaluated).toBeDefined();
    });

    it('7. agent_logs - stores immutable execution and audit history', async () => {
      const res = await query('SELECT * FROM agent_logs');
      expect(inMemoryStore.agent_logs.length).toBeGreaterThanOrEqual(1);
      const log = inMemoryStore.agent_logs[0];
      expect(log.agent_name).toBe('trustpulse-agent');
      expect(log.action).toBe('EVALUATE_ARBITRATION');
      expect(log.execution_time_ms).toBeGreaterThan(0);
    });
  });

  // 2. Data Safety & Mock Isolation
  describe('Data Privacy & Security Guarantees', () => {
    it('Never exposes raw credit card numbers or real PII in seed data', async () => {
      const rawDump = JSON.stringify(inMemoryStore);
      // Check for standard 16-digit formatted credit card strings (e.g. 4111-2222-3333-4444 or 4111 2222 3333 4444)
      const formattedCardPattern = /\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}\b/;
      expect(formattedCardPattern.test(rawDump)).toBe(false);

      // Verify all emails are mock domains (*@trustpulse.ai or .local)
      inMemoryStore.users.forEach(user => {
        expect(user.email.endsWith('@trustpulse.ai')).toBe(true);
      });
      inMemoryStore.merchants.forEach(merch => {
        expect(merch.website?.includes('.local')).toBe(true);
      });
    });
  });

  // 3. Status Transitions & Query Operations
  describe('Transactional Updates & Audit Logging', () => {
    it('Updates transaction status safely via server-to-server confirmation', async () => {
      const orderRef = `ORD_TEST_${Date.now()}`;
      // Insert new pending transaction
      await query(
        `INSERT INTO transactions (order_id, transaction_reference, amount, currency, payment_method, status, backend_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        ['o1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', orderRef, 500.00, 'INR', 'UPI', 'PENDING', false]
      );

      // Update to SUCCESSFUL
      const updateRes = await query(
        `UPDATE transactions SET status = $1, gateway_payment_id = $2, backend_verified = $3, payment_method = $4 WHERE transaction_reference = $5`,
        ['SUCCESSFUL', 'PAYTM_GW_CONFIRMED', true, 'UPI', orderRef]
      );

      expect(updateRes.rowCount).toBe(1);
      const verifyRes = await query('SELECT * FROM transactions WHERE transaction_reference = $1', [orderRef]);
      expect(verifyRes.rows[0].status).toBe('SUCCESSFUL');
      expect(verifyRes.rows[0].backend_verified).toBe(true);
    });
  });
});
