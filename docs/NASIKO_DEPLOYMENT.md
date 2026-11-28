# Step 15.5: Nasiko Connect & Deployment Runbook

> **Standard**: Linux Foundation A2A v1.0  
> **Target Agent**: `payment-investigator`  
> **Source Directory**: `agents/trustpulse-agent`  
> **Active Nasiko Platform**: `https://free.app.nasiko.com` (Default Cloud Control Plane) or `http://localhost:8080` (Local Self-Hosted)

---

## 1. Authentication & Connecting to the Control Plane

### Cloud Control Plane (`https://free.app.nasiko.com`)
```bash
# 1. Sign in via browser SSO
nasiko auth login

# 2. Verify authenticated profile
nasiko auth whoami
```

### Or: Connecting to Local/Event Control Plane
If using a custom event URL or local self-hosted server:
```bash
nasiko connect https://<event-platform-url>
# or for local:
nasiko connect http://localhost:8080
```

---

## 2. Deploying the Payment Investigator Agent

Navigate to the agent directory:
```bash
cd "/Users/deepprateek/Desktop/NASIKO AI-BUILDER /trustpulse-ai/agents/trustpulse-agent"
```

### Route A: Server-Side Source Upload (Recommended for Beginners)
Uploads the source code; the Nasiko server packages and builds it remotely without local Docker friction:
```bash
nasiko upload . --name payment-investigator --port 8001
```

### Route B: Local Docker Build & Deploy
Builds the container image locally with Docker Desktop and pushes to the active registry:
```bash
nasiko deploy . --name payment-investigator --port 8001 --yes
```

---

## 3. Verifying the Deployed Agent in Dashboard

Check agent status in the CLI:
```bash
nasiko ps
# Expected Output:
# NAME                   VERSION   PORT   STATUS    ENDPOINT
# payment-investigator   1.0.0     8001   running   /a2a/agents/payment-investigator
```

In your browser, visit the active dashboard:
- Cloud Platform: **`https://free.app.nasiko.com/agents`**
- Local Server: **`http://localhost:8080/agents`**

---

## 4. Live A2A Testing with Sample Transaction Facts

### Via Nasiko CLI
```bash
nasiko chat --agent payment-investigator "Investigate order ORD_PTM_20261128_01 amount ₹1499.00"
```

### Via Direct A2A JSON-RPC 2.0 (cURL)
```bash
curl -X POST http://localhost:8001/ \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": "req-tp-101",
    "method": "SendMessage",
    "params": {
      "message": {
        "parts": [{ "text": "Investigate order ORD_PTM_20261128_01 amount ₹1499.00" }]
      }
    }
  }'
```

### Verified Structured Response
```json
{
  "jsonrpc": "2.0",
  "id": "req-tp-101",
  "result": {
    "task": {
      "id": "task_tp_1795856687807",
      "status": {
        "state": "TASK_STATE_COMPLETED",
        "timestamp": "2026-11-28T09:04:47.807Z"
      },
      "artifacts": [
        {
          "name": "payment-investigation",
          "mimeType": "application/json",
          "data": {
            "case_id": "CASE-1001",
            "order_id": "ORD_PTM_20261128_01",
            "issue_type": "UNAUTHORIZED_DEBIT",
            "evidence": [
              "Order ORD_PTM_20261128_01 exists in database",
              "Payment settled successfully via UPI",
              "Server-to-server gateway verification confirmed",
              "Claimed amount (₹1499.00) is within ₹5000.00 auto-approval limit"
            ],
            "explanation": "Claim filed under unauthorized debit policy. Transaction verified and low risk.",
            "recommended_action": "Instant provisional credit auto-approved. Awaiting standard merchant representation window (14 days).",
            "requires_human_review": false,
            "risk_score": 12.5,
            "confidence_score": 0.96,
            "uncertainty_score": 0.04,
            "provisional_credit_eligible": true,
            "model_evaluated": "gpt-4o-mini"
          }
        }
      ]
    }
  }
}
```

---

## 5. Recorded Deployed Identifier & Endpoint

| Property | Value |
|---|---|
| **Agent Name** | `payment-investigator` |
| **Agent Version** | `1.0.0` |
| **Protocol Standard** | Linux Foundation A2A v1.0 |
| **Transport Protocol** | JSON-RPC 2.0 over HTTP |
| **Container Port** | `8001` |
| **Local Ingress Endpoint** | `http://localhost:8001/` |
| **Nasiko Proxied Endpoint** | `/a2a/agents/payment-investigator` |
| **Backend Integration Service** | `backend/src/services/nasiko.service.ts` |
