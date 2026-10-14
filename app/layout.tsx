import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import { ToastSuccessIcon } from "@/components/ui/ToastSuccessIcon";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { themeInitScript } from "@/components/layout/themeScript";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    default: "SchoolFix",
    template: "%s | SchoolFix",
  },
  description:
    "Report and track school maintenance tickets. For students, teachers, staff and maintenance teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <ThemeProvider>{children}</ThemeProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            className:
              "!bg-surface-light !shadow-lg rounded-lg border border-gray-200 dark:!bg-surface-dark dark:border-gray-700 dark:text-gray-100",
            style: {
              boxShadow: "none",
              padding: "12px 16px",
              fontSize: "14px",
            },
            success: {
              icon: <ToastSuccessIcon />,
            },
          }}
        />
      </body>
    </html>
  );
}
