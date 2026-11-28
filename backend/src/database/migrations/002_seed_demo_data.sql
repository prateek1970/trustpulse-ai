-- ====================================================================
-- TRUSTPULSE AI: SEED DEMO DATA (MIGRATION 002)
-- Strictly Synthetic Mock Data for Development & Testing
-- ====================================================================

-- 1. Insert Synthetic Users (Password is "password123" pre-hashed with bcrypt)
INSERT INTO users (id, email, password_hash, full_name, phone, role)
VALUES 
  ('a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'cardholder@trustpulse.ai', '$2a$10$78ZkJG3z8B7446eH6zS0G.sOfeRkF5c22K.2g/9Wk1V3q61zQeM6m', 'Aarav Sharma', '+91 98765 43210', 'CARDHOLDER'),
  ('b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e', 'ops@trustpulse.ai', '$2a$10$78ZkJG3z8B7446eH6zS0G.sOfeRkF5c22K.2g/9Wk1V3q61zQeM6m', 'Priya Patel', '+91 98765 43211', 'OPS_ANALYST'),
  ('c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'admin@trustpulse.ai', '$2a$10$78ZkJG3z8B7446eH6zS0G.sOfeRkF5c22K.2g/9Wk1V3q61zQeM6m', 'Vikram Malhotra', '+91 98765 43212', 'ADMIN')
ON CONFLICT (email) DO NOTHING;

-- 2. Insert Synthetic Merchants
INSERT INTO merchants (id, merchant_code, name, category, website, status)
VALUES
  ('m1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'MERCH_HUB_01', 'Electronics Hub Staging', 'ELECTRONICS', 'https://staging.electronicshub.local', 'ACTIVE'),
  ('m2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 'MERCH_TRV_02', 'Luxury Travel Desk', 'TRAVEL', 'https://staging.luxurytravel.local', 'ACTIVE'),
  ('m3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'MERCH_CLD_03', 'Cloud Music Subscriptions', 'DIGITAL_SERVICES', 'https://staging.cloudmusic.local', 'ACTIVE'),
  ('m4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 'MERCH_RET_04', 'QuickMart Groceries', 'RETAIL', 'https://staging.quickmart.local', 'ACTIVE')
ON CONFLICT (merchant_code) DO NOTHING;

-- 3. Insert Synthetic Orders
INSERT INTO orders (id, order_number, user_id, merchant_id, amount, currency, description, status)
VALUES
  ('o1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'ORD_20261128_01', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'm1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 1499.00, 'INR', 'Bluetooth Wireless Earbuds', 'PAID'),
  ('o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 'ORD_20261128_02', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'm2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 7850.00, 'INR', 'International Hotel Booking Charge', 'DISPUTED'),
  ('o3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'ORD_20261128_03', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'm3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 450.00, 'INR', 'Monthly Family HiFi Music Plan', 'PAID'),
  ('o4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 'ORD_20261128_04', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'm4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 3200.00, 'INR', 'Weekly Pantry and Provisions', 'PENDING'),
  ('o5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b', 'ORD_20261128_05', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'm1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 950.00, 'INR', 'Fast Charging Power Bank', 'CANCELLED')
ON CONFLICT (order_number) DO NOTHING;

-- 4. Insert Controlled Payment Transactions (Covering PENDING, SUCCESSFUL, FAILED, UNDER_REVIEW)
INSERT INTO transactions (id, order_id, transaction_reference, gateway_payment_id, amount, currency, payment_method, status, backend_verified, ip_address)
VALUES
  -- SUCCESSFUL (Eligible for STP Auto-Resolution: ₹1,499 <= ₹5,000)
  ('t1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'o1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'TXN_REF_1001', 'PAYTM_GW_9918201', 1499.00, 'INR', 'UPI', 'SUCCESSFUL', TRUE, '103.21.124.5'),
  
  -- UNDER_REVIEW (High Value Dispute: ₹7,850 > ₹5,000 threshold)
  ('t2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 'o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 'TXN_REF_1002', 'PAYTM_GW_9918202', 7850.00, 'INR', 'CREDIT_CARD', 'UNDER_REVIEW', TRUE, '182.74.88.19'),
  
  -- SUCCESSFUL (Small recurring payment)
  ('t3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'o3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', 'TXN_REF_1003', 'PAYTM_GW_9918203', 450.00, 'INR', 'UPI', 'SUCCESSFUL', TRUE, '103.21.124.5'),

  -- PENDING (Awaiting user gateway action / webhook)
  ('t4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 'o4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a', 'TXN_REF_1004', NULL, 3200.00, 'INR', 'UPI', 'PENDING', FALSE, '103.21.124.5'),

  -- FAILED (Declined / Gateway Timeout)
  ('t5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b', 'o5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b', 'TXN_REF_1005', 'PAYTM_GW_FAILED_09', 950.00, 'INR', 'NET_BANKING', 'FAILED', FALSE, '103.21.124.5')
ON CONFLICT (transaction_reference) DO NOTHING;

-- 5. Insert Support Cases (Customer Complaints)
INSERT INTO support_cases (id, case_number, user_id, order_id, transaction_id, reason_code, claimed_amount, currency, description, status)
VALUES
  ('s1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'CASE_20261128_001', 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', 'o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 't2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e', 'UNAUTHORIZED_TRANSACTION', 7850.00, 'INR', 'Card was in my possession, but charge occurred from an international luxury travel site.', 'UNDER_INVESTIGATION')
ON CONFLICT (case_number) DO NOTHING;

-- 6. Insert AI Investigation Result
INSERT INTO investigations (id, support_case_id, agent_name, risk_score, confidence_score, recommendation, findings, model_evaluated, provisional_credit_issued)
VALUES
  ('i1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 's1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'trustpulse-agent', 38.00, 0.8800, 'ESCALATED_HITL', 'Claimed amount (₹7850.00) exceeds automatic threshold (₹5000.00). Escalated to Human-in-the-Loop review for manual adjudication.', 'gpt-4o', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 7. Insert Agent Execution Log
INSERT INTO agent_logs (id, investigation_id, support_case_id, agent_name, action, input_data, output_data, execution_time_ms)
VALUES
  ('l1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'i1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 's1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d', 'trustpulse-agent', 'EVALUATE_ARBITRATION', 
   '{"claimedAmount": 7850.00, "reasonCode": "UNAUTHORIZED_TRANSACTION", "backendVerified": true}',
   '{"decision": "ESCALATED_HITL", "riskScore": 38.0, "confidence": 0.88, "model": "gpt-4o"}',
   145)
ON CONFLICT (id) DO NOTHING;
