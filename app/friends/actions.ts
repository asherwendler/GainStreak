"use server";
// Server actions for usernames and friend requests.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FriendFormState = { ok?: boolean; error?: string; message?: string };

const USERNAME = /^[a-z0-9_]{3,20}$/;

export async function setUsername(_prev: FriendFormState, fd: FormData): Promise<FriendFormState> {
  const username = String(fd.get("username") ?? "").trim().toLowerCase();
  if (!USERNAME.test(username)) {
    return { error: "Use 3–20 characters: lowercase letters, numbers or _." };
  }
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Please log in again." };

  const { error } = await supabase
    .from("public_stats")
    .upsert({ user_id: userData.user.id, username }, { onConflict: "user_id" });
  if (error) {
    return { error: error.code === "23505" ? "That username is taken. Try another." : error.message };
  }
  refresh();
  return { ok: true, message: `You're @${username}.` };
}

export async function sendFriendRequest(_prev: FriendFormState, fd: FormData): Promise<FriendFormState> {
  const name = String(fd.get("username") ?? "").trim().replace(/^@/, "").toLowerCase();
  if (!USERNAME.test(name)) return { error: "Enter their exact username." };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const me = userData.user?.id;
  if (!me) return { error: "Please log in again." };

  const { data: theirId, error: lookupError } = await supabase.rpc("find_user_id", { name });
  if (lookupError) return { error: lookupError.message };
  if (!theirId) return { error: `No one is called @${name}. Usernames must match exactly.` };
  if (theirId === me) return { error: "That's you! Add someone else." };

  const { error } = await supabase.from("friendships").insert({ addressee: theirId });
  if (error) {
    return { error: error.code === "23505" ? `You and @${name} are already friends or have a request waiting.` : error.message };
  }
  refresh();
  return { ok: true, message: `Request sent to @${name}.` };
}

export async function acceptFriend(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("friendships").update({ status: "accepted" }).eq("id", Number(fd.get("id")));
  refresh();
}

/** Decline a request, cancel one you sent, or remove a friend. */
export async function removeFriendship(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("friendships").delete().eq("id", Number(fd.get("id")));
  refresh();
}
