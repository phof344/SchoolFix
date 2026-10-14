"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import type { TicketStatus } from "@/lib/types/database";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";

interface CommentComposerProps {
  ticketId: string;
  userId: string;
  status: TicketStatus;
  onPosted?: () => void;
}

const COMMENT_MAX = 500;

export function CommentComposer({ ticketId, userId, status, onPosted }: CommentComposerProps) {
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const router = useRouter();

  const trimmed = text.trim();
  const tooLong = text.length > COMMENT_MAX;

  const handlePost = async () => {
    if (!trimmed || tooLong) return;
    setPosting(true);
    const supabase = createClient();
    const { error } = await supabase.from("ticket_updates").insert({
      ticket_id: ticketId,
      user_id: userId,
      old_status: status,
      new_status: status,
      note: trimmed,
    });
    setPosting(false);
    if (error) {
      toast.error("Could not post comment. Refresh the page and try again.");
      return;
    }
    setText("");
    toast.success("Comment posted");
    router.refresh();
    onPosted?.();
  };

  return (
    <div className="space-y-2 border-t border-gray-200 pt-4 dark:border-gray-700">
      <Textarea
        label="Add a comment"
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={tooLong ? `Comment must be ${COMMENT_MAX} characters or fewer` : undefined}
        placeholder="Ask a question or share an update..."
        rows={3}
      />
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs ${tooLong ? "text-danger-700 dark:text-danger-400" : "text-gray-500 dark:text-gray-400"}`}
        >
          {text.length}/{COMMENT_MAX}
        </span>
        <Button
          size="sm"
          onClick={handlePost}
          loading={posting}
          disabled={!trimmed || tooLong}
          className="min-h-[44px]"
        >
          Post comment
        </Button>
      </div>
    </div>
  );
}
