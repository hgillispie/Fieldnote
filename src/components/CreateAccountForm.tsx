"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

interface AccountValues {
  name: string;
  email: string;
  password: string;
}

type AccountErrors = Partial<Record<keyof AccountValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INPUT_CLASSES =
  "h-10 w-full rounded-md border border-sand bg-surface px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate focus:border-primary aria-[invalid=true]:border-danger";

const LINK_CLASSES = "text-sm font-medium text-primary underline underline-offset-2";

function validate(values: AccountValues): AccountErrors {
  const errors: AccountErrors = {};
  if (!values.name.trim()) errors.name = "Enter your first and last name.";
  if (!values.email.trim()) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (values.password.length < 8 || !/\d/.test(values.password)) {
    errors.password = "Use at least 8 characters, including a number.";
  }
  return errors;
}

// No auth backend is connected yet, so this simulates a real round trip and
// resolves successfully rather than logging to the console.
async function createAccount(): Promise<{ ok: boolean }> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return { ok: true };
}

function ArrowUpRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M11.3328 11.3328V4.66724H4.66718M11.3328 4.66724L4.66718 11.3328"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type: string;
  autoComplete: string;
  placeholder: string;
  value: string;
  error?: string;
  helper?: string;
  onChange: (value: string) => void;
}

function Field({
  id,
  label,
  type,
  autoComplete,
  placeholder,
  value,
  error,
  helper,
  onChange,
}: FieldProps) {
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASSES}
        aria-invalid={!!error}
        aria-describedby={describedBy}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={`${id}-helper`} className="text-xs text-slate">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export function CreateAccountForm() {
  const baseId = useId();
  const [values, setValues] = useState<AccountValues>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<AccountErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");

  function update(key: keyof AccountValues) {
    return (value: string) => setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setStatus("submitting");
    const result = await createAccount();
    setStatus(result.ok ? "success" : "idle");
  }

  if (status === "success") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-medium text-ink">
          Welcome, {values.name.trim().split(" ")[0]}.
        </h2>
        <p className="text-sm leading-normal text-slate">
          Your account is ready for {values.email.trim()}. Start building your kit.
        </p>
        <Link href="/shop" className={`${LINK_CLASSES} self-start`}>
          Shop all gear
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <div className="flex flex-col gap-6">
        <Field
          id={`${baseId}-name`}
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Your first and last name"
          value={values.name}
          error={errors.name}
          onChange={update("name")}
        />
        <Field
          id={`${baseId}-email`}
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          error={errors.email}
          onChange={update("email")}
        />
        <Field
          id={`${baseId}-password`}
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={values.password}
          error={errors.password}
          helper="Use at least 8 characters, including a number."
          onChange={update("password")}
        />
      </div>

      <div className="flex flex-col gap-4">
        <button
          type="submit"
          disabled={status === "submitting"}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-semibold text-surface transition hover:opacity-90 disabled:opacity-60"
        >
          {status === "submitting" ? "Creating account..." : "Create account"}
          {status !== "submitting" && <ArrowUpRightIcon />}
        </button>

        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-slate">By creating an account, you agree to our</p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate">
            <Link href="/legal/terms" className={LINK_CLASSES}>
              Terms of service
            </Link>
            <span>and</span>
            <Link href="/legal/privacy" className={LINK_CLASSES}>
              Privacy policy
            </Link>
            <span>.</span>
          </p>
        </div>
      </div>
    </form>
  );
}
