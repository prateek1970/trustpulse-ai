# AGENTS.md — Canonical Agent Specification: TrustPulse AI

> **Protocol Standard**: Linux Foundation A2A v1.0 (Agent-to-Agent Protocol)  
> **Runtime Environment**: Nasiko OpenRuntime for AI Agents  
> **Wire Format**: JSON-RPC 2.0 over HTTP  
> **Architecture Pattern**: Lean Single Core Agent (`trustpulse-agent`) for high reliability and 1-day buildathon completion.

---

## 1. Core Agent: `trustpulse-agent`

Instead of fragmenting work across multiple fragile micro-agents, TrustPulse AI starts with **ONE robust, fully working autonomous agent** that owns the investigation and resolution lifecycle.

```mermaid
flowchart TD
    CustomerVoice[ElevenLabs Voice Stream] --> BackendAPI[Node.js / Express Backend]
    BackendAPI -->|Verified Paytm Facts| Agent["trustpulse-agent (Nasiko A2A)"]
    
    subgraph AgentPipeline["Unified Agent Pipeline"]
        Agent --> Step1["1. Intake & Reason Code Mapping"]
        Step1 --> Step2["2. Forensic Examination (Paytm Status, Amount, Mode)"]
        Step2 --> Step3["3. Multi-Factor Risk Scoring (0-100)"]
        Step3 --> Step4["4. Policy Arbitration (STP vs HITL)"]
    end

    Step4 -->|Score <= 25 & Amount <= ₹5,000| AutoApproved["AUTO_RESOLVED (Provisional Credit)"]
    Step4 -->|Score > 25 or Amount > ₹5,000| HITLPause["TASK_STATE_INPUT_REQUIRED (Escalate to Human)"]
```

---

## 2. Agent Manifest (`agents/trustpulse-agent/AgentCard.json`)

The agent is formally registered with Nasiko via its `AgentCard.json`:
- **Name**: `trustpulse-agent`
- **Protocol**: Linux Foundation A2A v1.0
- **Preferred Transport**: `JSONRPC`
- **Endpoint**: `http://localhost:8001/`
- **Skills**:
  1. `dispute-investigation`: Analyzes verified Paytm transaction facts and computes risk scores.
  2. `policy-arbitration`: Evaluates claims against banking dispute rules and emits final arbitration or triggers HITL review.

---

## 3. A2A Communication Protocol (JSON-RPC 2.0)

All communication between the Express backend and `trustpulse-agent` follows standard JSON-RPC 2.0:

### 3.1 Request Format (`SendMessage`)
```json
{
  "jsonrpc": "2.0",
  "id": "req-tp-101",
  "method": "SendMessage",
  "params": {
    "message": {
      "messageId": "msg-001",
      "role": "ROLE_USER",
      "parts": [
        {
          "text": "Investigate dispute dsp_441829. Order: ORD_PTM_20261128_01, Amount: ₹1499.00, Verified Paytm Status: TXN_SUCCESS, Customer Statement: 'Unauthorized debit while traveling.'"
        }
      ]
    }
  }
}
```

### 3.2 Response Format (Auto-Approved / STP)
```json
{
  "jsonrpc": "2.0",
  "id": "req-tp-101",
  "result": {
    "task": {
      "id": "task_tp_88192",
      "status": {
        "state": "TASK_STATE_COMPLETED",
        "timestamp": "2026-11-28T13:25:00Z"
      },
      "artifacts": [
        {
          "name": "resolution-dossier",
          "mimeType": "application/json",
          "data": {
            "riskScore": 18.0,
            "decision": "AUTO_APPROVED",
            "creditType": "PROVISIONAL_CREDIT",
            "rationale": "Low risk score (18/100) and verified Paytm settlement within STP threshold limit."
          }
        }
      ]
    }
  }
}
```

### 3.3 Response Format (Human-in-the-Loop Escalation)
```json
{
  "jsonrpc": "2.0",
  "id": "req-tp-102",
  "result": {
    "task": {
      "id": "task_tp_88193",
      "status": {
        "state": "TASK_STATE_INPUT_REQUIRED",
        "timestamp": "2026-11-28T13:26:00Z"
      },
      "artifacts": [
        {
          "name": "escalation-dossier",
          "mimeType": "application/json",
          "data": {
            "riskScore": 38.0,
            "escalationReason": "Claim amount (₹7,850.00) exceeds automatic threshold (₹5,000.00).",
            "recommendedAction": "Require operations analyst sign-off before provisional credit."
          }
        }
      ]
    }
  }
}
```
