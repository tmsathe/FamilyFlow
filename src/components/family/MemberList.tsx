"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { FamilyMember, FamilyRole } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Copy, Check } from "lucide-react";

interface MemberListProps {
  members: FamilyMember[];
  currentMemberId: string;
  currentRole: FamilyRole;
  inviteCode: string;
  familyId: string;
  onUpdate: () => void;
}

export function MemberList({
  members,
  currentMemberId,
  currentRole,
  inviteCode,
  onUpdate,
}: MemberListProps) {
  const [copied, setCopied] = useState(false);

  function copyInviteCode() {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function toggleRole(member: FamilyMember) {
    if (currentRole !== "admin") return;
    const supabase = createClient();
    const newRole: FamilyRole = member.role === "admin" ? "member" : "admin";
    const { error } = await supabase
      .from("family_members")
      .update({ role: newRole })
      .eq("id", member.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      onUpdate();
    }
  }

  function initials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
          Members ({members.length})
        </h3>
        <button
          onClick={copyInviteCode}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition-colors"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          Invite code: <span className="font-mono font-medium">{inviteCode}</span>
        </button>
      </div>

      <div className="space-y-2">
        {members.map((member) => (
          <div
            key={member.id}
            className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
          >
            <Avatar>
              <AvatarImage src={member.avatar_url ?? undefined} alt={member.display_name} />
              <AvatarFallback>{initials(member.display_name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                {member.display_name}
                {member.id === currentMemberId && (
                  <span className="ml-1 text-xs text-slate-400">(you)</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={member.role === "admin" ? "default" : "secondary"}>
                {member.role}
              </Badge>
              {currentRole === "admin" && member.id !== currentMemberId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7 px-2"
                  onClick={() => toggleRole(member)}
                >
                  Make {member.role === "admin" ? "member" : "admin"}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
