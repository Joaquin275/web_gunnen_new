import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gunnen — Alegría Compartida",
    short_name: "Gunnen",
    description:
      "Restaurante Gunnen en A Coruña. Cocina de autor y experiencia gastronómica única.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#1a1a1a",
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
