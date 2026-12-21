import type { ButtonHTMLAttributes } from "react";

const variantes = {
  primary: "bg-brand text-brand-ink",
  secondary: "bg-surface-2 text-ink",
  ghost: "bg-transparent text-brand",
  danger: "bg-error-soft text-error",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variantes;
  loading?: boolean;
};

export function Button({ variant = "primary", loading, disabled, className = "", children, ...props }: Props) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`pressable inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold disabled:opacity-50 ${variantes[variant]} ${className}`}
    >
      {loading && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </button>
  );
}
