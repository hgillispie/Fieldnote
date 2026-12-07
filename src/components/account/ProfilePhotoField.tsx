"use client";

import { useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const OUTPUT_SIZE = 256;

interface ProfilePhotoFieldProps {
  value: string | null;
  onChange: (photo: string | null) => void;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    image.src = url;
  });
}

async function toSquareJpeg(file: File): Promise<string> {
  const image = await loadImage(file);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (!side) throw new Error("empty image");
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "white";
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}

function UserIcon() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </svg>
  );
}

export function ProfilePhotoField({ value, onChange }: ProfilePhotoFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputId = `${id}-photo`;
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file (JPG, PNG, WebP or GIF).");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("That photo is over 5 MB. Choose a smaller one.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      onChange(await toSquareJpeg(file));
    } catch {
      setError("We couldn’t read that image. Try a different photo.");
    } finally {
      setBusy(false);
    }
  }

  function handleRemove() {
    setError(null);
    onChange(null);
    chooseRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-semibold text-ink">
        Profile photo <span className="font-normal text-slate">(optional)</span>
      </label>
      <div className="flex items-center gap-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-surface text-slate">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Your profile photo preview"
              width={OUTPUT_SIZE}
              height={OUTPUT_SIZE}
              className="size-full object-cover"
            />
          ) : (
            <UserIcon />
          )}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <div className="flex items-center gap-4">
            <button
              ref={chooseRef}
              type="button"
              disabled={busy}
              aria-describedby={error ? `${helpId} ${errorId}` : helpId}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-10 items-center justify-center rounded-md border border-primary px-4 text-sm font-semibold text-primary transition hover:bg-primary hover:text-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {busy ? "Processing…" : value ? "Change photo" : "Choose photo"}
            </button>
            {value && (
              <button
                type="button"
                onClick={handleRemove}
                className="text-sm font-medium text-primary underline underline-offset-2 transition hover:text-accent"
              >
                Remove
              </button>
            )}
          </div>
          <p id={helpId} className="text-xs text-slate">
            JPG, PNG, WebP or GIF, up to 5 MB.
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        id={inputId}
        name="photo"
        type="file"
        accept="image/*"
        onChange={handleChange}
        tabIndex={-1}
        className="sr-only"
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
