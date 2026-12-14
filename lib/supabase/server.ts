// Supabase client for code that runs on the server (pages, server actions).
// It reads and writes the login cookie so the server knows who is signed in.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { supabaseKey, supabaseUrl } from "./config";

export async function createClient() {
  const cookieStore = await cookies();
  // Supabase reads the clock (to check if the login expired), so wait for the
  // real request instead of running this while Next.js pre-builds the page.
  await io();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Pages can't set cookies; proxy.ts refreshes them instead.
        }
      },
    },
  });
}
