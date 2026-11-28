# CLAUDE.md — Instructions for TrustPulse AI

## 🎯 Project Core Rules
1. **Shared Source of Truth**: Follow `AGENTS.md` as the definitive authority on agent roles, schemas, and state transitions.
2. **Never Trust Frontend Payments**: Always verify transactions backend-to-backend via the Paytm Staging Order Status API (`/v3/order/status`).
3. **Official Nasiko APIs Only**: Do not invent Nasiko commands or APIs. Nasiko uses A2A v1.0 JSON-RPC 2.0 (`SendMessage`, `SendStreamingMessage`, `AgentCard.json`, `nasiko deploy`, `nasiko ps`, `nasiko connect`).
4. **No Hardcoded Keys**: All keys (Paytm MID/Key, ElevenLabs, PostgreSQL, JWT) must be stored in `.env`.
5. **Explain Terminal Commands**: Before running any terminal or shell commands, explain what the command does in plain English.
6. **No Bloat**: Do not install unneeded dependencies. Keep the architecture modular and simple.

---

## 🛠️ Common Commands

### Local Development (Beginner-Friendly)
- **Start Database**:
  ```bash
  # Starts the PostgreSQL database container in the background
  docker compose up -d postgres
  ```
- **Backend**:
  ```bash
  # Install backend dependencies
  cd backend && npm install
  # Start the backend server with auto-reload
  npm run dev
  ```
- **Frontend**:
  ```bash
  # Install frontend dependencies
  cd frontend && npm install
  # Start Vite development server
  npm run dev
  ```

---

## 🔒 Security & Code Standards
- Use TypeScript strict mode with `zod` for request validation.
- Mask all sensitive payment details (e.g., show only last 4 digits of cards or account identifiers).
- Log all agent actions to PostgreSQL `audit_logs`.
