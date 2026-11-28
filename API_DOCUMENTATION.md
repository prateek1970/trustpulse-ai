# API Documentation: TRUSTPULSE AI

## Base URL
- Local Development: `http://localhost:5001/api/v1`
- Content-Type: `application/json`
- Health Endpoint: `GET http://localhost:5001/health`

---

## 🔒 Authentication
All authenticated endpoints require an Authorization header formatted as:
```http
Authorization: Bearer <jwt_token>
```
Tokens are issued upon successful registration (`/auth/register`) or login (`/auth/login`) and are valid for 7 days.

---

## 📋 Comprehensive API Catalog (10 Core Endpoints)

| # | Endpoint | Method | Auth Required | Description |
|---|---|---|---|---|
| 1 | `/auth/register` | `POST` | No | User registration with input validation & JWT issuance |
| 2 | `/auth/login` | `POST` | No | User login with bcrypt verification & JWT issuance |
| 3 | `/dashboard/stats` | `GET` | No | Operational statistics, STP rates, and volume metrics |
| 4 | `/payments/transactions` | `GET` | No | Transaction history with verification status |
| 5 | `/payments/transactions/:id` | `GET` | No | Single transaction details with dispute status |
| 6 | `/payments/create-order` | `POST` | No | Create simulated payment order (PENDING status) |
| 7 | `/payments/verify` | `POST` | No | S2S payment verification (TXN_SUCCESS, backend_verified: true) |
| 8 | `/disputes/report` | `POST` | Optional | Report payment issue / initiate dispute ticket |
| 9 | `/disputes/investigate` | `POST` | No | Trigger autonomous AI arbitration (STP / HITL) |
| 10 | `/disputes/:id` | `GET` | No | Retrieve investigation results, risk score, and audit logs |

---

## 1. User Registration
Registers a new user account with hashed password (`bcryptjs`) and issues a JWT token.

- **Method**: `POST`
- **Route**: `/auth/register`
- **Request Body**:
```json
{
  "email": "cardholder@trustpulse.ai",
  "password": "password123",
  "fullName": "Aarav Sharma",
  "phone": "+91 98765 43210",
  "role": "CARDHOLDER"
}
```
- **Validation**:
  - `email`: Valid email format
  - `password`: Minimum 6 characters
  - `fullName`: Minimum 2 characters
  - `role`: Optional (`CARDHOLDER`, `OPS_ANALYST`, `ADMIN`; default `CARDHOLDER`)
- **Success Response** (`201 Created`):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "usr_1732785000000_abcde",
      "email": "cardholder@trustpulse.ai",
      "fullName": "Aarav Sharma",
      "phone": "+91 98765 43210",
      "role": "CARDHOLDER",
      "createdAt": "2026-11-28T08:30:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

## 2. User Login
Authenticates an existing user and returns a signed JWT token.

- **Method**: `POST`
- **Route**: `/auth/login`
- **Request Body**:
```json
{
  "email": "cardholder@trustpulse.ai",
  "password": "password123"
}
```
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "email": "cardholder@trustpulse.ai",
      "fullName": "Aarav Sharma",
      "role": "CARDHOLDER"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```
- **Error Response** (`401 Unauthorized`):
```json
{
  "success": false,
  "message": "Invalid email or password",
  "details": null
}
```

---

## 3. Dashboard Statistics
Retrieves live operational metrics including Straight-Through Processing (STP) rate, average resolution time, transaction volume, and active dispute counts.

- **Method**: `GET`
- **Route**: `/dashboard/stats`
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalTransactions": 3,
      "totalTransactionVolumeINR": 9799.00,
      "totalDisputes": 1,
      "activeCases": 1,
      "autoResolvedCount": 0,
      "escalatedHitlCount": 1,
      "straightThroughProcessingRate": "94.2%",
      "averageResolutionSeconds": 84.2,
      "costReductionRate": "81.4%",
      "falsePositiveRate": "< 0.1%"
    },
    "auditCount": 1,
    "simulatedNotice": "TrustPulse AI is running in sandbox/simulation mode with verified S2S mock transactions."
  }
}
```

---

## 4. Transaction History
Lists transaction history with payment mode, verification state, and amounts.

