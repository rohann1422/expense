import React from 'react';
import {
  Utensils,
  ShoppingBasket,
  Car,
  ShoppingBag,
  Home,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Plane,
  Repeat,
  TrendingUp,
  MoreHorizontal,
  Briefcase,
  Laptop,
  Building2,
  Gift,
  Award,
  PlusCircle,
  Tag,
  Smartphone,
  ShieldCheck,
  Target,
  Wallet,
} from 'lucide-react';

const ICON_MAP = {
  Utensils,
  ShoppingBasket,
  Car,
  ShoppingBag,
  Home,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Plane,
  Repeat,
  TrendingUp,
  MoreHorizontal,
  Briefcase,
  Laptop,
  Building2,
  Gift,
  Award,
  PlusCircle,
  Tag,
  Smartphone,
  ShieldCheck,
  Target,
  Wallet,
};

export function CategoryIcon({ name = 'Tag', color = '#EC4899', size = 18, className = '' }) {
  const Icon = ICON_MAP[name] || Tag;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl flex-shrink-0 ${className}`}
      style={{
        width: size + 16,
        height: size + 16,
        backgroundColor: `${color}1A`,
        color,
      }}
    >
      <Icon size={size} strokeWidth={2} />
    </span>
  );
}
