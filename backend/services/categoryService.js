import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/errors.js';
import { seedDefaultCategoriesForUser } from '../utils/defaultCategories.js';

export async function listCategories(userId, { type, includeInactive = false } = {}) {
  const filter = { userId };
  if (type) filter.type = type;
  if (!includeInactive) filter.isActive = true;

  let categories = await Category.find(filter).sort({ isDefault: -1, name: 1 }).lean();
  if (categories.length === 0 && !includeInactive) {
    categories = await seedDefaultCategoriesForUser(userId);
    if (type) categories = categories.filter((c) => c.type === type);
  }
  return categories;
}

export async function createCategory(userId, data) {
  const existing = await Category.findOne({
    userId,
    type: data.type || 'expense',
    name: { $regex: `^${data.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });
  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      existing.icon = data.icon || existing.icon;
      existing.color = data.color || existing.color;
      await existing.save();
      return existing;
    }
    throw new ApiError(409, `Category "${data.name}" already exists.`);
  }
  return Category.create({
    userId,
    name: data.name,
    type: data.type || 'expense',
    icon: data.icon || 'Tag',
    color: data.color || '#10B981',
    isDefault: false,
    isActive: true,
  });
}

export async function updateCategory(userId, categoryId, data) {
  const cat = await Category.findOne({ _id: categoryId, userId });
  if (!cat) throw new ApiError(404, 'Category not found.');
  Object.assign(cat, data);
  await cat.save();
  return cat;
}

export async function deleteCategory(userId, categoryId) {
  const cat = await Category.findOne({ _id: categoryId, userId });
  if (!cat) throw new ApiError(404, 'Category not found.');

  const usedCount = await Transaction.countDocuments({ userId, categoryId });
  if (usedCount > 0) {
    // Soft deactivate so historical transactions keep their category label
    cat.isActive = false;
    await cat.save();
    return { deactivated: true, message: 'Category is used by existing transactions and was archived.' };
  }

  await Category.deleteOne({ _id: categoryId, userId });
  return { deleted: true, message: 'Category deleted successfully.' };
}

export async function verifyUserCategory(userId, categoryId) {
  const cat = await Category.findOne({ _id: categoryId, userId });
  if (!cat) {
    throw new ApiError(400, 'Selected category does not exist for your account.');
  }
  return cat;
}
