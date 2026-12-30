import { Router } from 'express';
import * as insightController from '../controllers/insightController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiQuestionSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', insightController.getInsights);
router.get('/spending-patterns', insightController.getSpendingPatterns);
router.get('/category-comparison', insightController.getCategoryComparison);
router.post('/ask', validate(aiQuestionSchema), insightController.askAssistant);

export default router;
