# Product Specification: TRUSTPULSE AI

**Product Name**: TrustPulse AI  
**Tagline**: *Voice-Driven Autonomous Dispute Operations & Intelligent Model Cost Optimization*  
**Hackathon Target**: TALK-N-OPS AI Buildathon (Nasiko Labs)  
**Developer Track**: Solo Builder + Google Antigravity AI Pair  

---

## 1. Executive Summary & Vision
TrustPulse AI is an enterprise-grade, voice-first operational platform designed to automate financial payment dispute intake, digital forensics, fraud anomaly detection, payment gateway verification, and ledger reconciliation. Built on top of the open-source **Nasiko** runtime (Apache-2.0), TrustPulse AI leverages autonomous multi-agent orchestration, **ElevenLabs** conversational voice intelligence, and **Paytm Staging** payment verification to reduce dispute turnaround from 45 days to under 3 minutes.

To directly solve the official buildathon challenge (*"Is a Cheaper Model Good Enough for Your Work?"*), TrustPulse AI incorporates an automated **Nasiko Model Cost Benchmark Engine**. This engine benchmarks cheaper candidate models (e.g., GPT-4o-mini / Gemini 1.5 Flash) against frontier models (GPT-4o) on real financial dispute tasks, producing verifiable router cost figures and accuracy ratings.

---

## 2. Problem Statement

### 2.1 The Operational Problem (Fintech & Banking)
- **High Resolution Latency**: Standard card and UPI transaction dispute arbitration takes 14 to 45 business days.
- **Operational Cost**: Investigating disputes manually costs financial institutions $25 to $50 per claim in human analyst time.
- **Friendly Fraud Leakage**: Up to 40% of chargebacks represent first-party misuse, forgotten recurring subscriptions, or merchant misunderstandings.
- **Client-Side Spoofing**: Attackers exploit client-side callbacks to claim unauthorized debits or simulate false payment statuses.

### 2.2 The FinOps / Model Problem (The Buildathon Core)
- **Model Overspending**: Teams deploy premium models (GPT-4o / Claude 3.5 Sonnet) across all dispute tasks without empirical evidence that cheaper models would suffice.
- **Lack of Task-Specific Evals**: Public benchmarks do not measure internal ledger mathematics or domain-specific dispute policy arbitration.

---

## 3. Target Customers & Personas

1. **Cardholder / End-User**:
   - Needs an effortless, voice-enabled way to report suspicious transactions and get immediate status without waiting on hold for bank customer support.
2. **Operations & Risk Analyst (Fintech / Bank Ops)**:
   - Needs a unified Human-in-the-Loop (HITL) review queue with transparent agent reasoning, fraud risk indicators, and one-click arbitration overrides.
3. **FinOps & Engineering Lead**:
   - Needs empirical proof of LLM performance and token costs across candidate models to optimize operational margins without sacrificing decision accuracy.

---

## 4. Existing Problem vs. TrustPulse AI Solution

| Dimension | Legacy Dispute Process | TrustPulse AI Solution |
| :--- | :--- | :--- |
| **Intake Channel** | Complex multi-page web forms or call center wait queues | Hands-free conversational voice assistant ("Talk-N-Ops") via ElevenLabs |
| **Payment Verification** | Manual query to merchant processor | Automated backend server-to-server query to Paytm Staging API (`/v3/order/status`) |
| **Investigation** | Manual gathering of auth logs, IP locations, and receipts | Autonomous Investigator Agent compiles digital forensics instantly |
| **Risk Scoring** | Static rules and slow batch scoring | Dynamic multi-factor fraud & friendly-fraud scoring (Risk Agent) |
| **Reconciliation** | Manual ledger audit and clearinghouse matching | Automated double-entry ledger matching (Reconciliation Agent) |
| **Turnaround Time** | 14 to 45 days | Sub-3 minutes for low-risk Straight-Through Processing (STP) |
| **Model Cost Oversight**| Blind spending on frontier LLMs | Automated comparative benchmark report via Nasiko's LLM Router |

