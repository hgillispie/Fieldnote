"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getProfileServerSnapshot,
  getProfileSnapshot,
  parseProfile,
  subscribeToProfile,
} from "@/lib/profile-store";

const noopSubscribe = () => () => {};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

const PRIMARY_LINK =
  "inline-flex h-12 items-center justify-center rounded-md bg-accent px-6 text-sm font-semibold text-surface transition hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

export function ProfileView() {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const raw = useSyncExternalStore(
    subscribeToProfile,
    getProfileSnapshot,
    getProfileServerSnapshot,
  );
  const profile = useMemo(() => parseProfile(raw), [raw]);

  if (!hydrated) {
    return <div aria-hidden="true" className="h-56" />;
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-md border border-sand bg-surface p-6">
        <p className="font-display text-xl font-medium text-ink">No profile yet.</p>
        <p className="text-sm leading-normal text-slate">
          Create an account to add your name and a profile photo.
        </p>
        <Link href="/create-account" className={PRIMARY_LINK}>
          Create account
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 rounded-md border border-sand bg-surface p-6 sm:flex-row sm:items-center">
      <div className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-primary text-surface">
        {profile.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.photo}
            alt={`Profile photo of ${profile.name}`}
            width={256}
            height={256}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true" className="font-display text-4xl font-medium">
            {initialsOf(profile.name)}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-display text-2xl font-medium text-ink break-words">{profile.name}</p>
        <p className="text-sm text-slate break-all">{profile.email}</p>
      </div>
    </div>
  );
}
