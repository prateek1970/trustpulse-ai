import { Request, Response, NextFunction } from 'express';
import { DisputeService } from '../services/dispute.service';

export class DisputesController {
  /**
   * POST /api/v1/disputes
   */
  public static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId, reasonCode, claimedAmount, customerStatement, voiceSessionId } = req.body;
      if (!orderId || !reasonCode || !claimedAmount) {
        return res.status(400).json({ success: false, message: 'orderId, reasonCode, and claimedAmount are required' });
      }

      const dispute = await DisputeService.createDispute({
        orderId,
        reasonCode,
        claimedAmount: parseFloat(claimedAmount),
        customerStatement: customerStatement || 'Claim filed via TrustPulse AI.',
        voiceSessionId
      });

      return res.status(201).json({ success: true, data: dispute });
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * GET /api/v1/disputes
   */
  public static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const disputes = await DisputeService.getAllDisputes();
      return res.status(200).json({ success: true, data: disputes });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/disputes/:id
   */
  public static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const disputeData = await DisputeService.getDisputeById(id);
      if (!disputeData) {
        return res.status(404).json({ success: false, message: 'Dispute not found' });
      }
      return res.status(200).json({ success: true, data: disputeData });
    } catch (error) {
      next(error);
    }
  }
}
