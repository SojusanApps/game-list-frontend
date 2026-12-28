/** Thumbnail for a YouTube video (480×360, always available; letterbox bars are cropped by the caller). */
export function getYouTubeThumbnailURL(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

/** Privacy-friendly embed URL that starts playing as soon as the player loads. */
export function getYouTubeEmbedURL(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
}

/** YouTube's own search for gameplay of a title, for games without a gameplay video in the catalogue. */
export function getYouTubeGameplaySearchURL(title: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} gameplay`)}`;
}
