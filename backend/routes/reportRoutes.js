import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/export/csv', reportController.exportCsv);
router.get('/export/excel', reportController.exportExcel);
router.get('/export/pdf', reportController.exportPdf);

export default router;
