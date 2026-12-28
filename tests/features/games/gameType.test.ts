import { beforeAll, describe, expect, it } from "vitest";

import { getGameTypeBadge, translateGameType } from "@/features/games/utils/gameType";
import i18n from "@/lib/i18n";

beforeAll(async () => {
  await i18n.changeLanguage("en");
});

describe("translateGameType", () => {
  it("returns an unknown type as the API sent it", () => {
    expect(translateGameType("Hologram")).toBe("Hologram");
  });

  it("follows the interface language", async () => {
    const english = translateGameType("Main Game");
    await i18n.changeLanguage("pl");
    const polish = translateGameType("Main Game");
    await i18n.changeLanguage("en");
    expect(polish).not.toBe(english);
  });
});

describe("getGameTypeBadge", () => {
  it("has nothing to say about main games and missing types", () => {
    expect(getGameTypeBadge("Main Game")).toBeNull();
    expect(getGameTypeBadge(null)).toBeNull();
    expect(getGameTypeBadge("")).toBeNull();
  });

  it("labels every other type", () => {
    expect(getGameTypeBadge("DLC")).toBe(translateGameType("DLC"));
  });
});
