"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { EventPermissions } from "@/types";
import { toast } from "@/hooks/use-toast";
import { Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface PermissionsToggleProps {
  familyId: string;
  currentPermissions: EventPermissions;
  onUpdate: (permissions: EventPermissions) => void;
}

export function PermissionsToggle({
  familyId,
  currentPermissions,
  onUpdate,
}: PermissionsToggleProps) {
  const [loading, setLoading] = useState(false);

  async function setPermissions(value: EventPermissions) {
    if (value === currentPermissions || loading) return;
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase
      .from("families")
      .update({ event_permissions: value })
      .eq("id", familyId);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      onUpdate(value);
      toast({
        title: "Permissions updated",
        description:
          value === "admin_only"
            ? "Only admins can create events"
            : "All members can create events",
      });
    }
    setLoading(false);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-slate-700">Who can create events?</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setPermissions("admin_only")}
          disabled={loading}
          className={cn(
            "flex flex-col items-start gap-1.5 p-3 rounded-xl border-2 text-left transition-colors",
            currentPermissions === "admin_only"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
          )}
        >
          <Shield className="h-4 w-4" />
          <span className="text-sm font-medium">Admins only</span>
          <span className={cn("text-xs", currentPermissions === "admin_only" ? "text-slate-300" : "text-slate-400")}>
            Members can view and comment
          </span>
        </button>

        <button
          onClick={() => setPermissions("all_members")}
          disabled={loading}
          className={cn(
            "flex flex-col items-start gap-1.5 p-3 rounded-xl border-2 text-left transition-colors",
            currentPermissions === "all_members"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
          )}
        >
          <Users className="h-4 w-4" />
          <span className="text-sm font-medium">All members</span>
          <span className={cn("text-xs", currentPermissions === "all_members" ? "text-slate-300" : "text-slate-400")}>
            Everyone can create events
          </span>
        </button>
      </div>
    </div>
  );
}
