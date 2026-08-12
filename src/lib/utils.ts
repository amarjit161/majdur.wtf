export function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "0:00";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function parseISODuration(iso: string | undefined): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}

/** Old Bollywood playlists often title videos "Song Name - Singer Name", but
 * just as often dump a pile of tags after the song name instead, e.g.
 * "Song Name | Movie | Actor 1 | Actor 2 | Romantic Song". Only trust a split
 * as a real artist credit when it yields exactly one clean remainder with no
 * further separators — otherwise fall back to the channel name, which for
 * auto-generated "<Artist> - Topic" channels is stripped down to the artist
 * name itself. */
export function splitTitleArtist(
  rawTitle: string,
  channelTitle: string
): { title: string; artist: string } {
  const cleaned = rawTitle.replace(/\s+/g, " ").trim();
  const cleanChannel = channelTitle.replace(/\s*-\s*Topic$/i, "").trim() || "Unknown";
  const separators = [" - ", " – ", " — ", " | "];

  for (const sep of separators) {
    if (!cleaned.includes(sep)) continue;
    const [first, ...rest] = cleaned.split(sep);
    const title = first.trim();
    const remainder = rest.join(sep).trim();
    if (!title || !remainder) continue;

    const hasFurtherSeparators = separators.some((s) => remainder.includes(s));
    return { title, artist: hasFurtherSeparators ? cleanChannel : remainder };
  }

  return { title: cleaned, artist: cleanChannel };
}

export function getOrCreateAnonId(): string {
  if (typeof window === "undefined") return "server";
  const key = "majdur_anon_id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `anon-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
