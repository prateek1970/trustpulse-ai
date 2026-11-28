# Acceptance Criteria: TRUSTPULSE AI

This document establishes rigorous, testable acceptance criteria for every major feature in TrustPulse AI, organized by implementation tier: **Required (MVP)**, **Optional**, and **Future Improvements**.

---

## 🟢 1. Required Features (MVP Scope — 1-Day Buildathon)

### Feature 1: Payment Verification (Paytm Staging)
- [ ] **AC-REQ-1.1 (Backend-Only Verification)**: The backend endpoint `POST /api/v1/payments/paytm/verify` must invoke Paytm Staging's `/v3/order/status` API directly from Node.js, computing an HMAC-SHA256 signature using `PAYTM_MERCHANT_KEY`.
- [ ] **AC-REQ-1.2 (Zero Frontend Trust Enforcement)**: Any claim or dispute submitted for an order whose database record is not `backend_verified = true` and `status = 'TXN_SUCCESS'` must be rejected with HTTP 400 Bad Request.
- [ ] **AC-REQ-1.3 (Zero Hardcoded Secrets)**: The repository must contain zero occurrences of actual Paytm merchant keys or secret tokens. All secrets must be loaded via `process.env`.

### Feature 2: Talk-N-Ops Conversational Voice (ElevenLabs)
- [ ] **AC-REQ-2.1 (Ephemeral Token Security)**: `GET /api/v1/voice/elevenlabs/session` must return a single-use signed WebSocket URL or safe development mock config without exposing `ELEVENLABS_API_KEY` to the client.
- [ ] **AC-REQ-2.2 (Voice Intake Flow)**: Clicking "Tap to Speak" in `VoiceWidget.tsx` must activate listening, render real-time audio wave feedback, and automatically populate the dispute claim narrative with the transcribed statement.
- [ ] **AC-REQ-2.3 (Graceful Fallback)**: When microphone access is blocked or muted, the user must be able to type their statement in the narrative textarea without UI crashes.

### Feature 3: Multi-Agent Collective (Nasiko A2A v1.0)
- [ ] **AC-REQ-3.1 (A2A Manifests)**: All 5 agents (`customer-agent`, `investigator-agent`, `risk-agent`, `reconciliation-agent`, `resolution-agent`) must have valid `AgentCard.json` files specifying `preferredTransport: "JSONRPC"` and protocol version `"1.0"`.
- [ ] **AC-REQ-3.2 (A2A Message Protocol)**: The backend `NasikoService` must format inter-agent requests matching the standard JSON-RPC 2.0 `SendMessage` method payload.
- [ ] **AC-REQ-3.3 (Straight-Through Processing Threshold)**: A dispute with claimed amount $\le ₹5,000.00$ and fraud risk score $\le 25.0$ must automatically transition to `AUTO_RESOLVED` and issue provisional credit.
- [ ] **AC-REQ-3.4 (Human-in-the-Loop Escalation)**: A dispute with claimed amount $> ₹5,000.00$ or fraud risk score $> 25.0$ must transition to `ESCALATED_HITL`, pausing the agent task state as `TASK_STATE_INPUT_REQUIRED`.
- [ ] **AC-REQ-3.5 (Immutable Audit Trail)**: Every dispute creation, agent finding, and status transition must insert an append-only row into the PostgreSQL `audit_logs` table.

### Feature 4: Operations HITL Cockpit
- [ ] **AC-REQ-4.1 (Review Queue Fetching)**: The Ops Cockpit must display all disputes currently in `ESCALATED_HITL` state with their Order ID, risk score, merchant name, and customer statement.
- [ ] **AC-REQ-4.2 (One-Click Arbitration)**: Clicking "Approve Credit" or "Reject Claim" must invoke `POST /api/v1/ops/hitl/decision`, updating the dispute status to `MANUAL_APPROVED` or `MANUAL_REJECTED` and refreshing the queue.

### Feature 5: Nasiko Model Cost Benchmark (The Winning Hackathon Bar)
- [ ] **AC-REQ-5.1 (Standardized Benchmark Suite)**: The eval runner must load at least 15 standardized financial dispute test cases representing unauthorized charges, travel anomalies, and duplicate debits.
- [ ] **AC-REQ-5.2 (Router Integration)**: Candidate model inference requests must route through Nasiko's LLM Router (`OPENAI_BASE_URL=http://localhost:8080/v1`), capturing authentic router-reported tokens and cost numbers.
- [ ] **AC-REQ-5.3 (Comparative Output — EVAL_REPORT.md)**: The runner must produce an authentic markdown evaluation report comparing Candidate Model A (`gpt-4o`) against Candidate Model B (`gpt-4o-mini`), containing:
  - Total tasks evaluated.
  - Accuracy / resolved rate percentage against ground-truth policy.
  - Average cost per task.
  - One-line conclusion: *"Model X achieved Y% resolution accuracy at Z% lower cost than Model W."*

---

## 🟡 2. Optional Features (Nice-to-Have for Extra Hackathon Points)

- [ ] **AC-OPT-1 (Document Evidence Upload)**: A drag-and-drop file upload zone in `DisputeWizard.tsx` that sends receipts to `POST /api/v1/disputes/:id/evidence` and stores metadata in `dispute_evidence`.
- [ ] **AC-OPT-2 (Live SSE / WebSocket Thought Stream)**: The frontend listens to real-time agent execution events (`AGENT_STEP_COMPLETED`) over WebSocket or Server-Sent Events.
- [ ] **AC-OPT-3 (Interactive Cost Savings Slider)**: A dynamic ROI calculator on the Ops Cockpit letting users drag monthly dispute volume (e.g. 10,000 disputes/mo) and visually view projected annual savings using the cheaper model.
- [ ] **AC-OPT-4 (PDF Resolution Letter Export)**: An endpoint generating a downloadable formal settlement notice with bank header, claim ID, and network arbitration reference.

---

## 🔵 3. Future Improvements (Post-Hackathon Roadmap)

- [ ] **AC-FUT-1 (Card Network API Connectors)**: Live direct API integration with Visa VROL and Mastercard MasterCom production gateways.
- [ ] **AC-FUT-2 (Voice Biometric Fraud Prevention)**: Acoustic voiceprint matching to verify caller identity during dispute intake.
- [ ] **AC-FUT-3 (Native Rust AST Engine Contribution)**: Pull request to `Nasiko-Labs/nasiko` contributing TypeScript / Jest test detection directly in `evals/src/spec.rs`.
