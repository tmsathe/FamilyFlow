"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { EventComment, FamilyMember } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { Trash2 } from "lucide-react";

interface EventCommentsProps {
  eventId: string;
  currentMemberId: string;
  members: FamilyMember[];
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export function EventComments({ eventId, currentMemberId, members }: EventCommentsProps) {
  const [comments, setComments] = useState<EventComment[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  async function fetchComments() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("event_comments")
      .select("*")
      .eq("event_id", eventId)
      .order("created_at", { ascending: true });

    if (!error && data) setComments(data);
    setFetching(false);
  }

  useEffect(() => {
    fetchComments();

    // Realtime subscription
    const supabase = createClient();
    const channel = supabase
      .channel(`comments-${eventId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "event_comments", filter: `event_id=eq.${eventId}` },
        () => fetchComments()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.from("event_comments").insert({
      event_id: eventId,
      author_id: currentMemberId,
      body: body.trim(),
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setBody("");
    }
    setLoading(false);
  }

  async function handleDelete(commentId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("event_comments").delete().eq("id", commentId);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
  }

  function getAuthor(authorId: string) {
    return members.find((m) => m.id === authorId);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-slate-700">
        Comments {comments.length > 0 && `(${comments.length})`}
      </p>

      {fetching ? (
        <p className="text-xs text-slate-400">Loading...</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-slate-400">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const author = getAuthor(comment.author_id);
            const isOwn = comment.author_id === currentMemberId;
            return (
              <div key={comment.id} className="flex gap-2.5">
                <Avatar className="h-7 w-7 shrink-0 mt-0.5">
                  <AvatarImage src={author?.avatar_url ?? undefined} />
                  <AvatarFallback className="text-[10px]">
                    {initials(author?.display_name ?? "?")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-medium text-slate-700">
                      {author?.display_name ?? "Unknown"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                    </span>
                    {isOwn && (
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="ml-auto text-slate-300 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5 whitespace-pre-wrap">{comment.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Textarea
          placeholder="Add a comment..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          className="flex-1 min-h-0"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e as unknown as React.FormEvent);
            }
          }}
        />
        <Button type="submit" size="sm" disabled={loading || !body.trim()} className="self-end">
          Send
        </Button>
      </form>
    </div>
  );
}
