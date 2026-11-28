import { Request, Response, NextFunction } from 'express';
import { DisputeService } from '../services/dispute.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class DisputesController {
  /**
   * 8. POST /api/v1/disputes/report
   */
  public static async report(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const dispute = await DisputeService.reportDispute(req.body, req.user?.userId);
      return res.status(201).json({
        success: true,
        message: 'Dispute reported successfully',
        data: dispute
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 9. POST /api/v1/disputes/investigate
   */
  public static async investigate(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await DisputeService.investigateDispute(req.body);
      return res.status(200).json({
        success: true,
        message: 'Dispute investigation completed',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 10. GET /api/v1/disputes/:id
   */
  public static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const disputeData = await DisputeService.getDisputeById(req.params.id);
      return res.status(200).json({
        success: true,
        data: disputeData
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/disputes
   */
  public static async list(_req: Request, res: Response, next: NextFunction) {
    try {
      const disputes = await DisputeService.getAllDisputes();
      return res.status(200).json({
        success: true,
        data: disputes
      });
    } catch (error) {
      next(error);
    }
  }
}
