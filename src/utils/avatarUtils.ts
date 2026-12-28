/** Up to two letters for a user without a picture: "john_doe" → "JD", "sojusan" → "SO". */
export function getInitials(name: string | null | undefined): string {
  const words = (name ?? "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) {
    return "?";
  }
  const letters = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

/** A colour that stays the same for the same name and is always dark enough for white text. */
export function getAvatarColor(name: string | null | undefined): string {
  let hash = 0;
  for (const char of name ?? "") {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 360;
  }
  return `hsl(${hash} 45% 32%)`;
}

/** Asks Gravatar for a transparent image, not its generic silhouette, when the user has no picture. */
export function withBlankFallback(url: string | null | undefined): string | undefined {
  if (!url?.includes("gravatar.com/avatar/")) {
    return url || undefined;
  }
  const parsed = new URL(url);
  parsed.searchParams.set("d", "blank");
  return parsed.toString();
}
