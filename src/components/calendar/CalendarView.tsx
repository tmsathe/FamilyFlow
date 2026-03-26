"use client";

import { useMemo } from "react";
import { format, isToday, isTomorrow } from "date-fns";
import { Event, EventCategory, FamilyMember, TemporalFilter } from "@/types";
import { expandRecurringEvents } from "@/lib/rrule";
import { EventCard } from "./EventCard";
import { CalendarDays } from "lucide-react";

interface CalendarViewProps {
  events: Event[];
  members: FamilyMember[];
  temporalFilter: TemporalFilter;
  selectedCategories: EventCategory[];
  onEventClick: (event: Event) => void;
}

function getDateRange(filter: TemporalFilter): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  switch (filter) {
    case "today":
      end.setHours(23, 59, 59, 999);
      break;
    case "3days":
      end.setDate(end.getDate() + 2);
      end.setHours(23, 59, 59, 999);
      break;
    case "7days":
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      break;
    case "month":
      end.setDate(end.getDate() + 29);
      end.setHours(23, 59, 59, 999);
      break;
  }
  return { start, end };
}

function dayLabel(date: Date): string {
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEEE, MMM d");
}

export function CalendarView({
  events,
  members,
  temporalFilter,
  selectedCategories,
  onEventClick,
}: CalendarViewProps) {
  const { start, end } = getDateRange(temporalFilter);

  const filtered = useMemo(() => {
    const expanded = expandRecurringEvents(events, start, end);

    return expanded.filter((e) => {
      const eventDate = new Date(e.starts_at);
      if (eventDate < start || eventDate > end) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(e.category)) {
        return false;
      }
      return true;
    });
  }, [events, start, end, selectedCategories]);

  // Group by day
  const grouped = useMemo(() => {
    const map = new Map<string, { date: Date; events: Event[] }>();
    for (const e of filtered) {
      const d = new Date(e.starts_at);
      const key = format(d, "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, { date: d, events: [] });
      map.get(key)!.events.push(e);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  if (grouped.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <CalendarDays className="h-12 w-12 mb-3 opacity-30" />
        <p className="text-sm font-medium">No events</p>
        <p className="text-xs mt-1">Tap + to add one</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {grouped.map(([key, { date, events: dayEvents }]) => (
        <div key={key} className="px-4 py-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
            {dayLabel(date)}
          </p>
          <div className="space-y-2">
            {dayEvents.map((event, idx) => (
              <EventCard
                key={`${event.id}-${idx}`}
                event={event}
                members={members}
                onClick={onEventClick}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
