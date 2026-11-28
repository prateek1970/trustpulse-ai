import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { config } from './env';

// Pre-hashed "password123" with salt round 10
export const DEMO_PASSWORD_HASH = bcrypt.hashSync('password123', 10);

export type PaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'UNDER_REVIEW';

export interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  phone?: string;
  role: 'CARDHOLDER' | 'OPS_ANALYST' | 'ADMIN';
  created_at: string;
  updated_at?: string;
}

export interface DbMerchant {
  id: string;
  merchant_code: string;
  name: string;
  category: string;
  website?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'UNDER_AUDIT';
  created_at: string;
}

export interface DbOrder {
  id: string;
  order_number: string;
  user_id: string;
  merchant_id: string;
  amount: number;
  currency: string;
  description?: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'DISPUTED';
  created_at: string;
  updated_at?: string;
}

export interface DbTransaction {
  id: string;
  order_id: string;
  transaction_reference: string;
  gateway_payment_id?: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: PaymentStatus;
  backend_verified: boolean;
  gateway_response?: any;
  ip_address?: string;
  created_at: string;
  updated_at?: string;
  // Aliases for backwards compatibility with existing API contracts
  order_number?: string;
  paytm_txn_id?: string;
  merchant_name?: string;
}

export interface DbSupportCase {
  id: string;
  case_number: string;
  user_id: string;
  order_id: string;
  transaction_id: string;
  reason_code: string;
  claimed_amount: number;
  currency: string;
  description: string;
  voice_session_id?: string | null;
  status: 'OPEN' | 'UNDER_INVESTIGATION' | 'RESOLVED' | 'CLOSED' | 'ESCALATED' | 'ESCALATED_HITL' | 'AUTO_RESOLVED' | 'MANUAL_APPROVED' | 'MANUAL_REJECTED';
  created_at: string;
  updated_at?: string;
}

export interface DbInvestigation {
  id: string;
  support_case_id: string;
  agent_name: string;
  risk_score: number;
  confidence_score: number;
  recommendation: 'AUTO_RESOLVED' | 'ESCALATED_HITL' | 'REJECTED';
  findings: string;
  model_evaluated: string;
  provisional_credit_issued: boolean;
  decision_timestamp: string;
  created_at: string;
}

export interface DbAgentLog {
  id: string;
  investigation_id?: string | null;
  support_case_id: string;
  agent_name: string;
  action: string;
  input_data?: any;
  output_data?: any;
  execution_time_ms?: number;
  created_at: string;
}

