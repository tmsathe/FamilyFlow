import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { EventCategory } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  pet: "bg-orange-400",
  sport: "bg-blue-500",
  school: "bg-violet-500",
  birthday: "bg-pink-400",
  event: "bg-emerald-500",
  food: "bg-yellow-500",
  grocery: "bg-lime-500",
  recipe: "bg-amber-600",
};

export const CATEGORY_TEXT_COLORS: Record<EventCategory, string> = {
  pet: "text-orange-400",
  sport: "text-blue-500",
  school: "text-violet-500",
  birthday: "text-pink-400",
  event: "text-emerald-500",
  food: "text-yellow-500",
  grocery: "text-lime-500",
  recipe: "text-amber-600",
};

export const CATEGORY_BORDER_COLORS: Record<EventCategory, string> = {
  pet: "border-orange-400",
  sport: "border-blue-500",
  school: "border-violet-500",
  birthday: "border-pink-400",
  event: "border-emerald-500",
  food: "border-yellow-500",
  grocery: "border-lime-500",
  recipe: "border-amber-600",
};

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  pet: "Pet",
  sport: "Sport",
  school: "School",
  birthday: "Birthday",
  event: "Event",
  food: "Food",
  grocery: "Grocery",
  recipe: "Recipe",
};

export const ALL_CATEGORIES: EventCategory[] = [
  "pet",
  "sport",
  "school",
  "birthday",
  "event",
  "food",
  "grocery",
  "recipe",
];
