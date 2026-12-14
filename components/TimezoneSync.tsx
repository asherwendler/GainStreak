"use client";
// Saves the browser's time zone in a cookie so the server knows the user's "today".
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function TimezoneSync() {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const current = document.cookie.match(/(?:^|; )tz=([^;]*)/)?.[1];
    if (current && decodeURIComponent(current) === tz) return;
    document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh(); // reload server data with the right day
  }, [router]);

  return null;
}
