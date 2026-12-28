import { GameVideo } from "@/client";

// The catalogue has no type of its own for videos, only the free-text name from IGDB, so their kind is a guess from it.
const GAMEPLAY = /gameplay|longplay|walkthrough|playthrough|let'?s play/i;
const TRAILER = /trailer|demo|game intro/i;
/** Videos that usually show little or nothing of how the game plays. */
const LEAST_USEFUL =
  /teaser|cinematic|dev(eloper)? diary|making of|commercial|soundtrack|sounds of|concept art|accolades/i;

/** How well a kind of Video shows the game itself; lower is better. */
function rankVideo({ name }: GameVideo): number {
  if (GAMEPLAY.test(name)) return /trailer|teaser/i.test(name) ? 1 : 0;
  if (LEAST_USEFUL.test(name)) return 4;
  return TRAILER.test(name) ? 2 : 3;
}

/** Whether the name says that the Video shows gameplay. */
export function isGameplayVideo(video: GameVideo): boolean {
  return GAMEPLAY.test(video.name);
}

/** Gameplay first, then trailers, then the rest; videos of the same kind keep the order they came in. */
export function sortVideosByGameplay(videos: readonly GameVideo[]): GameVideo[] {
  return videos.toSorted((a, b) => rankVideo(a) - rankVideo(b));
}
