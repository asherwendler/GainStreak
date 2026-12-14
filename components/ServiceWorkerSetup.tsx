"use client";
// Turns on the offline page (public/sw.js). Only runs on the built site, not while developing.
import { useEffect } from "react";

export default function ServiceWorkerSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.warn("Offline page could not be set up:", error));
  }, []);
  return null;
}
