"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { FormEvent } from "react";
import { saveProfile } from "@/lib/profile-store";
import { ProfilePhotoField } from "./ProfilePhotoField";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(name: string, email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!name.trim()) errors.name = "Enter your first and last name.";
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address.";
  if (password.length < 8 || !/\d/.test(password)) {
    errors.password = "Use at least 8 characters, including a number.";
  }
  return errors;
}

function ArrowUpRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M11.3328 11.3328V4.66724H4.66718M11.3328 4.66724L4.66718 11.3328"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const INPUT_BASE =
  "h-10 w-full rounded-md border bg-surface px-3 text-sm text-ink placeholder:text-slate focus:outline-none focus:ring-2";
const INPUT_OK = "border-sand focus:border-primary focus:ring-primary/20";
const INPUT_ERROR = "border-danger focus:border-danger focus:ring-danger/20";

const TEXT_LINK =
  "text-sm font-medium text-primary underline underline-offset-2 transition hover:text-accent";

export function CreateAccountForm() {
  const id = useId();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(name, email, password);
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = saveProfile({
      name: name.trim(),
      email: email.trim(),
      photo: photo ?? undefined,
    });
    if (!saved) {
      setSubmitError(
        "We couldn’t save your profile in this browser. Try a smaller photo or remove it.",
      );
      return;
    }
    router.push("/profile");
  }

  const nameId = `${id}-name`;
  const emailId = `${id}-email`;
  const passwordId = `${id}-password`;
  const passwordHelpId = `${id}-password-help`;

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <ProfilePhotoField value={photo} onChange={setPhoto} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-xs font-semibold text-ink">
          Full name
        </label>
        <input
          id={nameId}
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your first and last name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${nameId}-error` : undefined}
          className={`${INPUT_BASE} ${errors.name ? INPUT_ERROR : INPUT_OK}`}
        />
        {errors.name && (
          <p id={`${nameId}-error`} className="text-xs text-danger">
            {errors.name}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={emailId} className="text-xs font-semibold text-ink">
          Email address
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? `${emailId}-error` : undefined}
          className={`${INPUT_BASE} ${errors.email ? INPUT_ERROR : INPUT_OK}`}
        />
        {errors.email && (
          <p id={`${emailId}-error`} className="text-xs text-danger">
            {errors.email}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={passwordId} className="text-xs font-semibold text-ink">
          Password
        </label>
        <input
          id={passwordId}
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={passwordHelpId}
          className={`${INPUT_BASE} ${errors.password ? INPUT_ERROR : INPUT_OK}`}
        />
        <p
          id={passwordHelpId}
          className={`text-xs ${errors.password ? "text-danger" : "text-slate"}`}
        >
          Use at least 8 characters, including a number.
        </p>
      </div>

      {submitError && (
        <p role="alert" className="text-sm text-danger">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-semibold text-surface transition hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        Create account
        <ArrowUpRightIcon />
      </button>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-slate">By creating an account, you agree to our</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate">
          <Link href="/legal/terms" className={TEXT_LINK}>
            Terms of service
          </Link>
          <span>and</span>
          <Link href="/legal/privacy" className={TEXT_LINK}>
            Privacy policy
          </Link>
          <span aria-hidden="true">.</span>
        </p>
      </div>
    </form>
  );
}
