# System Architecture: TRUSTPULSE AI

## 1. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Frontend Layer (React + Vite + Tailwind)"]
        UI[Cardholder & Ops Dashboard]
        VoiceWidget["Talk-N-Ops Voice Widget (ElevenLabs SDK)"]
    end

    subgraph Backend["API & Orchestration Gateway (Node.js + Express)"]
        Auth[Auth & Request Middleware]
        DisputeRouter[Dispute Controller]
        PaytmService[Paytm Payment & Verification Service]
        VoiceProxy[ElevenLabs Voice Bridge / Session Token]
        NasikoClient[Nasiko A2A Client & Event Bus]
    end

    subgraph DataTier["Data Persistence"]
        PG[(PostgreSQL Database)]
    end

    subgraph External["External Services"]
        PaytmGW["Paytm Payment Gateway (Staging APIs)"]
        ElevenLabsAPI["ElevenLabs Voice API"]
    end

    subgraph NasikoRuntime["Nasiko Agentic Runtime (A2A JSON-RPC 2.0)"]
        NasikoServer[Nasiko Server / Ingress]
        LLMRouter[Nasiko LLM Router]
        CustomerAgent["Customer Agent (Intake)"]
        InvestigatorAgent["Investigator Agent (Telemetry)"]
        RiskAgent["Risk Agent (Fraud Scoring)"]
        ReconAgent["Reconciliation Agent (Ledger)"]
        ResolutionAgent["Resolution Agent (Decisioning & HITL)"]
    end

    %% Interactions
    VoiceWidget <-->|Audio WebSockets| ElevenLabsAPI
    UI -->|REST / WebSockets| Backend
    Backend --> PG
    PaytmService <-->|Server-to-Server Verify| PaytmGW
    VoiceProxy <-->|Signed URL / Auth| ElevenLabsAPI

    NasikoClient <-->|A2A JSON-RPC 2.0| NasikoServer
    NasikoServer --> CustomerAgent
    NasikoServer --> InvestigatorAgent
    NasikoServer --> RiskAgent
    NasikoServer --> ReconAgent
    NasikoServer --> ResolutionAgent

    CustomerAgent -.-> LLMRouter
    InvestigatorAgent -.-> LLMRouter
    RiskAgent -.-> LLMRouter
    ReconAgent -.-> LLMRouter
    ResolutionAgent -.-> LLMRouter
```

---

## 2. Core Architectural Principles

### 2.1 Backend-Enforced Payment Trust (Paytm Staging)
- **Rule**: Never trust client-side responses.
- When a transaction or payment is made in the application, the client only passes the `orderId`.
- The Node.js backend connects directly to the Paytm Staging API (`https://securegw-stage.paytm.in/v3/order/status`), generates the signature using the merchant key, and validates the official transaction status (`TXN_SUCCESS`, `TXN_FAILURE`, `PENDING`).
- Only verified transactions are permitted to enter the dispute or refund lifecycle.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React Client
    participant Backend as Node.js / Express
    participant Paytm as Paytm Staging Gateway
    participant DB as PostgreSQL

    User->>Frontend: Pay / Transact via Paytm
    Frontend->>Paytm: Complete Checkout in Paytm Portal
    Paytm-->>Frontend: Return transaction payload
    Frontend->>Backend: POST /api/v1/payments/verify { orderId }
    Note over Backend: Ignore any frontend status claims!
    Backend->>Paytm: POST /v3/order/status { orderId, checksum }
    Paytm-->>Backend: Official status: TXN_SUCCESS, amount, txnId
    Backend->>DB: Record verified transaction in DB
    Backend-->>Frontend: Return confirmed payment state
```

### 2.2 Talk-N-Ops Voice Pipeline (ElevenLabs)
- The frontend captures user audio via Web Audio API / MediaRecorder.
- Audio is streamed to ElevenLabs conversational WebSocket session with ephemeral signed credentials provided by the Express backend.
- Transcribed voice commands are received as structured events, allowing hands-free dispute filing and operations status requests.
- Synthesized conversational responses are streamed back to the user with ultra-low latency.

### 2.3 Nasiko A2A Multi-Agent Collective
- Built on the official Linux Foundation **A2A (Agent-to-Agent v1.0)** protocol using JSON-RPC 2.0 transport.
- Agents run as isolated services exposing `AgentCard.json` manifests.
- Agents interact via standard methods: `SendMessage` and `SendStreamingMessage`.
- Sensitive model API keys are managed by Nasiko's **LLM Router**; agents never receive raw vendor keys.
- **Human-in-the-Loop (HITL)**: When a dispute risk score exceeds thresholds or involves high amounts, the `Resolution Agent` flags the task state as `TASK_STATE_INPUT_REQUIRED`, pausing execution until an operator confirms or overrides via the Express API.

---

## 3. Beginner-Friendly Docker Architecture

For developers new to Docker, Docker Compose acts as a single command conductor that boots up all services in isolated, networked containers:

| Container Service | Base Image | Role | Port Mapping |
| :--- | :--- | :--- | :--- |
| **`postgres`** | `postgres:16-alpine` | Stores relational dispute, account, and audit data | `5432:5432` |
| **`backend`** | `node:20-alpine` | Express REST API, Paytm verifier, voice bridge | `5000:5000` |
| **`frontend`** | `node:20-alpine` | React + Vite UI dev server | `3000:3000` |

> In local development, team members can either run services inside Docker with `docker compose up -d` or run PostgreSQL via Docker and execute Node.js/Vite locally for fast hot-reloading.