// Resilient In-Memory Fallback Store pre-seeded with synthetic MVP data
export const inMemoryStore = {
  // 1. Users
  users: [
    {
      id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      email: 'cardholder@trustpulse.ai',
      password_hash: DEMO_PASSWORD_HASH,
      full_name: 'Aarav Sharma',
      phone: '+91 98765 43210',
      role: 'CARDHOLDER',
      created_at: new Date().toISOString()
    },
    {
      id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
      email: 'ops@trustpulse.ai',
      password_hash: DEMO_PASSWORD_HASH,
      full_name: 'Priya Patel',
      phone: '+91 98765 43211',
      role: 'OPS_ANALYST',
      created_at: new Date().toISOString()
    },
    {
      id: 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
      email: 'admin@trustpulse.ai',
      password_hash: DEMO_PASSWORD_HASH,
      full_name: 'Vikram Malhotra',
      phone: '+91 98765 43212',
      role: 'ADMIN',
      created_at: new Date().toISOString()
    }
  ] as DbUser[],

  // 2. Merchants
  merchants: [
    {
      id: 'm1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_code: 'MERCH_HUB_01',
      name: 'Electronics Hub Staging',
      category: 'ELECTRONICS',
      website: 'https://staging.electronicshub.local',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    },
    {
      id: 'm2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e',
      merchant_code: 'MERCH_TRV_02',
      name: 'Luxury Travel Desk',
      category: 'TRAVEL',
      website: 'https://staging.luxurytravel.local',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    },
    {
      id: 'm3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
      merchant_code: 'MERCH_CLD_03',
      name: 'Cloud Music Subscriptions',
      category: 'DIGITAL_SERVICES',
      website: 'https://staging.cloudmusic.local',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    },
    {
      id: 'm4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      merchant_code: 'MERCH_RET_04',
      name: 'QuickMart Groceries',
      category: 'RETAIL',
      website: 'https://staging.quickmart.local',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    }
  ] as DbMerchant[],

  // 3. Orders
  orders: [
    {
      id: 'o1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      order_number: 'ORD_PTM_20261128_01',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_id: 'm1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      amount: 1499.00,
      currency: 'INR',
      description: 'Bluetooth Wireless Earbuds',
      status: 'PAID',
      created_at: new Date(Date.now() - 7200000).toISOString()
    },
    {
      id: 'o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e',
      order_number: 'ORD_PTM_20261128_02',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_id: 'm2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e',
      amount: 7850.00,
      currency: 'INR',
      description: 'International Hotel Booking Charge',
      status: 'DISPUTED',
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: 'o3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
      order_number: 'ORD_PTM_20261128_03',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_id: 'm3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
      amount: 450.00,
      currency: 'INR',
      description: 'Monthly Family HiFi Music Plan',
      status: 'PAID',
      created_at: new Date(Date.now() - 259200000).toISOString()
    },
    {
      id: 'o4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      order_number: 'ORD_PTM_20261128_04',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_id: 'm4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      amount: 3200.00,
      currency: 'INR',
      description: 'Weekly Pantry and Provisions',
      status: 'PENDING',
      created_at: new Date(Date.now() - 3600000).toISOString()
    },
    {
      id: 'o5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b',
      order_number: 'ORD_PTM_20261128_05',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      merchant_id: 'm1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      amount: 950.00,
      currency: 'INR',
      description: 'Fast Charging Power Bank',
      status: 'CANCELLED',
      created_at: new Date(Date.now() - 172800000).toISOString()
    }
  ] as DbOrder[],

  // 4. Transactions with controlled statuses: PENDING, SUCCESSFUL, FAILED, UNDER_REVIEW
  transactions: [
    {
      id: 'd4e5f6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      order_id: 'o1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      transaction_reference: 'ORD_PTM_20261128_01',
      gateway_payment_id: 'TXN_PTM_99281021',
      amount: 1499.00,
      currency: 'INR',
      payment_method: 'UPI',
      status: 'SUCCESSFUL',
      backend_verified: true,
      ip_address: '103.21.124.5',
      created_at: new Date(Date.now() - 7200000).toISOString()
    },
    {
      id: 'e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b',
      order_id: 'o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e',
      transaction_reference: 'ORD_PTM_20261128_02',
      gateway_payment_id: 'TXN_PTM_99281022',
      amount: 7850.00,
      currency: 'INR',
      payment_method: 'CREDIT_CARD',
      status: 'UNDER_REVIEW',
      backend_verified: true,
      ip_address: '182.74.88.19',
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: 'f6a7b8c9-d0e1-2f3a-4b5c-6d7e8f9a0b1c',
      order_id: 'o3c4d5e6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
      transaction_reference: 'ORD_PTM_20261128_03',
      gateway_payment_id: 'TXN_PTM_99281023',
      amount: 450.00,
      currency: 'INR',
      payment_method: 'UPI',
      status: 'SUCCESSFUL',
      backend_verified: true,
      ip_address: '103.21.124.5',
      created_at: new Date(Date.now() - 259200000).toISOString()
    },
    {
      id: 't4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      order_id: 'o4d5e6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a',
      transaction_reference: 'ORD_PTM_20261128_04',
      gateway_payment_id: undefined,
      amount: 3200.00,
      currency: 'INR',
      payment_method: 'UPI',
      status: 'PENDING',
      backend_verified: false,
      ip_address: '103.21.124.5',
      created_at: new Date(Date.now() - 3600000).toISOString()
    },
    {
      id: 't5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b',
      order_id: 'o5e6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b',
      transaction_reference: 'ORD_PTM_20261128_05',
      gateway_payment_id: 'TXN_PTM_FAILED_09',
      amount: 950.00,
      currency: 'INR',
      payment_method: 'NET_BANKING',
      status: 'FAILED',
      backend_verified: false,
      ip_address: '103.21.124.5',
      created_at: new Date(Date.now() - 172800000).toISOString()
    }
  ] as DbTransaction[],

  // 5. Support Cases (Customer Complaints)
  support_cases: [
    {
      id: '11223344-5566-7788-99aa-bbccddeeff00',
      case_number: 'CASE_20261128_001',
      user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      order_id: 'o2b3c4d5-e6a7-8b9c-0d1e-2f3a4b5c6d7e',
      transaction_id: 'e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b',
      reason_code: 'UNAUTHORIZED_TRANSACTION',
      claimed_amount: 7850.00,
      currency: 'INR',
      description: 'Card was in my possession, but charge occurred from an international luxury travel site.',
      status: 'UNDER_INVESTIGATION',
      created_at: new Date(Date.now() - 3600000).toISOString()
    }
  ] as DbSupportCase[],

  // 6. Investigations
  investigations: [
    {
      id: 'i1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      support_case_id: '11223344-5566-7788-99aa-bbccddeeff00',
      agent_name: 'trustpulse-agent',
      risk_score: 38.00,
      confidence_score: 0.8800,
      recommendation: 'ESCALATED_HITL',
      findings: 'Claimed amount (₹7,850.00) exceeds automatic threshold (₹5,000.00). Escalated to Human-in-the-Loop review for manual adjudication.',
      model_evaluated: 'gpt-4o',
      provisional_credit_issued: false,
      decision_timestamp: new Date(Date.now() - 3500000).toISOString(),
      created_at: new Date(Date.now() - 3500000).toISOString()
    }
  ] as DbInvestigation[],

  // 7. Agent Logs
  agent_logs: [
    {
      id: 'd0e1f2a3-b4c5-6d7e-8f9a-0b1c2d3e4f5a',
      investigation_id: 'i1a2b3c4-d5e6-7a8b-9c0d-1e2f3a4b5c6d',
      support_case_id: '11223344-5566-7788-99aa-bbccddeeff00',
      agent_name: 'trustpulse-agent',
      action: 'EVALUATE_ARBITRATION',
      input_data: { claimedAmount: 7850.00, reasonCode: 'UNAUTHORIZED_TRANSACTION', backendVerified: true },
      output_data: { decision: 'ESCALATED_HITL', riskScore: 38.0, confidence: 0.88, model: 'gpt-4o' },
      execution_time_ms: 145,
      created_at: new Date(Date.now() - 3500000).toISOString()
    }
  ] as DbAgentLog[],

  // Backward compatibility getters
  accounts: [
    { id: 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f', user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', status: 'ACTIVE' }
  ],
  audit_logs: [] as any[],
  get disputes() {
    return this.support_cases;
  }
};

