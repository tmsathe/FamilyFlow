"use client";

import { Event, FamilyMember } from "@/types";
import { CATEGORY_COLORS, CATEGORY_LABELS, cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { Repeat, MessageCircle, Clock } from "lucide-react";

interface EventCardProps {
  event: Event;
  members: FamilyMember[];
  onClick: (event: Event) => void;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function EventCard({ event, members, onClick }: EventCardProps) {
  const assignee = event.assigned_to
    ? members.find((m) => m.id === event.assigned_to)
    : null;

  const startTime = event.all_day
    ? "All day"
    : format(new Date(event.starts_at), "h:mm a");

  const endTime =
    !event.all_day && event.ends_at
      ? ` – ${format(new Date(event.ends_at), "h:mm a")}`
      : "";

  return (
    <button
      onClick={() => onClick(event)}
      className="w-full text-left group"
    >
      <div className="flex gap-3 p-3 rounded-xl border border-slate-100 bg-white hover:border-slate-300 hover:shadow-sm transition-all">
        {/* Category stripe */}
        <div
          className={cn(
            "w-1 rounded-full shrink-0 self-stretch",
            CATEGORY_COLORS[event.category]
          )}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-slate-900 truncate">{event.title}</p>
            <div className="flex items-center gap-1.5 shrink-0">
              {event.rrule && (
                <Repeat className="h-3.5 w-3.5 text-slate-400" />
              )}
              {(event.comments?.length ?? 0) > 0 && (
                <span className="flex items-center gap-0.5 text-xs text-slate-400">
                  <MessageCircle className="h-3.5 w-3.5" />
                  {event.comments!.length}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-1">
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3 w-3" />
              {startTime}{endTime}
            </span>

            {assignee && (
              <div className="flex items-center gap-1.5">
                <Avatar className="h-5 w-5">
                  <AvatarImage src={assignee.avatar_url ?? undefined} />
                  <AvatarFallback className="text-[9px]">
                    {initials(assignee.display_name)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs text-slate-400">{assignee.display_name}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
