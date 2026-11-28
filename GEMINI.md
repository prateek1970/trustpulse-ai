# GEMINI.md — Canonical Directives & Operating Rules for TrustPulse AI

## 📜 Canonical Project Rules
1. **Canonical Authority**: `AGENTS.md` contains the canonical project rules. Read `AGENTS.md` before coding.
2. **Context Files**:
   - `PROJECT_SPEC.md`
   - `ARCHITECTURE.md`
   - `TASKS.md`
   - `API_DOCUMENTATION.md`

---

## 🛡️ Non-Negotiable Operational Rules

1. **Follow the Approved Architecture**: Stick strictly to the approved design (React + Vite + Tailwind, Node.js + Express, PostgreSQL, Nasiko A2A, ElevenLabs, Paytm Staging).
2. **Do Not Invent Nasiko APIs**: Use only official Nasiko documentation and Linux Foundation A2A v1.0 JSON-RPC 2.0 specifications (`SendMessage`, `SendStreamingMessage`, `AgentCard.json`).
3. **Do Not Expose Payment Credentials**: Never log or send raw `PAYTM_MERCHANT_KEY` or `ELEVENLABS_API_KEY` to clients. Verify payments strictly on the backend.
4. **Do Not Introduce Unnecessary Dependencies**: Keep the application lightweight, modular, and maintainable.
5. **Preserve Existing Functionality**: Do not break or discard working modules when implementing new features.
6. **Use TypeScript Where Appropriate**: Enforce strict types across frontend and backend services.
7. **Run Relevant Tests After Changes**: Verify every change with automated or reproducible checks.
8. **Update Documentation When Necessary**: Maintain parity across specification documents and code.

---

## ⛔ Workflow Boundary
- **Only work on the specific task assigned.**
- **Never start the next development phase automatically.**
- Wait for explicit user instruction or approval before moving to subsequent phases.
