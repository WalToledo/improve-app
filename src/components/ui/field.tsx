import { useId, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

/** Label + input + error. El error queda asociado al input para lectores de pantalla. */
export function Field({ label, error, hint, className = "", ...props }: Props) {
  const id = useId();
  const ayuda = error ?? hint;
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        className="min-h-12 w-full min-w-0 rounded-control border border-line bg-surface px-4 text-ink outline-none placeholder:text-muted/70 focus:border-brand aria-invalid:border-error"
        {...props}
      />
      {ayuda && (
        <p id={`${id}-ayuda`} className={`text-sm ${error ? "text-error" : "text-muted"}`}>
          {ayuda}
        </p>
      )}
    </div>
  );
}
