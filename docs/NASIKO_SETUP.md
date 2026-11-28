# Nasiko Architecture, Deployment & Setup Guide (MacBook M2)

> **Document Version**: 1.0.0  
> **Target Audience**: Beginner Developers & Technical Judges  
> **Source Grounding**: [Official Nasiko Docs](https://docs.nasiko.com), [Nasiko GitHub](https://github.com/Nasiko-Labs/nasiko), and `docs/requirements/nasiko-quickstart.md`.

---

## Part 1: Comprehensive Architecture Analysis

### 1. What Nasiko Is
**Nasiko is the OpenRuntime for AI agents.**  
In simple terms, think of Nasiko as an **operating system and smart gateway for AI agents**. In traditional systems, each AI agent or coding assistant has its own API key, billing account, and custom network format. Nasiko unifies all of them:
- **Discovers and monitors** your team's agents.
- **Tracks token usage and spend** in real time via **TokenOps**.
- **Routes LLM requests** through a central cost-attribution router so you can compare whether cheaper models (like GPT-4o-mini) can do the same work as expensive models (like GPT-4o).
- **Protects credentials**: Agents never hold live API keys; the runtime manages authentication securely.

---

### 2. What an A2A Agent Is
**A2A stands for Agent-to-Agent protocol** (Linux Foundation standard v1.0).  
Instead of every company inventing its own private API format to talk to AI agents, A2A defines a standard universal language:
- **Wire Format**: Standard **JSON-RPC 2.0** over HTTP.
- **Task Lifecycle**: An agent receives a task via the `SendMessage` method and transitions through well-defined states:
  - `TASK_STATE_WORKING`: Agent is processing.
  - `TASK_STATE_COMPLETED`: Task successfully finished (e.g., instant Straight-Through Processing refund approved).
  - `TASK_STATE_INPUT_REQUIRED`: Agent pauses execution to ask for human guidance or approval (Human-in-the-Loop).
- **Artifacts**: The agent outputs structured JSON artifacts containing forensic evidence, risk scores, and decisions.

---

### 3. What `AgentCard.json` Does
An **`AgentCard.json`** is the **passport and skill declaration** of your agent. When Nasiko inspects your agent, it reads this card to understand:
- **Identity**: Agent name (`trustpulse-agent`), version (`1.0.0`), and author.
- **Protocol**: Protocol version (`1.0`) and preferred transport (`JSONRPC`).
- **Endpoint**: Local or container network address (`http://localhost:8001/`).
- **Skills Catalog**: The exact domain actions the agent can perform:
  1. `dispute-investigation`: Ingests verified Paytm payment data and computes a multi-factor risk score (0–100).
  2. `policy-arbitration`: Evaluates disputes against banking thresholds (₹5,000 auto-approval rule) and decides STP vs. HITL.
- **Semantic Routing**: Nasiko uses these skills to automatically route user and system inquiries to the correct agent.

---

### 4. How Agent Deployment Works
Nasiko offers two distinct deployment workflows:
1. **Local Build & Deploy (`nasiko deploy .`)**:
   - Nasiko uses local Docker to build your container image from your `Dockerfile`.
   - The image is pushed into Nasiko's internal, S3-backed OCI registry.
   - Nasiko spins up the container attached to the `nasiko` Docker network and sets up internal routing.
2. **Server-Side Source Upload (`nasiko upload <archive>`)**:
   - You package your agent source code (or upload via Web UI) directly to the server.
   - The server builds the container remotely and launches it, removing local build overhead.

---

### 5. How Nasiko Connects Agents
Nasiko enforces **Single Ingress & Zero Direct Public Exposure**:
- Agents run in private container networks and are **never directly accessible from the public internet**.
- When a client or backend sends a request, it enters the **Nasiko Control Plane**:
  1. **Shortlist**: The routing engine searches agent skills using vector embeddings.
  2. **Rerank**: The candidate agents are prioritized.
  3. **A2A Proxy**: Nasiko proxies the JSON-RPC request to the selected agent.
  4. **Flow Guards**: Built-in guards prevent runaway loops, infinite recursions, or budget exhaustion.

---

### 6. How the MCP Gateway Works
**MCP stands for Model Context Protocol**.  
Agents frequently need tools—such as querying a PostgreSQL database, checking a GitHub commit, or verifying payment status.
- **Problem**: If every agent has raw database passwords or API keys, security is easily compromised.
- **Nasiko Solution**: The **MCP Gateway** sits between your agent and the tools.
  - One central gateway holds all secrets (encrypted with AES-256-GCM).
  - The agent is assigned a policy rule: `allow` (automatic execution), `ask` (pauses agent for human operator approval), or `block` (denied).

---

### 7. Which Docker Components We Need
When running the full self-hosted Nasiko server via Docker Compose, the following backing services run together:

| Service | Container Image | Host Port | Purpose |
|---|---|---|---|
| **`postgres`** | `pgvector/pgvector:pg16` | `5432` | Stores agent metadata, user ACLs, encrypted secrets, and vector embeddings |
| **`redis`** | `redis:7-alpine` | `6379` | Fast state cache, task queues, and flow guard rate limits |
| **`rustfs`** | `rustfs/rustfs:latest` | `9000` | Embedded S3-compatible object store for agent images and artifacts |
| **`otel-collector`** | `opentelemetry-collector` | `4317 / 4318` | OpenTelemetry span ingestion for TokenOps cost tracing |
| **`tempo`** | `grafana/tempo:2.6.1` | `3200` | Distributed request tracing backend |
| **`loki`** | `grafana/loki:3.3.2` | `3100` | Centralized container logging |
| **`server`** | `nasiko-server` | `8080` | The core Rust control-plane API and Web Dashboard |

---

### 8. Whether Source Upload is Supported
**Yes, fully supported.**  
The official Nasiko repository documents source upload as a primary route:
```bash
nasiko upload agents/trustpulse-agent.zip
```
You can also upload source archives directly in the Nasiko Web Dashboard (`http://localhost:8080` $\rightarrow$ Agents $\rightarrow$ Deploy $\rightarrow$ Upload Source) or import directly from a GitHub repository.

---

### 9. Whether We Have a Hosted Event Platform
- In the **TALK-N-OPS AI Buildathon**, the organizer (Nasiko Labs) provides the open-source Nasiko platform.
- If your mentors provided a cloud URL in Discord/email (e.g. `https://platform.nasiko.com`), you simply point your CLI and backend to it.
- If no hosted URL was provided, you run the control plane locally on Docker or use our lightweight **Hybrid Local A2A Runner**, which is already operational and passes all integration tests.

---

### 10. How Our Backend Calls the Agent
Our Node.js / Express backend communicates with `trustpulse-agent` using standard **JSON-RPC 2.0**:

```mermaid
sequenceDiagram
    autonumber
    participant Client as Frontend / Voice
    participant Backend as Express Backend (:5001)
    participant Nasiko as Nasiko Runtime (:8080)
    participant Agent as trustpulse-agent (:8001)

    Client->>Backend: POST /api/v1/disputes/investigate (disputeId)
    Backend->>Backend: Fetch verified transaction facts from PostgreSQL
    Backend->>Nasiko: POST /a2a/agents/trustpulse-agent (JSON-RPC 2.0)
    Nasiko->>Agent: Proxied SendMessage RPC
    Agent->>Agent: Evaluate claim against ₹5,000 threshold & risk score
    Agent-->>Nasiko: Return Task Status & arbitration-decision artifact
    Nasiko-->>Backend: A2A JSON-RPC 2.0 Response
    Backend->>Backend: Update PostgreSQL (status: AUTO_RESOLVED / ESCALATED_HITL)
    Backend-->>Client: Return finalized investigation report
```

---

## Part 2: Step-by-Step MacBook M2 Setup Guide

### Hardware & Architecture Context
- **Chip**: Apple Silicon (M2 - `darwin/arm64`).
- **Docker Architecture**: Native `linux/arm64`.
- **Port Conflict Awareness**: macOS **ControlCenter (AirPlay Receiver)** uses port `5000`. Our TrustPulse backend is configured on **port 5001** to completely prevent port conflicts.

---

### Step 1: Ensure Nasiko CLI is in Your PATH
The Nasiko CLI binary is installed at `/Users/deepprateek/.local/bin/nasiko`.  
To ensure your terminal recognizes it globally:
```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```
Verify:
```bash
nasiko --version
# Expected: nasiko 0.3.0
```

---

### Step 2: Verify Docker Desktop Engine
Ensure Docker Desktop for Mac is running:
```bash
docker --version
docker compose version
docker ps
```

---

### Step 3: Deployment Options on M2 Mac

#### Route A: Lightweight Standalone A2A Runner (Zero Overhead)
Ideal for testing the TrustPulse payment agent without running 7 background database/monitoring containers:
```bash
cd "/Users/deepprateek/Desktop/NASIKO AI-BUILDER /trustpulse-ai/agents/trustpulse-agent"
npm start
# Runs trustpulse-agent on http://localhost:8001
```

#### Route B: Full Nasiko Control Plane via Docker Compose
When you want the full Web Dashboard (`http://localhost:8080`) and token cost router:
```bash
cd "/Users/deepprateek/Desktop/NASIKO AI-BUILDER /nasiko"
docker compose up -d
```
1. Open your browser to **`http://localhost:8080`**.
2. Log in with:
   - **Username**: `admin`
   - **Password**: `changeme`
3. Connect your CLI:
```bash
nasiko connect http://localhost:8080
```

#### Route C: Deploying `trustpulse-agent` to Local Nasiko
```bash
cd "/Users/deepprateek/Desktop/NASIKO AI-BUILDER /trustpulse-ai/agents/trustpulse-agent"
nasiko deploy .
```
Verify running agent:
```bash
nasiko ps
nasiko chat --agent trustpulse-agent "Investigate order ORD_PTM_20261128_01"
```

---

### Step 4: Replay Evals Benchmark (Buildathon Core Requirement)
To generate the model comparison benchmark (*"Is a Cheaper Model Good Enough for Your Work?"*):
```bash
# 1. Initialize evals configuration
nasiko eval local init

# 2. Inspect recorded sessions
nasiko eval local tasks

# 3. Replay tasks across candidate models (GPT-4o vs GPT-4o-mini)
nasiko eval local run --model gpt-4o --model gpt-4o-mini

# 4. Generate final cost vs. accuracy evaluation report
nasiko eval local report
```

---

### Summary Checklist for Beginners

- [x] **Docker Installed & Running**: Verified (`v29.9.3`).
- [x] **Nasiko CLI Installed**: Verified (`v0.3.0`).
- [x] **A2A Agent Specification Ready**: `AgentCard.json` defined in `agents/trustpulse-agent/`.
- [x] **Backend Integration Wired**: `backend/src/services/nasiko.service.ts` supports both live A2A and offline fallback.
- [x] **Ports Isolated**: Backend on `5001`, Frontend on `3000`, Agent on `8001`, Nasiko on `8080`.
