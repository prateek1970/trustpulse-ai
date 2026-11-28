import { Request, Response, NextFunction } from 'express';
import { DisputeService } from '../services/dispute.service';
import { query } from '../config/db';

export class OpsController {
  /**
   * GET /api/v1/ops/hitl/queue
   */
  public static async getHITLQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const resData = await query(
        `SELECT d.*, t.order_id, t.merchant_name, t.amount as transaction_amount 
         FROM disputes d
         JOIN transactions t ON d.transaction_id = t.id
         WHERE d.status = 'ESCALATED_HITL'
         ORDER BY d.created_at ASC`
      );
      return res.status(200).json({ success: true, data: resData.rows });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/ops/hitl/decision
   */
  public static async submitDecision(req: Request, res: Response, next: NextFunction) {
    try {
      const { disputeId, decision, notes, operatorId } = req.body;
      if (!disputeId || !decision || !['APPROVED', 'REJECTED'].includes(decision)) {
        return res.status(400).json({ success: false, message: 'Valid disputeId and decision (APPROVED|REJECTED) are required' });
      }

      const result = await DisputeService.resolveHITL(
        disputeId,
        decision,
        notes || 'Reviewed and adjudicated by Operations Analyst.',
        operatorId || 'OPS_USER_01'
      );

      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