---

## 5. Main Product Features

### 5.1 Talk-N-Ops Voice Assistant (ElevenLabs)
- Conversational audio stream with live audio wave visualization.
- Hands-free claim filing (extracts order ID, claimed amount, merchant name, and narrative).
- Ephemeral session token architecture preventing frontend API key leakage.

### 5.2 Server-to-Server Payment Verification (Paytm Staging)
- **Zero Frontend Trust**: Frontend success messages are treated strictly as UI hints.
- Server-to-server query to Paytm's `/v3/order/status` API with HMAC-SHA256 checksums.
- Automatic verification flags in PostgreSQL (`backend_verified = true`).

### 5.3 Autonomous 5-Agent Collective (Nasiko A2A v1.0)
- **Customer Agent**: Voice/text intent parsing and dispute ticket normalization.
- **Investigator Agent**: Paytm telemetry, 3DS authentication logs, and IP geolocation forensics.
- **Risk Agent**: Multi-factor fraud scoring (0–100) and friendly-fraud probability calculation.
- **Reconciliation Agent**: Verifies settled funds vs. double-entry internal ledger balances.
- **Resolution Agent**: Policy arbitrator enforcing Straight-Through Processing (STP) thresholds or triggering HITL pauses.

### 5.4 Operations HITL Cockpit
- Real-time review queue for claims flagged with `status = 'ESCALATED_HITL'`.
- Visual breakdown of agent reasoning, risk factors, and payment authenticity.
- One-click manual approval (`MANUAL_APPROVED`) or rejection (`MANUAL_REJECTED`).

### 5.5 Nasiko Model Cost Benchmark Engine
- Evaluates a standardized test suite of 15 disputed transactions.
- Routes inference through Nasiko's LLM Router (`http://localhost:8080/v1`).
- Generates `EVAL_REPORT.md` comparing accuracy and authentic router cost figures between Candidate Models (e.g., GPT-4o vs. GPT-4o-mini).

### 5.6 Cryptographic Immutable Audit Trail
- Every state transition, agent reasoning payload, and human decision is logged to the PostgreSQL `audit_logs` table with actor identification and timestamps.

---

## 6. Unique Selling Proposition (USP)
> **TrustPulse AI is the only platform that merges hands-free conversational voice dispute operations ("Talk-N-Ops") with zero-frontend-trust payment verification and empirical model cost benchmarking powered by Nasiko.**

---

## 7. AI Functionality & Multi-Agent Architecture

```mermaid
flowchart TD
    Voice[ElevenLabs Voice Stream] --> CA[Customer Agent]
    Text[Cardholder Text Input] --> CA
    
    CA -->|Structured Claim Ticket| IA[Investigator Agent]
    IA -->|Paytm Forensics & Device Telemetry| RA[Risk Agent]
    IA -->|Payment Status & Settlement Proof| RC[Reconciliation Agent]
    
    RA -->|Fraud Risk Score 0-100| RS[Resolution Agent]
    RC -->|Ledger Settlement Verdict| RS
    
    subgraph DecisionMatrix["Policy Engine (STP vs HITL)"]
        RS -->|Score <= 25 & Amount <= ₹5000| STP["Straight-Through Auto-Approval"]
        RS -->|Score > 25 or Amount > ₹5000| HITL["TASK_STATE_INPUT_REQUIRED (Escalate)"]
    end
```

---

## 8. User Journeys

### Journey A: Cardholder Instant Voice Auto-Resolution (Low-Risk STP)
1. **Intake**: Cardholder opens TrustPulse AI and taps the microphone: *"I was debited ₹1,499 at Electronics Hub yesterday, but my card was in my wallet at home."*
2. **Verification**: Backend checks Paytm Staging Order Status API for `ORD_PTM_20261128_01` and confirms genuine payment settled.
3. **Investigation**: Investigator Agent notes IP geolocation mismatch; Risk Agent calculates low fraud risk (18/100); Reconciliation Agent confirms matching ledger debit.
4. **Resolution**: Resolution Agent confirms claim is within STP limits ($\le ₹5,000$ and risk $\le 25$). Status updates to `AUTO_RESOLVED` and provisional credit is issued within 90 seconds.

