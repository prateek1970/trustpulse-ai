-- =========================================================
-- TRUSTPULSE AI DATABASE SCHEMA (POSTGRESQL)
-- =========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users & Accounts
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) DEFAULT 'CARDHOLDER', -- CARDHOLDER, OPS_ANALYST, ADMIN
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    account_number VARCHAR(64) UNIQUE NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    balance NUMERIC(15, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Transactions & Paytm Payments
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID REFERENCES accounts(id) ON DELETE RESTRICT,
    order_id VARCHAR(128) UNIQUE NOT NULL, -- Paytm orderId
    paytm_txn_id VARCHAR(128),              -- Paytm txnId from Gateway
    amount NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    merchant_name VARCHAR(255) NOT NULL,
    payment_mode VARCHAR(50),               -- UPI, CREDIT_CARD, DEBIT_CARD, NET_BANKING
    status VARCHAR(50) DEFAULT 'PENDING',   -- PENDING, TXN_SUCCESS, TXN_FAILURE, DISPUTED, REFUNDED
    backend_verified BOOLEAN DEFAULT FALSE, -- Must be TRUE via backend Order Status API
    ip_address VARCHAR(45),
    device_id VARCHAR(128),
    transacted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Disputes
CREATE TABLE disputes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE RESTRICT,
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    claimed_amount NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    reason_code VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'SUBMITTED', 
    -- SUBMITTED -> INVESTIGATING -> RECONCILING -> PENDING_RESOLUTION -> AUTO_RESOLVED | ESCALATED_HITL -> MANUAL_APPROVED | MANUAL_REJECTED
    risk_score NUMERIC(5, 2),
    confidence_score NUMERIC(5, 4),
    customer_statement TEXT,
    voice_session_id VARCHAR(128),          -- Link to ElevenLabs voice session if filed via voice
    resolution_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Evidence & Attachments
CREATE TABLE dispute_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID REFERENCES disputes(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_url TEXT NOT NULL,
    extracted_text TEXT,
    uploaded_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Nasiko Agent Sessions & A2A Traces
CREATE TABLE agent_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID REFERENCES disputes(id) ON DELETE CASCADE,
    agent_name VARCHAR(100) NOT NULL,
    task_id VARCHAR(128),                   -- Nasiko A2A Task ID
    status VARCHAR(50) DEFAULT 'WORKING',   -- WORKING, INPUT_REQUIRED, COMPLETED, FAILED
    input_payload JSONB,
    output_payload JSONB,
    tokens_used INT DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 6. Immutable Audit Trail
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID REFERENCES disputes(id) ON DELETE CASCADE,
    actor_type VARCHAR(50) NOT NULL,        -- AGENT, USER, SYSTEM, OPERATOR
    actor_id VARCHAR(128) NOT NULL,
    action VARCHAR(100) NOT NULL,
    metadata JSONB,
    previous_state VARCHAR(50),
    new_state VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX idx_transactions_order ON transactions(order_id);
CREATE INDEX idx_disputes_user ON disputes(user_id);
CREATE INDEX idx_disputes_status ON disputes(status);
CREATE INDEX idx_agent_sessions_dispute ON agent_sessions(dispute_id);
CREATE INDEX idx_audit_logs_dispute ON audit_logs(dispute_id);
