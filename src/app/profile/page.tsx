import type { Metadata } from "next";
import Link from "next/link";
import { ProfileView } from "@/components/account/ProfileView";

export const metadata: Metadata = {
  title: "Your profile — Fieldnote",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <main className="flex-1 bg-surface-alt">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-6 py-8 md:px-10 md:py-12 lg:px-20">
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.11em] text-primary">
            Your Fieldnote account
          </p>
          <h1 className="font-display text-2xl font-medium text-ink">Your profile.</h1>
        </div>

        <div className="w-full max-w-[560px]">
          <ProfileView />
        </div>

        <Link
          href="/shop"
          className="w-fit text-sm font-medium text-primary underline underline-offset-2 transition hover:text-accent"
        >
          Start shopping
        </Link>
      </div>
    </main>
  );
}
