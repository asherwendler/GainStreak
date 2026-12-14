"use client";
// "New badge!" pop-up, shown once per badge until dismissed.
import { useTransition } from "react";
import { markBadgesSeen } from "@/app/badges/actions";

type NewBadge = { id: string; emoji: string; name: string; how: string };

export default function BadgePopup({ badges }: { badges: NewBadge[] }) {
  const [pending, startTransition] = useTransition();
  if (badges.length === 0) return null;
  return (
    <div className="popup-backdrop">
      <div className="popup card" role="dialog" aria-modal="true" aria-labelledby="badge-popup-title">
        <p className="popup-emoji" aria-hidden>{badges.map((b) => b.emoji).join(" ")}</p>
        <h2 id="badge-popup-title">{badges.length === 1 ? "New badge!" : `${badges.length} new badges!`}</h2>
        <ul className="popup-list">
          {badges.map((b) => (
            <li key={b.id}><strong>{b.name}</strong> · <span className="muted">{b.how}</span></li>
          ))}
        </ul>
        <button type="button" disabled={pending} onClick={() => startTransition(() => markBadgesSeen())} autoFocus>
          {pending ? "…" : "Nice! 🎉"}
        </button>
      </div>
    </div>
  );
}
