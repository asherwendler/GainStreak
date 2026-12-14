import type { MetadataRoute } from "next";

// Tells phones how to install GainStreak: its name, icon, colors, and to open full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GainStreak",
    short_name: "GainStreak",
    description: "Track macros and workouts, gain weight, and keep your streak alive.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f7f2",
    theme_color: "#f7f7f2",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
