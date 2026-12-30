import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 50,
    },
    type: {
      type: String,
      enum: ['expense', 'income'],
      default: 'expense',
    },
    icon: {
      type: String,
      default: 'Tag',
      maxlength: 40,
    },
    color: {
      type: String,
      default: '#10B981',
      match: /^#[0-9A-Fa-f]{6}$/,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

categorySchema.index(
  { userId: 1, name: 1, type: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export const Category = mongoose.model('Category', categorySchema, 'categories');
