"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Event, EventCategory, EventPermissions, Family, FamilyMember, FamilyRole, TemporalFilter } from "@/types";
import { AuthGate } from "@/components/auth/AuthGate";
import { FilterBar } from "@/components/filters/FilterBar";
import { CalendarView } from "@/components/calendar/CalendarView";
import { AddEventModal } from "@/components/events/AddEventModal";
import { EventDetailModal } from "@/components/events/EventDetailModal";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Plus, Settings } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function Home() {
  return (
    <AuthGate>
      <HomeContent />
    </AuthGate>
  );
}

function HomeContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [family, setFamily] = useState<Family | null>(null);
  const [currentMember, setCurrentMember] = useState<FamilyMember | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [temporalFilter, setTemporalFilter] = useState<TemporalFilter>("7days");
  const [selectedCategories, setSelectedCategories] = useState<EventCategory[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get current member
    const { data: memberData } = await supabase
      .from("family_members")
      .select("*, families(*)")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!memberData) {
      router.replace("/setup");
      return;
    }

    const fam = memberData.families as Family;
    setFamily(fam);
    setCurrentMember(memberData as FamilyMember);

    // Load all family members
    const { data: allMembers } = await supabase
      .from("family_members")
      .select("*")
      .eq("family_id", fam.id);
    setMembers(allMembers ?? []);

    // Load events
    await fetchEvents(fam.id);
    setLoading(false);
  }, [router]);

  async function fetchEvents(familyId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("family_id", familyId)
      .order("starts_at", { ascending: true });

    if (error) {
      toast({ title: "Error loading events", variant: "destructive" });
    } else {
      setEvents(data ?? []);
    }
  }

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Realtime events subscription
  useEffect(() => {
    if (!family) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`events-${family.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "events", filter: `family_id=eq.${family.id}` },
        () => fetchEvents(family.id)
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family?.id]);

  function toggleCategory(cat: EventCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function handleEventClick(event: Event) {
    setSelectedEvent(event);
  }

  function handleEdit(event: Event) {
    setSelectedEvent(null);
    setEditingEvent(event);
    setShowAddModal(true);
  }

  const canAddEvents =
    currentMember?.role === "admin" ||
    family?.event_permissions === "all_members";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-base font-bold text-slate-900">{family?.name ?? "FamilyFlow"}</h1>
          <p className="text-xs text-slate-400">{members.length} member{members.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          {canAddEvents && (
            <Button
              size="icon"
              onClick={() => { setEditingEvent(null); setShowAddModal(true); }}
              className="h-9 w-9"
            >
              <Plus className="h-5 w-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => router.push("/settings")}>
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Filters */}
      <FilterBar
        temporalFilter={temporalFilter}
        selectedCategories={selectedCategories}
        onTemporalChange={setTemporalFilter}
        onCategoryToggle={toggleCategory}
      />

      {/* Calendar */}
      <main className="flex-1 overflow-y-auto">
        <CalendarView
          events={events}
          members={members}
          temporalFilter={temporalFilter}
          selectedCategories={selectedCategories}
          onEventClick={handleEventClick}
        />
      </main>

      {/* Add / Edit Event Modal */}
      {showAddModal && currentMember && family && (
        <AddEventModal
          open={showAddModal}
          onClose={() => { setShowAddModal(false); setEditingEvent(null); }}
          familyId={family.id}
          currentMemberId={currentMember.id}
          members={members}
          editingEvent={editingEvent}
          onSaved={() => fetchEvents(family.id)}
        />
      )}

      {/* Event Detail Modal */}
      {selectedEvent && currentMember && family && (
        <EventDetailModal
          event={selectedEvent}
          members={members}
          currentMemberId={currentMember.id}
          currentRole={currentMember.role as FamilyRole}
          eventPermissions={family.event_permissions}
          onClose={() => setSelectedEvent(null)}
          onEdit={handleEdit}
        />
      )}
    </div>
  );
}
