# TALK-N-OPS AI-BUILDATHON — Requirements & Rules

**Event Date**: November 28, 2026  
**Organizer**: Nasiko Labs  
**Platform**: Open-Source Nasiko Runtime (Apache-2.0)  
**Team Size**: 1 to 4 People (TrustPulse AI Team: 2 Members)  
**Prize Pool**: ₹30,000 + Swag  

---

## 🎯 The Core Problem Statement: "Is a Cheaper Model Good Enough for Your Work?"

Teams spend real money on AI agents, and most of it goes to the biggest model available because nobody can prove a cheaper one would do. Public leaderboards measure external benchmarks, not a team's actual proprietary codebase or real-world tasks.

Teams need concrete answers: *"On our actual work, model X solves 64% of what our current model solves, at 71% lower cost."*

Nasiko solves this through **Replay Evals**:
1. **Harvest**: Sessions are linked to commits (split into the fix and the tests it added).
2. **Rewrite & Screen**: A model rewrites requests as clear issue descriptions.
3. **Gate**: Tests run against old and fixed code to filter flaky tests.
4. **Replay**: Candidate models attempt every task in an isolated sandbox routed via Nasiko's LLM Router.
5. **Grade**: Evaluated in fresh containers with no network; verified only if all hidden tests pass with real router cost attribution.

---

## 🧭 Three Challenge Directions

| Direction | Focus | Description & Scope |
| :--- | :--- | :--- |
| **1. More Languages** | Python, TypeScript/JavaScript, Go | Detect build/test commands (pytest, vitest, jest, npm) and separate test files from fixes. |
| **2. More Session Sources** | Codex, OpenCode, Claude Code | Build eval tasks from Codex or OpenCode sessions, widening agent evaluation compatibility. |
| **3. Better Pipeline & Reports** | Linkage, Screening, Cost Analysis | Improve commit linking, screen tasks accurately, group failures, and generate actionable cost/savings reports. |

---

## ⚖️ Judging Criteria

| Criterion | Weight | What Judges Look For |
| :--- | :---: | :--- |
| **Impact** | **25%** | How much the solution expands eval adoption (new languages, session sources) or improves pipeline reliability. |
| **Trustworthy Results** | **25%** | Uncheatable grading, flaky test handling, honest error bars, zero leaked test answers. |
| **Real Numbers** | **20%** | End-to-end execution on real data; conclusions directly backed by router cost data. |
| **Engineering Quality** | **20%** | Clean code (`docs/CLEAN_CODE_GUIDE.md`), automated tests, robust architecture. |
| **Demo Video** | **10%** | Concise ($\le 3$ minute) demo showing input sessions to final report. |

---

## 📜 Official Hackathon Rules

1. **All model calls must pass through the Nasiko LLM Router**: Every reported cost must be the router's authentic measurement, never an estimate.
2. **Never commit API keys or private session data**: Use `.env`, environment variables, and Nasiko's encrypted secrets engine.
3. **Do not leak hidden tests**: Prevent agent leakage during grading.
4. **All submissions stay the team's property**: Contributions to the Nasiko core repository fall under the Apache-2.0 license.
5. **Submission Deliverables**:
   - Repository or Pull Request (against `Nasiko-Labs/nasiko` or standalone repository connected to Nasiko server).
   - Generated Evaluation Report (resolved rate, cost per task, model comparison conclusion).
   - Demo video ($\le 3$ minutes).
   - One-page summary covering direction, changes, grading trustworthiness, and limitations.

---

## 🔗 Official Resource Links
- **Google Doc (Problem Statement)**: [TALK-N-OPS Buildathon Google Doc](https://docs.google.com/document/d/1XNV9gO-G5BVvJYc_6sjOdTTaund7zl_7hSfB22cQl4U/edit?tab=t.0)
- **Notion Quickstart Guide**: [Nasiko Quickstart Guide on Notion](https://gelatinous-ringer-b89.notion.site/Nasiko-Quickstart-Guide-91491ccef93f4ff9b85ab07aa8ad6256)
- **Official Documentation**: [https://docs.nasiko.com](https://docs.nasiko.com)
