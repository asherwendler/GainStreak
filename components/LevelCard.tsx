// Dashboard card: level, XP bar and badge count.
import Link from "next/link";
import { XP_PER_LEVEL } from "@/lib/badges";
import type { Achievements } from "@/lib/data/achievements";

export default function LevelCard({ a, linkToBadges = true }: { a: Achievements; linkToBadges?: boolean }) {
  const earned = a.badges.filter((b) => b.earned);
  const pct = (a.level.intoLevel / XP_PER_LEVEL) * 100;
  return (
    <section className="card level-card">
      <div className="level-head">
        <span className="level-badge" aria-hidden>{a.level.level}</span>
        <div>
          <p className="level-title">Level {a.level.level}</p>
          <p className="muted small">{a.xp.toLocaleString()} XP · {a.level.toNext} XP to level {a.level.level + 1}</p>
        </div>
      </div>
      <div className="bar" role="progressbar" aria-label="XP to next level" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="bar-fill xp-fill" style={{ width: `${pct}%` }} />
      </div>
      {linkToBadges ? (
        <Link href="/badges" className="badge-strip">
          <span>{earned.slice(-5).map((b) => b.emoji).join(" ") || "🔒"}</span>
          <span className="link small">{earned.length}/{a.badges.length} badges →</span>
        </Link>
      ) : (
        <p className="small muted">{earned.length} of {a.badges.length} badges earned</p>
      )}
    </section>
  );
}
