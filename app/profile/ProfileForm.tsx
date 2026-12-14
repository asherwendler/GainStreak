"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveProfile, type ProfileState } from "./actions";
import { ACTIVITY_LEVELS, DAY_NAMES, PACES, type Profile } from "@/lib/targets";

export default function ProfileForm({ profile }: { profile: Profile | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, {});
  const isNew = !profile;

  return (
    <form action={action} className="stack">
      <fieldset>
        <legend>Height</legend>
        <div className="row">
          <label>
            Feet
            <input name="feet" type="number" min={4} max={7} required
              defaultValue={profile ? Math.floor(profile.height_in / 12) : undefined} />
          </label>
          <label>
            Inches
            <input name="inches" type="number" min={0} max={11} required
              defaultValue={profile ? profile.height_in % 12 : undefined} />
          </label>
        </div>
      </fieldset>

      <div className="row">
        <label>
          Age
          <input name="age" type="number" min={13} max={100} required defaultValue={profile?.age} />
        </label>
        <label>
          Sex
          <select name="sex" required defaultValue={profile?.sex ?? ""}>
            <option value="" disabled>Choose…</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          Current weight (lb)
          <input name="current_weight" type="number" step="0.1" min={60} max={600} required
            defaultValue={profile?.current_weight} />
        </label>
        <label>
          Goal weight (lb)
          <input name="goal_weight" type="number" step="0.1" min={60} max={600} required
            defaultValue={profile?.goal_weight} />
        </label>
      </div>

      <label>
        Pace
        <select name="pace" required defaultValue={profile?.pace ?? 0.5}>
          {PACES.map((p) => (
            <option key={p} value={p}>
              {p} lb per week{p === 0.5 ? " (recommended)" : ""}
            </option>
          ))}
        </select>
      </label>

      <label>
        Activity level
        <select name="activity" required defaultValue={profile?.activity ?? ""}>
          <option value="" disabled>Choose…</option>
          {ACTIVITY_LEVELS.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend>Gym days</legend>
        <p className="muted small">Days you plan to train. Other days are rest days — only your macros count toward the streak.</p>
        <div className="days">
          {DAY_NAMES.map((name, i) => (
            <label key={name} className="day">
              <input type="checkbox" name="gym_days" value={i}
                defaultChecked={profile?.gym_days.includes(i)} />
              <span>{name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {state.error && <p className="error">{state.error}</p>}

      <button type="submit" disabled={pending}>
        {pending ? "Saving…" : isNew ? "Get my targets" : "Save changes"}
      </button>
      {!isNew && <Link href="/" className="link center-text">Cancel</Link>}
    </form>
  );
}
