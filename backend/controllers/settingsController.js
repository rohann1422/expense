import { asyncHandler } from '../utils/errors.js';
import * as settingsService from '../services/settingsService.js';

export const get = asyncHandler(async (req, res) => {
  const data = await settingsService.getSettings(req.userId);
  res.status(200).json({ success: true, data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await settingsService.updateSettings(req.userId, req.body);
  res.status(200).json({ success: true, message: 'Settings saved successfully.', data });
});
