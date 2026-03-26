"use client";

import { Event, FamilyMember, FamilyRole } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EventComments } from "./EventComments";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "@/lib/utils";
import { format } from "date-fns";
import { Pencil, Repeat, Clock, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

interface EventDetailModalProps {
  event: Event | null;
  members: FamilyMember[];
  currentMemberId: string;
  currentRole: FamilyRole;
  eventPermissions: string;
  onClose: () => void;
  onEdit: (event: Event) => void;
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export function EventDetailModal({
  event,
  members,
  currentMemberId,
  currentRole,
  eventPermissions,
  onClose,
  onEdit,
}: EventDetailModalProps) {
  if (!event) return null;

  const assignee = event.assigned_to ? members.find((m) => m.id === event.assigned_to) : null;
  const canEdit =
    currentRole === "admin" ||
    (eventPermissions === "all_members" && event.created_by === currentMemberId);

  const startStr = event.all_day
    ? format(new Date(event.starts_at), "MMM d, yyyy")
    : format(new Date(event.starts_at), "MMM d, yyyy 'at' h:mm a");

  const endStr = event.ends_at
    ? event.all_day
      ? format(new Date(event.ends_at), "MMM d, yyyy")
      : format(new Date(event.ends_at), "h:mm a")
    : null;

  return (
    <Dialog open={!!event} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3 pr-6">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "w-1.5 h-full min-h-[2rem] rounded-full shrink-0 mt-1",
                  CATEGORY_COLORS[event.category]
                )}
              />
              <div>
                <DialogTitle className="text-base">{event.title}</DialogTitle>
                <Badge variant="secondary" className="mt-1 text-xs">
                  {CATEGORY_LABELS[event.category]}
                </Badge>
              </div>
            </div>
            {canEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-8 w-8"
                onClick={() => onEdit(event)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Time */}
          <div className="flex items-start gap-2 text-sm text-slate-600">
            <CalendarDays className="h-4 w-4 mt-0.5 shrink-0 text-slate-400" />
            <div>
              <p>{startStr}{endStr && ` – ${endStr}`}</p>
              {event.all_day && <p className="text-xs text-slate-400">All day</p>}
            </div>
          </div>

          {/* Recurrence */}
          {event.rrule && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Repeat className="h-4 w-4 shrink-0 text-slate-400" />
              <p className="text-xs text-slate-500">{event.rrule}</p>
            </div>
          )}

          {/* Assignee */}
          {assignee && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={assignee.avatar_url ?? undefined} />
                  <AvatarFallback className="text-[10px]">{initials(assignee.display_name)}</AvatarFallback>
                </Avatar>
                <span className="text-sm text-slate-600">{assignee.display_name}</span>
              </div>
            </div>
          )}

          {/* Description */}
          {event.description && (
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{event.description}</p>
          )}

          {/* Divider */}
          <hr className="border-slate-100" />

          {/* Comments */}
          <EventComments
            eventId={event.id}
            currentMemberId={currentMemberId}
            members={members}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