### Journey B: High-Value or High-Risk Escalation to Ops Analyst (HITL)
1. **Intake**: Cardholder files dispute for a ₹7,850.00 luxury travel booking.
2. **Triage**: Risk Agent calculates risk score of 38/100; amount exceeds automatic ₹5,000 threshold.
3. **Escalation**: Resolution Agent sets status to `ESCALATED_HITL` (`TASK_STATE_INPUT_REQUIRED`).
4. **Analyst Review**: Operations analyst opens the Ops Cockpit, reviews the agent dossier, contacts merchant, and clicks **Approve Credit**.
5. **Finalization**: Dispute transitions to `MANUAL_APPROVED` with analyst notes logged to the audit trail.

### Journey C: FinOps / Lead Architect Running the Model Eval Benchmark
1. **Execution**: Developer runs `npm run eval:models` to trigger the Nasiko Model Cost Benchmark.
2. **Replay**: 15 standardized financial dispute cases are sent through Nasiko's LLM Router for both Candidate Model A (`gpt-4o`) and Candidate Model B (`gpt-4o-mini`).
3. **Reporting**: Nasiko captures authentic router billing and accuracy against ground-truth policy. The system generates `EVAL_REPORT.md` answering: *"GPT-4o-mini achieved 93.3% accuracy at an 81.4% cost reduction."*

---

## 9. Payment Workflow (Paytm Staging)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React Client
    participant Backend as Express Backend Gateway
    participant Paytm as Paytm Staging Gateway (/v3/order/status)
    participant DB as PostgreSQL 16

    User->>Frontend: Selects Transaction to Dispute
    Frontend->>Backend: POST /api/v1/payments/paytm/verify { orderId }
    Note over Backend: Ignore frontend claims! Verify S2S
    Backend->>Backend: Generate HMAC-SHA256 signature with PAYTM_MERCHANT_KEY
    Backend->>Paytm: POST /v3/order/status { mid, orderId, signature }
    Paytm-->>Backend: Status: TXN_SUCCESS, txnId, amount, paymentMode
    Backend->>DB: UPDATE transactions SET backend_verified = true, status = 'TXN_SUCCESS'
    Backend-->>Frontend: Return verified transaction details
    Frontend->>Backend: POST /api/v1/disputes { orderId, reasonCode, amount, statement }
    Backend->>DB: INSERT INTO disputes (status: 'SUBMITTED')
    Backend-->>Frontend: Dispute created, multi-agent pipeline triggered
```

---

## 10. Security & Compliance Requirements

1. **Zero Frontend Payment Trust**: No frontend callback, URL redirect parameter, or client JSON payload is trusted for payment confirmation.
2. **Credential Isolation**: 
   - `PAYTM_MERCHANT_KEY`, `ELEVENLABS_API_KEY`, and `JWT_SECRET` are strictly backend-only.
   - Frontend voice connection uses single-use ephemeral signed URLs.
3. **Data Protection & PII Redaction**:
   - Cardholder Primary Account Numbers (PAN) must be masked (e.g. `**** **** **** 4819`).
4. **Audit Trail Immutability**:
   - `audit_logs` table has append-only constraints; no update or delete operations permitted.

---

## 11. Technical Architecture & Constraints

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide React icons. Running on port 3000.
- **Backend**: Node.js, Express, TypeScript, `pg` (connection pool), `cors`, `dotenv`. Running on port 5000.
- **Database**: PostgreSQL 16 Alpine container via Docker. Port 5432.
- **Agent Protocol**: Linux Foundation A2A v1.0 JSON-RPC 2.0 (`SendMessage`, `SendStreamingMessage`).
- **LLM Routing & FinOps**: Nasiko LLM Router (`OPENAI_BASE_URL=http://localhost:8080/v1`).
- **External Gateways**: Paytm Staging API, ElevenLabs Conversational WebSockets.

