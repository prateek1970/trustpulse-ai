# TRUSTPULSE AI - PROMPT LIBRARY

This library defines the operating modes and guardrails for collaborating on TrustPulse AI during the TALK-N-OPS AI Buildathon.

---

## 📋 Prompt Modes & Guardrails

### 1. Repository Audit
- **Directives**: Inspect the repository and report its current state.
- **Guardrail**: Read-only. **Do not edit any files.**

### 2. Planning
- **Directives**: Read the project specifications and propose a plan for one requested development phase.
- **Guardrail**: **Do not implement yet.** Await explicit approval.

### 3. Implementation
- **Directives**: Implement only the approved task.
- **Guardrail**: Preserve existing code and run validation tests.

### 4. Debugging
- **Directives**: Investigate reported errors, isolate the root cause, and apply targeted fixes.
- **Guardrail**: Verify the fix with a reproducible test.

### 5. Code Review
- **Directives**: Review changes for security (zero hardcoded secrets, payment verification), reliability, maintainability, and test coverage.
- **Guardrail**: **Do not modify files unless requested.**

### 6. Handoff
- **Directives**: Summarise files changed, commands run, test results, and next remaining tasks.
