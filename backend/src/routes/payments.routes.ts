import { Router } from 'express';
import { PaymentsController } from '../controllers/payments.controller';
import { validateBody } from '../middleware/validate.middleware';
import { createOrderSchema, verifyPaymentSchema } from '../validation/payment.validation';

const router = Router();

// Transaction history & details
router.get('/transactions', PaymentsController.getTransactions);
router.get('/transactions/:id', PaymentsController.getTransactionById);

// Generic / Simulated endpoints
router.post('/create-order', validateBody(createOrderSchema), PaymentsController.createOrder);
router.post('/verify', validateBody(verifyPaymentSchema), PaymentsController.verifyPayment);

// Paytm Staging specific endpoints
router.post('/paytm/initiate', validateBody(createOrderSchema), PaymentsController.initiatePaytmCheckout);
router.post('/paytm/callback', PaymentsController.handlePaytmCallback);
router.post('/paytm/verify', validateBody(verifyPaymentSchema), PaymentsController.verifyPaytmPayment);

export default router;
