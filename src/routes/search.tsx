import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SearchEnginePage } from "@/features/games";
import { GAME_ORDERING_VALUES } from "@/features/games/utils/gameOrdering";

const searchSchema = z.object({
  // Zod's `.catch()` fallback-value method, not a Promise; there is no actual await to hoist here.
  // oxlint-disable-next-line unicorn/prefer-top-level-await
  category: z.enum(["games", "companies", "users"]).optional().catch("games"), // NOSONAR
  q: z.string().optional(),
  release_date_after: z.string().optional(),
  release_date_before: z.string().optional(),
  publisher: z.string().optional(),
  developer: z.string().optional(),
  platforms: z.string().array().optional(),
  genres: z.string().array().optional(),
  game_engines: z.string().array().optional(),
  game_modes: z.string().array().optional(),
  game_status: z.string().array().optional(),
  game_type: z.string().array().optional(),
  player_perspectives: z.string().array().optional(),
  igdb_id: z.preprocess(val => (typeof val === "number" ? String(val) : val), z.string().regex(/^\d+$/).optional()),
  ordering: z.enum(GAME_ORDERING_VALUES).optional().or(z.literal("")),
  // Present only while the results are shown as a paginated table; dropped in infinite-scroll mode.
  // oxlint-disable-next-line unicorn/prefer-top-level-await -- Zod's `.catch()` fallback, not a Promise.
  page: z.number().int().positive().optional().catch(1), // NOSONAR
  // The game whose preview is open, so Back closes it and the address can be shared.
  // oxlint-disable-next-line unicorn/prefer-top-level-await -- Zod's `.catch()` fallback, not a Promise.
  preview: z
    .number()
    .int()
    .positive()
    .optional()
    .catch(() => void 0), // NOSONAR
});

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchEnginePage,
});
