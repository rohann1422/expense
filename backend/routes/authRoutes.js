import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter, sensitiveLimiter } from '../middleware/rateLimiter.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  onboardingSchema,
} from '../validators/schemas.js';
import { z } from 'zod';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/forgot-password', sensitiveLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', sensitiveLimiter, validate(resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.get('/verify-email', authController.verifyEmail);

router.get('/me', authenticate, authController.me);
router.post('/onboarding', authenticate, validate(onboardingSchema), authController.onboarding);
router.post('/change-password', authenticate, sensitiveLimiter, validate(changePasswordSchema), authController.changePassword);
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/export-data', authenticate, sensitiveLimiter, authController.exportData);
router.delete(
  '/account',
  authenticate,
  sensitiveLimiter,
  validate(z.object({ password: z.string().min(1, 'Password is required to delete account') })),
  authController.deleteAccount
);

export default router;
