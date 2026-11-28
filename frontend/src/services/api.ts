const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1';

export interface DisputePayload {
  orderId: string;
  reasonCode: string;
  claimedAmount: number;
  customerStatement: string;
  voiceSessionId?: string;
}

async function requestJson<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Server returned invalid response (HTTP ${res.status})`);
  }

  if (!res.ok || data?.success === false) {
    const message = data?.error?.message || data?.message || `Request failed (HTTP ${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  // Paytm Payments
  getTransactions: () => requestJson('/payments/transactions'),

  createOrder: (amount: number, merchantName?: string, paymentMode?: string) =>
    requestJson('/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, merchantName, paymentMode })
    }),

  initiatePayment: (orderId: string, amount: number) =>
    requestJson('/payments/paytm/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount: Number(amount) })
    }),

  verifyPayment: (orderId: string) =>
    requestJson('/payments/paytm/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId })
    }),

  // Disputes & Investigations
  createDispute: (payload: DisputePayload) =>
    requestJson('/disputes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),

  investigateDispute: (disputeId: string) =>
    requestJson('/disputes/investigate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disputeId })
    }),

  getDisputes: () => requestJson('/disputes'),

  getDisputeById: (id: string) => requestJson(`/disputes/${id}`),

  // Talk-N-Ops Voice (ElevenLabs & Web Speech API)
  getVoiceSession: () => requestJson('/voice/elevenlabs/session'),

  synthesizeSpeech: (text: string, voiceId?: string) =>
    requestJson('/voice/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId })
    }),

  parseVoiceStatement: (statement: string) =>
    requestJson('/voice/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statement })
    }),

  // Operations HITL
  getHitlQueue: () => requestJson('/ops/hitl/queue'),

  submitHitlDecision: (disputeId: string, decision: 'APPROVED' | 'REJECTED', notes: string) =>
    requestJson('/ops/hitl/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disputeId, decision, notes })
    })
};
