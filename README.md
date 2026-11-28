# TrustPulse AI

> **Autonomous Multi-Agent Financial Dispute Resolution & Transaction Intelligence Platform**

TrustPulse AI is an enterprise-grade, multi-agent AI system designed to automate financial transaction disputes, investigate suspected fraud, perform automated ledger reconciliation, and deliver transparent, auditable dispute resolutions.

---

## 🌟 Core Highlights

- **Multi-Agent Orchestration**: Specialized autonomous agents working collaboratively across customer intake, evidence collection, risk scoring, financial reconciliation, and final resolution.
- **Explainable & Auditable**: Every agent decision and tool invocation is recorded with cryptographically traceable reasoning chains.
- **Enterprise Integrations**: Pluggable connectors for banking cores, payment gateways (Stripe, Adyen, PayPal), ledger databases, and CRM platforms.
- **Human-in-the-Loop (HITL)**: Configurable risk thresholds allowing straight-through-processing (STP) for low-risk claims while routing edge cases to human investigators.

---

## 🏗️ Architecture Overview

```mermaid
flowchart TD
    User([Customer / Bank Ops]) --> Frontend[TrustPulse Frontend (React/TS)]
    Frontend --> Backend[API Gateway / Backend (Node.js/Express)]
    Backend --> DB[(PostgreSQL)]
    Backend --> Cache[(Redis Event Bus)]
    
    Cache --> Orchestrator[Agent Orchestration Layer]
    Orchestrator --> CustomerAgent[Customer Agent]
    Orchestrator --> InvestigatorAgent[Investigator Agent]
    Orchestrator --> RiskAgent[Risk & Fraud Agent]
    Orchestrator --> ReconAgent[Reconciliation Agent]
    Orchestrator --> ResolutionAgent[Resolution Agent]
    
    InvestigatorAgent --> ExtAPIs[Banking Core / Payment Gateways / Bureau]
    ReconAgent --> Ledger[(General Ledger)]
```

---

## 📂 Project Structure

```
trustpulse-ai/
├── AGENTS.md               # Detailed multi-agent specifications and protocols
├── CLAUDE.md               # Claude Code development guidelines & shortcuts
├── GEMINI.md               # Gemini development guide & prompt directives
├── README.md               # Project overview and quick start guide
├── PROJECT_SPEC.md         # Comprehensive product requirements & functional spec
├── ARCHITECTURE.md         # Technical architecture and data flow diagrams
├── TASKS.md                # Development roadmap and task breakdown
├── API_DOCUMENTATION.md    # REST & WebSocket API specification
├── frontend/               # React + TypeScript frontend dashboard
├── backend/                # Express + TypeScript backend API
├── agents/                 # Specialized autonomous agent services
├── database/               # PostgreSQL schemas and migrations
├── tests/                  # Integration and end-to-end tests
├── docs/                   # Extended documentation and runbooks
├── .env.example            # Environment variable template
├── .gitignore              # Git ignore rules
└── docker-compose.yml      # Local multi-service development setup
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 20.x
- Docker & Docker Compose
- Python >= 3.11 (for specialized agent runtimes)

### 1. Clone & Configure
```bash
cp .env.example .env
# Edit .env with your LLM API keys and secrets
```

### 2. Start Services via Docker
```bash
docker-compose up -d
```

### 3. Run Locally for Development

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## 🛡️ License
Proprietary & Confidential - All Rights Reserved.
