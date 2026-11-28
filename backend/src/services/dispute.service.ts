import { query } from '../config/db';
import { config } from '../config/env';
import { PaytmService } from './paytm.service';
import { NasikoService } from './nasiko.service';

export interface CreateDisputeDTO {
  orderId: string;
  reasonCode: string;
  claimedAmount: number;
  customerStatement: string;
  voiceSessionId?: string;
  userId?: string;
}

export class DisputeService {
  /**
   * Main entrypoint: Creates a dispute, triggers multi-agent investigation, and evaluates resolution.
   */
  public static async createDispute(dto: CreateDisputeDTO) {
    const { orderId, reasonCode, claimedAmount, customerStatement, voiceSessionId, userId } = dto;

    // Step 1: BACKEND PAYMENT VERIFICATION (Never trust frontend claims!)
    const paymentVerification = await PaytmService.verifyPaymentOnBackend(orderId);
    if (!paymentVerification.verified) {
      throw new Error(`Payment verification failed for Order ID ${orderId}. Disputes can only be raised for verified transactions.`);
    }

    // Step 2: Ensure transaction exists in DB
    const txnRes = await query('SELECT id FROM transactions WHERE order_id = $1', [orderId]);
    const transactionId = txnRes.rows[0]?.id;

    // Step 3: Insert dispute record in SUBMITTED state
    const disputeRes = await query(
      `INSERT INTO disputes (transaction_id, claimed_amount, currency, reason_code, status, customer_statement, voice_session_id)
       VALUES ($1, $2, 'INR', $3, 'SUBMITTED', $4, $5)
       RETURNING *`,
      [transactionId, claimedAmount, reasonCode, customerStatement, voiceSessionId || null]
    );
    const dispute = disputeRes.rows[0];

    // Log to immutable audit trail
    await this.logAudit(dispute.id, 'SYSTEM', 'DISPUTE_SUBMITTED', null, 'SUBMITTED', { orderId, claimedAmount });

    // Step 4: Execute Multi-Agent Orchestration Pipeline asynchronously
    this.runAgentPipeline(dispute.id, orderId, claimedAmount, customerStatement, paymentVerification).catch(err => {
      console.error(`Pipeline error for dispute ${dispute.id}:`, err);
    });

    return dispute;
  }

  /**
   * Multi-Agent Orchestration according to AGENTS.md
   */
  private static async runAgentPipeline(disputeId: string, orderId: string, claimedAmount: number, statement: string, paymentData: any) {
    // 1. Customer Agent Intake
    await this.updateDisputeStatus(disputeId, 'INVESTIGATING');
    const customerAgentResult = await NasikoService.sendA2AMessage('customer-agent', `Intake dispute for Order ${orderId}: ${statement}`);
    await this.recordAgentSession(disputeId, 'customer-agent', customerAgentResult);

    // 2. Investigator Agent (Telemetry & Paytm Forensic Check)
    const investigatorResult = await NasikoService.sendA2AMessage(
      'investigator-agent', 
      `Forensic check for Order ${orderId}. Paytm TxnId: ${paymentData.txnId}, Amount: ${paymentData.amount}`
    );
    await this.recordAgentSession(disputeId, 'investigator-agent', investigatorResult);

    // 3. Risk Agent (Fraud & Anomaly Scoring)
    // Realistic heuristic: location discrepancy simulation or synthetic check
    let fraudRiskScore = 18.0;
    if (claimedAmount > config.thresholds.autoResolutionMaxAmountINR) {
      fraudRiskScore += 20.0;
    }
    const riskResult = await NasikoService.sendA2AMessage('risk-agent', `Score risk for amount ₹${claimedAmount}. Factors: Verified Paytm payment.`);
    await this.recordAgentSession(disputeId, 'risk-agent', riskResult);

    // 4. Reconciliation Agent (Ledger vs. Gateway)
    await this.updateDisputeStatus(disputeId, 'RECONCILING');
    const reconResult = await NasikoService.sendA2AMessage('reconciliation-agent', `Reconcile Order ${orderId} against Paytm status ${paymentData.status}`);
    await this.recordAgentSession(disputeId, 'reconciliation-agent', reconResult);

    // 5. Resolution Agent (Arbitration & Straight-Through-Processing check)
    await this.updateDisputeStatus(disputeId, 'PENDING_RESOLUTION');
    
    const isSTPEligible = fraudRiskScore <= config.thresholds.riskScoreSTPThreshold && 
                          claimedAmount <= config.thresholds.autoResolutionMaxAmountINR;

    if (isSTPEligible) {
      const summary = `Auto-Approved: Risk score (${fraudRiskScore}/100) and verified Paytm settlement within STP threshold limit (₹${config.thresholds.autoResolutionMaxAmountINR}).`;
      await query(
        `UPDATE disputes 
         SET status = 'AUTO_RESOLVED', risk_score = $1, confidence_score = 0.95, resolution_summary = $2, updated_at = NOW() 
         WHERE id = $3`,
        [fraudRiskScore, summary, disputeId]
      );
      await this.logAudit(disputeId, 'RESOLUTION_AGENT', 'AUTO_RESOLVED', 'PENDING_RESOLUTION', 'AUTO_RESOLVED', { fraudRiskScore, summary });
    } else {
      const escalationReason = fraudRiskScore > config.thresholds.riskScoreSTPThreshold 
        ? `Risk score (${fraudRiskScore}) exceeds safe threshold (${config.thresholds.riskScoreSTPThreshold}).`
        : `Claimed amount (₹${claimedAmount}) exceeds automatic threshold (₹${config.thresholds.autoResolutionMaxAmountINR}).`;

      const summary = `Escalated for Human-in-the-Loop review: ${escalationReason}`;
      await query(
        `UPDATE disputes 
         SET status = 'ESCALATED_HITL', risk_score = $1, confidence_score = 0.82, resolution_summary = $2, updated_at = NOW() 
         WHERE id = $3`,
        [fraudRiskScore, summary, disputeId]
      );
      await this.logAudit(disputeId, 'RESOLUTION_AGENT', 'ESCALATED_HITL', 'PENDING_RESOLUTION', 'ESCALATED_HITL', { escalationReason });
    }
  }

