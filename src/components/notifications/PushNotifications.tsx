"use client";

import { useEffect, useState } from "react";
import { subscribeToPush } from "@/lib/push";
import { Button } from "@/components/ui/button";
import { Bell, BellOff, BellRing } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface PushNotificationsProps {
  familyMemberId: string;
}

type PermissionState = "default" | "granted" | "denied" | "unsupported";

export function PushNotifications({ familyMemberId }: PushNotificationsProps) {
  const [permState, setPermState] = useState<PermissionState>("default");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!("Notification" in window)) {
      setPermState("unsupported");
      return;
    }
    setPermState(Notification.permission as PermissionState);
  }, []);

  async function enable() {
    setLoading(true);
    const ok = await subscribeToPush(familyMemberId);
    if (ok) {
      setPermState("granted");
      toast({ title: "Notifications enabled" });
    } else {
      setPermState(Notification.permission as PermissionState);
      toast({
        title: "Could not enable notifications",
        description: "Check your browser settings.",
        variant: "destructive",
      });
    }
    setLoading(false);
  }

  if (permState === "unsupported") return null;

  return (
    <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white">
      <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
        {permState === "granted" ? (
          <BellRing className="h-4 w-4 text-slate-600" />
        ) : (
          <Bell className="h-4 w-4 text-slate-600" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900">Push notifications</p>
        <p className="text-xs text-slate-400">
          {permState === "granted"
            ? "You'll be notified about your events"
            : permState === "denied"
            ? "Blocked — update in browser settings"
            : "Get notified about assigned events"}
        </p>
      </div>

      {permState === "granted" ? (
        <BellRing className="h-4 w-4 text-emerald-500 shrink-0" />
      ) : permState === "denied" ? (
        <BellOff className="h-4 w-4 text-slate-300 shrink-0" />
      ) : (
        <Button variant="outline" size="sm" onClick={enable} disabled={loading}>
          {loading ? "Enabling..." : "Enable"}
        </Button>
      )}
    </div>
  );
}
