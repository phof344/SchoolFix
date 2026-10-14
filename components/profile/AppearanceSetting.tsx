"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/layout/ThemeProvider";

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function AppearanceSetting() {
  const { theme, setTheme } = useTheme();

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-3 gap-2 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const checked = theme === value;
          return (
            <label
              key={value}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500 ${
                checked
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-950 dark:text-gray-100"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              }`}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={checked}
                onChange={() => setTheme(value)}
                className="sr-only"
              />
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        System follows your device setting. Saved on this browser.
      </p>
    </fieldset>
  );
}
