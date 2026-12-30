import { Router } from 'express';
import * as recurringController from '../controllers/recurringController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { recurringCreateSchema, recurringUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', recurringController.list);
router.post('/process', recurringController.processDue);
router.post('/', validate(recurringCreateSchema), recurringController.create);
router.put('/:id', validate(recurringUpdateSchema), recurringController.update);
router.delete('/:id', recurringController.remove);

export default router;
