import type { StoreMapping } from "@/client";

/** How the title on the store compares with the mapped game; a value of the `match` URL parameter. */
export const MAPPING_MATCHES = ["same", "different", "not_a_game"] as const;
export type MappingMatch = (typeof MAPPING_MATCHES)[number];

export interface MappingMatchQuery {
  same_title?: boolean;
  not_a_game?: "true" | "false";
}

/** The API filters behind one choice of the "match" filter. */
export function buildMatchFilters(match?: MappingMatch): MappingMatchQuery {
  switch (match) {
    case "same": {
      return { same_title: true };
    }
    // Items marked as not a game have no title to compare, so they are not a "different title".
    case "different": {
      return { same_title: false, not_a_game: "false" };
    }
    case "not_a_game": {
      return { not_a_game: "true" };
    }
    default: {
      return {};
    }
  }
}

/** The selected mappings that are still in the list; reviewed ones and ones from another page are dropped. */
export function getVisibleSelection(selected: ReadonlySet<number>, mappings: readonly StoreMapping[]): number[] {
  return mappings.filter(mapping => selected.has(mapping.id)).map(mapping => mapping.id);
}
