import { createAnonClient, isSupabaseConfigured } from "@/lib/supabase";

/** A playlist someone shared from Carito Music (carito_shared_playlists): what its card shows. Its songs stay between the two apps. */
export interface SharedPlaylist {
  name: string;
  from: string | null;
}

/** The random code of the link, the only thing it carries. */
export function isShareCode(code: string): boolean {
  return /^[A-Za-z0-9_-]{12}$/.test(code);
}

export function toSharedPlaylist(playlist: unknown): SharedPlaylist | null {
  if (typeof playlist !== "object" || playlist === null) return null;
  const { name, from } = playlist as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim()) return null;
  return { name: name.trim().slice(0, 80), from: typeof from === "string" && from.trim() ? from.trim().slice(0, 40) : null };
}

export async function getSharedPlaylist(code: string): Promise<SharedPlaylist | null> {
  if (!isShareCode(code) || !isSupabaseConfigured()) return null;
  const { data, error } = await createAnonClient().rpc("carito_shared_playlist", { p_code: code });
  return error ? null : toSharedPlaylist(data);
}

/** The picture made of its covers, a JPEG the app drew. */
export async function getSharedCover(code: string): Promise<Buffer | null> {
  if (!isShareCode(code) || !isSupabaseConfigured()) return null;
  const { data, error } = await createAnonClient().rpc("carito_shared_cover", { p_code: code });
  return error || typeof data !== "string" ? null : Buffer.from(data, "base64");
}

/** Where the button of the page leads on each device: straight into Carito, or null where there is no Carito. */
export function openInCarito(code: string, userAgent: string): string | null {
  if (/Android/i.test(userAgent)) {
    const fallback = encodeURIComponent("https://www.khoopper.com/carito");
    return `intent://www.khoopper.com/carito/p/${code}#Intent;scheme=https;package=com.audiocore.hifi;S.browser_fallback_url=${fallback};end`;
  }
  return /Windows/i.test(userAgent) ? `carito://p/${code}` : null;
}
