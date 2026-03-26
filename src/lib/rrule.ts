import { RRule } from "rrule";
import { Event } from "@/types";

/**
 * Expand recurring event occurrences within a date range.
 * Returns a list of "virtual" event objects, one per occurrence.
 */
export function expandRecurringEvents(
  events: Event[],
  rangeStart: Date,
  rangeEnd: Date
): Event[] {
  const result: Event[] = [];

  for (const event of events) {
    if (!event.rrule) {
      result.push(event);
      continue;
    }

    try {
      const dtstart = new Date(event.starts_at);
      const rule = RRule.fromString(
        `DTSTART:${dtstart.toISOString().replace(/[-:]/g, "").split(".")[0]}Z\nRRULE:${event.rrule}`
      );

      const occurrences = rule.between(rangeStart, rangeEnd, true);

      for (const occ of occurrences) {
        const durationMs = event.ends_at
          ? new Date(event.ends_at).getTime() - dtstart.getTime()
          : 0;

        result.push({
          ...event,
          starts_at: occ.toISOString(),
          ends_at: event.ends_at
            ? new Date(occ.getTime() + durationMs).toISOString()
            : null,
        });
      }
    } catch {
      // If RRULE is malformed, include the base event
      result.push(event);
    }
  }

  return result.sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
  );
}