  public static async getDisputeById(disputeId: string) {
    const disputeRes = await query(
      `SELECT d.*, t.order_id, t.paytm_txn_id, t.merchant_name, t.backend_verified 
       FROM disputes d
       JOIN transactions t ON d.transaction_id = t.id
       WHERE d.id = $1`,
      [disputeId]
    );

    if (disputeRes.rowCount === 0) {
      return null;
    }

    const sessionsRes = await query(
      `SELECT agent_name, status, output_payload, started_at, completed_at 
       FROM agent_sessions 
       WHERE dispute_id = $1 
       ORDER BY started_at ASC`,
      [disputeId]
    );

    const auditRes = await query(
      `SELECT actor_type, action, previous_state, new_state, metadata, created_at 
       FROM audit_logs 
       WHERE dispute_id = $1 
       ORDER BY created_at ASC`,
      [disputeId]
    );

    return {
      dispute: disputeRes.rows[0],
      agentSessions: sessionsRes.rows,
      auditLogs: auditRes.rows
    };
  }

  public static async getAllDisputes() {
    const res = await query(
      `SELECT d.*, t.order_id, t.merchant_name 
       FROM disputes d
       JOIN transactions t ON d.transaction_id = t.id
       ORDER BY d.created_at DESC`
    );
    return res.rows;
  }

  public static async resolveHITL(disputeId: string, decision: 'APPROVED' | 'REJECTED', notes: string, operatorId: string) {
    const newStatus = decision === 'APPROVED' ? 'MANUAL_APPROVED' : 'MANUAL_REJECTED';
    const summary = `Manual Operator Review [${decision}]: ${notes}`;

    await query(
      `UPDATE disputes 
       SET status = $1, resolution_summary = $2, updated_at = NOW() 
       WHERE id = $3`,
      [newStatus, summary, disputeId]
    );

    await this.logAudit(disputeId, 'OPERATOR', `HITL_${decision}`, 'ESCALATED_HITL', newStatus, { operatorId, notes });

    return {
      disputeId,
      status: newStatus,
      resolutionSummary: summary
    };
  }

  private static async updateDisputeStatus(disputeId: string, status: string) {
    await query(`UPDATE disputes SET status = $1, updated_at = NOW() WHERE id = $2`, [status, disputeId]);
  }

  private static async logAudit(disputeId: string, actorType: string, action: string, prevState: string | null, newState: string, metadata: any) {
    await query(
      `INSERT INTO audit_logs (dispute_id, actor_type, actor_id, action, previous_state, new_state, metadata)
       VALUES ($1, $2, $2, $3, $4, $5, $6)`,
      [disputeId, actorType, action, prevState, newState, JSON.stringify(metadata)]
    );
  }

  private static async recordAgentSession(disputeId: string, agentName: string, outputPayload: any) {
    await query(
      `INSERT INTO agent_sessions (dispute_id, agent_name, status, output_payload, completed_at)
       VALUES ($1, $2, 'COMPLETED', $3, NOW())`,
      [disputeId, agentName, JSON.stringify(outputPayload)]
    );
  }
}
