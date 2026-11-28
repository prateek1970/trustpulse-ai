# Project Tasks: TRUSTPULSE AI (Solo Builder Roadmap)

**Target**: TALK-N-OPS AI Buildathon  
**Strategy**: Idea 2 (Voice-Enabled Dispute Ops + Nasiko Model Cost Benchmark)  
**Developer**: Solo Builder + Antigravity AI Pair  

---

## 🧭 Master Phased Roadmap

### Phase 1: Git Synchronization & Project Baseline
- [ ] Commit all untracked scaffolding (`docs/`, `backend/`, `frontend/`, `agents/`, `database/`) to `main` and push to GitHub.
- [ ] Verify clean working tree.

### Phase 2: Infrastructure & Database Seeding
- [ ] Boot PostgreSQL database container via Docker: `docker compose up -d postgres`.
- [ ] Initialize schema and run a seed script with realistic Paytm transactions and disputed orders.
- [ ] Verify database connection from Node.js backend.

### Phase 3: Backend & Paytm S2S Verification
- [ ] Install backend dependencies (`npm install` in `backend/`).
- [ ] Validate Paytm Staging initiate endpoint (`/api/v1/payments/paytm/initiate`).
- [ ] Validate server-to-server Order Status verification (`/api/v1/payments/paytm/verify`) with HMAC-SHA256 checksums.
- [ ] Validate ElevenLabs voice session endpoint (`/api/v1/voice/elevenlabs/session`).

### Phase 4: Frontend & Talk-N-Ops Voice Cockpit
- [ ] Install frontend dependencies (`npm install` in `frontend/`).
- [ ] Test Talk-N-Ops voice widget with audio visualizer and ElevenLabs bridge.
- [ ] Test transaction list with "Verify on Paytm Backend" badge.
- [ ] Test dispute filing wizard and live 5-agent investigation pipeline.
- [ ] Test Operations HITL Cockpit with one-click manual approvals/rejections.

### Phase 5: Nasiko Model Cost Benchmark (The Winning Hackathon Deliverable)
- [ ] Create an evaluation dataset of 15 realistic financial dispute cases (`evals/dispute-eval-dataset.json`).
- [ ] Implement the evaluation runner (`evals/run-dispute-eval.ts`) routing prompts through Nasiko's LLM Router (`OPENAI_BASE_URL`).
- [ ] Benchmark Candidate Model A (`gpt-4o`) vs. Candidate Model B (`gpt-4o-mini` or `gemini-1.5-flash`).
- [ ] Measure accuracy (matching ground truth ledger & policy) and authentic router token costs.
- [ ] Generate the official **`EVAL_REPORT.md`** proving:  
  *"Model X achieved Y% resolution accuracy at Z% lower cost than Model W."*

### Phase 6: Submission Polish & Demo Runbook
- [ ] Create `docs/ONE_PAGE_SUBMISSION.md` per hackathon rules.
- [ ] Prepare the 3-minute video recording script (Voice dispute filing $\rightarrow$ Paytm S2S check $\rightarrow$ Multi-agent arbitration $\rightarrow$ Eval cost report).
