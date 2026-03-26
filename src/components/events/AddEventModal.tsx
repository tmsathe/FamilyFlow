"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { Event, EventCategory, FamilyMember } from "@/types";
import { ALL_CATEGORIES, CATEGORY_LABELS } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";

interface AddEventModalProps {
  open: boolean;
  onClose: () => void;
  familyId: string;
  currentMemberId: string;
  members: FamilyMember[];
  editingEvent?: Event | null;
  onSaved: () => void;
}

const RRULE_OPTIONS = [
  { value: "", label: "Does not repeat" },
  { value: "FREQ=DAILY", label: "Daily" },
  { value: "FREQ=WEEKLY", label: "Weekly" },
  { value: "FREQ=MONTHLY", label: "Monthly" },
  { value: "FREQ=YEARLY", label: "Yearly" },
];

function toLocalDateTimeInput(iso: string) {
  const d = new Date(iso);
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

function toUTC(localDateTimeStr: string) {
  return new Date(localDateTimeStr).toISOString();
}

export function AddEventModal({
  open,
  onClose,
  familyId,
  currentMemberId,
  members,
  editingEvent,
  onSaved,
}: AddEventModalProps) {
  const isEdit = !!editingEvent;

  const [title, setTitle] = useState(editingEvent?.title ?? "");
  const [description, setDescription] = useState(editingEvent?.description ?? "");
  const [category, setCategory] = useState<EventCategory>(editingEvent?.category ?? "event");
  const [startsAt, setStartsAt] = useState(
    editingEvent ? toLocalDateTimeInput(editingEvent.starts_at) : format(new Date(), "yyyy-MM-dd'T'HH:mm")
  );
  const [endsAt, setEndsAt] = useState(
    editingEvent?.ends_at ? toLocalDateTimeInput(editingEvent.ends_at) : ""
  );
  const [allDay, setAllDay] = useState(editingEvent?.all_day ?? false);
  const [rrule, setRrule] = useState(editingEvent?.rrule ?? "");
  const [assignedTo, setAssignedTo] = useState(editingEvent?.assigned_to ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startsAt) return;
    setLoading(true);

    const supabase = createClient();
    const payload = {
      family_id: familyId,
      created_by: currentMemberId,
      title: title.trim(),
      description: description.trim() || null,
      category,
      starts_at: toUTC(startsAt),
      ends_at: endsAt ? toUTC(endsAt) : null,
      all_day: allDay,
      rrule: rrule || null,
      assigned_to: assignedTo || null,
    };

    let error;
    if (isEdit) {
      ({ error } = await supabase.from("events").update(payload).eq("id", editingEvent!.id));
    } else {
      ({ error } = await supabase.from("events").insert(payload));
    }

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: isEdit ? "Event updated" : "Event created" });
      onSaved();
      onClose();
    }
    setLoading(false);
  }

  async function handleDelete() {
    if (!editingEvent) return;
    if (!confirm("Delete this event?")) return;
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.from("events").delete().eq("id", editingEvent.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Event deleted" });
      onSaved();
      onClose();
    }
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit event" : "New event"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="evt-title">Title</Label>
            <Input
              id="evt-title"
              placeholder="Event title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as EventCategory)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* All day toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="all-day"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <Label htmlFor="all-day" className="cursor-pointer">All day</Label>
          </div>

          {/* Start / End */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="starts-at">Starts</Label>
              <Input
                id="starts-at"
                type={allDay ? "date" : "datetime-local"}
                value={allDay ? startsAt.split("T")[0] : startsAt}
                onChange={(e) =>
                  setStartsAt(allDay ? e.target.value + "T00:00" : e.target.value)
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ends-at">Ends</Label>
              <Input
                id="ends-at"
                type={allDay ? "date" : "datetime-local"}
                value={allDay ? (endsAt ? endsAt.split("T")[0] : "") : endsAt}
                onChange={(e) =>
                  setEndsAt(allDay ? e.target.value + "T23:59" : e.target.value)
                }
              />
            </div>
          </div>

          {/* Recurrence */}
          <div className="space-y-1.5">
            <Label>Repeat</Label>
            <Select value={rrule} onValueChange={setRrule}>
              <SelectTrigger>
                <SelectValue placeholder="Does not repeat" />
              </SelectTrigger>
              <SelectContent>
                {RRULE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Assign to */}
          <div className="space-y-1.5">
            <Label>Assign to</Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger>
                <SelectValue placeholder="No one" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">No one</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="evt-desc">Description</Label>
            <Textarea
              id="evt-desc"
              placeholder="Optional notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            {isEdit && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={loading}
              >
                Delete
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || !title.trim()}>
                {loading ? "Saving..." : isEdit ? "Save changes" : "Create event"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
