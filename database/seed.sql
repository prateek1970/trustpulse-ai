-- =========================================================
-- TRUSTPULSE AI - SEED DATA FOR DEMO & TESTING
-- =========================================================

-- 1. Insert Demo Users
INSERT INTO users (id, email, full_name, phone, role)
VALUES 
  ('a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'cardholder@trustpulse.ai', 'Aarav Sharma', '+91 98765 43210', 'CARDHOLDER'),
  ('b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e', 'ops@trustpulse.ai', 'Priya Patel', '+91 98765 43211', 'OPS_ANALYST')
ON CONFLICT (email) DO NOTHING;

-- 2. Insert Demo Account
INSERT INTO accounts (id, user_id, account_number, currency, balance, status)
VALUES 
  ('c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'ACC_IN_77812901', 'INR', 50000.00, 'ACTIVE')
ON CONFLICT (account_number) DO NOTHING;

-- 3. Insert Demo Transactions (Paytm Staging)
-- Txn 1: Low-risk transaction (Eligible for STP auto-approval: ₹1,499 <= ₹5,000)
INSERT INTO transactions (id, account_id, order_id, paytm_txn_id, amount, currency, merchant_name, payment_mode, status, backend_verified, ip_address, transacted_at)
VALUES 
  ('d4e5f6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 
   'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 
   'ORD_PTM_20261128_01', 
   'TXN_PTM_99281021', 
   1499.00, 
   'INR', 
   'Electronics Hub Staging', 
   'UPI', 
   'TXN_SUCCESS', 
   TRUE, 
   '103.21.124.5', 
   NOW() - INTERVAL '2 hours')
ON CONFLICT (order_id) DO UPDATE 
SET backend_verified = TRUE, status = 'TXN_SUCCESS';

-- Txn 2: High-value transaction (Triggers HITL review queue: ₹7,850 > ₹5,000)
INSERT INTO transactions (id, account_id, order_id, paytm_txn_id, amount, currency, merchant_name, payment_mode, status, backend_verified, ip_address, transacted_at)
VALUES 
  ('e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b', 
   'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 
   'ORD_PTM_20261128_02', 
   'TXN_PTM_99281022', 
   7850.00, 
   'INR', 
   'Luxury Travel Desk', 
   'Credit Card', 
   'TXN_SUCCESS', 
   TRUE, 
   '182.74.88.19', 
   NOW() - INTERVAL '1 day')
ON CONFLICT (order_id) DO UPDATE 
SET backend_verified = TRUE, status = 'TXN_SUCCESS';

-- Txn 3: Small recurring subscription (₹450.00)
INSERT INTO transactions (id, account_id, order_id, paytm_txn_id, amount, currency, merchant_name, payment_mode, status, backend_verified, ip_address, transacted_at)
VALUES 
  ('f6a7b8c9-d0e1-2f3a-4b5c-6d7e8f9a0b1c', 
   'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 
   'ORD_PTM_20261128_03', 
   'TXN_PTM_99281023', 
   450.00, 
   'INR', 
   'Cloud Music Subscriptions', 
   'UPI', 
   'TXN_SUCCESS', 
   TRUE, 
   '103.21.124.5', 
   NOW() - INTERVAL '3 days')
ON CONFLICT (order_id) DO UPDATE 
SET backend_verified = TRUE, status = 'TXN_SUCCESS';

-- 4. Insert an initial Escalated Dispute for the Ops Review Queue
INSERT INTO disputes (id, transaction_id, user_id, claimed_amount, currency, reason_code, status, risk_score, confidence_score, customer_statement, resolution_summary)
VALUES 
  ('11223344-5566-7788-99aa-bbccddeeff00', 
   'e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b', 
   'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 
   7850.00, 
   'INR', 
   'UNAUTHORIZED_TRANSACTION', 
   'ESCALATED_HITL', 
   38.00, 
   0.85, 
   'Card was in my possession, but charge occurred from an international luxury travel site.',
   'Escalated for Human-in-the-Loop review: Claimed amount (₹7850) exceeds automatic threshold (₹5000).')
ON CONFLICT (id) DO NOTHING;

-- 5. Insert Audit Log
INSERT INTO audit_logs (id, dispute_id, actor_type, actor_id, action, previous_state, new_state, metadata)
VALUES 
  (uuid_generate_v4(), 
   '11223344-5566-7788-99aa-bbccddeeff00', 
   'AGENT', 
   'trustpulse-agent', 
   'ESCALATED_HITL', 
   'PENDING_RESOLUTION', 
   'ESCALATED_HITL', 
   '{"reason": "Exceeds ₹5,000 STP threshold", "riskScore": 38.0}')
ON CONFLICT (id) DO NOTHING;
