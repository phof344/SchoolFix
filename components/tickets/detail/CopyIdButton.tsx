"use client";

import { Copy } from "lucide-react";
import { toast } from "react-hot-toast";

interface CopyIdButtonProps {
  id: string;
}

export function CopyIdButton({ id }: CopyIdButtonProps) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success("Ticket ID copied");
    } catch {
      toast.error("Could not copy ticket ID");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy ticket ID"
      title="Copy ticket ID"
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus-ring dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
    >
      <Copy className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
