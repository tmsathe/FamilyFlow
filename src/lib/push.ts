import { createClient } from "@/lib/supabase";

/**
 * Subscribe the current browser to Web Push and save to Supabase.
 */
export async function subscribeToPush(familyMemberId: string): Promise<boolean> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return false;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return false;

  const registration = await navigator.serviceWorker.ready;

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  });

  const sub = subscription.toJSON();
  const supabase = createClient();

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      family_member_id: familyMemberId,
      endpoint: sub.endpoint!,
      p256dh: (sub.keys as Record<string, string>).p256dh,
      auth: (sub.keys as Record<string, string>).auth,
    },
    { onConflict: "family_member_id,endpoint" }
  );

  return !error;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
