const API_BASE = 'http://localhost:5001/api/v1';

export interface DisputePayload {
  orderId: string;
  reasonCode: string;
  claimedAmount: number;
  customerStatement: string;
  voiceSessionId?: string;
}

export const api = {
  // Paytm Payments
  getTransactions: async () => {
    const res = await fetch(`${API_BASE}/payments/transactions`);
    return res.json();
  },

  createOrder: async (amount: number, merchantName?: string, paymentMode?: string) => {
    const res = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, merchantName, paymentMode })
    });
    return res.json();
  },

  initiatePayment: async (orderId: string, amount: number) => {
    const res = await fetch(`${API_BASE}/payments/paytm/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount: Number(amount) })
    });
    return res.json();
  },

  verifyPayment: async (orderId: string) => {
    const res = await fetch(`${API_BASE}/payments/paytm/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId })
    });
    return res.json();
  },

  // Disputes & Investigations
  createDispute: async (payload: DisputePayload) => {
    const res = await fetch(`${API_BASE}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  investigateDispute: async (disputeId: string) => {
    const res = await fetch(`${API_BASE}/disputes/investigate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disputeId })
    });
    return res.json();
  },

  getDisputes: async () => {
    const res = await fetch(`${API_BASE}/disputes`);
    return res.json();
  },

  getDisputeById: async (id: string) => {
    const res = await fetch(`${API_BASE}/disputes/${id}`);
    return res.json();
  },

  // Talk-N-Ops Voice (ElevenLabs & Web Speech API)
  getVoiceSession: async () => {
    const res = await fetch(`${API_BASE}/voice/elevenlabs/session`);
    return res.json();
  },

  synthesizeSpeech: async (text: string, voiceId?: string) => {
    const res = await fetch(`${API_BASE}/voice/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId })
    });
    return res.json();
  },

  parseVoiceStatement: async (statement: string) => {
    const res = await fetch(`${API_BASE}/voice/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statement })
    });
    return res.json();
  },

  // Operations HITL
  getHitlQueue: async () => {
    const res = await fetch(`${API_BASE}/ops/hitl/queue`);
    return res.json();
  },

  submitHitlDecision: async (disputeId: string, decision: 'APPROVED' | 'REJECTED', notes: string) => {
    const res = await fetch(`${API_BASE}/ops/hitl/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disputeId, decision, notes })
    });
    return res.json();
  }
};
