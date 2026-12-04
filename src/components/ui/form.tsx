import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink shadow-none transition-colors placeholder:text-ink/35 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-100 disabled:bg-parchment disabled:text-ink/50";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, "min-h-28 resize-y", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldClass, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-[13px] font-medium text-navy-900", className)}
      {...props}
    />
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </Label>
      {children}
      {hint && !error ? <p className="mt-1.5 text-xs text-ink/50">{hint}</p> : null}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-700">{error}</p> : null}
    </div>
  );
}

export function CheckboxRow({
  id,
  name,
  label,
  description,
  required,
  defaultChecked,
  className,
}: {
  id: string;
  name: string;
  label: string;
  description?: string;
  required?: boolean;
  defaultChecked?: boolean;
  className?: string;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer gap-3 rounded-sm border border-line bg-white p-3.5 transition-colors hover:border-navy-300",
        className,
      )}
    >
      <input
        id={id}
        name={name}
        type="checkbox"
        required={required}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-line text-navy-800 accent-navy-900"
      />
      <span>
        <span className="block text-[13px] font-medium text-navy-900">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-5 text-ink/60">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
