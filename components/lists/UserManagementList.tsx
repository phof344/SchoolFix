"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { createClient } from "@/lib/supabase/client";
import { toast } from "react-hot-toast";

interface User {
  id: string;
  full_name?: string | null;
  email?: string | null;
  role: string;
  created_at: string;
  ticketsSubmitted: number;
}

interface UserManagementListProps {
  users: User[];
  currentUserId: string;
}

const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "staff", label: "Staff" },
  { value: "maintenance", label: "Maintenance" },
  { value: "admin", label: "Admin" },
];

const roleLabel = (role: string) => ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role;

export function UserManagementList({ users, currentUserId }: UserManagementListProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [savingId, setSavingId] = useState<string | null>(null);
  const router = useRouter();

  const filtered = useMemo(() => {
    let result = [...users];
    if (roleFilter !== "all") {
      result = result.filter((u) => u.role === roleFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) =>
          (u.full_name || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q)
      );
    }
    return result;
  }, [users, search, roleFilter]);

  const handleRoleChange = async (userId: string, role: string) => {
    setSavingId(userId);
    const { error } = await createClient().from("profiles").update({ role }).eq("id", userId);
    setSavingId(null);
    if (error) {
      toast.error("Could not update the role. Please try again.");
      return;
    }
    toast.success(`Role changed to ${roleLabel(role)}`);
    router.refresh();
  };

  const roleVariant = (role: string) => {
    if (role === "admin") return "danger";
    if (role === "maintenance") return "info";
    return "default";
  };


  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
          <Select
            aria-label="Filter by role"
            options={[{ value: "all", label: "All roles" }, ...ROLE_OPTIONS]}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full sm:w-40"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/60">
            <tr>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Name</th>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Email</th>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Role</th>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Tickets submitted</th>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Joined</th>
              <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-t border-gray-200 transition hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60">
                <td className="p-3 text-gray-900 dark:text-gray-100">{u.full_name || "-"}</td>
                <td className="p-3 text-gray-900 dark:text-gray-100">{u.email}</td>
                <td className="p-3">
                  <Badge variant={roleVariant(u.role)}>{roleLabel(u.role)}</Badge>
                </td>
                <td className="p-3 text-gray-900 dark:text-gray-100">{u.ticketsSubmitted}</td>
                <td className="p-3 text-xs text-gray-900 dark:text-gray-100">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="p-3">
                  {u.id === currentUserId ? (
                    <span className="text-xs text-gray-500 dark:text-gray-400">This is you</span>
                  ) : (
                    <Select
                      aria-label={`Change role for ${u.full_name || u.email}`}
                      options={ROLE_OPTIONS}
                      value={u.role}
                      disabled={savingId === u.id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="w-40"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
