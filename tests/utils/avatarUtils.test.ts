import { describe, expect, it } from "vitest";

import { getAvatarColor, getInitials, withBlankFallback } from "@/utils/avatarUtils";

describe("getInitials", () => {
  it.each([
    ["john_doe", "JD"],
    ["sojusan", "SO"],
    ["Żaneta Ćma", "ŻĆ"],
    ["x", "X"],
    ["one.two.three", "OT"],
    ["__", "?"],
    [undefined, "?"],
  ])("turns %s into %s", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});

describe("getAvatarColor", () => {
  it("gives the same name the same colour and different names different ones", () => {
    expect(getAvatarColor("sojusan")).toBe(getAvatarColor("sojusan"));
    expect(getAvatarColor("sojusan")).not.toBe(getAvatarColor("debugfriend"));
  });
});

describe("withBlankFallback", () => {
  it("asks Gravatar for a blank image and keeps the other parameters", () => {
    const url = new URL(withBlankFallback("https://www.gravatar.com/avatar/abc?s=200&d=mp") ?? "");
    expect(url.searchParams.get("d")).toBe("blank");
    expect(url.searchParams.get("s")).toBe("200");
  });

  it("leaves other addresses alone and treats an empty one as missing", () => {
    expect(withBlankFallback("https://example.test/me.png")).toBe("https://example.test/me.png");
    expect(withBlankFallback("")).toBeUndefined();
    expect(withBlankFallback(null)).toBeUndefined();
  });
});
