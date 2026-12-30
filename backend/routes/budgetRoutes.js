import { Router } from 'express';
import * as budgetController from '../controllers/budgetController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { budgetCreateSchema, budgetUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', budgetController.list);
router.post('/', validate(budgetCreateSchema), budgetController.create);
router.put('/:id', validate(budgetUpdateSchema), budgetController.update);
router.delete('/:id', budgetController.remove);

export default router;