---

## 12. Feature Categorization

### 12.1 Required Features (MVP Scope — 1-Day Buildathon)
- [x] **REQ-1**: React + Tailwind Cardholder & Ops dual-tab dashboard.
- [x] **REQ-2**: Talk-N-Ops voice assistant with real-time visualizer and ElevenLabs ephemeral session bridge.
- [x] **REQ-3**: Server-to-server Paytm Staging payment initiation & Order Status verification with HMAC-SHA256.
- [x] **REQ-4**: PostgreSQL schema (`users`, `accounts`, `transactions`, `disputes`, `agent_sessions`, `audit_logs`).
- [x] **REQ-5**: 5-Agent A2A manifests (`AgentCard.json`) and orchestration pipeline.
- [x] **REQ-6**: Straight-Through Processing (STP) logic ($\le ₹5,000$, risk $\le 25$).
- [x] **REQ-7**: Operations review queue with one-click manual approvals/rejections.
- [x] **REQ-8**: Nasiko Model Cost Benchmark runner evaluating candidate models via the router.
- [x] **REQ-9**: Generated `EVAL_REPORT.md` with authentic accuracy and cost figures.

### 12.2 Optional Features (Nice-to-Have for Extra Hackathon Points)
- [ ] **OPT-1**: Drag-and-drop receipt / evidence file upload dropzone (`dispute_evidence`).
- [ ] **OPT-2**: WebSocket live agent thought streaming to the frontend.
- [ ] **OPT-3**: Interactive cost-savings slider comparing model operational costs on the UI.
- [ ] **OPT-4**: Automated PDF export of formal dispute resolution letters.

### 12.3 Future Improvements (Post-Hackathon Roadmap)
- [ ] **FUT-1**: Multi-currency cross-border dispute reconciliation (Visa VROL & Mastercard MasterCom integration).
- [ ] **FUT-2**: On-device voice biometric authentication for disputed claims.
- [ ] **FUT-3**: Native Rust AST test parser integrated directly into Nasiko's core `evals/src/spec.rs`.

---

## 13. Expected Final Demonstration (3-Minute Video Script)

| Timestamp | Screen Action | Narration & Focus |
| :--- | :--- | :--- |
| **0:00 - 0:30** | Cardholder Dashboard & Voice Widget | *"Welcome to TrustPulse AI — voice-driven dispute operations built on Nasiko. Watch a cardholder report an unauthorized charge hands-free using our ElevenLabs Talk-N-Ops assistant."* |
| **0:30 - 1:00** | Paytm Verification & Live Dispute Filing | *"Notice our Zero Frontend Trust rule: the Express backend verifies the transaction server-to-server with Paytm Staging before the dispute can be raised."* |
| **1:00 - 1:45** | 5-Agent Pipeline & STP Auto-Approval | *"Watch our 5 Nasiko A2A agents execute: Customer, Investigator, Risk, Reconciliation, and Resolution. Because risk is 18/100 and amount is under ₹5,000, it is auto-approved in under 90 seconds."* |
| **1:45 - 2:15** | Ops Cockpit & High-Value HITL Escalation | *"Now let's file a ₹7,850 luxury charge. The system detects high value and triggers Human-in-the-Loop (`TASK_STATE_INPUT_REQUIRED`). The analyst approves with one click."* |
| **2:15 - 3:00** | Nasiko Model Cost Benchmark & EVAL_REPORT.md | *"Finally, our hackathon core: Is a cheaper model good enough? We ran 15 dispute cases through Nasiko's LLM Router. The verdict: GPT-4o-mini achieved 93.3% accuracy at an 81.4% cost savings!"* |
