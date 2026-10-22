import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ROLE_HOME_ROUTES = {
  student: "/dashboard",
  teacher: "/dashboard",
  staff: "/dashboard",
  maintenance: "/maintenance/dashboard",
  admin: "/admin/dashboard",
} as const;

type UserRole = keyof typeof ROLE_HOME_ROUTES;

function isProtectedRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/tickets")
  );
}

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = req.nextUrl;

  if (!user) {
    if (isProtectedRoute(pathname)) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return res;
  }

  // Accounts an admin created start with a temporary password; nothing else is reachable
  // until it is replaced (see app/admin/users/actions.ts).
  if (
    user.user_metadata?.must_change_password === true &&
    pathname !== "/account/password" &&
    pathname !== "/account/reset"
  ) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/account/password";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role as UserRole | null) || "student";

  if (pathname.startsWith("/admin")) {
    if (role !== "admin") {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = ROLE_HOME_ROUTES[role];
      return NextResponse.redirect(redirectUrl);
    }
  }

  if (pathname.startsWith("/maintenance")) {
    if (role !== "maintenance" && role !== "admin") {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = ROLE_HOME_ROUTES[role];
      return NextResponse.redirect(redirectUrl);
    }
  }

  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};

