import { createClient } from "@/lib/supabase";

export interface GCalEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  recurrence?: string[];
}

/**
 * Fetch events from Google Calendar API using an access token.
 */
export async function fetchGCalEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string
): Promise<GCalEvent[]> {
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: "false",
    maxResults: "250",
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    throw new Error(`Google Calendar API error: ${res.status}`);
  }

  const data = await res.json();
  return data.items ?? [];
}

/**
 * Import Google Calendar events into the events table for a family member.
 * Skips events that already exist (by gcal_event_id).
 */
export async function importGCalEvents(
  familyMemberId: string,
  familyId: string,
  gcalEvents: GCalEvent[]
): Promise<number> {
  const supabase = createClient();

  // Fetch existing gcal_event_ids to skip duplicates
  const { data: existing } = await supabase
    .from("events")
    .select("gcal_event_id")
    .eq("family_id", familyId)
    .not("gcal_event_id", "is", null);

  const existingIds = new Set(
    (existing ?? []).map((e: { gcal_event_id: string }) => e.gcal_event_id)
  );

  const toInsert = gcalEvents
    .filter((e) => !existingIds.has(e.id))
    .map((e) => {
      const allDay = !e.start.dateTime;
      const startsAt = e.start.dateTime ?? e.start.date ?? "";
      const endsAt = e.end.dateTime ?? e.end.date ?? null;
      const rrule =
        e.recurrence
          ?.find((r) => r.startsWith("RRULE:"))
          ?.replace("RRULE:", "") ?? null;

      return {
        family_id: familyId,
        created_by: familyMemberId,
        assigned_to: null,
        title: e.summary ?? "Untitled",
        description: e.description ?? null,
        category: "event" as const,
        starts_at: startsAt,
        ends_at: endsAt,
        all_day: allDay,
        rrule,
        gcal_event_id: e.id,
        gcal_synced_at: new Date().toISOString(),
      };
    });

  if (toInsert.length === 0) return 0;

  const { error } = await supabase.from("events").insert(toInsert);
  if (error) throw new Error(error.message);

  return toInsert.length;
}
