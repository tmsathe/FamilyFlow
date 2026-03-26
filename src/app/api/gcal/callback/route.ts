import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const familyMemberId = searchParams.get("state");

  if (!code || !familyMemberId) {
    return NextResponse.redirect(`${origin}/?error=gcal_missing_params`);
  }

  // Exchange code for tokens
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET!,
      redirect_uri: `${origin}/api/gcal/callback`,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${origin}/?error=gcal_token_exchange`);
  }

  const tokens = await tokenRes.json();
  const expiry = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

  const supabase = await createServerSupabaseClient();
  await supabase.from("gcal_connections").upsert(
    {
      family_member_id: familyMemberId,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expiry: expiry,
    },
    { onConflict: "family_member_id" }
  );

  return NextResponse.redirect(`${origin}/settings?gcal=connected`);
}
