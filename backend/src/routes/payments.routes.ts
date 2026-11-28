import { Router } from 'express';
import { PaymentsController } from '../controllers/payments.controller';

const router = Router();

router.post('/paytm/initiate', PaymentsController.initiate);
router.post('/paytm/verify', PaymentsController.verify);

export default router;
