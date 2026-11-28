# System Architecture: TRUSTPULSE AI

> **A Beginner-Friendly, Production-Minded System Architecture**  
> Designed for the TALK-N-OPS AI Buildathon  
> Core Philosophy: **Keep it simple, start with ONE working agent, and never trust client-side payments.**

---

## 1. High-Level System Overview

```mermaid
flowchart TD
    subgraph Frontend["1. React Frontend (Vite + Tailwind CSS)"]
        CustomerView["Customer Portal (Voice + Dispute Form)"]
        OpsView["Merchant / Ops Dashboard (Review & Overrides)"]
        VoiceWidget["ElevenLabs Voice Assistant Widget"]
    end

    subgraph Backend["2. Node.js + Express Backend Gateway"]
        AuthModule["Auth & Input Validation Middleware"]
        PaytmService["Paytm S2S Verification Service"]
        DisputeService["Dispute Lifecycle Service"]
        VoiceService["ElevenLabs Ephemeral Token Bridge"]
        NasikoClient["Nasiko A2A Client"]
    end

    subgraph ExternalGateways["3. External Gateways"]
        PaytmGateway["Paytm Staging Gateway (/v3/order/status)"]
        ElevenLabsAPI["ElevenLabs Conversational Voice API"]
    end

    subgraph Persistence["4. Database Tier (PostgreSQL 16)"]
        PostgresDB[("PostgreSQL: Accounts, Transactions, Disputes, Audit Logs")]
    end

    subgraph NasikoPlatform["5. Nasiko Agent Runtime (A2A v1.0)"]
        NasikoRouter["Nasiko LLM Router (Safe Key Injection & TokenOps)"]
        CoreAgent["TrustPulse Investigation & Resolution Agent (Single Core Agent)"]
    end

    %% Data Flows
    VoiceWidget <-->|Audio WebSockets| ElevenLabsAPI
    CustomerView & OpsView -->|REST API Requests| Backend
    VoiceService <-->|Fetch Short-Lived Token| ElevenLabsAPI

    PaytmService <-->|Server-to-Server Status Verification| PaytmGateway
    Backend --> PostgresDB

    NasikoClient <-->|A2A JSON-RPC 2.0 (SendMessage)| CoreAgent
    CoreAgent -.->|Inference via Router| NasikoRouter
```

---

## 2. In Simple Words: How the System Works

Imagine a customer notices an unauthorized charge on their bank statement:
1. **The Customer Speaks**: The customer opens the React app and taps the microphone: *"I didn't make this ₹1,499 purchase at Electronics Hub."*
2. **Voice Translation**: **ElevenLabs** turns their spoken words into text and speaks back empathetically.
3. **Safe Payment Check**: The **Node.js Backend** never assumes the customer or frontend is telling the truth. It contacts **Paytm Staging** server-to-server to verify that the order actually exists, was settled (`TXN_SUCCESS`), and notes the exact amount.
4. **The AI Agent Investigates**: The backend sends the verified transaction facts to our **Nasiko Agent** (`trustpulse-agent`). The agent compares the location, customer history, and policy rules.
5. **The Outcome**:
   - If low risk and under ₹5,000 $\rightarrow$ The agent automatically issues provisional credit (**Straight-Through Processing**).
   - If high risk or over ₹5,000 $\rightarrow$ The agent pauses and sends the case to the **Merchant / Ops Dashboard** for a human analyst to approve with one click.
6. **Audit Record**: Every single step is written to **PostgreSQL** so there is a 100% legal audit trail.

---

## 3. Database Architecture (Entity-Relationship Diagram)

