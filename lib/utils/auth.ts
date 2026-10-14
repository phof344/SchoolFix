import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { redirect } from "next/navigation";
import { cache } from "react";

export type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: "student" | "teacher" | "staff" | "maintenance" | "admin";
  created_at: string;
  updated_at: string;
};

export const getUser = cache(async () => {
  const supabase = createServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
});

export const getUserProfile = cache(async () => {
  const supabase = createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, created_at, updated_at")
    .eq("id", user.id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as UserProfile;
});

export async function signOut() {
  "use server";
  const supabase = createServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}


export function createClient() {
  return createBrowserClient();
}
