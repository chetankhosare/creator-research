import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500 disabled:pointer-events-none disabled:opacity-55",
  {
    variants: {
      variant: {
        primary: "bg-navy-900 text-white hover:bg-navy-800",
        accent: "bg-accent text-white hover:bg-navy-700",
        secondary: "border border-line bg-white text-navy-900 hover:bg-parchment",
        outline: "border border-navy-300 bg-transparent text-navy-800 hover:bg-navy-50",
        ghost: "text-navy-800 hover:bg-navy-50",
        danger: "bg-rose-700 text-white hover:bg-rose-800",
        dangerOutline:
          "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
        link: "h-auto p-0 text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function SubmitButton({
  children,
  className,
  variant,
  size,
  ...props
}: ButtonProps) {
  return (
    <Button type="submit" className={className} variant={variant} size={size} {...props}>
      {children}
    </Button>
  );
}
