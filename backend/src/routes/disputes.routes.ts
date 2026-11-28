import { Router } from 'express';
import { DisputesController } from '../controllers/disputes.controller';
import { validateBody } from '../middleware/validate.middleware';
import { reportDisputeSchema, investigateDisputeSchema } from '../validation/dispute.validation';

const router = Router();

// GET all disputes
router.get('/', DisputesController.list);

// 8. Report payment issue
router.post('/', validateBody(reportDisputeSchema), DisputesController.report);
router.post('/report', validateBody(reportDisputeSchema), DisputesController.report);

// 9. Create investigation case
router.post('/investigate', validateBody(investigateDisputeSchema), DisputesController.investigate);

// 10. Get investigation results
router.get('/:id', DisputesController.getById);

export default router;
