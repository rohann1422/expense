import { Router } from 'express';
import * as incomeController from '../controllers/incomeController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { incomeCreateSchema, incomeUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', incomeController.list);
router.post('/', validate(incomeCreateSchema), incomeController.create);
router.put('/:id', validate(incomeUpdateSchema), incomeController.update);
router.delete('/:id', incomeController.remove);

export default router;
