# Project Specification: TRUSTPULSE AI
**Hackathon Target**: TALK-N-OPS AI Buildathon  
**Team Size**: 2 Members  
**Core Domain**: Autonomous Voice-Enabled Financial Dispute Operations & Fraud Investigation

---

## 1. Executive Summary
**TrustPulse AI** is an intelligent, voice-first operational platform ("Talk-N-Ops") built for financial institutions, fintechs, and cardholders. It automates end-to-end payment dispute intake, fraud investigation, payment gateway verification, and ledger reconciliation using a collective of autonomous agents coordinated through the **Nasiko** A2A runtime. 

Integrating **ElevenLabs** for conversational voice interaction and **Paytm Payment Gateway (Staging)** for real-world transaction simulation and backend verification, TrustPulse AI empowers users to speak naturally to file or investigate disputes, while operations teams oversee multi-agent investigations with full auditability and Human-in-the-Loop (HITL) control.

---

## 2. Core Problem & Buildathon Value Proposition
- **High Dispute Latency**: Standard banking dispute resolution takes 14 to 45 days. TrustPulse AI brings low-risk resolution down to under 3 minutes.
- **Talk-N-Ops Experience**: Customers and busy operations managers can talk directly via ElevenLabs conversational audio to report unauthorized charges, examine evidence, or approve high-value settlements hands-free.
- **Payment Verification Integrity**: Eliminates client-side spoofing by enforcing mandatory server-to-server transaction status queries against Paytm staging APIs.
- **Governed Multi-Agent Operations**: Utilizes Nasiko for transparent LLM routing, flow control, token attribution, and A2A inter-agent collaboration.

---

## 3. Technology Stack & Tooling

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite, TypeScript, Tailwind CSS | High-performance dashboard, voice visualizer, dispute cockpit |
| **Voice / Talk-N-Ops** | ElevenLabs Conversational AI & WebSockets | Real-time speech-to-speech / text-to-speech interaction |
| **Backend API** | Node.js + Express, TypeScript | Gateway, business logic, Paytm backend verification, JWT auth |
| **Database** | PostgreSQL | Relational store for accounts, disputes, ledger, audit logs |
| **Agent Runtime** | Nasiko (OpenRuntime for AI Agents) | A2A JSON-RPC 2.0 communication, LLM Router, MCP Gateway, HITL |
| **Payment Gateway** | Paytm Staging APIs | Transaction initiation, payment simulation, server-side status verification |
| **Containerization** | Docker & Docker Compose | Repeatable, beginner-friendly local development environment |

---

## 4. Key Functional Modules

### 4.1 Talk-N-Ops Voice Assistant (ElevenLabs)
- Conversational voice interface for cardholders to report disputes ("I saw an unknown charge of ₹1,499 from an electronics merchant").
- Voice briefing for operations staff ("Hey TrustPulse, give me the morning summary of escalated chargebacks").

### 4.2 Multi-Agent Dispute Investigation (Nasiko)
- **Customer Agent**: Voice/text intent parsing, cardholder interview, evidence intake.
- **Investigator Agent**: Gathers transaction metadata, IP telemetry, device signatures, and merchant records.
- **Risk Agent**: Anomaly scoring, velocity checks, and friendly fraud probability computation.
- **Reconciliation Agent**: Reconciles Paytm transaction records with the internal core ledger.
- **Resolution Agent**: Synthesizes agent dossiers, verifies policy limits, grants provisional credits or triggers HITL review.

### 4.3 Secure Payment Verification (Paytm Staging)
- **Initiate Transaction**: Backend generates secure transaction token via Paytm Staging (`/theia/api/v1/initiateTransaction`).
- **Zero Frontend Trust**: Frontend success callbacks are treated only as UI hints. The backend independently queries Paytm's Order Status API (`/v3/order/status`) with checksum validation before any claim or dispute status transition.

### 4.4 Operations HITL Cockpit
- Unified operational review queue for claims flagged as high-risk or exceeding threshold limits (e.g. > ₹10,000).
- One-click approvals, manual overrides, and real-time agent thought streaming.

---

## 5. Team Responsibilities (2-Member Allocation)

- **Member 1 (Frontend & Voice Operations)**:
  - React + Vite + Tailwind setup, component library, and responsive layout.
  - ElevenLabs voice agent integration (mic audio capture, audio streaming, visualizer).
  - Dispute filing wizard and Ops review queue UI.
  - Client-side state management and WebSocket event listener.

- **Member 2 (Backend, Database, Paytm & Nasiko Agents)**:
  - Node.js + Express architecture, PostgreSQL schema migrations, connection pooling.
  - Paytm payment initiation, callback receiver, and backend transaction status verifier.
  - Nasiko agent scaffolding, Agent Cards (`AgentCard.json`), A2A communication, and prompt engineering.
  - Docker Compose configuration and environment variable management.

---

## 6. Non-Functional Requirements & Hackathon Constraints
- **Security**: Zero hardcoded credentials; all secrets stored in `.env` and injected securely.
- **Reliability**: Graceful fallback to text if microphone permissions or voice services are interrupted.
- **Simplicity**: Clean, decoupled, modular architecture without unneeded third-party libraries.
- **Explainability**: 100% of agent steps and tool calls recorded in PostgreSQL `audit_logs`.
