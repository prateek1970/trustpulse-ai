# API Documentation: TrustPulse AI

## Base URL
- Local Development: `http://localhost:5000/api/v1`

---

## 🔒 Authentication & Headers
- `Authorization: Bearer <jwt_token>` (for user & ops routes)
- `Content-Type: application/json`

---

## 💳 1. Paytm Payment Gateway (Staging)

### 1.1 Initiate Payment
Initiates a transaction and receives a secure Paytm transaction token.
- **POST** `/payments/paytm/initiate`
- **Request**:
```json
{
  "amount": "1499.00",
  "customerId": "CUST_99182",
  "orderId": "ORD_PTM_20261128_01"
}
```
- **Response** `200 OK`:
```json
{
  "success": true,
  "data": {
    "orderId": "ORD_PTM_20261128_01",
    "txnToken": "f78a1bc92e...",
    "mid": "YOUR_STAGE_MID",
    "amount": "1499.00",
    "callbackUrl": "http://localhost:5000/api/v1/payments/paytm/callback"
  }
}
```

### 1.2 Verify Payment (Backend-Enforced)
> **Rule**: Never trust client-reported success. The backend directly invokes Paytm's Order Status API.
- **POST** `/payments/paytm/verify`
- **Request**:
```json
{
  "orderId": "ORD_PTM_20261128_01"
}
```
- **Response** `200 OK`:
```json
{
  "success": true,
  "verified": true,
  "data": {
    "orderId": "ORD_PTM_20261128_01",
    "txnId": "202611281112128001101683921001",
    "status": "TXN_SUCCESS",
    "amount": "1499.00",
    "currency": "INR",
    "bankTxnId": "771829102",
    "paymentMode": "UPI"
  }
}
```

---

## 🎙️ 2. Talk-N-Ops Voice (ElevenLabs)

### 2.1 Get Ephemeral Voice Session Token
Provides the frontend with a short-lived token to establish a direct WebSocket connection with ElevenLabs Conversational AI without exposing the API key.
- **GET** `/voice/elevenlabs/session`
- **Response** `200 OK`:
```json
{
  "success": true,
  "agentId": "your_elevenlabs_agent_id",
  "signedUrl": "wss://api.elevenlabs.io/v1/convai/conversation?token=..."
}
```

---

## ⚖️ 3. Disputes & Multi-Agent Investigation

### 3.1 Create Dispute (Voice or Text Intake)
- **POST** `/disputes`
- **Request**:
```json
{
  "orderId": "ORD_PTM_20261128_01",
  "reasonCode": "UNAUTHORIZED_TRANSACTION",
  "claimedAmount": 1499.00,
  "cardholderStatement": "Suspicious debit while my card was at home."
}
```
- **Response** `201 Created`:
```json
{
  "success": true,
  "data": {
    "disputeId": "dsp_7829102",
    "status": "INVESTIGATING",
    "createdAt": "2026-11-28T12:30:00Z"
  }
}
```

### 3.2 Get Dispute Details & Multi-Agent Findings
- **GET** `/disputes/:id`
- **Response** `200 OK`:
```json
{
  "success": true,
  "data": {
    "disputeId": "dsp_7829102",
    "status": "PENDING_RESOLUTION",
    "riskScore": 22.0,
    "confidenceScore": 0.94,
    "agentFindings": {
      "customerAgent": "Valid claim statement; user confirmed card remained in possession.",
      "investigatorAgent": "Paytm txn verified. IP geo mismatch detected (842 km away).",
      "riskAgent": "Risk score: 22. Clean historical record. Low friendly fraud probability.",
      "reconciliationAgent": "Paytm settled status confirmed for ₹1,499.00.",
      "resolutionAgent": "Eligible for Straight-Through Processing (STP)."
    }
  }
}
```

---

## 🛡️ 4. Human-In-The-Loop (HITL) Operations

### 4.1 List Escalated Disputes
- **GET** `/ops/hitl/queue`
- Returns claims flagged with `TASK_STATE_INPUT_REQUIRED`.

### 4.2 Submit Operator Decision
- **POST** `/ops/hitl/decision`
- **Request**:
```json
{
  "disputeId": "dsp_7829102",
  "decision": "APPROVED",
  "operatorNotes": "Confirmed phone call verification with customer.",
  "creditType": "PERMANENT_CREDIT"
}
```
- **Response** `200 OK`:
```json
{
  "success": true,
  "newStatus": "MANUAL_APPROVED",
  "resumedTaskId": "task_nasiko_88192"
}
```
