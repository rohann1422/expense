import { Router } from 'express';
import * as savingsController from '../controllers/savingsController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  savingsGoalCreateSchema,
  savingsGoalUpdateSchema,
  savingsContributionSchema,
} from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', savingsController.list);
router.post('/', validate(savingsGoalCreateSchema), savingsController.create);
router.put('/:id', validate(savingsGoalUpdateSchema), savingsController.update);
router.delete('/:id', savingsController.remove);
router.post('/:id/contributions', validate(savingsContributionSchema), savingsController.contribute);

export default router;
