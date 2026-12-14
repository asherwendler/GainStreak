"use client";
import { useActionState, useState } from "react";
import { logIn, signUp, type AuthState } from "./actions";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(logIn, {});
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(signUp, {});

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  return (
    <main className="center">
      <div className="card auth">
        <h1 className="brand">🔥 GainStreak</h1>
        <p className="muted">Gain weight. Build muscle. Keep the streak alive.</p>

        <form action={isLogin ? loginAction : signupAction} className="stack">
          <label>
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </label>
          {state.error && <p className="error">{state.error}</p>}
          {state.message && <p className="success">{state.message}</p>}
          <button type="submit" disabled={pending}>
            {pending ? "One sec…" : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        <button className="link" onClick={() => setMode(isLogin ? "signup" : "login")}>
          {isLogin ? "New here? Create an account" : "Already have an account? Log in"}
        </button>
      </div>
    </main>
  );
}
