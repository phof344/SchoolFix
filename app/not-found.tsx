import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl bg-surface-light p-8 text-center shadow-md dark:bg-surface-dark">
        <p className="text-6xl font-bold text-primary-600 dark:text-primary-400">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-gray-100">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-700 active:scale-[0.98] focus-ring dark:bg-primary-600 dark:hover:bg-primary-500"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}