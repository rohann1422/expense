import { asyncHandler } from '../utils/errors.js';
import * as categoryService from '../services/categoryService.js';

export const list = asyncHandler(async (req, res) => {
  const items = await categoryService.listCategories(req.userId, {
    type: req.query.type,
    includeInactive: req.query.includeInactive === 'true',
  });
  res.status(200).json({ success: true, data: items });
});

export const create = asyncHandler(async (req, res) => {
  const item = await categoryService.createCategory(req.userId, req.body);
  res.status(201).json({ success: true, message: 'Category created.', data: item });
});

export const update = asyncHandler(async (req, res) => {
  const item = await categoryService.updateCategory(req.userId, req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Category updated.', data: item });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await categoryService.deleteCategory(req.userId, req.params.id);
  res.status(200).json({ success: true, ...result });
});
