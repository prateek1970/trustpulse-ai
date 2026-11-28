# TrustPulse AI: PostgreSQL Database Architecture & Migrations

## 1. Overview
The **TRUSTPULSE AI** database is designed for financial dispute operations, strict data integrity, and forensic auditability. It implements 7 core tables with UUID primary keys, foreign key constraints, controlled status enums, performance indexes for transaction lookups, and immutable agent execution logs.

---

## 2. Main MVP Tables

| Table Name | Purpose | Key Attributes |
|---|---|---|
| **`users`** | Customer & operations user profiles | `id` (UUID PK), `email` (UNIQUE), `password_hash` (`bcryptjs`), `full_name`, `role` (`CARDHOLDER`, `OPS_ANALYST`, `ADMIN`) |
| **`merchants`** | Registered merchant profiles | `id` (UUID PK), `merchant_code` (UNIQUE), `name`, `category`, `website`, `status` (`ACTIVE`, `SUSPENDED`) |
| **`orders`** | Customer commercial orders | `id` (UUID PK), `order_number` (UNIQUE), `user_id` (FK $\rightarrow$ `users`), `merchant_id` (FK $\rightarrow$ `merchants`), `amount`, `status` (`PENDING`, `PAID`, `CANCELLED`, `DISPUTED`) |
| **`transactions`** | Gateway payment records | `id` (UUID PK), `order_id` (FK $\rightarrow$ `orders`), `transaction_reference` (UNIQUE), `gateway_payment_id`, `amount`, `payment_method`, `status` (Controlled Enum), `backend_verified` (BOOLEAN) |
| **`support_cases`** | Customer dispute complaints | `id` (UUID PK), `case_number` (UNIQUE), `user_id` (FK), `order_id` (FK), `transaction_id` (FK), `reason_code`, `claimed_amount`, `status` (`OPEN`, `UNDER_INVESTIGATION`, `RESOLVED`, `CLOSED`) |
| **`investigations`** | AI agent arbitration results | `id` (UUID PK), `support_case_id` (FK $\rightarrow$ `support_cases`), `agent_name`, `risk_score` (0-100), `confidence_score` (0-1), `recommendation` (`AUTO_RESOLVED`, `ESCALATED_HITL`, `REJECTED`), `findings`, `model_evaluated` |
| **`agent_logs`** | Forensic execution audit trail | `id` (UUID PK), `investigation_id` (FK), `support_case_id` (FK), `agent_name`, `action`, `input_data` (JSONB), `output_data` (JSONB), `execution_time_ms`, `created_at` |

---

## 3. Controlled Payment Statuses
Payment states are enforced via database `CHECK` constraints to prevent illegal states:

```sql
CHECK (status IN ('PENDING', 'SUCCESSFUL', 'FAILED', 'UNDER_REVIEW'))
```

- **`PENDING`**: Payment initiated by customer; awaiting gateway webhook or S2S verification (`backend_verified = false`).
- **`SUCCESSFUL`**: Confirmed by backend server-to-server gateway check (`backend_verified = true`).
- **`FAILED`**: Declined by card issuer, bank, or gateway timeout (`backend_verified = false`).
- **`UNDER_REVIEW`**: High-value payment or dispute flagged for human-in-the-loop audit.

---

## 4. Performance Indexes
Fast transaction lookup and dispute resolution are supported through 13 specialized B-tree indexes:

- `idx_transactions_order_id` $\rightarrow$ `transactions(order_id)`
- `idx_transactions_reference` $\rightarrow$ `transactions(transaction_reference)`
- `idx_transactions_status` $\rightarrow$ `transactions(status)`
- `idx_transactions_backend_verified` $\rightarrow$ `transactions(backend_verified)`
- `idx_orders_user_id` $\rightarrow$ `orders(user_id)`
- `idx_orders_merchant_id` $\rightarrow$ `orders(merchant_id)`
- `idx_orders_order_number` $\rightarrow$ `orders(order_number)`
- `idx_support_cases_user_id` $\rightarrow$ `support_cases(user_id)`
- `idx_support_cases_order_id` $\rightarrow$ `support_cases(order_id)`
- `idx_support_cases_transaction_id` $\rightarrow$ `support_cases(transaction_id)`
- `idx_support_cases_status` $\rightarrow$ `support_cases(status)`
- `idx_investigations_case_id` $\rightarrow$ `investigations(support_case_id)`
- `idx_agent_logs_case_id` $\rightarrow$ `agent_logs(support_case_id)`

---

## 5. Running Database Migrations

### Apply Migrations (DDL + Seed Data)
From `trustpulse-ai/backend`:
```bash
npm run db:migrate
```
This executes:
1. `src/database/migrations/001_create_core_tables.sql`: DDL for all 7 tables and 13 indexes.
2. `src/database/migrations/002_seed_demo_data.sql`: Synthetic seed records.

### Apply Seed Data Only
```bash
npm run db:seed
```

---

## 6. Synthetic Seed Data & Privacy
> [!IMPORTANT]
> **Zero Real Payment Information**: All seed data contains purely synthetic records with fictitious merchant names (`Electronics Hub Staging`, `Luxury Travel Desk`), internal staging order references (`ORD_PTM_20261128_01`), and test emails (`*@trustpulse.ai`). No real credit card numbers, CVVs, or live banking credentials are ever stored.

### Default Seed Accounts (Local Development)
- **Cardholder**: `cardholder@trustpulse.ai` / `password123` (Role: `CARDHOLDER`)
- **Ops Analyst**: `ops@trustpulse.ai` / `password123` (Role: `OPS_ANALYST`)
- **Admin**: `admin@trustpulse.ai` / `password123` (Role: `ADMIN`)

---

## 7. Automated Test Suite
To run both database integrity and API tests:
```bash
cd trustpulse-ai/backend
npm test
```
**Test Coverage:**
- All 7 tables and foreign key constraints
- Controlled payment status validations (`PENDING`, `SUCCESSFUL`, `FAILED`, `UNDER_REVIEW`)
- S2S server verification updates
- Data privacy regex checks (zero raw PAN numbers)
- 22 total automated tests passing.
