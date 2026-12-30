import { asyncHandler } from '../utils/errors.js';
import * as notificationService from '../services/notificationService.js';

export const list = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications(req.userId, {
    unreadOnly: req.query.unreadOnly === 'true',
    type: req.query.type,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ success: true, data });
});

export const markRead = asyncHandler(async (req, res) => {
  const item = await notificationService.markNotificationRead(req.userId, req.params.id);
  res.status(200).json({ success: true, data: item });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsRead(req.userId);
  res.status(200).json({ success: true, message: 'All notifications marked as read.', data: result });
});

export const remove = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Notification deleted.' });
});
