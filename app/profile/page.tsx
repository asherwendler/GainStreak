import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import ProfileForm from "./ProfileForm";
import SupplementManager from "./SupplementManager";
import InstallHelp from "@/components/InstallHelp";
import { getSupplements } from "@/lib/data/supplements";

export default function ProfilePage() {
  return (
    <main className="center">
      <div className="card wide">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}

async function ProfileContent() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login");

  const supplements = profile ? await getSupplements() : [];

  return (
    <>
      <h1 className="brand">{profile ? "Edit profile" : "Let's set your targets"}</h1>
      {!profile && (
        <p className="muted">Tell us about you and your goal. We&apos;ll work out how much to eat each day to gain.</p>
      )}
      <ProfileForm profile={profile} />
      {profile && (
        <section id="supplements" className="stack section-divider">
          <h2>Supplements</h2>
          <p className="muted small">These show up as a daily checklist on your dashboard.</p>
          <SupplementManager supplements={supplements} />
        </section>
      )}
      {profile && <InstallHelp />}
    </>
  );
}
