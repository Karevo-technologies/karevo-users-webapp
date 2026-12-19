import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";

/**
 * Preset avatars. The API stores only the id ("av-01" … "av-24", checked by
 * karevo-be's UpdateMeDto); the artwork is drawn here, on the device, so no
 * request leaves the app. Art: Notionists by Zoish, CC0 1.0.
 *
 * Never reorder or reseed an existing entry: people have already picked it.
 * @dicebear packages are pinned to an exact version for the same reason.
 */
const PRESETS: { id: string; seed: string; bg: string }[] = [
  { id: "av-01", seed: "Amara", bg: "ece6fe" },
  { id: "av-02", seed: "Tunde", bg: "dff4ea" },
  { id: "av-03", seed: "Zainab", bg: "fdebd9" },
  { id: "av-04", seed: "Kofi", bg: "dbeafe" },
  { id: "av-05", seed: "Ngozi", bg: "fde2e7" },
  { id: "av-06", seed: "Emeka", bg: "fef3c7" },
  { id: "av-07", seed: "Ayo", bg: "ece6fe" },
  { id: "av-08", seed: "Halima", bg: "dff4ea" },
  { id: "av-09", seed: "Chidi", bg: "fdebd9" },
  { id: "av-10", seed: "Folake", bg: "dbeafe" },
  { id: "av-11", seed: "Musa", bg: "fde2e7" },
  { id: "av-12", seed: "Ife", bg: "fef3c7" },
  { id: "av-13", seed: "Bayo", bg: "ece6fe" },
  { id: "av-14", seed: "Adaeze", bg: "dff4ea" },
  { id: "av-15", seed: "Yusuf", bg: "fdebd9" },
  { id: "av-16", seed: "Kemi", bg: "dbeafe" },
  { id: "av-17", seed: "Obinna", bg: "fde2e7" },
  { id: "av-18", seed: "Aisha", bg: "fef3c7" },
  { id: "av-19", seed: "Dayo", bg: "ece6fe" },
  { id: "av-20", seed: "Nkem", bg: "dff4ea" },
  { id: "av-21", seed: "Sani", bg: "fdebd9" },
  { id: "av-22", seed: "Bisi", bg: "dbeafe" },
  { id: "av-23", seed: "Ike", bg: "fde2e7" },
  { id: "av-24", seed: "Lola", bg: "fef3c7" },
];

export const AVATAR_IDS = PRESETS.map((p) => p.id);

const cache = new Map<string, string>();

/** Data URI for a preset avatar, or null if the id isn't one we ship. */
export function avatarSrc(id: string | null | undefined): string | null {
  if (!id) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) return null;
  const uri = createAvatar(notionists, { seed: preset.seed, backgroundColor: [preset.bg] }).toDataUri();
  cache.set(id, uri);
  return uri;
}

/** "Ada Lovelace" → "AL"; falls back to "K". */
export function initialsOf(name: string | null | undefined): string {
  return (
    (name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "K"
  );
}
