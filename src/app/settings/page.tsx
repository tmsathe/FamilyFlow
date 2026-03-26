"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Family, FamilyMember, EventPermissions } from "@/types";
import { AuthGate } from "@/components/auth/AuthGate";
import { MemberList } from "@/components/family/MemberList";
import { PermissionsToggle } from "@/components/family/PermissionsToggle";
import { GCalSync } from "@/components/calendar/GCalSync";
import { PushNotifications } from "@/components/notifications/PushNotifications";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ArrowLeft, LogOut } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function SettingsPage() {
  return (
    <AuthGate>
      <SettingsContent />
    </AuthGate>
  );
}

function SettingsContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [family, setFamily] = useState<Family | null>(null);
  const [currentMember, setCurrentMember] = useState<FamilyMember | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: memberData } = await supabase
      .from("family_members")
      .select("*, families(*)")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!memberData) { router.replace("/setup"); return; }

    setFamily(memberData.families as Family);
    setCurrentMember(memberData as FamilyMember);

    const { data: allMembers } = await supabase
      .from("family_members")
      .select("*")
      .eq("family_id", (memberData.families as Family).id);
    setMembers(allMembers ?? []);
    setLoading(false);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  function handlePermissionsUpdate(permissions: EventPermissions) {
    setFamily((prev) => prev ? { ...prev, event_permissions: permissions } : prev);
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const isAdmin = currentMember?.role === "admin";

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 flex items-center gap-3 shrink-0">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-base font-bold text-slate-900">Settings</h1>
      </header>

      <main className="flex-1 px-4 py-6 space-y-6 max-w-lg mx-auto w-full">
        {/* Family name */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Family</p>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-medium text-slate-900">{family?.name}</p>
          </div>
        </div>

        {/* Members */}
        {family && currentMember && (
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">People</p>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <MemberList
                members={members}
                currentMemberId={currentMember.id}
                currentRole={currentMember.role}
                inviteCode={(family as Family & { invite_code: string }).invite_code ?? ""}
                familyId={family.id}
                onUpdate={load}
              />
            </div>
          </div>
        )}

        {/* Permissions — admin only */}
        {isAdmin && family && (
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Permissions</p>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <PermissionsToggle
                familyId={family.id}
                currentPermissions={family.event_permissions}
                onUpdate={handlePermissionsUpdate}
              />
            </div>
          </div>
        )}

        {/* Integrations */}
        {currentMember && family && (
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Integrations</p>
            <div className="space-y-2">
              <GCalSync
                familyMemberId={currentMember.id}
                familyId={family.id}
                onSynced={() => toast({ title: "Events synced from Google Calendar" })}
              />
              <PushNotifications familyMemberId={currentMember.id} />
            </div>
          </div>
        )}

        {/* Sign out */}
        <div>
          <Button
            variant="outline"
            className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50"
            onClick={signOut}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </main>
    </div>
  );
}
