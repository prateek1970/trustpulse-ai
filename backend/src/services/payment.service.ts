import { query, inMemoryStore } from '../config/db';
import { NotFoundError } from '../errors/app-error';
import { CreateOrderInput, VerifyPaymentInput } from '../validation/payment.validation';

export class PaymentService {
  /**
   * Create a simulated payment order
   */
  public static async createOrder(data: CreateOrderInput) {
    const orderId = `ORD_SIM_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const defaultAccountId = inMemoryStore.accounts[0]?.id || 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f';

    const insertResult = await query(
      `INSERT INTO transactions (account_id, order_id, amount, currency, merchant_name, payment_mode, status, backend_verified, ip_address, device_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        defaultAccountId,
        orderId,
        data.amount,
        'INR',
        data.merchantName || 'Demo Merchant Staging',
        data.paymentMode || 'UPI',
        'PENDING',
        false,
        '103.21.124.5',
        'simulated_client'
      ]
    );

    const txn = insertResult.rows[0];

    return {
      orderId: txn.order_id,
      transactionId: txn.id,
      amount: Number(txn.amount),
      currency: txn.currency,
      merchantName: txn.merchant_name,
      paymentMode: txn.payment_mode,
      status: txn.status,
      backendVerified: txn.backend_verified,
      simulated: true,
      instructions: 'Simulated payment order created. Submit to /payments/verify with this orderId to complete verification.'
    };
  }

  /**
   * Verify payment server-to-server (S2S verification)
   * RULE: Never trust client-side claims.
   */
  public static async verifyPayment(data: VerifyPaymentInput) {
    const txnResult = await query('SELECT * FROM transactions WHERE order_id = $1', [data.orderId]);
    if (txnResult.rowCount === 0) {
      throw new NotFoundError(`Transaction with orderId ${data.orderId} not found`);
    }

    const txn = txnResult.rows[0];
    const mockGatewayTxnId = txn.paytm_txn_id || `TXN_SIM_${Date.now()}`;

    // Update status to TXN_SUCCESS and backend_verified to true
    await query(
      `UPDATE transactions 
       SET status = $1, paytm_txn_id = $2, backend_verified = $3, payment_mode = $4
       WHERE order_id = $5`,
      ['TXN_SUCCESS', mockGatewayTxnId, true, txn.payment_mode, data.orderId]
    );

    return {
      orderId: txn.order_id,
      paytmTxnId: mockGatewayTxnId,
      amount: Number(txn.amount),
      currency: txn.currency,
      status: 'TXN_SUCCESS',
      backendVerified: true,
      verificationSource: 'S2S_PAYMENT_GATEWAY_STAGING',
      verifiedAt: new Date().toISOString(),
      simulated: true
    };
  }

  /**
   * List transaction history
   */
  public static async getTransactions() {
    const result = await query('SELECT * FROM transactions');
    return result.rows.map(t => ({
      id: t.id,
      orderId: t.order_id,
      paytmTxnId: t.paytm_txn_id || null,
      amount: Number(t.amount),
      currency: t.currency,
      merchantName: t.merchant_name,
      paymentMode: t.payment_mode,
      status: t.status,
      backendVerified: Boolean(t.backend_verified),
      transactedAt: t.transacted_at || t.created_at,
      simulated: true
    }));
  }

  /**
   * Get single transaction details
   */
  public static async getTransactionDetails(id: string) {
    // Try lookup by ID first, then by order_id
    let result = await query('SELECT * FROM transactions WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      result = await query('SELECT * FROM transactions WHERE order_id = $1', [id]);
    }

    if (result.rowCount === 0) {
      throw new NotFoundError(`Transaction '${id}' not found`);
    }

    const t = result.rows[0];
    // Check if an existing dispute is attached to this transaction
    const dispute = inMemoryStore.support_cases.find(d => d.transaction_id === t.id || d.transaction_id === t.order_id || d.order_id === t.id);
    const investigation = dispute ? inMemoryStore.investigations.find(i => i.support_case_id === dispute.id) : null;

    return {
      id: t.id,
      orderId: t.order_id,
      paytmTxnId: t.paytm_txn_id || null,
      amount: Number(t.amount),
      currency: t.currency,
      merchantName: t.merchant_name,
      paymentMode: t.payment_mode,
      status: t.status,
      backendVerified: Boolean(t.backend_verified),
      ipAddress: t.ip_address || '103.21.124.5',
      deviceId: t.device_id || 'web_client',
      transactedAt: t.transacted_at || t.created_at,
      dispute: dispute ? {
        id: dispute.id,
        status: investigation?.recommendation || dispute.status,
        reasonCode: dispute.reason_code,
        claimedAmount: dispute.claimed_amount,
        riskScore: investigation?.risk_score ?? null
      } : null,
      simulated: true
    };
  }
}
