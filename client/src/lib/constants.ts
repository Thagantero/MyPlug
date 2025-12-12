import {
  Wrench,
  Zap,
  Building,
  Hammer,
  Car,
  BookOpen,
  ChefHat,
  Truck,
  Paintbrush,
  Sparkles,
  Flower2,
  Flame,
  Scissors,
  Camera,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";

export interface CategoryInfo {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    id: "plumber",
    label: "Plumber",
    icon: Wrench,
    description: "Pipe repairs, installations, leaks",
  },
  {
    id: "electrician",
    label: "Electrician",
    icon: Zap,
    description: "Wiring, installations, repairs",
  },
  {
    id: "mason",
    label: "Mason",
    icon: Building,
    description: "Brickwork, concrete, construction",
  },
  {
    id: "carpenter",
    label: "Carpenter",
    icon: Hammer,
    description: "Furniture, woodwork, repairs",
  },
  {
    id: "mechanic",
    label: "Mechanic",
    icon: Car,
    description: "Vehicle repairs, maintenance",
  },
  {
    id: "tutor",
    label: "Tutor",
    icon: BookOpen,
    description: "Teaching, tutoring, lessons",
  },
  {
    id: "chef",
    label: "Chef",
    icon: ChefHat,
    description: "Cooking, catering, events",
  },
  {
    id: "driver",
    label: "Driver",
    icon: Truck,
    description: "Transportation, delivery",
  },
  {
    id: "painter",
    label: "Painter",
    icon: Paintbrush,
    description: "Interior, exterior painting",
  },
  {
    id: "cleaner",
    label: "Cleaner",
    icon: Sparkles,
    description: "Cleaning, sanitization",
  },
  {
    id: "gardener",
    label: "Gardener",
    icon: Flower2,
    description: "Landscaping, lawn care",
  },
  {
    id: "welder",
    label: "Welder",
    icon: Flame,
    description: "Metal work, fabrication",
  },
  {
    id: "tailor",
    label: "Tailor",
    icon: Scissors,
    description: "Clothing, alterations",
  },
  {
    id: "photographer",
    label: "Photographer",
    icon: Camera,
    description: "Events, portraits, media",
  },
  {
    id: "other",
    label: "Other",
    icon: MoreHorizontal,
    description: "Other services",
  },
];

export const DISTRICTS = [
  "Kiserian",
  "Matasia",
  "Nkoroi",
  "Ronga",
  "Ngong",
  "Vet",
  "Bul",
  "Karen",
  "Bomas",
  "Kibiko",
];

export const PRICE_UNITS = [
  { value: "per_hour", label: "Per Hour" },
  { value: "per_day", label: "Per Day" },
  { value: "per_job", label: "Per Job" },
  { value: "negotiable", label: "Negotiable" },
];

export function getCategoryInfo(categoryId: string): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.id === categoryId);
}

export function formatPrice(
  min?: string | number | null,
  max?: string | number | null,
  unit?: string | null,
): string {
  if (!min && !max) return "Price on request";

  const minNum = min ? Number(min) : null;
  const maxNum = max ? Number(max) : null;

  const unitLabel = PRICE_UNITS.find((u) => u.value === unit)?.label || "";

  if (minNum && maxNum) {
    return `KES ${minNum.toLocaleString()} - ${maxNum.toLocaleString()} ${unitLabel}`;
  } else if (minNum) {
    return `From KES ${minNum.toLocaleString()} ${unitLabel}`;
  } else if (maxNum) {
    return `Up to KES ${maxNum.toLocaleString()} ${unitLabel}`;
  }
  return "Price on request";
}

export function formatTimeAgo(date: Date | string): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return past.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
