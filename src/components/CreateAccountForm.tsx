"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

interface AccountValues {
  name: string;
  email: string;
  password: string;
  photo: File | null;
}

type AccountErrors = Partial<Record<keyof AccountValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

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

function validatePhoto(file: File): string | undefined {
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG, or WebP image.";
  if (file.size > PHOTO_MAX_BYTES) return "Choose an image that is 5 MB or smaller.";
  return undefined;
}

// No auth backend or file storage is connected yet, so this simulates a real
// round trip (including the photo upload) rather than logging to the console.
async function createAccount(body: FormData): Promise<{ ok: boolean }> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return { ok: Boolean(body.get("email")) };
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

function UserRoundIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4 20C4 16.6863 7.58172 14 12 14C16.4183 14 20 16.6863 20 20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface PhotoFieldProps {
  id: string;
  previewUrl: string | null;
  error?: string;
  onSelect: (file: File) => void;
  onRemove: () => void;
}

function PhotoField({ id, previewUrl, error, onSelect, onRemove }: PhotoFieldProps) {
  const labelId = `${id}-label`;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-xs font-semibold text-ink">
        Profile photo <span className="font-normal text-slate">(optional)</span>
      </span>
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-surface-alt text-slate">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="" className="size-full object-cover" />
          ) : (
            <UserRoundIcon />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-4">
            <label
              htmlFor={id}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-sand bg-surface px-4 text-sm font-medium text-ink transition hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30"
            >
              {previewUrl ? "Change photo" : "Choose photo"}
              <input
                id={id}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-labelledby={labelId}
                aria-invalid={!!error}
                aria-describedby={error ? errorId : helperId}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onSelect(file);
                }}
              />
            </label>
            {previewUrl && (
              <button
                type="button"
                onClick={onRemove}
                className="text-sm font-medium text-primary underline underline-offset-2"
              >
                Remove
              </button>
            )}
          </div>
          <p id={helperId} className="text-xs text-slate">
            JPG, PNG, or WebP. Max 5 MB.
          </p>
        </div>
      </div>
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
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
  const [values, setValues] = useState<AccountValues>({
    name: "",
    email: "",
    password: "",
    photo: null,
  });
  const [errors, setErrors] = useState<AccountErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const photoUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    };
  }, []);

  function update(key: "name" | "email" | "password") {
    return (value: string) => setValues((v) => ({ ...v, [key]: value }));
  }

  function replacePhoto(file: File | null) {
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    photoUrlRef.current = url;
    setPhotoUrl(url);
    setValues((v) => ({ ...v, photo: file }));
  }

  function handlePhotoSelect(file: File) {
    const photoError = validatePhoto(file);
    setErrors((e) => ({ ...e, photo: photoError }));
    if (!photoError) replacePhoto(file);
  }

  function handlePhotoRemove() {
    setErrors((e) => ({ ...e, photo: undefined }));
    replacePhoto(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors((e) => ({ ...validationErrors, photo: e.photo }));
    if (Object.keys(validationErrors).length > 0) return;

    const body = new FormData();
    body.set("name", values.name.trim());
    body.set("email", values.email.trim());
    body.set("password", values.password);
    if (values.photo) body.set("photo", values.photo);

    setStatus("submitting");
    const result = await createAccount(body);
    setStatus(result.ok ? "success" : "idle");
  }

  if (status === "success") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt="Your profile photo"
              className="size-16 shrink-0 rounded-full border border-sand object-cover"
            />
          )}
          <h2 className="font-display text-2xl font-medium text-ink">
            Welcome, {values.name.trim().split(" ")[0]}.
          </h2>
        </div>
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
        <PhotoField
          id={`${baseId}-photo`}
          previewUrl={photoUrl}
          error={errors.photo}
          onSelect={handlePhotoSelect}
          onRemove={handlePhotoRemove}
        />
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
