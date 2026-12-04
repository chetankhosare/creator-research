"use client";

import { useRef } from "react";
import { Button, buttonVariants } from "./button";
import { cn } from "@/lib/utils";

/**
 * Submits its surrounding <form> after an explicit confirmation dialog.
 * Renders optional hidden inputs so the confirmation carries a decision value.
 */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  variant = "primary",
  fieldName,
  fieldValue,
  extraFields,
  disabled,
  size = "md",
  className,
}: {
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: "primary" | "danger" | "secondary" | "outline" | "dangerOutline" | "accent";
  fieldName?: string;
  fieldValue?: string;
  extraFields?: Record<string, string>;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function confirm() {
    dialogRef.current?.close();
    triggerRef.current?.closest("form")?.requestSubmit();
  }

  return (
    <>
      {fieldName && fieldValue !== undefined ? (
        <input type="hidden" name={fieldName} value={fieldValue} />
      ) : null}
      {Object.entries(extraFields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        ref={triggerRef}
        type="button"
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled}
        onClick={() => dialogRef.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialogRef}
        className="w-[min(440px,calc(100vw-2rem))] rounded-sm border border-line bg-white p-0 text-ink backdrop:bg-navy-950/40"
      >
        <div className="border-b border-line px-5 py-4">
          <h3 className="font-serif text-lg text-navy-900">{title}</h3>
        </div>
        <div className="px-5 py-4 text-sm leading-6 text-ink/70">{description}</div>
        <div className="flex justify-end gap-2 border-t border-line bg-parchment/40 px-5 py-3">
          <Button type="button" variant="secondary" size="sm" onClick={() => dialogRef.current?.close()}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={variant === "secondary" ? "primary" : variant}
            size="sm"
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  );
}
