import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { HomePage } from "@/features/games";
import { gamePreviewSearchShape } from "@/features/games/utils/previewGames";
import { lenientSearch } from "@/lib/searchSchema";

// Set by gated routes: opens the sign-in prompt and says where to return to after signing in.
const searchSchema = z.object({
  login: z.literal("required").optional(),
  redirect: z.string().optional(),
  ...gamePreviewSearchShape,
});

export const Route = createFileRoute("/")({
  validateSearch: lenientSearch(searchSchema),
  component: HomePage,
});
