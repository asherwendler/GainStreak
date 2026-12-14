import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getToday } from "@/lib/dates";
import { getStreakData } from "@/lib/data/streak";
import { getAchievements } from "@/lib/data/achievements";
import { getWeekSummary } from "@/lib/data/week";
import { getFriendsData, syncMyStats } from "@/lib/data/friends";
import { acceptFriend, removeFriendship } from "./actions";
import { AddFriendForm, UsernameForm } from "./Forms";

export default function FriendsPage() {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <FriendsContent />
        </Suspense>
      </div>
    </main>
  );
}

const MEDALS = ["🥇", "🥈", "🥉"];

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return "just now";
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

async function FriendsContent() {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  // Refresh my own public scorecard first, so the leaderboard is current for me.
  const today = await getToday();
  const streak = await getStreakData(user.id, profile, today);
  const [achievements, week] = await Promise.all([
    getAchievements(profile, streak, today),
    getWeekSummary(today, today, streak),
  ]);
  await syncMyStats(user.id, {
    currentStreak: streak.current,
    longestStreak: streak.longest,
    weekXp: week.xp,
    totalXp: achievements.xp,
    level: achievements.level.level,
  });
  const data = await getFriendsData(user.id);

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Friends</h1>
      </header>

      {!data.me ? (
        <section className="card">
          <h2>Pick a username</h2>
          <p className="muted small">
            Friends only ever see your username, streak and XP. Never your food, workouts or weight.
          </p>
          <UsernameForm />
        </section>
      ) : (
        <>
          <section className="card">
            <h2>🏆 Streak leaderboard</h2>
            <ol className="leaderboard">
              {data.leaderboard.map((c, i) => {
                const isMe = c.userId === user.id;
                const friendshipId = data.friendshipIds.get(c.userId);
                return (
                  <li key={c.userId} className={isMe ? "me" : ""}>
                    <span className="rank">{MEDALS[i] ?? `${i + 1}`}</span>
                    <span className="who">
                      <strong>@{c.username}</strong>{isMe && <span className="tag">you</span>}
                      <span className="muted small">
                        Lv {c.level} · {c.weekXp} XP this week{!isMe && ` · updated ${ago(c.updatedAt)}`}
                      </span>
                    </span>
                    <span className="streak-num">🔥 {c.currentStreak}</span>
                    {friendshipId && (
                      <form action={removeFriendship}>
                        <input type="hidden" name="id" value={friendshipId} />
                        <button type="submit" className="chip-x" aria-label={`Remove @${c.username}`} title="Remove friend">×</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ol>
            {data.leaderboard.length === 1 && (
              <p className="muted small">Add a friend below to start competing.</p>
            )}
            <p className="muted small">Friends&apos; numbers update when they open GainStreak.</p>
          </section>

          {data.incoming.length > 0 && (
            <section className="card">
              <h2>Friend requests</h2>
              <ul className="meals">
                {data.incoming.map((r) => (
                  <li key={r.id} className="meal">
                    <span><strong>@{r.from?.username ?? "someone"}</strong> wants to be friends</span>
                    <span className="row">
                      <form action={acceptFriend}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="small-btn">Accept</button>
                      </form>
                      <form action={removeFriendship}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="small-btn secondary">Decline</button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <h2>Add a friend</h2>
            <AddFriendForm />
            {data.outgoing.length > 0 && (
              <ul className="meals">
                {data.outgoing.map((r) => (
                  <li key={r.id} className="meal">
                    <span className="muted">Request sent. Waiting for them to accept.</span>
                    <form action={removeFriendship}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="small-btn secondary">Cancel</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Your username</h2>
            <UsernameForm current={data.me.username} />
          </section>
        </>
      )}
    </>
  );
}
