import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

export const metadata: Metadata = {
  title: "Improve",
  description: "Registro de comidas y calorías",
  appleWebApp: { capable: true, title: "Improve", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Igual al fondo de la app (--c-bg), para que la barra de estado no se note.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4f7" },
    { media: "(prefers-color-scheme: dark)", color: "#17111b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col pt-safe">{children}</body>
    </html>
  );
}
