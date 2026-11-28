# Architectural Decision Records (ADRs): TRUSTPULSE AI

This document logs all foundational technical and strategic decisions for TrustPulse AI during the TALK-N-OPS AI Buildathon.

---

## ADR 1: Dual Strategy — Autonomous Dispute Ops + Nasiko Model Cost Benchmark
- **Context**: The official TALK-N-OPS hackathon challenge is titled *"Is a Cheaper Model Good Enough for Your Work?"*, requiring real numbers from Nasiko's LLM router comparing candidate models. A pure dispute web application without model cost evals risks disqualification on the core rubric.
- **Decision**: Adopt a dual-purpose architecture:
  1. Build TrustPulse AI as an autonomous, voice-enabled dispute resolution platform with Paytm Staging.
  2. Implement an automated evaluation runner (`evals/run-dispute-eval.ts`) that runs 15 realistic dispute arbitration cases through Nasiko's LLM Router, benchmarking GPT-4o vs. GPT-4o-mini on accuracy, latency, and authentic router cost attribution.
- **Consequences**: Satisfies both the real-world operational user experience and the official hackathon scoring criteria (25% Impact, 20% Real Numbers, 25% Trustworthy Results).

---

## ADR 2: Strict Server-to-Server Payment Verification (Zero Frontend Trust)
- **Context**: In financial applications, client browsers can easily mock or tamper with payment gateway responses (e.g., spoofing `status: "TXN_SUCCESS"` in local JavaScript).
- **Decision**: Enforce mandatory backend verification. The frontend submits only the `orderId`. The Node.js Express backend directly queries the Paytm Staging Order Status API (`https://securegw-stage.paytm.in/v3/order/status`) with HMAC-SHA256 signature calculation using the server-side `PAYTM_MERCHANT_KEY`. Transactions cannot enter dispute arbitration unless verified as `TXN_SUCCESS` by Paytm.
- **Consequences**: Guaranteed financial data integrity. Prevents fraudulent disputes on non-existent or failed payments.

---

## ADR 3: Official Linux Foundation A2A v1.0 JSON-RPC 2.0 Protocol
- **Context**: Nasiko is built on the Linux Foundation A2A (Agent-to-Agent v1.0) standard. Inventing proprietary agent communication protocols causes runtime incompatibility and violates project rules.
- **Decision**: All 5 agents (`customer-agent`, `investigator-agent`, `risk-agent`, `reconciliation-agent`, `resolution-agent`) expose standard `AgentCard.json` manifests and interact using standard JSON-RPC 2.0 methods (`SendMessage`, `SendStreamingMessage`) and task states (`TASK_STATE_WORKING`, `TASK_STATE_INPUT_REQUIRED`, `TASK_STATE_COMPLETED`).
- **Consequences**: Standardized inter-agent contracts, clean tool isolation, and direct compatibility with Nasiko's orchestration engine and TokenOps.

---

## ADR 4: Ephemeral Token Bridge for ElevenLabs Voice AI
- **Context**: Directly embedding `ELEVENLABS_API_KEY` in frontend React code leaks credentials to the public internet, violating security rules.
- **Decision**: The Express backend exposes `GET /api/v1/voice/elevenlabs/session`, which requests a single-use signed WebSocket URL from ElevenLabs and returns it to the client. The frontend uses this ephemeral session to stream conversational audio without ever seeing the master API key.
- **Consequences**: Safe browser-based voice streaming with zero secret leakage.

---

## ADR 5: PostgreSQL Single Source of Truth with Immutable Audit Trail
- **Context**: Dispute state machines, ledger entries, agent session traces, and regulatory compliance require strict ACID guarantees and auditability.
- **Decision**: Use PostgreSQL 16 with UUID primary keys. Store dispute states, Paytm transaction metadata, agent JSON-RPC payloads in `agent_sessions`, and append-only cryptographic records in `audit_logs`.
- **Consequences**: Full transparency for Human-in-the-Loop analysts and complete regulatory auditability.

---

## ADR 6: Unified Solo Builder Execution Flow
- **Context**: The project is implemented by a solo builder using Antigravity AI. Complex multi-branch rebasing across simultaneous branches adds friction.
- **Decision**: Maintain a clean, sequential, phased execution model on `main` with atomic git commits after each verified phase.
- **Consequences**: Faster development velocity, zero merge conflicts, and continuous build validation.

---

## ADR 7: Feature Tiers — MVP Focus vs. Post-Hackathon Scope
- **Context**: 1-day hackathons often fail due to feature creep (attempting full OCR, live WebRTC audio, and core Rust engine modifications simultaneously).
- **Decision**: Formally categorize all features into **Required MVP**, **Optional**, and **Future Improvements**. Focus 100% of the buildathon window on the 5 required features and the model cost benchmark deliverable.
- **Consequences**: Ensures a working, verified, high-impact submission with zero uncompleted dangling branches.