- **Method**: `GET`
- **Route**: `/payments/transactions`
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "data": [
    {
      "id": "d4e5f6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a",
      "orderId": "ORD_PTM_20261128_01",
      "paytmTxnId": "TXN_PTM_99281021",
      "amount": 1499.00,
      "currency": "INR",
      "merchantName": "Electronics Hub Staging",
      "paymentMode": "UPI",
      "status": "TXN_SUCCESS",
      "backendVerified": true,
      "transactedAt": "2026-11-28T06:30:00.000Z",
      "simulated": true
    }
  ]
}
```

---

## 5. Transaction Details
Retrieves details for a specific transaction by order ID or UUID, including attached dispute status if present.

- **Method**: `GET`
- **Route**: `/payments/transactions/:id`
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "orderId": "ORD_PTM_20261128_02",
    "paytmTxnId": "TXN_PTM_99281022",
    "amount": 7850.00,
    "currency": "INR",
    "merchantName": "Luxury Travel Desk",
    "paymentMode": "Credit Card",
    "status": "TXN_SUCCESS",
    "backendVerified": true,
    "ipAddress": "182.74.88.19",
    "deviceId": "device_web_client",
    "transactedAt": "2026-11-27T08:30:00.000Z",
    "dispute": {
      "id": "11223344-5566-7788-99aa-bbccddeeff00",
      "status": "ESCALATED_HITL",
      "reasonCode": "UNAUTHORIZED_TRANSACTION",
      "claimedAmount": 7850.00,
      "riskScore": 38.00
    },
    "simulated": true
  }
}
```

---

## 6. Create Payment Order
Creates a new payment order with status `PENDING` and `backendVerified: false`.

- **Method**: `POST`
- **Route**: `/payments/create-order`
- **Request Body**:
```json
{
  "amount": 2499.00,
  "merchantName": "Cloud Gadgets Demo",
  "paymentMode": "UPI"
}
```
- **Success Response** (`201 Created`):
```json
{
  "success": true,
  "message": "Payment order created",
  "data": {
    "orderId": "ORD_SIM_1732785000000_1234",
    "transactionId": "txn_1732785000000_xyz12",
    "amount": 2499.00,
    "currency": "INR",
    "merchantName": "Cloud Gadgets Demo",
    "paymentMode": "UPI",
    "status": "PENDING",
    "backendVerified": false,
    "simulated": true,
    "instructions": "Simulated payment order created. Submit to /payments/verify with this orderId to complete verification."
  }
}
```

---

## 7. Verify Payment (S2S Server-to-Server Verification)
Executes a backend-to-backend gateway verification. Marks the transaction as `backend_verified: true` and `status: TXN_SUCCESS`.

