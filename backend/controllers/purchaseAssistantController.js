import { asyncHandler } from '../utils/errors.js';
import * as purchaseService from '../services/purchaseAssistantService.js';

export const evaluate = asyncHandler(async (req, res) => {
  const result = await purchaseService.evaluatePurchase(
    req.userId,
    req.body,
    req.user.preferredCurrency || 'INR'
  );
  res.status(201).json({ success: true, data: result });
});

export const history = asyncHandler(async (req, res) => {
  const items = await purchaseService.listPurchaseDecisions(
    req.userId,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data: items });
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await purchaseService.getPurchaseDecisionById(
    req.userId,
    req.params.id,
    req.user.preferredCurrency || 'INR'
  );
  res.status(200).json({ success: true, data: item });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const item = await purchaseService.updatePurchaseDecisionStatus(
    req.userId,
    req.params.id,
    req.body.decisionStatus
  );
  res.status(200).json({ success: true, message: 'Decision status updated.', data: item });
});

export const remove = asyncHandler(async (req, res) => {
  await purchaseService.deletePurchaseDecision(req.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Evaluation deleted.' });
});
