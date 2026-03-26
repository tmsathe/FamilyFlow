"use client";

import { EventCategory, TemporalFilter } from "@/types";
import { ALL_CATEGORIES, CATEGORY_LABELS, cn } from "@/lib/utils";

interface FilterBarProps {
  temporalFilter: TemporalFilter;
  selectedCategories: EventCategory[];
  onTemporalChange: (filter: TemporalFilter) => void;
  onCategoryToggle: (category: EventCategory) => void;
}

const TEMPORAL_OPTIONS: { value: TemporalFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "3days", label: "3 Days" },
  { value: "7days", label: "7 Days" },
  { value: "month", label: "Month" },
];

const CATEGORY_DOT: Record<EventCategory, string> = {
  pet: "bg-orange-400",
  sport: "bg-blue-500",
  school: "bg-violet-500",
  birthday: "bg-pink-400",
  event: "bg-emerald-500",
  food: "bg-yellow-500",
  grocery: "bg-lime-500",
  recipe: "bg-amber-600",
};

export function FilterBar({
  temporalFilter,
  selectedCategories,
  onTemporalChange,
  onCategoryToggle,
}: FilterBarProps) {
  const allSelected = selectedCategories.length === 0;

  function handleAllCategories() {
    // Clear all = show all
    ALL_CATEGORIES.forEach((c) => {
      if (selectedCategories.includes(c)) onCategoryToggle(c);
    });
  }

  return (
    <div className="space-y-3 px-4 py-3 bg-white border-b border-slate-100">
      {/* Temporal pills */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
        {TEMPORAL_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => onTemporalChange(value)}
            className={cn(
              "shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
              temporalFilter === value
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
        <button
          onClick={handleAllCategories}
          className={cn(
            "shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors",
            allSelected
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          All
        </button>
        {ALL_CATEGORIES.map((cat) => {
          const active = selectedCategories.includes(cat);
          return (
            <button
              key={cat}
              onClick={() => onCategoryToggle(cat)}
              className={cn(
                "shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors border",
                active
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              )}
            >
              <span className={cn("h-2 w-2 rounded-full shrink-0", CATEGORY_DOT[cat])} />
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
