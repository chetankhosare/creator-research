import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Creator Research emblem"
      className={cn("h-9 w-9 shrink-0", className)}
    >
      <rect x="0.5" y="0.5" width="39" height="39" rx="2.5" fill="#0b2038" />
      <path
        d="M8.5 12.6c4.1-1.7 7.7-1.4 11.3 1.3v15.7c-3.6-2.7-7.2-3-11.3-1.3V12.6Z"
        fill="#fbfaf7"
        opacity="0.95"
      />
      <path
        d="M31.5 12.6c-4.1-1.7-7.7-1.4-11.3 1.3v15.7c3.6-2.7 7.2-3 11.3-1.3V12.6Z"
        fill="#c3d6e9"
        opacity="0.85"
      />
      <path d="M19.8 13.9v15.7" stroke="#1f65a8" strokeWidth="0.9" />
      <path d="M11.6 17.6c2.6-.7 4.9-.4 7 .9M11.6 21c2.6-.7 4.9-.4 7 .9M11.6 24.4c2.6-.7 4.9-.4 7 .9" stroke="#0b2038" strokeWidth="0.7" opacity="0.45" strokeLinecap="round" />
      <path d="M28.4 17.6c-2.6-.7-4.9-.4-7 .9M28.4 21c-2.6-.7-4.9-.4-7 .9M28.4 24.4c-2.6-.7-4.9-.4-7 .9" stroke="#0b2038" strokeWidth="0.7" opacity="0.3" strokeLinecap="round" />
      <circle cx="19.8" cy="8.7" r="1.5" fill="#7fb3e0" />
    </svg>
  );
}

export function Logo({
  variant = "dark",
  showTagline = true,
  className,
  markClassName,
}: {
  variant?: "dark" | "light";
  showTagline?: boolean;
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className={markClassName} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[19px] font-semibold tracking-[0.02em]",
            variant === "light" ? "text-white" : "text-navy-900",
          )}
        >
          CREATOR <span className="font-normal">RESEARCH</span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1.5 text-[8px] font-semibold uppercase tracking-[0.3em]",
              variant === "light" ? "text-navy-200" : "text-navy-500",
            )}
          >
            Research Publication
          </span>
        ) : null}
      </span>
    </span>
  );
}
