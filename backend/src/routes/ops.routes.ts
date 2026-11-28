import { Router } from 'express';
import { OpsController } from '../controllers/ops.controller';

const router = Router();

router.get('/hitl/queue', OpsController.getHITLQueue);
router.post('/hitl/decision', OpsController.submitDecision);

export default router;
