import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { logOut } from "./login/actions";

export default function Home() {
  return (
    <main className="center">
      <div className="card">
        <h1 className="brand">🔥 GainStreak</h1>
        {isSupabaseConfigured ? (
          // Suspense shows the fallback while the server checks who is logged in.
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <SignedInPanel />
          </Suspense>
        ) : (
          <p>
            Supabase isn&apos;t connected yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, then
            restart the dev server.
          </p>
        )}
      </div>
    </main>
  );
}

async function SignedInPanel() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return (
    <>
      <p>
        Signed in as <strong>{data.user?.email}</strong>
      </p>
      <p className="muted">Your dashboard is coming in Phase 2.</p>
      <form action={logOut}>
        <button type="submit">Log out</button>
      </form>
    </>
  );
}
