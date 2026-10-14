"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type CreateMaintenanceAccountResult =
  | { ok: true; email: string; fullName: string; temporaryPassword: string }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// No 0/O, 1/l/I: the admin reads this password out or writes it down.
const PASSWORD_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function temporaryPassword(length = 12): string {
  let out = "";
  for (let i = 0; i < length; i++) out += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  return out;
}

export async function createMaintenanceAccount(input: {
  fullName: string;
  email: string;
}): Promise<CreateMaintenanceAccountResult> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  if (fullName.length < 2 || fullName.length > 80) {
    return { ok: false, error: "Enter the worker's full name (2–80 characters)." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  // Only a signed-in admin may issue accounts. Checked here on the server; the UI is not trusted.
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You are not signed in." };
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") return { ok: false, error: "Only an administrator can create accounts." };

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error: "Account creation isn't set up yet: SUPABASE_SECRET_KEY is missing on the server.",
    };
  }

  const password = temporaryPassword();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    // must_change_password sends the worker to /account/password on first sign-in (middleware.ts).
    user_metadata: { full_name: fullName, must_change_password: true },
  });
  if (createError || !created.user) {
    const taken = /already|registered|exists/i.test(createError?.message ?? "");
    return {
      ok: false,
      error: taken
        ? "An account with this email already exists. Change its role on this page instead."
        : "Could not create the account. Please try again.",
    };
  }

  // handle_new_user() always creates a student profile. Promote it with the admin's own
  // session so protect_profile_role() sees a real admin; the secret key would be rejected.
  const { error: roleError } = await supabase
    .from("profiles")
    .update({ role: "maintenance" })
    .eq("id", created.user.id);
  if (roleError) {
    // Don't leave a half-made account behind.
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: "Could not give the account the maintenance role. Nothing was created." };
  }

  revalidatePath("/admin/users");
  return { ok: true, email, fullName, temporaryPassword: password };
}
