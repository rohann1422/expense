import { Router } from 'express';
import * as transactionController from '../controllers/transactionController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { receiptUpload } from '../middleware/upload.js';
import { transactionCreateSchema, transactionUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/summary', transactionController.summary);
router.get('/', transactionController.list);
router.post('/', receiptUpload.single('receipt'), validate(transactionCreateSchema), transactionController.create);
router.get('/:id', transactionController.getOne);
router.put('/:id', receiptUpload.single('receipt'), validate(transactionUpdateSchema), transactionController.update);
router.delete('/:id', transactionController.remove);

export default router;
