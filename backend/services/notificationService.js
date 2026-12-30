import { Notification } from '../models/Notification.js';
import { UserSettings } from '../models/UserSettings.js';
import { User } from '../models/User.js';
import { sendEmail } from '../utils/email.js';
import { ApiError } from '../utils/errors.js';

const TYPE_TO_PREF = {
  budget_warning: 'budgetAlerts',
  budget_exceeded: 'budgetAlerts',
  unusual_spending: 'spendingAlerts',
  recurring_due: 'recurringReminders',
  savings_milestone: 'savingsMilestones',
  monthly_report: 'monthlyReports',
};

export async function createNotification({
  userId,
  title,
  message,
  type = 'system',
  relatedEntityId = null,
  relatedEntityType = '',
  dedupeKey = undefined,
  sendEmailIfEnabled = false,
}) {
  const settings = await UserSettings.findOne({ userId }).lean();
  const prefKey = TYPE_TO_PREF[type];
  if (
    prefKey &&
    settings?.notificationPreferences &&
    settings.notificationPreferences[prefKey] === false
  ) {
    return null;
  }

  try {
    const doc = await Notification.create({
      userId,
      title,
      message,
      type,
      relatedEntityId,
      relatedEntityType,
      dedupeKey,
    });

    if (
      sendEmailIfEnabled &&
      settings?.notificationPreferences?.emailNotifications !== false
    ) {
      const user = await User.findById(userId).select('email name').lean();
      if (user?.email) {
        sendEmail({
          to: user.email,
          subject: `[PennyWise] ${title}`,
          text: `${message}\n\n— PennyWise`,
          html: `<div style="font-family:Inter,sans-serif;padding:20px;background:#F7F9FC"><div style="background:#fff;padding:24px;border-radius:10px;border:1px solid #e5e7eb"><h3 style="color:#14213D;margin:0 0 8px">${title}</h3><p style="color:#202938;margin:0">${message}</p></div></div>`,
        }).catch(() => {});
      }
    }

    return doc;
  } catch (err) {
    // Ignore duplicate key errors caused by dedupeKey (prevents spam)
    if (err.code === 11000) {
      return null;
    }
    throw err;
  }
}

export async function listNotifications(userId, { unreadOnly = false, type, page = 1, limit = 30 } = {}) {
  const filter = { userId };
  if (unreadOnly) filter.isRead = false;
  if (type) filter.type = type;

  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(100, Math.max(1, Number(limit) || 30));

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
  };
}

export async function markNotificationRead(userId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!updated) throw new ApiError(404, 'Notification not found.');
  return updated;
}

export async function markAllNotificationsRead(userId) {
  const res = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );
  return { modifiedCount: res.modifiedCount };
}

export async function deleteNotification(userId, notificationId) {
  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    userId,
  });
  if (!deleted) throw new ApiError(404, 'Notification not found.');
  return { deleted: true };
}