let pgConnected = false;
export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => {
  pgConnected = true;
});

pool.on('error', () => {
  pgConnected = false;
});

export const query = async (text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> => {
  if (pgConnected) {
    try {
      const res = await pool.query(text, params);
      return { rows: res.rows, rowCount: res.rowCount || 0 };
    } catch (err) {
      console.warn('[Postgres Query Fallback]:', (err as Error).message);
    }
  }

  const normalizedText = text.trim().toUpperCase();

  // 1. USERS: SELECT BY EMAIL
  if (normalizedText.includes('FROM USERS') && normalizedText.includes('EMAIL = $1')) {
    const user = inMemoryStore.users.find(u => u.email.toLowerCase() === String(params[0]).toLowerCase());
    return { rows: user ? [{ ...user }] : [], rowCount: user ? 1 : 0 };
  }

  // 1. USERS: SELECT BY ID
  if (normalizedText.includes('FROM USERS') && normalizedText.includes('ID = $1')) {
    const user = inMemoryStore.users.find(u => u.id === params[0]);
    return { rows: user ? [{ ...user }] : [], rowCount: user ? 1 : 0 };
  }

  // 1. USERS: SELECT ALL
  if (normalizedText.includes('FROM USERS') && !normalizedText.includes('WHERE')) {
    return { rows: [...inMemoryStore.users], rowCount: inMemoryStore.users.length };
  }

  // 1. USERS: INSERT
  if (normalizedText.startsWith('INSERT INTO USERS')) {
    const newUser: DbUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email: params[0],
      password_hash: params[1],
      full_name: params[2],
      phone: params[3] || undefined,
      role: params[4] || 'CARDHOLDER',
      created_at: new Date().toISOString()
    };
    inMemoryStore.users.push(newUser);
    return { rows: [{ ...newUser }], rowCount: 1 };
  }

  // 2. MERCHANTS: SELECT
  if (normalizedText.includes('FROM MERCHANTS')) {
    if (normalizedText.includes('WHERE ID = $1') || normalizedText.includes('WHERE MERCHANT_CODE = $1')) {
      const m = inMemoryStore.merchants.find(item => item.id === params[0] || item.merchant_code === params[0]);
      return { rows: m ? [{ ...m }] : [], rowCount: m ? 1 : 0 };
    }
    return { rows: [...inMemoryStore.merchants], rowCount: inMemoryStore.merchants.length };
  }

  // 3. ORDERS: SELECT
  if (normalizedText.includes('FROM ORDERS')) {
    if (normalizedText.includes('WHERE ID = $1') || normalizedText.includes('WHERE ORDER_NUMBER = $1')) {
      const order = inMemoryStore.orders.find(o => o.id === params[0] || o.order_number === params[0]);
      return { rows: order ? [{ ...order }] : [], rowCount: order ? 1 : 0 };
    }
    return { rows: [...inMemoryStore.orders].reverse(), rowCount: inMemoryStore.orders.length };
  }

  // 3. ORDERS: INSERT
  if (normalizedText.startsWith('INSERT INTO ORDERS')) {
    const existing = inMemoryStore.orders.find(o => o.order_number === params[0]);
    if (existing) {
      existing.amount = Number(params[3]);
      return { rows: [{ ...existing }], rowCount: 1 };
    }
    const newOrder: DbOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      order_number: params[0],
      user_id: params[1] || inMemoryStore.users[0].id,
      merchant_id: params[2] || inMemoryStore.merchants[0].id,
      amount: Number(params[3]),
      currency: 'INR',
      description: params[4] || 'Order Checkout',
      status: 'PENDING',
      created_at: new Date().toISOString()
    };
    inMemoryStore.orders.push(newOrder);
    return { rows: [{ ...newOrder }], rowCount: 1 };
  }

  // 3. ORDERS: UPDATE
  if (normalizedText.startsWith('UPDATE ORDERS')) {
    const orderNum = params[1];
    const order = inMemoryStore.orders.find(o => o.order_number === orderNum || o.id === orderNum);
    if (order) {
      order.status = params[0];
      order.updated_at = new Date().toISOString();
    }
    return { rows: order ? [{ ...order }] : [], rowCount: order ? 1 : 0 };
  }

  // 4. TRANSACTIONS: SELECT BY REFERENCE OR ID
  if (normalizedText.includes('FROM TRANSACTIONS') && (normalizedText.includes('ORDER_ID = $1') || normalizedText.includes('TRANSACTION_REFERENCE = $1') || normalizedText.includes('ID = $1'))) {
    const txn = inMemoryStore.transactions.find(t => 
      t.transaction_reference === params[0] || 
      t.id === params[0] || 
      t.order_id === params[0]
    );
    if (!txn) return { rows: [], rowCount: 0 };
    const order = inMemoryStore.orders.find(o => o.id === txn.order_id || o.order_number === txn.transaction_reference);
    const merchant = inMemoryStore.merchants.find(m => m.id === order?.merchant_id);
    const combined = {
      ...txn,
      order_id: txn.transaction_reference,
      order_number: txn.transaction_reference,
      paytm_txn_id: txn.gateway_payment_id,
      merchant_name: merchant?.name || 'Electronics Hub Staging'
    };
    return { rows: [combined], rowCount: 1 };
  }

  // 4. TRANSACTIONS: SELECT ALL
  if (normalizedText.includes('FROM TRANSACTIONS') && !normalizedText.includes('WHERE')) {
    const rows = inMemoryStore.transactions.map(t => {
      const order = inMemoryStore.orders.find(o => o.id === t.order_id || o.order_number === t.transaction_reference);
      const merchant = inMemoryStore.merchants.find(m => m.id === order?.merchant_id);
      return {
        ...t,
        order_id: t.transaction_reference,
        order_number: t.transaction_reference,
        paytm_txn_id: t.gateway_payment_id,
        merchant_name: merchant?.name || 'Standard Merchant'
      };
    });
    return { rows: rows.reverse(), rowCount: rows.length };
  }

  // 4. TRANSACTIONS: INSERT
  if (normalizedText.startsWith('INSERT INTO TRANSACTIONS')) {
    const orderRef = params[1] || `ORD_SIM_${Date.now()}`;
    const newTxn: DbTransaction = {
      id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      order_id: params[0] || inMemoryStore.orders[0]?.id,
      transaction_reference: orderRef,
      gateway_payment_id: params[1]?.startsWith('TXN_') ? params[1] : undefined,
      amount: Number(params[2]),
      currency: params[3] || 'INR',
      payment_method: params[5] || 'UPI',
      status: (params[6] === 'TXN_SUCCESS' ? 'SUCCESSFUL' : (params[6] || 'PENDING')) as PaymentStatus,
      backend_verified: Boolean(params[7] ?? false),
      ip_address: params[8] || '127.0.0.1',
      created_at: new Date().toISOString()
    };
    inMemoryStore.transactions.push(newTxn);
    const returnRow = {
      ...newTxn,
      order_id: newTxn.transaction_reference,
      merchant_name: params[4] || 'Demo Merchant'
    };
    return { rows: [returnRow], rowCount: 1 };
  }

  // 4. TRANSACTIONS: UPDATE (Verify payment or change status)
  if (normalizedText.startsWith('UPDATE TRANSACTIONS')) {
    const refOrId = params[params.length - 1];
    const txn = inMemoryStore.transactions.find(t => t.transaction_reference === refOrId || t.id === refOrId || t.order_id === refOrId);
    if (txn) {
      if (params[0] !== undefined) {
        const rawStatus = params[0];
        txn.status = rawStatus === 'TXN_SUCCESS' ? 'SUCCESSFUL' : rawStatus;
      }
      if (params[1] !== undefined) txn.gateway_payment_id = params[1];
      if (params[2] !== undefined) txn.backend_verified = Boolean(params[2]);
      if (params[3] !== undefined) txn.payment_method = params[3];
      txn.updated_at = new Date().toISOString();
    }
    return { rows: txn ? [{ ...txn, order_id: txn.transaction_reference }] : [], rowCount: txn ? 1 : 0 };
  }

  // 5. SUPPORT_CASES / DISPUTES: SELECT BY ID
  if ((normalizedText.includes('FROM SUPPORT_CASES') || normalizedText.includes('FROM DISPUTES')) && (normalizedText.includes('ID = $1') || normalizedText.includes('WHERE D.ID = $1'))) {
    const sc = inMemoryStore.support_cases.find(s => s.id === params[0] || s.case_number === params[0]);
    if (!sc) return { rows: [], rowCount: 0 };
    const txn = inMemoryStore.transactions.find(t => t.id === sc.transaction_id || t.transaction_reference === sc.transaction_id);
    const order = inMemoryStore.orders.find(o => o.id === sc.order_id || o.order_number === sc.order_id);
    const merchant = inMemoryStore.merchants.find(m => m.id === order?.merchant_id);
    const inv = inMemoryStore.investigations.find(i => i.support_case_id === sc.id);

    const combined = {
      id: sc.id,
      case_number: sc.case_number,
      user_id: sc.user_id,
      transaction_id: sc.transaction_id,
      order_id: txn?.transaction_reference || sc.order_id,
      claimed_amount: sc.claimed_amount,
      currency: sc.currency,
      reason_code: sc.reason_code,
      status: inv?.recommendation || sc.status,
      risk_score: inv?.risk_score ?? null,
      confidence_score: inv?.confidence_score ?? null,
      customer_statement: sc.description,
      resolution_summary: inv?.findings ?? null,
      merchant_name: merchant?.name || 'Electronics Hub Staging',
      payment_mode: txn?.payment_method || 'UPI',
      backend_verified: txn?.backend_verified ?? true,
      transaction_amount: txn?.amount || sc.claimed_amount,
      created_at: sc.created_at
    };
    return { rows: [combined], rowCount: 1 };
  }

  // 5. SUPPORT_CASES / DISPUTES: SELECT HITL QUEUE (WHERE STATUS = 'ESCALATED_HITL')
  if ((normalizedText.includes('FROM SUPPORT_CASES') || normalizedText.includes('FROM DISPUTES')) && normalizedText.includes('ESCALATED_HITL')) {
    const hitlCases = inMemoryStore.support_cases.filter(sc => {
      const inv = inMemoryStore.investigations.find(i => i.support_case_id === sc.id);
      return (inv?.recommendation === 'ESCALATED_HITL' || sc.status === 'ESCALATED' || sc.status === 'ESCALATED_HITL');
    });

    const rows = hitlCases.map(sc => {
      const txn = inMemoryStore.transactions.find(t => t.id === sc.transaction_id || t.transaction_reference === sc.transaction_id);
      const order = inMemoryStore.orders.find(o => o.id === sc.order_id || o.order_number === sc.order_id);
      const merchant = inMemoryStore.merchants.find(m => m.id === order?.merchant_id);
      const inv = inMemoryStore.investigations.find(i => i.support_case_id === sc.id);
      return {
        id: sc.id,
        order_id: txn?.transaction_reference || sc.order_id,
        claimed_amount: sc.claimed_amount,
        customer_statement: sc.description,
        merchant_name: merchant?.name || 'Luxury Travel Desk',
        reason_code: sc.reason_code,
        risk_score: inv?.risk_score ?? 42.0,
        status: 'ESCALATED_HITL'
      };
    });
    return { rows, rowCount: rows.length };
  }

  // 5. SUPPORT_CASES / DISPUTES: SELECT ALL
  if ((normalizedText.includes('FROM SUPPORT_CASES') || normalizedText.includes('FROM DISPUTES')) && !normalizedText.includes('WHERE')) {
    const rows = inMemoryStore.support_cases.map(sc => {
      const txn = inMemoryStore.transactions.find(t => t.id === sc.transaction_id || t.transaction_reference === sc.transaction_id);
      const inv = inMemoryStore.investigations.find(i => i.support_case_id === sc.id);
      return {
        id: sc.id,
        case_number: sc.case_number,
        user_id: sc.user_id,
        transaction_id: sc.transaction_id,
        order_id: txn?.transaction_reference || sc.order_id,
        claimed_amount: sc.claimed_amount,
        currency: sc.currency,
        reason_code: sc.reason_code,
        status: inv?.recommendation || sc.status,
        risk_score: inv?.risk_score ?? null,
        confidence_score: inv?.confidence_score ?? null,
        customer_statement: sc.description,
        resolution_summary: inv?.findings ?? null,
        created_at: sc.created_at
      };
    });
    return { rows: rows.reverse(), rowCount: rows.length };
  }

  // 5. SUPPORT_CASES: INSERT
  if (normalizedText.startsWith('INSERT INTO SUPPORT_CASES') || normalizedText.startsWith('INSERT INTO DISPUTES')) {
    const newCase: DbSupportCase = {
      id: `dsp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      case_number: `CASE_${Date.now()}`,
      transaction_id: params[0],
      order_id: params[0],
      user_id: params[5] || inMemoryStore.users[0].id,
      claimed_amount: Number(params[1]),
      currency: 'INR',
      reason_code: params[2],
      description: params[3] || 'Customer reported payment issue',
      voice_session_id: params[4] || null,
      status: 'UNDER_INVESTIGATION',
      created_at: new Date().toISOString()
    };
    inMemoryStore.support_cases.push(newCase);
    return { rows: [{ ...newCase, order_id: newCase.transaction_id, customer_statement: newCase.description }], rowCount: 1 };
  }

  // 6. INVESTIGATIONS: INSERT
  if (normalizedText.startsWith('INSERT INTO INVESTIGATIONS')) {
    const inv: DbInvestigation = {
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      support_case_id: params[0],
      agent_name: params[1] || 'trustpulse-agent',
      risk_score: Number(params[2] ?? 15.0),
      confidence_score: Number(params[3] ?? 0.95),
      recommendation: (params[4] || 'AUTO_RESOLVED') as 'AUTO_RESOLVED' | 'ESCALATED_HITL' | 'REJECTED',
      findings: params[5] || 'Investigation completed.',
      model_evaluated: params[6] || 'gpt-4o-mini',
      provisional_credit_issued: Boolean(params[7] ?? false),
      decision_timestamp: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    inMemoryStore.investigations.push(inv);
    return { rows: [{ ...inv }], rowCount: 1 };
  }

  // 6. DISPUTES: UPDATE
  if (normalizedText.startsWith('UPDATE DISPUTES')) {
    const disputeId = params[params.length - 1];
    const sc = inMemoryStore.support_cases.find(s => s.id === disputeId);
    if (sc) {
      sc.status = params[0];
    }
    let inv = inMemoryStore.investigations.find(i => i.support_case_id === disputeId);
    if (!inv) {
      inv = {
        id: `inv_${Date.now()}`,
        support_case_id: disputeId,
        agent_name: 'trustpulse-agent',
        risk_score: Number(params[1] ?? 15.0),
        confidence_score: Number(params[2] ?? 0.95),
        recommendation: (params[0] || 'AUTO_RESOLVED') as 'AUTO_RESOLVED' | 'ESCALATED_HITL' | 'REJECTED',
        findings: params[3] || 'Auto-resolved via straight-through processing policy.',
        model_evaluated: 'gpt-4o-mini',
        provisional_credit_issued: params[0] === 'AUTO_RESOLVED',
        decision_timestamp: new Date().toISOString(),
        created_at: new Date().toISOString()
      };
      inMemoryStore.investigations.push(inv);
    } else {
      inv.recommendation = (params[0] || inv.recommendation) as 'AUTO_RESOLVED' | 'ESCALATED_HITL' | 'REJECTED';
      if (params[1] !== undefined) inv.risk_score = Number(params[1]);
      if (params[2] !== undefined) inv.confidence_score = Number(params[2]);
      if (params[3] !== undefined) inv.findings = params[3];
    }
    return { rows: [inv], rowCount: 1 };
  }

  // 6. INVESTIGATIONS: SELECT
  if (normalizedText.includes('FROM INVESTIGATIONS')) {
    if (normalizedText.includes('SUPPORT_CASE_ID = $1') || normalizedText.includes('ID = $1')) {
      const invs = inMemoryStore.investigations.filter(i => i.support_case_id === params[0] || i.id === params[0]);
      return { rows: [...invs], rowCount: invs.length };
    }
    return { rows: [...inMemoryStore.investigations], rowCount: inMemoryStore.investigations.length };
  }

  // 7. AGENT_LOGS: INSERT
  if (normalizedText.startsWith('INSERT INTO AGENT_LOGS')) {
    const log: DbAgentLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      support_case_id: params[0],
      investigation_id: params[1] || null,
      agent_name: params[2] || 'payment-investigator',
      action: params[3] || 'PAYMENT_INVESTIGATION_COMPLETED',
      input_data: typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4],
      output_data: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
      execution_time_ms: Number(params[6] || 120),
      created_at: new Date().toISOString()
    };
    inMemoryStore.agent_logs.push(log);
    return { rows: [{ ...log }], rowCount: 1 };
  }

  // 7. AUDIT_LOGS: INSERT
  if (normalizedText.startsWith('INSERT INTO AUDIT_LOGS')) {
    const auditEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      dispute_id: params[0],
      actor_type: params[1],
      actor_id: params[2],
      action: params[3],
      previous_state: params[4],
      new_state: params[5],
      metadata: params[6] ? (typeof params[6] === 'string' ? JSON.parse(params[6]) : params[6]) : null,
      created_at: new Date().toISOString()
    };
    inMemoryStore.audit_logs.push(auditEntry);
    return { rows: [{ ...auditEntry }], rowCount: 1 };
  }

  // 7. AGENT_LOGS: SELECT
  if (normalizedText.includes('FROM AGENT_LOGS')) {
    const logs = inMemoryStore.agent_logs.filter(a => a.support_case_id === params[0] || a.investigation_id === params[0]);
    return { rows: logs, rowCount: logs.length };
  }

  // 7. AUDIT_LOGS: SELECT
  if (normalizedText.includes('FROM AUDIT_LOGS')) {
    const logs = inMemoryStore.audit_logs.filter(a => a.dispute_id === params[0]);
    return { rows: logs, rowCount: logs.length };
  }

  return { rows: [], rowCount: 0 };
};
