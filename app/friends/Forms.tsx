"use client";
import { useActionState } from "react";
import { sendFriendRequest, setUsername, type FriendFormState } from "./actions";

export function UsernameForm({ current }: { current?: string }) {
  const [state, action, pending] = useActionState<FriendFormState, FormData>(setUsername, {});
  return (
    <form action={action} className="stack">
      <label>
        Username
        <input name="username" defaultValue={current} placeholder="e.g. asher_lifts" maxLength={20} required autoCapitalize="none" />
      </label>
      <p className="muted small">3–20 characters: lowercase letters, numbers or _. Friends find you by this.</p>
      {state.error && <p className="error">{state.error}</p>}
      {state.message && <p className="success">{state.message}</p>}
      <button type="submit" disabled={pending}>{pending ? "Saving…" : current ? "Change username" : "Save username"}</button>
    </form>
  );
}

export function AddFriendForm() {
  const [state, action, pending] = useActionState<FriendFormState, FormData>(sendFriendRequest, {});
  return (
    <form action={action} className="stack">
      <label>
        Friend&apos;s username
        <input name="username" placeholder="their exact username" maxLength={21} required autoCapitalize="none" />
      </label>
      {state.error && <p className="error">{state.error}</p>}
      {state.message && <p className="success">{state.message}</p>}
      <button type="submit" disabled={pending}>{pending ? "Sending…" : "Send friend request"}</button>
    </form>
  );
}
