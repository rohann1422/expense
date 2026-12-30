import { Router } from 'express';
import authRoutes from './authRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import incomeRoutes from './incomeRoutes.js';
import budgetRoutes from './budgetRoutes.js';
import savingsRoutes from './savingsRoutes.js';
import recurringRoutes from './recurringRoutes.js';
import insightRoutes from './insightRoutes.js';
import purchaseAssistantRoutes from './purchaseAssistantRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import reportRoutes from './reportRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import { getDbStatus } from '../config/db.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'PennyWise API',
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: getDbStatus(),
  });
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);
router.use('/income', incomeRoutes);
router.use('/budgets', budgetRoutes);
router.use('/savings-goals', savingsRoutes);
router.use('/recurring', recurringRoutes);
router.use('/insights', insightRoutes);
router.use('/purchase-assistant', purchaseAssistantRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/settings', settingsRoutes);

export default router;
