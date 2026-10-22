"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, MessageSquare, PackageCheck, ShieldAlert, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AppNotification, NotificationKind, UserRole } from "@/lib/types/database";

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  new_ticket: ShieldAlert,
  assigned: UserCheck,
  status: PackageCheck,
  step: PackageCheck,
  comment: MessageSquare,
};

function ticketHref(role: UserRole, ticketId: string): string {
  if (role === "admin") return `/admin/tickets/${ticketId}`;
  if (role === "maintenance") return `/maintenance/tickets/${ticketId}`;
  return `/tickets/${ticketId}`;
}

export function NotificationBell({ role }: { role: UserRole }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoaded(true);
      return;
    }

    const [{ data }, { count }] = await Promise.all([
      supabase
        .from("notifications")
        .select("id, user_id, ticket_id, kind, message, read_at, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null),
    ]);

    const list = (data as AppNotification[] | null) ?? [];
    setItems(list);
    setUnread(count ?? 0);
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    load();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, load]);

  const markRead = async (id: string) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, read_at: new Date().toISOString() } : item))
    );
    setUnread((count) => Math.max(0, count - 1));
    await createClient().from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  };

  const markAllRead = async () => {
    const now = new Date().toISOString();
    setItems((current) => current.map((item) => ({ ...item, read_at: item.read_at ?? now })));
    setUnread(0);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("notifications").update({ read_at: now }).eq("user_id", user.id).is("read_at", null);
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 focus-ring dark:text-gray-300 dark:hover:bg-gray-800"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="menu"
          aria-label="Notifications"
          className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-1rem))] rounded-lg border border-gray-200 bg-surface-light shadow-lg dark:border-gray-700 dark:bg-surface-dark"
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          {!loaded ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">Loading...</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              You&apos;re all caught up.
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto py-1">
              {items.map((item) => {
                const Icon = KIND_ICON[item.kind] ?? Bell;
                const content = (
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        item.read_at
                          ? "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                          : "bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          item.read_at
                            ? "text-gray-600 dark:text-gray-400"
                            : "font-medium text-gray-900 dark:text-gray-100"
                        }`}
                      >
                        {item.message}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );

                return (
                  <li key={item.id}>
                    {item.ticket_id ? (
                      <Link
                        href={ticketHref(role, item.ticket_id)}
                        role="menuitem"
                        onClick={() => {
                          if (!item.read_at) markRead(item.id);
                          setOpen(false);
                        }}
                        className={`block px-4 py-3 transition hover:bg-gray-50 focus-visible:bg-gray-50 dark:hover:bg-gray-800/60 dark:focus-visible:bg-gray-800/60 ${
                          item.read_at ? "" : "bg-primary-50/40 dark:bg-primary-500/5"
                        }`}
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className="px-4 py-3">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
