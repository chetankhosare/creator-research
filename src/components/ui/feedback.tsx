import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const alertTones = {
  info: "border-navy-200 bg-navy-50/70 text-navy-900",
  success: "border-emerald-200 bg-emerald-50/80 text-emerald-900",
  warning: "border-amber-200 bg-amber-50/80 text-amber-900",
  danger: "border-rose-200 bg-rose-50/80 text-rose-900",
  neutral: "border-line bg-parchment/60 text-ink",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof alertTones;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-sm border px-4 py-3 text-[13px] leading-6", alertTones[tone], className)}>
      {title ? <p className="mb-0.5 font-semibold">{title}</p> : null}
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {Icon ? (
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-sm border border-line bg-parchment text-navy-500">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <p className="font-serif text-lg text-navy-900">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-md text-[13px] leading-6 text-ink/55">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon?: LucideIcon;
  href?: string;
  tone?: "default" | "accent" | "warn" | "success" | "danger";
}) {
  const tones = {
    default: "text-navy-900",
    accent: "text-accent",
    warn: "text-amber-700",
    success: "text-emerald-700",
    danger: "text-rose-700",
  };
  const content = (
    <div className="flex h-full items-start justify-between gap-3 rounded-sm border border-line bg-white px-4 py-4 shadow-card transition-colors hover:border-navy-300">
      <div>
        <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/50">{label}</p>
        <p className={cn("mt-2 font-serif text-[28px] leading-none", tones[tone])}>{value}</p>
        {hint ? <p className="mt-1.5 text-xs text-ink/50">{hint}</p> : null}
      </div>
      {Icon ? (
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-parchment text-navy-500">
          <Icon className="h-4 w-4" />
        </span>
      ) : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {content}
    </Link>
  ) : (
    content
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="font-serif text-[26px] leading-tight text-navy-900 sm:text-[30px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/60">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