PostgreSQL stores clean relational records with foreign key constraints to ensure financial integrity.

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : owns
    ACCOUNTS ||--o{ TRANSACTIONS : records
    TRANSACTIONS ||--o| DISPUTES : subject_of
    DISPUTES ||--o{ AUDIT_LOGS : tracked_by
    DISPUTES ||--o{ AGENT_SESSIONS : analyzed_by

    USERS {
        uuid id PK
        string email UK
        string full_name
        string role "CARDHOLDER | OPS_ANALYST | ADMIN"
        timestamp created_at
    }

    ACCOUNTS {
        uuid id PK
        uuid user_id FK
        string account_number UK
        string currency "INR"
        numeric balance
        string status "ACTIVE | SUSPENDED"
    }

    TRANSACTIONS {
        uuid id PK
        uuid account_id FK
        string order_id UK "Paytm Order ID"
        string paytm_txn_id "Paytm Gateway Transaction ID"
        numeric amount
        string currency "INR"
        string merchant_name
        string payment_mode "UPI | CC | DC"
        string status "PENDING | TXN_SUCCESS | TXN_FAILURE"
        boolean backend_verified "Must be TRUE via S2S query"
        timestamp transacted_at
    }

    DISPUTES {
        uuid id PK
        uuid transaction_id FK
        uuid user_id FK
        numeric claimed_amount
        string reason_code
        string status "SUBMITTED | INVESTIGATING | AUTO_RESOLVED | ESCALATED_HITL | MANUAL_APPROVED | MANUAL_REJECTED"
        numeric risk_score "0 to 100"
        numeric confidence_score "0.0 to 1.0"
        text customer_statement
        text resolution_summary
        timestamp created_at
    }

    AGENT_SESSIONS {
        uuid id PK
        uuid dispute_id FK
        string agent_name "trustpulse-agent"
        string task_id "Nasiko A2A Task ID"
        string status "WORKING | INPUT_REQUIRED | COMPLETED"
        jsonb input_payload
        jsonb output_payload
        int tokens_used
        timestamp started_at
        timestamp completed_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid dispute_id FK
        string actor_type "AGENT | OPERATOR | SYSTEM"
        string actor_id
        string action
        string previous_state
        string new_state
        jsonb metadata
        timestamp created_at
    }
```

---

## 4. The Single AI Agent Architecture

Instead of overcomplicating a 1-day hackathon with 5 independent micro-agents, we start with **ONE cohesive, high-performance agent**:

### The **`trustpulse-agent`** (Investigation & Resolution Agent)
- **Framework**: Node.js / TypeScript (or Python) running inside the Nasiko Agent Runtime.
- **Protocol**: Official Linux Foundation **A2A v1.0** over JSON-RPC 2.0.
- **Responsibilities**:
  1. **Intake Processing**: Parses customer voice/text narrative and assigns reason codes (e.g. `UNAUTHORIZED_TRANSACTION`).
  2. **Forensic Check**: Ingests Paytm verified transaction facts (amount, merchant category, timestamp, payment mode).
  3. **Risk Scoring**: Evaluates risk score (0–100) based on dispute amount, customer dispute velocity, and location clues.
  4. **Policy Arbitration**: 
     - **Low Risk ($\le 25$) & Amount $\le ₹5,000$**: Emits `TASK_STATE_COMPLETED` with auto-approval verdict.
     - **High Risk ($> 25$) or Amount $> ₹5,000$**: Emits `TASK_STATE_INPUT_REQUIRED` (Human-in-the-Loop pause) for operator sign-off.

### Agent Communication Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Frontend as React UI
    participant Backend as Express API
    participant Paytm as Paytm Gateway
    participant Nasiko as Nasiko A2A Runtime
    participant Agent as trustpulse-agent
    actor Operator as Ops Analyst

    Customer->>Frontend: Speaks: "Unauthorized debit of ₹1,499"
    Frontend->>Backend: POST /api/v1/disputes { orderId, statement }
    Backend->>Paytm: S2S Query: POST /v3/order/status
    Paytm-->>Backend: Verified: TXN_SUCCESS, ₹1,499.00
    
    Backend->>Nasiko: A2A JSON-RPC SendMessage(orderFacts)
    Nasiko->>Agent: Execute Investigation Task
    Agent->>Agent: Score Risk (18/100) & Check Policy
    
    alt Case 1: Low Risk (<= ₹5,000 and Risk <= 25)
        Agent-->>Nasiko: Status: TASK_STATE_COMPLETED (Auto-Approved)
        Nasiko-->>Backend: Result Artifacts
        Backend-->>Frontend: Display Instant Resolution & Provisional Credit
    else Case 2: High Risk (> ₹5,000 or Risk > 25)
        Agent-->>Nasiko: Status: TASK_STATE_INPUT_REQUIRED (Pause for Human)
        Nasiko-->>Backend: Pause Notification
        Backend-->>Operator: Display in Ops Cockpit Review Queue
        Operator->>Backend: POST /api/v1/ops/hitl/decision (Approve/Reject)
        Backend->>Nasiko: Resume Task with Human Decision
        Backend-->>Customer: Notify Final Manual Decision
    end
```

---

## 5. Safe Payment Verification Workflow (Zero Frontend Trust)

Why is frontend payment verification dangerous?
> In a web browser, anyone can open Developer Tools (F12) and fake a network response claiming `status: "SUCCESS"`. If a backend trusts the frontend, an attacker could trigger free refunds or file false chargebacks on orders they never paid for.

### Our 3-Step Secure Backend Verification Pattern:
1. **Frontend Sends Minimal Data**: The client submits **only** the `orderId`.
2. **Server-to-Server Call**: The Node.js backend communicates directly with `https://securegw-stage.paytm.in/v3/order/status`.
3. **Cryptographic Checksum**: The backend calculates an HMAC-SHA256 signature using `PAYTM_MERCHANT_KEY`. Paytm replies with the ground-truth status (`TXN_SUCCESS`, `TXN_FAILURE`, or `PENDING`).
4. **Database Guard**: The transaction is marked `backend_verified = true` in PostgreSQL. Any dispute request for an unverified transaction is rejected immediately with HTTP 400.

---

## 6. Where Docker Is Needed (Beginner Explanation)

As beginners, you do **not** need to put everything in Docker during active development!

```mermaid
graph LR
    subgraph HostMachine["Your Local Machine (Fast Hot-Reloading)"]
        FrontendDev["React + Vite (Port 3000)<br/>npm run dev"]
        BackendDev["Node.js + Express (Port 5000)<br/>npm run dev"]
    end

    subgraph DockerContainers["Docker Container Engine"]
        PostgresContainer["PostgreSQL 16 (Port 5432)<br/>docker compose up -d postgres"]
        NasikoContainer["Nasiko Server (Port 8080)<br/>(Optional / Standalone)"]
    end

    FrontendDev -->|HTTP / JSON| BackendDev
    BackendDev -->|localhost:5432| PostgresContainer
    BackendDev -->|localhost:8080| NasikoContainer
```

### Why Docker for PostgreSQL?
- **Without Docker**: You would have to install PostgreSQL on macOS, create Postgres users, configure permissions, and manage database services.
- **With Docker**: One single command:
  ```bash
  docker compose up -d postgres
  ```
  Docker downloads the clean `postgres:16-alpine` image, automatically runs our `database/schema.sql` file, and exposes port `5432`. It just works!

---

## 7. Nasiko Deployment Workflow

Deploying your AI agent on Nasiko is straightforward:

1. **The Manifest (`AgentCard.json`)**: Every Nasiko agent has an `AgentCard.json` file in its folder that tells Nasiko its name, skills, input/output formats, and endpoint.
2. **Deploying the Agent**:
   ```bash
   nasiko deploy ./agents/trustpulse-agent
   ```
   *Nasiko packages the agent container, registers it in its internal registry, and starts it.*
3. **Safe Model Routing**:
   The agent does **not** need an OpenAI or Anthropic API key in its code. It simply connects to Nasiko's router:
   ```bash
   OPENAI_BASE_URL=http://localhost:8080/v1
   ```
   Nasiko automatically handles model access, encrypts credentials, and measures token costs!
4. **Testing the Agent**:
   You can chat with your agent directly from the command line:
   ```bash
   nasiko chat --agent trustpulse-agent "Investigate order ORD_PTM_01"
   ```

---

## 8. Secrets & Environment Variables

All secrets stay inside `.env` on your local machine and are **never** committed to Git:

| Variable | Where It Is Used | Purpose |
| :--- | :--- | :--- |
| `PORT` | Backend (`5000`) | Port where Express listens |
| `DATABASE_URL` | Backend | Connection string to PostgreSQL container |
| `JWT_SECRET` | Backend | Key used to sign user auth tokens |
| `PAYTM_MID` | Backend | Paytm Staging Merchant ID |
| `PAYTM_MERCHANT_KEY` | Backend | **Top Secret**: Used to sign S2S verification requests |
| `PAYTM_WEBSITE` | Backend (`WEBSTAGING`) | Paytm environment website identifier |
| `ELEVENLABS_API_KEY` | Backend | **Top Secret**: Generates ephemeral voice tokens |
| `ELEVENLABS_AGENT_ID`| Backend | ID of the ElevenLabs conversational voice agent |
| `NASIKO_SERVER_URL` | Backend (`http://localhost:8080`) | Address of the Nasiko control plane |
| `OPENAI_BASE_URL` | Agents / Backend | Routes LLM queries through Nasiko TokenOps |
| `OPENAI_API_KEY` | Server / Nasiko | Model inference credential |

---

## 9. Deployment Architecture Diagram

```mermaid
flowchart TD
    subgraph DeveloperWorkstation["Developer Mac / Windows Machine"]
        subgraph DevProcesses["Live Development Processes"]
            ViteDev["Vite Dev Server<br/>http://localhost:3000"]
            ExpressDev["Express Server (ts-node-dev)<br/>http://localhost:5000"]
        end

        subgraph DockerServices["Docker Compose Containers"]
            PGContainer["PostgreSQL 16 Container<br/>localhost:5432<br/>Auto-mounts schema.sql"]
            NasikoRuntime["Nasiko Server Container<br/>localhost:8080<br/>LLM Router & A2A Proxy"]
            AgentContainer["trustpulse-agent Container<br/>Managed by Nasiko Engine"]
        end
    end

    subgraph CloudAPIs["External Staging APIs"]
        PaytmCloud["Paytm Staging Servers<br/>https://securegw-stage.paytm.in"]
        ElevenLabsCloud["ElevenLabs Conversational Engine<br/>wss://api.elevenlabs.io"]
    end

    ViteDev <-->|REST & CORS| ExpressDev
    ViteDev <-->|Audio Stream| ElevenLabsCloud
    ExpressDev <-->|Direct TCP Pool| PGContainer
    ExpressDev <-->|A2A JSON-RPC 2.0| NasikoRuntime
    ExpressDev <-->|S2S HTTPS Checksum| PaytmCloud
    NasikoRuntime --> AgentContainer
```
