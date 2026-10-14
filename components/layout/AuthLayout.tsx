import Link from "next/link";
import type { ReactNode } from "react";
import { Camera, ListChecks, Send } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

const BENEFITS = [
  { icon: Send, text: "Report a problem in under a minute" },
  { icon: Camera, text: "Add a photo so staff bring the right tools" },
  { icon: ListChecks, text: "Track every step until it's fixed" },
];

export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <main id="main" className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      <aside className="relative hidden w-[44%] max-w-xl flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-primary-700 p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-primary-400/30 blur-3xl"
        />
        <Link href="/" className="relative w-fit rounded-md focus-ring focus-visible:ring-white">
          <BrandMark size="lg" tone="inverse" />
        </Link>
        <div className="relative space-y-8">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Broken light? Leaky tap?
            <br />
            Get it fixed, fast.
          </h2>
          <ul className="space-y-4">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-primary-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-primary-100">
          The school maintenance desk for students, teachers and staff.
        </p>
      </aside>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <Link href="/" className="mb-8 rounded-md focus-ring lg:hidden">
          <BrandMark size="lg" />
        </Link>
        <div className="w-full max-w-[400px] rounded-xl border border-gray-200 bg-surface-light p-8 shadow-md dark:border-gray-700 dark:bg-surface-dark">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">{footer}</div>
        </div>
      </div>
    </main>
  );
}
