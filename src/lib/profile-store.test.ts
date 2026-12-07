import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PROFILE_STORAGE_KEY,
  getProfileSnapshot,
  loadProfile,
  parseProfile,
  saveProfile,
  subscribeToProfile,
} from "./profile-store";

const PHOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

describe("parseProfile", () => {
  it("returns null for empty or malformed input", () => {
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile("")).toBeNull();
    expect(parseProfile("{not json")).toBeNull();
    expect(parseProfile("42")).toBeNull();
    expect(parseProfile("null")).toBeNull();
  });

  it("requires a string name and email", () => {
    expect(parseProfile(JSON.stringify({ name: "Ada" }))).toBeNull();
    expect(parseProfile(JSON.stringify({ name: 1, email: "a@b.co" }))).toBeNull();
    expect(parseProfile(JSON.stringify({ name: "  ", email: "a@b.co" }))).toBeNull();
  });

  it("keeps a valid image data URL and drops anything else", () => {
    const ok = parseProfile(JSON.stringify({ name: "Ada", email: "a@b.co", photo: PHOTO }));
    expect(ok?.photo).toBe(PHOTO);

    const bad = parseProfile(
      JSON.stringify({ name: "Ada", email: "a@b.co", photo: "https://evil.example/x.png" }),
    );
    expect(bad).toEqual({ name: "Ada", email: "a@b.co", photo: undefined });
  });
});

describe("saveProfile / loadProfile", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips a profile", () => {
    expect(saveProfile({ name: "Ada Lovelace", email: "ada@example.com", photo: PHOTO })).toBe(true);
    expect(loadProfile()).toEqual({ name: "Ada Lovelace", email: "ada@example.com", photo: PHOTO });
  });

  it("loads null when nothing is saved or storage holds junk", () => {
    expect(loadProfile()).toBeNull();
    window.localStorage.setItem(PROFILE_STORAGE_KEY, "oops");
    expect(loadProfile()).toBeNull();
  });

  it("notifies subscribers on save and stops after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToProfile(listener);
    saveProfile({ name: "Ada", email: "ada@example.com" });
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    saveProfile({ name: "Ada", email: "ada@example.com" });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("returns false and stays quiet when storage throws", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    const listener = vi.fn();
    const unsubscribe = subscribeToProfile(listener);
    expect(saveProfile({ name: "Ada", email: "ada@example.com" })).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(getProfileSnapshot()).toBeNull();
    unsubscribe();
    spy.mockRestore();
  });
});
