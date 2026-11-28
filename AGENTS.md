# AGENTS.md — Shared Source of Truth: TrustPulse AI

> **Protocol Standard**: Linux Foundation A2A v1.0 (Agent-to-Agent Protocol)  
> **Runtime Environment**: Nasiko OpenRuntime for AI Agents  
> **Wire Format**: JSON-RPC 2.0 over HTTP with SSE for Streaming  

---

## 1. Multi-Agent Roster & Boundaries

TrustPulse AI deploys five autonomous agents. Each agent has an explicit domain boundary, a defined `AgentCard.json`, strict input/output schemas, and zero hardcoded secrets.

```mermaid
flowchart LR
    CustomerAgent["1. Customer Agent<br/>(Voice & Text Intake)"] -->|Dispute Intent & Narrative| InvestigatorAgent["2. Investigator Agent<br/>(Forensics & Gateway)"]
    InvestigatorAgent -->|Transaction Dossier| RiskAgent["3. Risk Agent<br/>(Fraud Scoring)"]
    InvestigatorAgent -->|Payment Proof & Auth| ReconAgent["4. Reconciliation Agent<br/>(Ledger & Paytm Status)"]
    RiskAgent -->|Fraud Score & Anomaly Flags| ResolutionAgent["5. Resolution Agent<br/>(Arbitration & HITL)"]
    ReconAgent -->|Settlement Match Status| ResolutionAgent
```

---

## 2. Detailed Agent Specifications

### 2.1 Customer Agent (`agents/customer-agent`)
- **Role**: Conversational dispute intake, sentiment analysis, voice transcript normalization.
- **Voice Bridge**: Coupled with ElevenLabs speech-to-text transcripts streamed via WebSocket.
- **Responsibilities**:
  1. Elicit dispute reason code, transaction timestamp, claimed amount, and merchant name.
  2. Ask targeted clarification questions without promising refund credit.
  3. Emit normalized claim ticket.
- **A2A Method**: `SendMessage` / `SendStreamingMessage`
- **Output Schema**:
```json
{
  "claimantId": "usr_991823",
  "orderId": "ORD_PAYTM_77182",
  "claimedAmount": 1499.00,
  "currency": "INR",
  "reasonCategory": "UNAUTHORIZED_TRANSACTION",
  "cardholderStatement": "I did not authorize this charge while traveling.",
  "urgency": "NORMAL"
}
```

### 2.2 Investigator Agent (`agents/investigator-agent`)
- **Role**: Objective digital forensics and transaction metadata retrieval.
- **Responsibilities**:
  1. Pulls transaction telemetry from PostgreSQL and Paytm backend order records.
  2. Analyzes IP address vs. account home location.
  3. Verifies 3D-Secure (OTP / biometric) authentication indicators.
- **Output Schema**:
```json
{
  "orderId": "ORD_PAYTM_77182",
  "gatewayTxnId": "TXN_PTM_992819",
  "authMethod": "3DS_OTP_SUCCESS",
  "deviceMismatch": true,
  "ipGeoDistanceKm": 842.5,
  "merchantCategory": "Electronics & Gadgets",
  "priorDisputesWithMerchant": 0
}
```

### 2.3 Risk Agent (`agents/risk-agent`)
- **Role**: Fraud risk assessment and friendly-fraud probability calculation.
- **Responsibilities**:
  1. Calculates `fraudRiskScore` (0–100, where higher is riskier).
  2. Calculates `friendlyFraudProbability` (likelihood of first-party misuse or family member charge).
  3. Flags suspicious velocity patterns.
- **Output Schema**:
```json
{
  "fraudRiskScore": 22.0,
  "friendlyFraudProbability": 15.0,
  "riskTier": "LOW",
  "riskFactors": [
    "Location discrepancy detected",
    "Customer has 3-year spotless account history"
  ]
}
```

### 2.4 Reconciliation Agent (`agents/reconciliation-agent`)
- **Role**: Financial ledger auditing and payment gateway settlement verification.
- **Responsibilities**:
  1. Connects to backend Paytm Order Status verification endpoint.
  2. Verifies whether Paytm transaction is `TXN_SUCCESS`, `REFUNDED`, or `PENDING`.
  3. Validates internal double-entry debit/credit ledger postings in PostgreSQL.
- **Output Schema**:
```json
{
  "orderId": "ORD_PAYTM_77182",
  "paytmStatus": "TXN_SUCCESS",
  "paytmAmount": 1499.00,
  "ledgerBalanced": true,
  "settlementDiscrepancy": 0.00,
  "reconciliationVerdict": "SETTLED_MATCH"
}
```

### 2.5 Resolution Agent (`agents/resolution-agent`)
- **Role**: Final decision arbitration, policy compliance, and HITL escalation.
- **Responsibilities**:
  1. Evaluates composite findings against dispute policy thresholds:
     - If `fraudRiskScore` <= 25 and `claimedAmount` <= ₹5,000: Auto-Approve provisional credit (Straight-Through Processing).
     - If `fraudRiskScore` > 25 or `claimedAmount` > ₹5,000: Flag for Human-in-the-Loop (`TASK_STATE_INPUT_REQUIRED`).
  2. Composes formal dispute resolution notices.
  3. Emits final state change for the database and customer notification.
- **Output Schema**:
```json
{
  "disputeId": "dsp_441829",
  "decision": "AUTO_APPROVED",
  "creditType": "PROVISIONAL_CREDIT",
  "hitlRequired": false,
  "rationale": "Low risk score (22/100) and settled ledger match within STP limits.",
  "customerNotice": "Your dispute has been approved for provisional credit of ₹1,499.00 while the merchant review window closes."
}
```

---

## 3. Nasiko A2A Communication Protocol

All inter-agent calls obey the JSON-RPC 2.0 contract standard:

```json
{
  "jsonrpc": "2.0",
  "id": "req-tp-101",
  "method": "SendMessage",
  "params": {
    "message": {
      "messageId": "msg-001",
      "role": "ROLE_USER",
      "parts": [
        { "text": "Investigate dispute dsp_441829 for order ORD_PAYTM_77182" }
      ]
    }
  }
}
```

### Task State Machine in Nasiko
- `TASK_STATE_WORKING`: Agent is analyzing data or calling tools.
- `TASK_STATE_INPUT_REQUIRED`: Agent triggers Human-In-The-Loop; pauses execution until human approves in dashboard.
- `TASK_STATE_COMPLETED`: Task successfully executed; final artifacts produced.
- `TASK_STATE_FAILED`: Task failed due to network error or unrecoverable exception.
