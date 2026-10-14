"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Check, ChevronDown, LogOut, Monitor, Moon, Sun, User } from "lucide-react";
import { useTheme, type ThemePreference } from "./ThemeProvider";

interface UserMenuProps {
  name: string;
  role: string;
  initials: string;
  signOutAction: () => Promise<void>;
}

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const itemClass =
  "flex w-full min-h-[40px] items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-gray-700 outline-none hover:bg-gray-100 focus-visible:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 dark:focus-visible:bg-gray-800";

export function UserMenu({ name, role, initials, signOutAction }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      list[(index + 1) % list.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      list[(index - 1 + list.length) % list.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      list[list.length - 1]?.focus();
    }
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="flex min-h-[44px] items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-gray-100 focus-ring dark:hover:bg-gray-800"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700 dark:bg-primary-500/20 dark:text-primary-300">
          {initials}
        </span>
        <span className="hidden flex-col items-start text-left text-sm sm:flex">
          <span className="max-w-[12rem] truncate font-medium text-gray-900 dark:text-gray-100">
            {name}
          </span>
          <span className="text-xs capitalize text-gray-500 dark:text-gray-400">{role}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 transition-transform dark:text-gray-400 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
        <span className="sr-only">Open account menu</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-40 mt-2 w-60 rounded-lg border border-gray-200 bg-surface-light p-1 shadow-lg dark:border-gray-700 dark:bg-surface-dark"
        >
          <div className="px-3 py-2 sm:hidden">
            <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{name}</p>
            <p className="text-xs capitalize text-gray-500 dark:text-gray-400">{role}</p>
          </div>
          <Link href="/profile" role="menuitem" tabIndex={-1} className={itemClass} onClick={() => close(false)}>
            <User className="h-4 w-4" aria-hidden="true" />
            Profile
          </Link>

          <div className="my-1 border-t border-gray-200 dark:border-gray-700" role="separator" />
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Theme
          </p>
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={theme === value}
              tabIndex={-1}
              className={itemClass}
              onClick={() => setTheme(value)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {theme === value && (
                <Check className="h-4 w-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
              )}
            </button>
          ))}

          <div className="my-1 border-t border-gray-200 dark:border-gray-700" role="separator" />
          <form action={signOutAction}>
            <button type="submit" role="menuitem" tabIndex={-1} className={itemClass}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
