import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Improve",
    short_name: "Improve",
    description: "Registro de comidas y calorías",
    lang: "es-AR",
    start_url: "/",
    display: "standalone",
    background_color: "#5a2a6b",
    theme_color: "#f6f4f7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
