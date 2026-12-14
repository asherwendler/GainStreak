import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getToday } from "@/lib/dates";
import { getStreakData } from "@/lib/data/streak";
import { getAchievements } from "@/lib/data/achievements";
import { XP_RULES } from "@/lib/badges";
import LevelCard from "@/components/LevelCard";
import BadgePopup from "@/components/BadgePopup";

export default function BadgesPage() {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <BadgesContent />
        </Suspense>
      </div>
    </main>
  );
}

const GROUPS = ["Streak", "Gym", "Food", "Weight"] as const;

async function BadgesContent() {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  const today = await getToday();
  const streak = await getStreakData(user.id, profile, today);
  const a = await getAchievements(profile, streak, today);

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Badges</h1>
      </header>

      <BadgePopup badges={a.newBadges.map(({ id, emoji, name, how }) => ({ id, emoji, name, how }))} />
      <LevelCard a={a} linkToBadges={false} />

      {GROUPS.map((group) => (
        <section key={group} className="card">
          <h2>{group}</h2>
          <ul className="badge-grid">
            {a.badges.filter((b) => b.group === group).map((b) => (
              <li key={b.id} className={`badge ${b.earned ? "earned" : "locked"}`}>
                <span className="badge-emoji" aria-hidden>{b.earned ? b.emoji : "🔒"}</span>
                <strong>{b.name}</strong>
                <span className="small muted">{b.how}</span>
                <span className="small">
                  {b.earned
                    ? `Earned ${new Date(`${b.earnedOn}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
                    : b.goal > 1 ? `${b.current} / ${b.goal}` : "Not yet"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="card">
        <h2>How XP works</h2>
        <ul className="xp-rules">
          {XP_RULES.map((r) => (
            <li key={r.label}><span>{r.label}</span><strong>+{r.xp} XP</strong></li>
          ))}
        </ul>
        <p className="muted small">A new level every 500 XP.</p>
      </section>
    </>
  );
}
