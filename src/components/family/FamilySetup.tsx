"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Users, Plus, LogIn } from "lucide-react";

export function FamilySetup() {
  const router = useRouter();
  const [mode, setMode] = useState<"choose" | "create" | "join">("choose");
  const [familyName, setFamilyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!familyName.trim()) return;
    setLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Create family
    const { data: family, error: familyError } = await supabase
      .from("families")
      .insert({ name: familyName.trim() })
      .select()
      .single();

    if (familyError) {
      toast({ title: "Error", description: familyError.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    // Add user as admin
    const { error: memberError } = await supabase.from("family_members").insert({
      family_id: family.id,
      user_id: user.id,
      display_name: user.user_metadata?.full_name ?? user.email ?? "Admin",
      avatar_url: user.user_metadata?.avatar_url ?? null,
      role: "admin",
    });

    if (memberError) {
      toast({ title: "Error", description: memberError.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    toast({ title: "Family created!", description: `Welcome to ${family.name}` });
    router.replace("/");
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Find family by invite code
    const { data: family, error: findError } = await supabase
      .from("families")
      .select()
      .eq("invite_code", inviteCode.trim().toLowerCase())
      .single();

    if (findError || !family) {
      toast({ title: "Invalid invite code", description: "Check the code and try again.", variant: "destructive" });
      setLoading(false);
      return;
    }

    // Join as member
    const { error: joinError } = await supabase.from("family_members").insert({
      family_id: family.id,
      user_id: user.id,
      display_name: user.user_metadata?.full_name ?? user.email ?? "Member",
      avatar_url: user.user_metadata?.avatar_url ?? null,
      role: "member",
    });

    if (joinError) {
      toast({ title: "Error", description: joinError.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    toast({ title: "Joined family!", description: `You've joined ${family.name}` });
    router.replace("/");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-slate-900 flex items-center justify-center">
            <Users className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">FamilyFlow</h1>
            <p className="text-sm text-slate-500">Set up your family</p>
          </div>
        </div>

        {mode === "choose" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Get started</h2>
            <button
              onClick={() => setMode("create")}
              className="w-full flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                <Plus className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <p className="font-medium text-slate-900">Create a family</p>
                <p className="text-sm text-slate-500">Start fresh and invite members</p>
              </div>
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                <LogIn className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <p className="font-medium text-slate-900">Join a family</p>
                <p className="text-sm text-slate-500">Enter an invite code</p>
              </div>
            </button>
          </div>
        )}

        {mode === "create" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <button onClick={() => setMode("choose")} className="text-sm text-slate-500 mb-4 hover:text-slate-700">
              ← Back
            </button>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Create your family</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="family-name">Family name</Label>
                <Input
                  id="family-name"
                  placeholder="e.g. The Smith Family"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || !familyName.trim()}>
                {loading ? "Creating..." : "Create family"}
              </Button>
            </form>
          </div>
        )}

        {mode === "join" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <button onClick={() => setMode("choose")} className="text-sm text-slate-500 mb-4 hover:text-slate-700">
              ← Back
            </button>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Join a family</h2>
            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="invite-code">Invite code</Label>
                <Input
                  id="invite-code"
                  placeholder="e.g. abc12345"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || !inviteCode.trim()}>
                {loading ? "Joining..." : "Join family"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
