"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { fetchGCalEvents, importGCalEvents } from "@/lib/gcal";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { RefreshCw, Calendar, CheckCircle, XCircle } from "lucide-react";
import { format, subMonths, addMonths } from "date-fns";

interface GCalSyncProps {
  familyMemberId: string;
  familyId: string;
  onSynced: () => void;
}

interface GCalConnection {
  access_token: string;
  refresh_token: string;
  token_expiry: string;
  last_synced_at: string | null;
}

export function GCalSync({ familyMemberId, familyId, onSynced }: GCalSyncProps) {
  const [connection, setConnection] = useState<GCalConnection | null | undefined>(undefined);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("gcal_connections")
        .select("access_token, refresh_token, token_expiry, last_synced_at")
        .eq("family_member_id", familyMemberId)
        .maybeSingle();
      setConnection(data ?? null);
    }
    load();
  }, [familyMemberId]);

  function connectGCal() {
    const params = new URLSearchParams({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
      redirect_uri: `${window.location.origin}/api/gcal/callback`,
      response_type: "code",
      scope: "https://www.googleapis.com/auth/calendar.readonly",
      access_type: "offline",
      prompt: "consent",
      state: familyMemberId,
    });
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }

  async function syncNow() {
    if (!connection) return;
    setSyncing(true);

    try {
      const timeMin = subMonths(new Date(), 1).toISOString();
      const timeMax = addMonths(new Date(), 3).toISOString();

      const gcalEvents = await fetchGCalEvents(connection.access_token, timeMin, timeMax);
      const count = await importGCalEvents(familyMemberId, familyId, gcalEvents);

      // Update last_synced_at
      const supabase = createClient();
      await supabase
        .from("gcal_connections")
        .update({ last_synced_at: new Date().toISOString() })
        .eq("family_member_id", familyMemberId);

      setConnection((prev) =>
        prev ? { ...prev, last_synced_at: new Date().toISOString() } : prev
      );

      toast({
        title: "Sync complete",
        description: count > 0 ? `Imported ${count} new events` : "Already up to date",
      });
      onSynced();
    } catch (err) {
      toast({
        title: "Sync failed",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    }
    setSyncing(false);
  }

  if (connection === undefined) return null;

  return (
    <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white">
      <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
        <Calendar className="h-4 w-4 text-slate-600" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900">Google Calendar</p>
        {connection ? (
          <p className="text-xs text-slate-400">
            {connection.last_synced_at ? (
              <>Last synced {format(new Date(connection.last_synced_at), "MMM d 'at' h:mm a")}</>
            ) : (
              "Never synced"
            )}
          </p>
        ) : (
          <p className="text-xs text-slate-400">Not connected</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {connection ? (
          <>
            <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
            <Button
              variant="outline"
              size="sm"
              onClick={syncNow}
              disabled={syncing}
              className="gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync"}
            </Button>
          </>
        ) : (
          <>
            <XCircle className="h-4 w-4 text-slate-300 shrink-0" />
            <Button variant="outline" size="sm" onClick={connectGCal}>
              Connect
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