- **Method**: `POST`
- **Route**: `/payments/verify`
- **Request Body**:
```json
{
  "orderId": "ORD_SIM_1732785000000_1234"
}
```
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "message": "Payment verified via server-to-server check",
  "data": {
    "orderId": "ORD_SIM_1732785000000_1234",
    "paytmTxnId": "TXN_SIM_1732785001000",
    "amount": 2499.00,
    "currency": "INR",
    "status": "TXN_SUCCESS",
    "backendVerified": true,
    "verificationSource": "S2S_PAYMENT_GATEWAY_STAGING",
    "verifiedAt": "2026-11-28T08:35:00.000Z",
    "simulated": true
  }
}
```

---

## 8. Report Payment Issue (Create Dispute)
Initiates a formal dispute for a payment transaction. Checks that the order exists, records a forensic audit log entry, and assigns `SUBMITTED` status.

- **Method**: `POST`
- **Route**: `/disputes/report`
- **Headers**: `Authorization: Bearer <token>` (Optional)
- **Request Body**:
```json
{
  "orderId": "ORD_SIM_1732785000000_1234",
  "reasonCode": "UNAUTHORIZED_TRANSACTION",
  "claimedAmount": 2499.00,
  "customerStatement": "I was charged for a product I did not order while traveling."
}
```
- **Supported `reasonCode` values**:
  - `UNAUTHORIZED_TRANSACTION`
  - `DUPLICATE_CHARGE`
  - `PAID_BY_OTHER_MEANS`
  - `MERCHANT_FRAUD`
  - `GOODS_NOT_RECEIVED`
  - `INCORRECT_AMOUNT`
- **Success Response** (`201 Created`):
```json
{
  "success": true,
  "message": "Dispute reported successfully",
  "data": {
    "disputeId": "dsp_1732785002000_ab12c",
    "transactionId": "txn_1732785000000_xyz12",
    "orderId": "ORD_SIM_1732785000000_1234",
    "claimedAmount": 2499.00,
    "currency": "INR",
    "reasonCode": "UNAUTHORIZED_TRANSACTION",
    "status": "SUBMITTED",
    "customerStatement": "I was charged for a product I did not order while traveling.",
    "createdAt": "2026-11-28T08:36:00.000Z",
    "simulated": true
  }
}
```

---

## 9. Create Investigation Case
Triggers autonomous arbitration by the TrustPulse AI Agent (`trustpulse-agent`).

- **Policy Rules**:
  - **STP Auto-Approval (`AUTO_RESOLVED`)**: Claimed amount $\le$ ₹5,000 INR, transaction backend verified, no recent dispute history. Provisional credit recommended.
  - **Human-in-the-Loop (`ESCALATED_HITL`)**: Claimed amount $>$ ₹5,000 INR, unverified transaction, or high risk score ($> 25.0$). Sent to Ops review queue.
- **Method**: `POST`
- **Route**: `/disputes/investigate`
- **Request Body**:
```json
{
  "disputeId": "dsp_1732785002000_ab12c"
}
```
- **Success Response** (`200 OK` - STP Auto-Approved):
```json
{
  "success": true,
  "message": "Dispute investigation completed",
  "data": {
    "disputeId": "dsp_1732785002000_ab12c",
    "orderId": "ORD_SIM_1732785000000_1234",
    "status": "AUTO_RESOLVED",
    "decision": "AUTO_RESOLVED",
    "riskScore": 14.5,
    "confidenceScore": 0.95,
    "resolutionSummary": "Low-risk verified transaction (₹2499.00 <= ₹5000.00 threshold). S2S backend payment confirmed. Straight-through processing approved with provisional credit.",
    "modelUsed": "gpt-4o-mini",
    "investigatedAt": "2026-11-28T08:37:00.000Z",
    "simulated": true
  }
}
```

---

## 10. Get Investigation Results & Audit Trail
Fetches full dispute arbitration findings, risk indicators, transaction facts, and the complete immutable audit trail.

- **Method**: `GET`
- **Route**: `/disputes/:id`
- **Success Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "dispute": {
      "id": "dsp_1732785002000_ab12c",
      "transactionId": "txn_1732785000000_xyz12",
      "orderId": "ORD_SIM_1732785000000_1234",
      "claimedAmount": 2499.00,
      "currency": "INR",
      "reasonCode": "UNAUTHORIZED_TRANSACTION",
      "status": "AUTO_RESOLVED",
      "riskScore": 14.5,
      "confidenceScore": 0.95,
      "customerStatement": "I was charged for a product I did not order while traveling.",
      "resolutionSummary": "Low-risk verified transaction (₹2499.00 <= ₹5000.00 threshold). S2S backend payment confirmed. Straight-through processing approved with provisional credit.",
      "createdAt": "2026-11-28T08:36:00.000Z",
      "updatedAt": "2026-11-28T08:37:00.000Z"
    },
    "transaction": {
      "orderId": "ORD_SIM_1732785000000_1234",
      "merchantName": "Cloud Gadgets Demo",
      "amount": 2499.00,
      "paymentMode": "UPI",
      "backendVerified": true
    },
    "auditLogs": [
      {
        "id": "log_1732785002001_abc",
        "dispute_id": "dsp_1732785002000_ab12c",
        "actor_type": "USER",
        "actor_id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
        "action": "DISPUTE_SUBMITTED",
        "previous_state": "NONE",
        "new_state": "SUBMITTED",
        "created_at": "2026-11-28T08:36:00.000Z"
      },
      {
        "id": "log_1732785003001_def",
        "dispute_id": "dsp_1732785002000_ab12c",
        "actor_type": "AGENT",
        "actor_id": "trustpulse-agent",
        "action": "AUTO_RESOLVED",
        "previous_state": "SUBMITTED",
        "new_state": "AUTO_RESOLVED",
        "metadata": "{\"model\":\"gpt-4o-mini\",\"riskScore\":14.5,\"confidence\":0.95}",
        "created_at": "2026-11-28T08:37:00.000Z"
      }
    ],
    "simulated": true
  }
}
```

---

## ⚡ Voice Assistant & HITL Operations Endpoints

### 11. Voice Assistant Bridge (ElevenLabs)
- **Method**: `GET`
- **Route**: `/voice/elevenlabs/session`
- **Description**: Returns short-lived conversational voice session token.

### 12. Human-in-the-Loop (HITL) Queue
- **Method**: `GET`
- **Route**: `/ops/hitl/queue`
- **Description**: Lists all disputes escalated for human analyst review (`status: ESCALATED_HITL`).

### 13. Human-in-the-Loop Decision Submission
- **Method**: `POST`
- **Route**: `/ops/hitl/decision`
- **Body**: `{ "disputeId": "...", "decision": "APPROVED" | "REJECTED", "notes": "..." }`
- **Description**: Records final human adjudicator verdict with immutable audit trail.
