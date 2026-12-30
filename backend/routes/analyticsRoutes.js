import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/monthly', analyticsController.monthly);
router.get('/yearly', analyticsController.yearly);
router.get('/category', analyticsController.category);
router.get('/income-expense', analyticsController.incomeExpense);
router.get('/calendar', analyticsController.calendar);

export default router;
