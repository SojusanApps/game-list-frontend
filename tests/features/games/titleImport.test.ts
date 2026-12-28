import { describe, expect, it } from "vitest";

import { PlatformEnum, type StoreEntry } from "@/client";
import {
  STORE_IMPORT_CHUNK_SIZE,
  certainSuggestion,
  chunkStoreEntries,
  countPickedGames,
  entryKey,
  findDuplicateGroups,
  mergeStoreEntries,
  storeLinksForPicks,
  toMappingRef,
} from "@/features/games/utils/titleImport";

const entry = (platform: PlatformEnum, store_id: string, title = "Hades", wishlisted = false): StoreEntry => ({
  platform,
  store_id,
  title,
  wishlisted,
});

const hades = { id: 1, title: "Hades" };
const celeste = { id: 2, title: "Celeste" };

describe("mergeStoreEntries", () => {
  it("appends new entries after the current ones", () => {
    const merged = mergeStoreEntries([entry(PlatformEnum.STEAM, "1")], [entry(PlatformEnum.STEAM, "2", "Celeste")]);
    expect(merged.map(e => e.store_id)).toEqual(["1", "2"]);
  });

  it("skips entries with an already present platform and store id, including duplicates in the incoming list", () => {
    const merged = mergeStoreEntries(
      [entry(PlatformEnum.STEAM, "1")],
      [entry(PlatformEnum.STEAM, "1"), entry(PlatformEnum.GOG, "1"), entry(PlatformEnum.GOG, "1")],
    );
    expect(merged.map(e => entryKey(e))).toEqual(["steam:1", "gog:1"]);
  });

  it("keeps the same title from two stores as two entries, as they can be different games", () => {
    const merged = mergeStoreEntries(
      [entry(PlatformEnum.STEAM, "3970", "Prey")],
      [entry(PlatformEnum.GOG, "1158493447", "Prey")],
    );
    expect(merged).toHaveLength(2);
  });
});

describe("findDuplicateGroups", () => {
  it("groups entries with different titles that picked the same game", () => {
    const base = entry(PlatformEnum.STEAM, "1");
    const sequel = entry(PlatformEnum.STEAM, "2", "Hades II");
    const groups = findDuplicateGroups([
      { entry: base, game: hades },
      { entry: sequel, game: hades },
      { entry: entry(PlatformEnum.STEAM, "3", "Celeste"), game: celeste },
    ]);
    expect(groups).toEqual([{ game: hades, entries: [base, sequel] }]);
  });

  it("does not report a game owned in two stores under the same title", () => {
    const groups = findDuplicateGroups([
      { entry: entry(PlatformEnum.STEAM, "1", "Hades"), game: hades },
      { entry: entry(PlatformEnum.GOG, "9", " HADES "), game: hades },
    ]);
    expect(groups).toEqual([]);
  });
});

describe("countPickedGames", () => {
  it("counts a game picked for several entries once", () => {
    expect(countPickedGames([{ game: hades }, { game: celeste }, { game: hades }])).toBe(2);
  });
});

describe("certainSuggestion", () => {
  it("is the only game with the title", () => {
    expect(certainSuggestion({ suggestions: [hades] })).toEqual(hades);
  });

  it("is nothing when no game or several games have the title", () => {
    expect(certainSuggestion({ suggestions: [] })).toBeNull();
    expect(certainSuggestion({ suggestions: [hades, { id: 3, title: "Hades" }] })).toBeNull();
  });
});

describe("storeLinksForPicks", () => {
  it("sends every picked entry with its own game and wishlist flag, without its suggestions", () => {
    const steam = { ...entry(PlatformEnum.STEAM, "1", "Prey"), suggestions: [hades] };
    const gog = entry(PlatformEnum.GOG, "2", "Prey", true);

    expect(
      storeLinksForPicks([
        { entry: steam, game: { id: 540 } },
        { entry: gog, game: { id: 17_960 } },
      ]),
    ).toEqual([
      { platform: "steam", store_id: "1", title: "Prey", wishlisted: false, game: 540 },
      { platform: "gog", store_id: "2", title: "Prey", wishlisted: true, game: 17_960 },
    ]);
  });
});

describe("toMappingRef", () => {
  it("names the title the way the mapping endpoints expect", () => {
    expect(toMappingRef(entry(PlatformEnum.STEAM, "1", "Hades OST"))).toEqual({
      platform: "steam",
      store_id: "1",
      store_title: "Hades OST",
    });
  });
});

describe("chunkStoreEntries", () => {
  it("splits into chunks of the request size", () => {
    const entries = Array.from({ length: STORE_IMPORT_CHUNK_SIZE * 2 + 1 }, (_, i) => i);
    expect(chunkStoreEntries(entries).map(chunk => chunk.length)).toEqual([
      STORE_IMPORT_CHUNK_SIZE,
      STORE_IMPORT_CHUNK_SIZE,
      1,
    ]);
  });

  it("returns no chunks for no entries", () => {
    expect(chunkStoreEntries([])).toEqual([]);
  });
});
