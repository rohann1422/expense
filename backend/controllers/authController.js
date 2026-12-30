import { asyncHandler } from '../utils/errors.js';
import {
  setAuthCookies,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
} from '../utils/tokens.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, req);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user: result.user,
      settings: result.settings,
      accessToken: result.accessToken,
      ...(result.devVerificationToken
        ? { devVerificationToken: result.devVerificationToken }
        : {}),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, req);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      user: result.user,
      settings: result.settings,
      accessToken: result.accessToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(
    req.userId || null,
    req.cookies?.[REFRESH_COOKIE_NAME] || null,
    req
  );
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Signed out successfully.' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllSessions(req.userId, req);
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: 'Signed out from all active sessions.',
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  const result = await authService.refreshSession(rawToken);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.status(200).json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email, req);
  res.status(200).json({ success: true, ...result });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body, req);
  clearAuthCookies(res);
  res.status(200).json({ success: true, ...result });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const token = req.body?.token || req.query?.token;
  const result = await authService.verifyEmail(token, req);
  res.status(200).json({ success: true, ...result });
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.userId, req.body, req);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.status(200).json({
    success: true,
    message: result.message,
    data: { accessToken: result.accessToken },
  });
});

export const me = asyncHandler(async (req, res) => {
  const bundle = await authService.getCurrentUserBundle(req.userId);
  res.status(200).json({ success: true, data: bundle });
});

export const onboarding = asyncHandler(async (req, res) => {
  const bundle = await authService.completeOnboarding(req.userId, req.body, req);
  res.status(200).json({
    success: true,
    message: 'Onboarding completed! Welcome to PennyWise.',
    data: bundle,
  });
});

export const exportData = asyncHandler(async (req, res) => {
  const payload = await authService.exportPersonalData(req.userId);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="pennywise-personal-data.json"');
  res.status(200).send(JSON.stringify(payload, null, 2));
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const result = await authService.deleteAccount(req.userId, req.body.password, req);
  clearAuthCookies(res);
  res.status(200).json({ success: true, ...result });
});
