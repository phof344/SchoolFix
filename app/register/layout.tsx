import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register",
};

export default function RegisterLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-md focus:bg-primary-600 focus:px-3 focus:py-2 focus:text-white focus:outline-none"
      >
        Skip to content
      </a>
      {children}
    </div>
  );
}