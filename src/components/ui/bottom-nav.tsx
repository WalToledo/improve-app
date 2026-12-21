"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Hoy" },
  { href: "/perfil", label: "Perfil" },
];

/** Navegación inferior fija: Hoy, el botón central de agregar y Perfil. */
export function BottomNav({ agregarHref = "/agregar" }: { agregarHref?: string }) {
  const ruta = usePathname();
  const tab = (t: (typeof tabs)[number]) => (
    <Link
      key={t.href}
      href={t.href}
      aria-current={ruta === t.href ? "page" : undefined}
      className="pressable flex min-h-12 flex-1 items-center justify-center text-sm font-semibold text-muted aria-[current=page]:text-ink"
    >
      {t.label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 pb-safe backdrop-blur">
      <div className="mx-auto flex max-w-md items-center px-4 py-1.5">
        {tab(tabs[0])}
        <Link
          href={agregarHref}
          aria-label="Agregar comida"
          className="pressable -mt-6 flex size-16 items-center justify-center rounded-full bg-brand text-brand-ink shadow-[0_6px_20px_-6px_var(--c-brand)]"
        >
          <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </Link>
        {tab(tabs[1])}
      </div>
    </nav>
  );
}
