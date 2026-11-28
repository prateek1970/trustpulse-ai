import { Request, Response, NextFunction } from 'express';
import { PaymentService } from '../services/payment.service';
import { PaytmService } from '../services/paytm.service';

export class PaymentsController {
  // 1. Generic / Mock Order Creation
  public static async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await PaymentService.createOrder(req.body);
      return res.status(201).json({
        success: true,
        message: 'Payment order created',
        data: order
      });
    } catch (error) {
      next(error);
    }
  }

  // 2. Generic / Mock Payment Verification
  public static async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const verified = await PaymentService.verifyPayment(req.body);
      return res.status(200).json({
        success: true,
        message: 'Payment verified via server-to-server check',
        data: verified
      });
    } catch (error) {
      next(error);
    }
  }

  // 3. Paytm Staging Checkout Initiation
  public static async initiatePaytmCheckout(req: Request, res: Response, next: NextFunction) {
    try {
      const checkout = await PaytmService.initiateCheckout(req.body);
      return res.status(200).json({
        success: true,
        message: 'Paytm staging checkout initiated',
        data: checkout
      });
    } catch (error) {
      next(error);
    }
  }

  // 4. Paytm Callback & Webhook (Idempotent & S2S Verified)
  public static async handlePaytmCallback(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await PaytmService.handleCallback(req.body);
      return res.status(200).json({
        success: true,
        message: 'Paytm callback processed and verified on backend',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  // 5. Paytm Direct S2S Inquiry
  public static async verifyPaytmPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderId } = req.body;
      const verified = await PaytmService.verifyPaymentOnBackend(orderId, req.body);
      return res.status(200).json({
        success: true,
        message: 'Payment verified directly with Paytm Gateway status API',
        data: verified
      });
    } catch (error) {
      next(error);
    }
  }

  // 6. List Transactions
  public static async getTransactions(_req: Request, res: Response, next: NextFunction) {
    try {
      const transactions = await PaymentService.getTransactions();
      return res.status(200).json({
        success: true,
        data: transactions
      });
    } catch (error) {
      next(error);
    }
  }

  // 7. Get Transaction by ID / Reference
  public static async getTransactionById(req: Request, res: Response, next: NextFunction) {
    try {
      const transaction = await PaymentService.getTransactionDetails(req.params.id);
      return res.status(200).json({
        success: true,
        data: transaction
      });
    } catch (error) {
      next(error);
    }
  }
}
