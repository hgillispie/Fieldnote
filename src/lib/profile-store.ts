export interface Profile {
  name: string;
  email: string;
  photo?: string;
}

export const PROFILE_STORAGE_KEY = "fieldnote:profile";

const PHOTO_DATA_URL_PATTERN = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const listeners = new Set<() => void>();

export function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const { name, email, photo } = data as Record<string, unknown>;
    if (typeof name !== "string" || typeof email !== "string" || !name.trim()) return null;
    return {
      name,
      email,
      photo: typeof photo === "string" && PHOTO_DATA_URL_PATTERN.test(photo) ? photo : undefined,
    };
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function saveProfile(profile: Profile): boolean {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    return false;
  }
  emit();
  return true;
}

export function loadProfile(): Profile | null {
  return parseProfile(getProfileSnapshot());
}

export function subscribeToProfile(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PROFILE_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getProfileSnapshot(): string | null {
  try {
    return window.localStorage.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getProfileServerSnapshot(): string | null {
  return null;
}
