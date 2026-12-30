import bcrypt from 'bcryptjs';
import {
  User,
  UserSettings,
  Transaction,
  Category,
  Budget,
  SavingsGoal,
  RecurringTransaction,
  PurchaseDecision,
  Notification,
  FinancialInsight,
} from '../models/index.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/errors.js';
import { toPaise } from '../utils/money.js';
import { startOfMonth, endOfMonth } from '../utils/dates.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateRandomToken,
} from '../utils/tokens.js';
import { seedDefaultCategoriesForUser } from '../utils/defaultCategories.js';
import {
  sendEmail,
  buildVerificationEmail,
  buildResetPasswordEmail,
} from '../utils/email.js';
import { logAudit } from './auditService.js';

const SALT_ROUNDS = 12;

async function issueSessionTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshHash = hashToken(refreshToken);

  await User.updateOne(
    { _id: user._id },
    {
      $push: {
        refreshTokensHash: {
          $each: [{ tokenHash: refreshHash, createdAt: new Date() }],
          $slice: -10,
        },
      },
    }
  );

  return { accessToken, refreshToken };
}

export async function registerUser({ name, email, password }, req) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const rawVerifyToken = generateRandomToken(32);

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  await Promise.all([
    UserSettings.create({ userId: user._id }),
    seedDefaultCategoriesForUser(user._id),
  ]);

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
  const mail = buildVerificationEmail(user.name, verifyUrl);
  sendEmail({ to: user.email, ...mail }).catch(() => {});

  const { accessToken, refreshToken } = await issueSessionTokens(user);
  await logAudit({ userId: user._id, action: 'AUTH_REGISTER', entityType: 'User', entityId: user._id, req });

  const settings = await UserSettings.findOne({ userId: user._id });
  return {
    user: user.toJSON(),
    settings,
    accessToken,
    refreshToken,
    ...(env.nodeEnv !== 'production' ? { devVerificationToken: rawVerifyToken } : {}),
  };
}

