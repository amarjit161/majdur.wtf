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

/** Old Bollywood playlists often title videos "Song Name - Singer Name".
 * Split on common separators to guess a nicer artist credit, falling back
 * to the channel name when no pattern is found. */
export function splitTitleArtist(
  rawTitle: string,
  channelTitle: string
): { title: string; artist: string } {
  const cleaned = rawTitle.replace(/\s+/g, " ").trim();
  const separators = [" - ", " – ", " — ", " | "];
  for (const sep of separators) {
    if (cleaned.includes(sep)) {
      const [first, ...rest] = cleaned.split(sep);
      const remainder = rest.join(sep).trim();
      if (first.trim() && remainder) {
        return { title: first.trim(), artist: remainder };
      }
    }
  }
  return { title: cleaned, artist: channelTitle };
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
