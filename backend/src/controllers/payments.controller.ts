import { Request, Response, NextFunction } from 'express';
import { PaytmService } from '../services/paytm.service';

export class PaymentsController {
  /**
   * POST /api/v1/payments/paytm/initiate
   */
  public static async initiate(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId, amount, customerId } = req.body;
      if (!orderId || !amount) {
        return res.status(400).json({ success: false, message: 'orderId and amount are required' });
      }

      const result = await PaytmService.initiateTransaction({
        orderId,
        amount: String(amount),
        customerId: customerId || `CUST_${Date.now()}`
      });

      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/payments/paytm/verify
   * RULE: Server-to-server backend verification. Never trust client claims!
   */
  public static async verify(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId } = req.body;
      if (!orderId) {
        return res.status(400).json({ success: false, message: 'orderId is required' });
      }

      const result = await PaytmService.verifyPaymentOnBackend(orderId);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
