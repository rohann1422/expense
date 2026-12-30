import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from '../config/constants.js';
import { Category } from '../models/Category.js';

export async function seedDefaultCategoriesForUser(userId) {
  const existing = await Category.find({ userId }).select('name type').lean();
  const existingKeys = new Set(existing.map((c) => `${c.type}:${c.name.toLowerCase()}`));

  const docs = [];
  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    if (!existingKeys.has(`expense:${cat.name.toLowerCase()}`)) {
      docs.push({
        userId,
        name: cat.name,
        type: 'expense',
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
        isActive: true,
      });
    }
  }
  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    if (!existingKeys.has(`income:${cat.name.toLowerCase()}`)) {
      docs.push({
        userId,
        name: cat.name,
        type: 'income',
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
        isActive: true,
      });
    }
  }

  if (docs.length > 0) {
    try {
      await Category.insertMany(docs, { ordered: false });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  return Category.find({ userId, isActive: true }).sort({ isDefault: -1, name: 1 });
}
