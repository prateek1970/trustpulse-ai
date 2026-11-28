const API_BASE = 'http://localhost:5000/api/v1';

export interface DisputePayload {
  orderId: string;
  reasonCode: string;
  claimedAmount: number;
  customerStatement: string;
  voiceSessionId?: string;
}

export const api = {
  // Paytm Payments
  initiatePayment: async (orderId: string, amount: number) => {
    const res = await fetch(`${API_BASE}/payments/paytm/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount: String(amount) })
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

  // Disputes
  createDispute: async (payload: DisputePayload) => {
    const res = await fetch(`${API_BASE}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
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

  // Talk-N-Ops Voice (ElevenLabs)
  getVoiceSession: async () => {
    const res = await fetch(`${API_BASE}/voice/elevenlabs/session`);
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
