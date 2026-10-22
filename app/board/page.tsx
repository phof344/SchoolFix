import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/utils/auth";
import { createClient } from "@/lib/supabase/server";
import type { BoardTicket } from "@/lib/types/database";
import { StatusBoard } from "@/components/board/StatusBoard";

export const metadata: Metadata = { title: "Status board" };

export default async function BoardPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/board");
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_public_board");

  return <StatusBoard tickets={error ? [] : ((data as BoardTicket[] | null) ?? [])} />;
}
