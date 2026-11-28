import { Router } from 'express';
import { DisputesController } from '../controllers/disputes.controller';

const router = Router();

router.post('/', DisputesController.create);
router.get('/', DisputesController.list);
router.get('/:id', DisputesController.getById);

export default router;
