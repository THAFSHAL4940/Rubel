import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Dog,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Music,
  Plane,
  Repeat,
  Shirt,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';

const ICON_MAP: Record<string, ComponentType<LucideProps>> = {
  utensils: Utensils,
  car: Car,
  zap: Zap,
  'shopping-bag': ShoppingBag,
  repeat: Repeat,
  'heart-pulse': HeartPulse,
  'trending-up': TrendingUp,
  tag: Tag,
  home: Home,
  'graduation-cap': GraduationCap,
  plane: Plane,
  coffee: Coffee,
  gift: Gift,
  'gamepad-2': Gamepad2,
  music: Music,
  'book-open': BookOpen,
  briefcase: Briefcase,
  dog: Dog,
  dumbbell: Dumbbell,
  smartphone: Smartphone,
  wifi: Wifi,
  wallet: Wallet,
  landmark: Landmark,
  shirt: Shirt,
};

interface CategoryIconProps extends LucideProps {
  name: string;
}

export function CategoryIcon({ name, ...props }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon {...props} />;
}