export async function loginUser({ email, password }, req) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await logAudit({
      userId: user._id,
      action: 'AUTH_LOGIN_FAILED',
      entityType: 'User',
      entityId: user._id,
      req,
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  const { accessToken, refreshToken } = await issueSessionTokens(user);
  await logAudit({ userId: user._id, action: 'AUTH_LOGIN', entityType: 'User', entityId: user._id, req });

  const settings = await UserSettings.findOne({ userId: user._id });
  return {
    user: user.toJSON(),
    settings,
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing.');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new ApiError(401, 'Invalid refresh token.');
  }

  const user = await User.findById(payload.sub).select('+refreshTokensHash');
  if (!user) {
    throw new ApiError(401, 'User account not found.');
  }

  if ((user.tokenVersion || 0) !== (payload.tv || 0)) {
    throw new ApiError(401, 'Session has been revoked.');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const exists = (user.refreshTokensHash || []).some((t) => t.tokenHash === tokenHash);
  if (!exists) {
    throw new ApiError(401, 'Refresh token is no longer valid.');
  }

  // Rotate refresh token
  await User.updateOne(
    { _id: user._id },
    { $pull: { refreshTokensHash: { tokenHash } } }
  );

  const tokens = await issueSessionTokens(user);
  return { user: user.toJSON(), ...tokens };
}

export async function logoutUser(userId, rawRefreshToken, req) {
  if (userId && rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    await User.updateOne(
      { _id: userId },
      { $pull: { refreshTokensHash: { tokenHash } } }
    );
  }
  if (userId) {
    await logAudit({ userId, action: 'AUTH_LOGOUT', entityType: 'User', entityId: userId, req });
  }
}

export async function logoutAllSessions(userId, req) {
  await User.updateOne(
    { _id: userId },
    { $inc: { tokenVersion: 1 }, $set: { refreshTokensHash: [] } }
  );
  await logAudit({
    userId,
    action: 'AUTH_LOGOUT_ALL',
    entityType: 'User',
    entityId: userId,
    req,
  });
}

export async function forgotPassword(email, req) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  // Always return generic message to avoid email enumeration
  const genericResponse = {
    message: 'If an account with that email exists, a password reset link has been sent.',
  };
  if (!user) return genericResponse;

  const rawToken = generateRandomToken(32);
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  const mail = buildResetPasswordEmail(user.name, resetUrl);
  sendEmail({ to: user.email, ...mail }).catch(() => {});

  await logAudit({
    userId: user._id,
    action: 'AUTH_FORGOT_PASSWORD',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return {
    ...genericResponse,
    ...(env.nodeEnv !== 'production' ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPassword({ token, password }, req) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordHash');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.refreshTokensHash = [];
  await user.save();

  await logAudit({
    userId: user._id,
    action: 'AUTH_PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return { message: 'Password reset successful. Please sign in with your new password.' };
}

export async function verifyEmail(token, req) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  await logAudit({
    userId: user._id,
    action: 'AUTH_EMAIL_VERIFIED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return { message: 'Email verified successfully!', user: user.toJSON() };
}

export async function changePassword(userId, { currentPassword, newPassword }, req) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found.');

  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.refreshTokensHash = [];
  await user.save();

  const tokens = await issueSessionTokens(user);
  await logAudit({
    userId: user._id,
    action: 'AUTH_CHANGE_PASSWORD',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return { message: 'Password updated successfully.', ...tokens };
}

export async function completeOnboarding(userId, data, req) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found.');

  if (data.name) user.name = data.name;
  user.occupation = data.occupation || user.occupation;
  user.monthlyIncome = toPaise(data.monthlyIncome || 0);
  user.preferredCurrency = data.preferredCurrency || user.preferredCurrency;
  user.salaryDate = data.salaryDate || user.salaryDate;
  user.financialGoals = data.financialGoals || user.financialGoals;
  user.onboardingCompleted = true;
  await user.save();

  await UserSettings.findOneAndUpdate(
    { userId },
    { $set: { currency: user.preferredCurrency } },
    { upsert: true, new: true }
  );

  // Seed default categories + any custom categories requested during onboarding
  await seedDefaultCategoriesForUser(userId);
  if (Array.isArray(data.customCategories) && data.customCategories.length > 0) {
    for (const c of data.customCategories) {
      try {
        await Category.create({
          userId,
          name: c.name,
          type: 'expense',
          icon: c.icon || 'Tag',
          color: c.color || '#10B981',
          isDefault: false,
          isActive: true,
        });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  }

  // Create initial overall monthly budget if provided
  if (data.monthlyBudget && data.monthlyBudget > 0) {
    const start = startOfMonth(new Date());
    const end = endOfMonth(new Date());
    const existingOverall = await Budget.findOne({
      userId,
      categoryId: null,
      periodType: 'monthly',
      isActive: true,
      startDate: { $lte: end },
      endDate: { $gte: start },
    });
    if (!existingOverall) {
      await Budget.create({
        userId,
        name: 'Monthly Overall Budget',
        categoryId: null,
        budgetAmount: toPaise(data.monthlyBudget),
        periodType: 'monthly',
        startDate: start,
        endDate: end,
      });
    } else {
      existingOverall.budgetAmount = toPaise(data.monthlyBudget);
      await existingOverall.save();
    }
  }

  await logAudit({
    userId,
    action: 'ONBOARDING_COMPLETED',
    entityType: 'User',
    entityId: userId,
    req,
  });

  const [settings, categories] = await Promise.all([
    UserSettings.findOne({ userId }),
    Category.find({ userId, isActive: true }).sort({ isDefault: -1, name: 1 }),
  ]);

  return { user: user.toJSON(), settings, categories };
}

export async function getCurrentUserBundle(userId) {
  const [user, settings, categories] = await Promise.all([
    User.findById(userId),
    UserSettings.findOne({ userId }),
    Category.find({ userId, isActive: true }).sort({ isDefault: -1, name: 1 }),
  ]);
  if (!user) throw new ApiError(404, 'User not found.');
  let userSettings = settings;
  if (!userSettings) {
    userSettings = await UserSettings.create({ userId });
  }
  return { user: user.toJSON(), settings: userSettings, categories };
}

export async function exportPersonalData(userId) {
  const [
    user,
    settings,
    categories,
    transactions,
    budgets,
    savingsGoals,
    recurringTransactions,
    purchaseDecisions,
    notifications,
    insights,
  ] = await Promise.all([
    User.findById(userId).lean(),
    UserSettings.findOne({ userId }).lean(),
    Category.find({ userId }).lean(),
    Transaction.find({ userId }).sort({ transactionDate: -1 }).lean(),
    Budget.find({ userId }).lean(),
    SavingsGoal.find({ userId }).lean(),
    RecurringTransaction.find({ userId }).lean(),
    PurchaseDecision.find({ userId }).lean(),
    Notification.find({ userId }).lean(),
    FinancialInsight.find({ userId }).lean(),
  ]);

  if (user) {
    delete user.passwordHash;
    delete user.refreshTokensHash;
    delete user.passwordResetTokenHash;
    delete user.emailVerificationTokenHash;
  }

  return {
    exportedAt: new Date().toISOString(),
    application: 'PennyWise',
    user,
    settings,
    categories,
    transactions,
    budgets,
    savingsGoals,
    recurringTransactions,
    purchaseDecisions,
    notifications,
    insights,
  };
}

export async function deleteAccount(userId, password, req) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found.');
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(400, 'Password confirmation is incorrect.');
  }

  await logAudit({
    userId,
    action: 'ACCOUNT_DELETED',
    entityType: 'User',
    entityId: userId,
    metadata: { email: user.email },
    req,
  });

  await Promise.all([
    Transaction.deleteMany({ userId }),
    Category.deleteMany({ userId }),
    Budget.deleteMany({ userId }),
    SavingsGoal.deleteMany({ userId }),
    RecurringTransaction.deleteMany({ userId }),
    PurchaseDecision.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    FinancialInsight.deleteMany({ userId }),
    UserSettings.deleteMany({ userId }),
    User.deleteOne({ _id: userId }),
  ]);

  return { deleted: true, message: 'Your account and all financial data have been permanently deleted.' };
}
