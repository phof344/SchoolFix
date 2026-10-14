import {
  Armchair,
  Droplets,
  Monitor,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { TicketCategory } from "@/lib/types/database";

const CATEGORY_META: Record<TicketCategory, { label: string; icon: LucideIcon }> = {
  electrical: { label: "Electrical", icon: Zap },
  plumbing: { label: "Plumbing", icon: Droplets },
  furniture: { label: "Furniture", icon: Armchair },
  ac: { label: "Air Conditioning", icon: Wind },
  it_equipment: { label: "IT Equipment", icon: Monitor },
  other: { label: "Other", icon: Wrench },
};

export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_META) as TicketCategory[]).map((value) => ({
  value,
  label: CATEGORY_META[value].label,
}));

export function getCategoryMeta(category: string): {
  label: string;
  icon: LucideIcon;
} {
  return CATEGORY_META[category as TicketCategory] ?? CATEGORY_META.other;
}

export function getCategoryLabel(category: string): string {
  return getCategoryMeta(category).label;
}
