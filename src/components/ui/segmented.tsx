"use client";

type Opcion<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  name: string;
  options: Opcion<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
};

/** Control segmentado: radios nativos, así anda con teclado y en formularios. */
export function Segmented<T extends string>({ name, options, value, onChange, label }: Props<T>) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-muted">{label}</legend>
      <div className="flex rounded-control bg-surface-2 p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className="pressable flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[0.625rem] px-2 text-sm font-semibold text-muted has-checked:bg-surface has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-brand"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
