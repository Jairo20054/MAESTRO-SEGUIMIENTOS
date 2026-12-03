import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MAESTRO OS",
    short_name: "Maestro",
    description: "Tu sistema operativo personal.",
    start_url: "/seguimientos/index.html",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf8",
    theme_color: "#315d4b",
    lang: "es-CO",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
