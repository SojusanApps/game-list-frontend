import { describe, expect, it } from "vitest";

import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";

describe("getIGDBImageURL", () => {
  it("asks for the light WebP version of the given size", () => {
    expect(getIGDBImageURL("co1r7f", IGDBImageSize.COVER_BIG_264_374)).toBe(
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co1r7f.webp",
    );
  });

  it("returns an empty URL for a game without an image", () => {
    expect(getIGDBImageURL("", IGDBImageSize.COVER_BIG_264_374)).toBe("");
  });
});
