import { describe, expect, it } from "vitest";

import { isGameplayVideo, sortVideosByGameplay } from "@/features/games/utils/gameVideos";

const videos = (...names: string[]) => names.map((name, index) => ({ name, video_id: `id${index}` }));
const sortedNames = (...names: string[]) => sortVideosByGameplay(videos(...names)).map(video => video.name);

describe("sortVideosByGameplay", () => {
  it("puts plain gameplay before gameplay trailers and other trailers", () => {
    expect(sortedNames("Trailer", "Gameplay Trailer", "Gameplay video")).toEqual([
      "Gameplay video",
      "Gameplay Trailer",
      "Trailer",
    ]);
  });

  it("leaves videos that show little of the game for the end", () => {
    expect(sortedNames("Teaser Trailer", "Cinematic Trailer", "", "Launch Trailer")).toEqual([
      "Launch Trailer",
      "",
      "Teaser Trailer",
      "Cinematic Trailer",
    ]);
  });

  it("keeps the order of videos of the same kind and does not change the input", () => {
    const input = videos("Trailer", "Trailer", "Longplay");
    expect(sortVideosByGameplay(input).map(video => video.video_id)).toEqual(["id2", "id0", "id1"]);
    expect(input[0]?.video_id).toBe("id0");
  });
});

describe("isGameplayVideo", () => {
  it.each(["Gameplay Video", "gameplay trailer", "Longplay", "Let's Play"])("recognises %s", name => {
    expect(isGameplayVideo({ name, video_id: "x" })).toBe(true);
  });

  it.each(["Trailer", "", "Dev Diary"])("rejects %j", name => {
    expect(isGameplayVideo({ name, video_id: "x" })).toBe(false);
  });
});
