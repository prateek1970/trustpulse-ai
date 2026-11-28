import express, { Request, Response } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { PaymentInvestigator } from './src/investigator';
import { PaymentInvestigationInput } from './src/types';

const app = express();
const PORT = process.env.PORT || 8001;

app.use(cors());
app.use(express.json());

// Load AgentCard
const agentCardPath = path.resolve(__dirname, 'AgentCard.json');
let agentCard = {};
if (fs.existsSync(agentCardPath)) {
  agentCard = JSON.parse(fs.readFileSync(agentCardPath, 'utf-8'));
}

// 1. Agent Discovery Endpoint (A2A Protocol)
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json(agentCard);
});

app.get('/AgentCard.json', (_req: Request, res: Response) => {
  res.status(200).json(agentCard);
});

// 2. A2A JSON-RPC 2.0 Execution Endpoint
app.post('/', (req: Request, res: Response) => {
  const { jsonrpc, id, method, params } = req.body;

  if (jsonrpc !== '2.0' || !id || method !== 'SendMessage') {
    return res.status(400).json({
      jsonrpc: '2.0',
      id: id || null,
      error: {
        code: -32600,
        message: 'Invalid A2A Request: expected method "SendMessage" with jsonrpc: "2.0"'
      }
    });
  }

  const messageText = params?.message?.parts?.[0]?.text || '';
  const messageData = params?.message?.data || {};

  // Extract / Construct structured investigation input
  const amountMatch = messageText.match(/₹?([0-9,]+(\.[0-9]{2})?)/);
  const claimedAmount = messageData.claimed_amount || (amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 1499.00);
  const orderId = messageData.order_id || (messageText.match(/ORD_[A-Za-z0-9_]+/)?.[0] || 'ORD_PTM_20261128_01');
  const caseId = messageData.case_id || `CASE-${Date.now().toString().slice(-4)}`;

  const isPending = messageText.toLowerCase().includes('pending') || messageData.transaction_facts?.gateway_status === 'PENDING';
  const isFailed = messageText.toLowerCase().includes('failed') || messageData.transaction_facts?.gateway_status === 'FAILED';
  const gatewayStatus = isPending ? 'PENDING' : (isFailed ? 'FAILED' : (messageData.transaction_facts?.gateway_status || 'SUCCESSFUL'));

  const backendVerified = messageData.transaction_facts?.backend_verified !== undefined
    ? messageData.transaction_facts.backend_verified
    : (!isPending && !isFailed);

  const input: PaymentInvestigationInput = {
    case_id: caseId,
    order_id: orderId,
    claimed_amount: claimedAmount,
    currency: 'INR',
    customer_statement: messageText || messageData.customer_statement || 'Payment discrepancy reported',
    reason_code: messageData.reason_code || (messageText.toLowerCase().includes('unauthorized') ? 'UNAUTHORIZED_TRANSACTION' : 'GENERAL_DISPUTE'),
    transaction_facts: {
      exists: messageData.transaction_facts?.exists !== false && !messageText.includes('non-existent'),
      gateway_payment_id: messageData.transaction_facts?.gateway_payment_id || `TXN_PTM_${Date.now().toString().slice(-6)}`,
      settled_amount: messageData.transaction_facts?.settled_amount || claimedAmount,
      payment_method: messageData.transaction_facts?.payment_method || 'UPI',
      gateway_status: gatewayStatus,
      backend_verified: backendVerified,
      transacted_at: messageData.transaction_facts?.transacted_at || new Date().toISOString()
    },
    customer_metadata: messageData.customer_metadata || {
      account_age_days: 365,
      prior_disputes_count: 0
    }
  };

  // Run forensic analysis
  const investigationResult = PaymentInvestigator.investigate(input);

  const state = investigationResult.requires_human_review ? 'TASK_STATE_INPUT_REQUIRED' : 'TASK_STATE_COMPLETED';
  const taskId = `task_tp_${Date.now()}`;

  return res.status(200).json({
    jsonrpc: '2.0',
    id,
    result: {
      task: {
        id: taskId,
        status: {
          state,
          timestamp: new Date().toISOString()
        },
        artifacts: [
          {
            name: 'payment-investigation',
            mimeType: 'application/json',
            data: investigationResult
          }
        ]
      }
    }
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🤖 Payment Investigator Agent running on port ${PORT}`);
    console.log(`📜 Linux Foundation A2A Standard: v1.0`);
    console.log(`🎯 Registered Agent: trustpulse-agent`);
    console.log(`=========================================`);
  });
}

export default app;
