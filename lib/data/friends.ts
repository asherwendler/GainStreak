// Friends + leaderboard data (server only). Only reads public scorecards,
// never another user's meals, workouts or weight.
import { createClient } from "@/lib/supabase/server";

export type Scorecard = {
  userId: string;
  username: string;
  currentStreak: number;
  longestStreak: number;
  weekXp: number;
  totalXp: number;
  level: number;
  updatedAt: string;
};

export type FriendsData = {
  me: Scorecard | null; // null until a username is chosen
  leaderboard: Scorecard[]; // me + accepted friends
  incoming: { id: number; from: Scorecard | null }[];
  outgoing: { id: number; toUserId: string }[];
  friendshipIds: Map<string, number>; // friend user id -> friendship id
};

type Row = Record<string, unknown>;
const toCard = (r: Row): Scorecard => ({
  userId: String(r.user_id),
  username: String(r.username),
  currentStreak: Number(r.current_streak),
  longestStreak: Number(r.longest_streak),
  weekXp: Number(r.week_xp),
  totalXp: Number(r.total_xp),
  level: Number(r.level),
  updatedAt: String(r.updated_at),
});

/** Updates my public scorecard (only if I've picked a username). */
export async function syncMyStats(
  userId: string,
  s: { currentStreak: number; longestStreak: number; weekXp: number; totalXp: number; level: number },
) {
  const supabase = await createClient();
  await supabase
    .from("public_stats")
    .update({
      current_streak: s.currentStreak,
      longest_streak: s.longestStreak,
      week_xp: s.weekXp,
      total_xp: s.totalXp,
      level: s.level,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
}

export async function getFriendsData(userId: string): Promise<FriendsData> {
  const supabase = await createClient();
  const [statsRes, friendsRes] = await Promise.all([
    supabase.from("public_stats").select("*"), // RLS: me, friends, and people who asked me
    supabase.from("friendships").select("id, requester, addressee, status"),
  ]);
  if (statsRes.error) throw new Error(statsRes.error.message);
  if (friendsRes.error) throw new Error(friendsRes.error.message);

  const cards = new Map((statsRes.data ?? []).map((r) => [String(r.user_id), toCard(r)]));
  const me = cards.get(userId) ?? null;
  const leaderboard: Scorecard[] = me ? [me] : [];
  const incoming: FriendsData["incoming"] = [];
  const outgoing: FriendsData["outgoing"] = [];
  const friendshipIds = new Map<string, number>();

  for (const f of friendsRes.data ?? []) {
    const other = f.requester === userId ? String(f.addressee) : String(f.requester);
    if (f.status === "accepted") {
      friendshipIds.set(other, Number(f.id));
      const card = cards.get(other);
      if (card) leaderboard.push(card);
    } else if (f.addressee === userId) {
      incoming.push({ id: Number(f.id), from: cards.get(other) ?? null });
    } else {
      outgoing.push({ id: Number(f.id), toUserId: other });
    }
  }

  leaderboard.sort((a, b) => b.currentStreak - a.currentStreak || b.weekXp - a.weekXp || b.totalXp - a.totalXp);
  return { me, leaderboard, incoming, outgoing, friendshipIds };
}
