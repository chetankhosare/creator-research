import type { PaperStatus } from "@prisma/client";
import { PAPER_STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const variants = {
  neutral: "bg-stone-100 text-stone-700 ring-stone-200",
  navy: "bg-navy-50 text-navy-700 ring-navy-200",
  info: "bg-sky-50 text-sky-800 ring-sky-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-rose-50 text-rose-800 ring-rose-200",
  accent: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  teal: "bg-teal-50 text-teal-800 ring-teal-200",
} as const;

export type BadgeTone = keyof typeof variants;

export function Badge({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
  dot?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[11px] font-medium leading-5 ring-1 ring-inset",
        variants[tone],
        className,
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dot)} /> : null}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: PaperStatus; className?: string }) {
  const meta = PAPER_STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[11px] font-medium leading-5 ring-1 ring-inset",
        meta.badge,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function SampleBadge() {
  return (
    <Badge tone="neutral" className="uppercase tracking-wide">
      Sample data
    </Badge>
  );
}
