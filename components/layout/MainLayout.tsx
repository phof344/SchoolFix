import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { PageTransition } from "@/components/motion/PageTransition";
import type { User } from "@supabase/supabase-js";
import type { UserRole } from "@/lib/types/database";

interface MainLayoutProps {
  children: React.ReactNode;
  user: User;
  userRole: UserRole;
  currentPath: string;
}

export function MainLayout({
  children,
  user,
  userRole,
  currentPath,
}: MainLayoutProps) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-md focus:bg-primary-600 focus:px-3 focus:py-2 focus:text-white focus:outline-none"
      >
        Skip to content
      </a>
      <Sidebar userRole={userRole} currentPath={currentPath} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar user={user} />
        <main
          id="main"
          className="flex-1 overflow-y-auto pb-20 [scrollbar-gutter:stable] md:pb-0"
        >
          <PageTransition className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </PageTransition>
        </main>
        <ScrollToTop />
        <MobileNav userRole={userRole} currentPath={currentPath} />
      </div>
    </div>
  );
}