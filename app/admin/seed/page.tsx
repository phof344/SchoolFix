"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { toast } from "react-hot-toast";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SeedPage() {
  const handleSeed = async () => {
    try {
      toast.success("Seed data can be applied via supabase/seed.sql");
    } catch {
      toast.error("Could not seed data. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seed demo data"
        description="Generate sample tickets and users for testing and demos."
      />
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Demo dataset</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Applies the canonical seed from <code className="rounded bg-gray-100 px-1 py-0.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300">supabase/seed.sql</code>.
            </p>
          </div>
          <Button onClick={handleSeed} className="min-h-[44px]">
            Generate Demo Data
          </Button>
        </div>
      </Card>
    </div>
  );
}