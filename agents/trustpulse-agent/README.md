# Payment Investigator Agent — TrustPulse AI

> **Standard**: Linux Foundation A2A v1.0 (Agent-to-Agent Protocol)  
> **Runtime**: Nasiko OpenRuntime for AI Agents  
> **Wire Protocol**: JSON-RPC 2.0 over HTTP  
> **Language**: TypeScript (Node.js 20+)

---

## 1. Overview & Core Responsibility
The **Payment Investigator Agent** is the first autonomous agent of TRUSTPULSE AI.  
Its sole responsibility is to **receive verified transaction facts and investigate reported payment issues**:
- Classifies payment discrepancies into standard issue categories (`PAYMENT_PENDING`, `PAYMENT_FAILED_DEBITED`, `UNAUTHORIZED_DEBIT`, `DUPLICATE_BILLING`, etc.).
- Compiles a transparent **evidence checklist** explaining its findings.
- Recommends the next customer or operations analyst action.
- Calculates **risk score** (0 to 100), **confidence score** (0.0 to 1.0), and **uncertainty score** ($1 - \text{confidence}$).
- Determines whether the claim can be auto-resolved via Straight-Through Processing ($\le ₹5,000$) or requires human review.

---

## 2. Security & Guardrails
- 🔒 **Never Receives Secrets**: The agent **never** receives or handles the Paytm Merchant Key or banking credentials.
- 🚫 **Read-Only Forensics**: The agent **never** directly mutates database records, never alters payment gateway statuses, and never executes financial refunds.
- 🛡️ **Anti-Hallucination**: The agent operates strictly on verified server-to-server transaction facts provided by the TrustPulse backend. It never invents non-existent transactions.

---

## 3. Input & Output Wire Contract

### Input (`PaymentInvestigationInput`)
```json
{
  "case_id": "CASE-1001",
  "order_id": "ORD_PTM_20261128_01",
  "claimed_amount": 1499.00,
  "currency": "INR",
  "customer_statement": "My account was debited but the merchant site shows pending.",
  "reason_code": "UNAUTHORIZED_TRANSACTION",
  "transaction_facts": {
    "exists": true,
    "gateway_payment_id": "TXN_PTM_99281021",
    "settled_amount": 1499.00,
    "payment_method": "UPI",
    "gateway_status": "PENDING",
    "backend_verified": false,
    "transacted_at": "2026-11-28T07:30:00.000Z"
  },
  "customer_metadata": {
    "account_age_days": 365,
    "prior_disputes_count": 0
  }
}
```

### Structured Output (`PaymentInvestigationOutput`)
```json
{
  "case_id": "CASE-1001",
  "order_id": "ORD_PTM_20261128_01",
  "issue_type": "PAYMENT_PENDING",
  "evidence": [
    "Order 'ORD_PTM_20261128_01' exists in database",
    "Final payment confirmation not received from payment gateway",
    "Gateway status is currently 'PENDING'"
  ],
  "explanation": "Payment is currently in-flight or awaiting final settlement confirmation from the issuing bank.",
  "recommended_action": "Check final gateway status via backend verification before filing a formal dispute.",
  "requires_human_review": true,
  "risk_score": 30.0,
  "confidence_score": 0.92,
  "uncertainty_score": 0.08,
  "provisional_credit_eligible": false,
  "model_evaluated": "gpt-4o-mini",
  "investigated_at": "2026-11-28T09:15:00.000Z",
  "simulated": true
}
```

---

## 4. A2A Protocol Wire Specification

### Discovery (`GET /AgentCard.json`)
Returns the agent manifest declaring skills:
```bash
curl http://localhost:8001/AgentCard.json
```

### Execution (`POST /` with `SendMessage`)
```bash
curl -X POST http://localhost:8001/ \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": "req-101",
    "method": "SendMessage",
    "params": {
      "message": {
        "parts": [{ "text": "Investigate claim for order ORD_PTM_20261128_01 amount ₹1499.00" }]
      }
    }
  }'
```

---

## 5. Running the Agent & Automated Tests

```bash
# 1. Run unit and integration tests (Jest)
npm test

# 2. Build TypeScript
npm run build

# 3. Start the standalone server (Port 8001)
npm start
```
