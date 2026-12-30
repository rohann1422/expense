import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { categoryCreateSchema, categoryUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', categoryController.list);
router.post('/', validate(categoryCreateSchema), categoryController.create);
router.put('/:id', validate(categoryUpdateSchema), categoryController.update);
router.delete('/:id', categoryController.remove);

export default router;
