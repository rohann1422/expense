import { User } from '../models/User.js';
import { UserSettings } from '../models/UserSettings.js';
import { toPaise, fromPaise } from '../utils/money.js';
import { ApiError } from '../utils/errors.js';

export async function getSettings(userId) {
  const [user, existingSettings] = await Promise.all([
    User.findById(userId),
    UserSettings.findOne({ userId }),
  ]);
  if (!user) throw new ApiError(404, 'User not found.');
  const settings = existingSettings || (await UserSettings.create({ userId }));
  return {
    user: user.toJSON(),
    settings: {
      ...settings.toObject(),
      smallTransactionThresholdMajor: fromPaise(settings.smallTransactionThresholdPaise),
    },
  };
}

export async function updateSettings(userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found.');

  if (data.name !== undefined) user.name = data.name;
  if (data.phone !== undefined) user.phone = data.phone;
  if (data.profileImage !== undefined) user.profileImage = data.profileImage;
  if (data.occupation !== undefined) user.occupation = data.occupation;
  if (data.monthlyIncome !== undefined) user.monthlyIncome = toPaise(data.monthlyIncome);
  if (data.salaryDate !== undefined) user.salaryDate = data.salaryDate;
  if (data.preferredCurrency !== undefined) user.preferredCurrency = data.preferredCurrency;
  if (data.financialGoals !== undefined) user.financialGoals = data.financialGoals;
  await user.save();

  const settingsUpdate = {};
  if (data.theme !== undefined) settingsUpdate.theme = data.theme;
  if (data.currency !== undefined) {
    settingsUpdate.currency = data.currency;
    user.preferredCurrency = data.currency;
    await user.save();
  } else if (data.preferredCurrency !== undefined) {
    settingsUpdate.currency = data.preferredCurrency;
  }
  if (data.dateFormat !== undefined) settingsUpdate.dateFormat = data.dateFormat;
  if (data.budgetAlertThresholds !== undefined) {
    settingsUpdate.budgetAlertThresholds = [...new Set(data.budgetAlertThresholds)].sort((a, b) => a - b);
  }
  if (data.smallTransactionThreshold !== undefined) {
    settingsUpdate.smallTransactionThresholdPaise = toPaise(data.smallTransactionThreshold);
  }
  if (data.aiInsightsEnabled !== undefined) {
    settingsUpdate.aiInsightsEnabled = data.aiInsightsEnabled;
  }
  if (data.notificationPreferences) {
    for (const [k, v] of Object.entries(data.notificationPreferences)) {
      if (v !== undefined) {
        settingsUpdate[`notificationPreferences.${k}`] = Boolean(v);
      }
    }
  }

  const settings = await UserSettings.findOneAndUpdate(
    { userId },
    { $set: settingsUpdate },
    { upsert: true, new: true }
  );

  return {
    user: user.toJSON(),
    settings: {
      ...settings.toObject(),
      smallTransactionThresholdMajor: fromPaise(settings.smallTransactionThresholdPaise),
    },
  };
}
