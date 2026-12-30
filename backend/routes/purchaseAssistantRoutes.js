import { Router } from 'express';
import * as purchaseController from '../controllers/purchaseAssistantController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { purchaseEvaluateSchema, purchaseStatusUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.post('/evaluate', validate(purchaseEvaluateSchema), purchaseController.evaluate);
router.get('/history', purchaseController.history);
router.get('/:id', purchaseController.getOne);
router.patch('/:id/status', validate(purchaseStatusUpdateSchema), purchaseController.updateStatus);
router.delete('/:id', purchaseController.remove);

export default router;
