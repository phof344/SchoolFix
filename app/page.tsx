import Link from "next/link";
import { redirect } from "next/navigation";
import { Camera, ClipboardCheck, ListChecks, Send, Wrench } from "lucide-react";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { BrandMark } from "@/components/ui/BrandMark";
import { ButtonLink } from "@/components/ui/ButtonLink";

const STEPS = [
  {
    icon: Send,
    title: "Report it",
    text: "Pick what's wrong, say where it is, and add a photo. It takes under a minute.",
  },
  {
    icon: Wrench,
    title: "Get it fixed",
    text: "Every maintenance worker sees new tickets right away. The first one free picks it up.",
  },
  {
    icon: ListChecks,
    title: "Track progress",
    text: "Follow each step from pending to completed, and add comments along the way.",
  },
];

export default async function HomePage() {
  const user = await getUser();
  if (user) {
    const profile = await getUserProfile();
    redirect(ROLE_HOME_ROUTES[profile?.role ?? "student"]);
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandMark />
        <nav className="flex items-center gap-2">
          <ButtonLink href="/login" variant="ghost" size="sm">
            Sign in
          </ButtonLink>
          <ButtonLink href="/register" size="sm" className="hidden sm:inline-flex">
            Create account
          </ButtonLink>
        </nav>
      </header>

      <main id="main" className="flex-1">
        <section className="bg-[radial-gradient(60%_70%_at_50%_0%,rgb(147_197_253/0.35),transparent)] dark:bg-[radial-gradient(60%_70%_at_50%_0%,rgb(59_130_246/0.15),transparent)]">
          <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-20">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              School maintenance, sorted
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl">
              Spot a problem at school?
              <br className="hidden sm:block" /> Get it fixed, fast.
            </h1>
            <p className="body-base mx-auto mt-4 max-w-xl text-lg">
              SchoolFix lets students, teachers and staff report broken lights, leaks and anything
              else, and follow the repair until it&apos;s done.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href="/register" size="lg">
                Create a free account
              </ButtonLink>
              <ButtonLink href="/login" variant="secondary" size="lg">
                Sign in
              </ButtonLink>
            </div>
          </div>
        </section>

        <section aria-labelledby="how-it-works" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 id="how-it-works" className="heading-md text-center">
            How it works
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li
                key={title}
                className="rounded-xl bg-surface-light p-6 shadow-md dark:bg-surface-dark"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                    Step {i + 1}
                  </span>
                </div>
                <h3 className="heading-sm mt-4">{title}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mx-auto mt-10 flex max-w-xl items-center gap-3 rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">
            <Camera className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
            Tip: a quick photo with your report helps staff bring the right tools the first time.
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-gray-500 dark:text-gray-400 sm:flex-row sm:px-6">
          <BrandMark />
          <p>School maintenance tickets, reported and tracked.</p>
          <div className="flex gap-4">
            <Link href="/login" className="rounded hover:text-gray-900 focus-ring dark:hover:text-gray-100">
              Sign in
            </Link>
            <Link href="/register" className="rounded hover:text-gray-900 focus-ring dark:hover:text-gray-100">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
