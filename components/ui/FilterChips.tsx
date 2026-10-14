interface FilterChipsProps {
  options: { value: string; label: string }[];
  counts?: Record<string, number>;
  value: string;
  onChange: (value: string) => void;
  label: string;
}

export function FilterChips({ options, counts, value, onChange, label }: FilterChipsProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        const count = counts ? (counts[opt.value] ?? 0) : undefined;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition focus-ring active:scale-[0.98] ${
              active
                ? "bg-primary-600 text-white shadow-sm dark:bg-primary-500"
                : "bg-white text-gray-700 ring-1 ring-inset ring-gray-200 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:ring-gray-700 dark:hover:bg-gray-800"
            }`}
          >
            {opt.label}
            {count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function countByStatus(items: { status: string }[]): Record<string, number> {
  const counts: Record<string, number> = { all: items.length };
  for (const item of items) counts[item.status] = (counts[item.status] ?? 0) + 1;
  return counts;
}
