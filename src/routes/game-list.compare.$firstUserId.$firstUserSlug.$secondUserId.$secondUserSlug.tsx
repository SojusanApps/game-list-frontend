import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { GameListComparePage } from "@/features/games";
import { getGameListCompare } from "@/features/games/api/game";
import { gamePreviewSearchShape } from "@/features/games/utils/previewGames";
import { getUserDetails } from "@/features/users/api/user";
import { waitForSession } from "@/lib/keycloak";
import { gameListKeys, userKeys } from "@/lib/queryKeys";
import { lenientSearch } from "@/lib/searchSchema";
import { slugSchema, idSchema } from "@/lib/validation";
import { rethrowAsNotFound } from "@/utils/routeUtils";

export const Route = createFileRoute("/game-list/compare/$firstUserId/$firstUserSlug/$secondUserId/$secondUserSlug")({
  validateSearch: lenientSearch(z.object(gamePreviewSearchShape)),
  beforeLoad: ({ params }) => {
    const parsedFirstUserId = idSchema.safeParse(params.firstUserId);
    const parsedFirstUserSlug = slugSchema.safeParse(params.firstUserSlug);
    const parsedSecondUserId = idSchema.safeParse(params.secondUserId);
    const parsedSecondUserSlug = slugSchema.safeParse(params.secondUserSlug);
    if (
      !parsedFirstUserId.success ||
      !parsedFirstUserSlug.success ||
      !parsedSecondUserId.success ||
      !parsedSecondUserSlug.success
    ) {
      throw notFound();
    }
  },
  loader: async ({ context: { queryClient }, params }) => {
    const firstUserId = Number(params.firstUserId);
    const secondUserId = Number(params.secondUserId);
    // On a direct visit the session check is still running; without its token private data answers 401/404.
    await waitForSession();
    try {
      await Promise.all([
        queryClient.query({
          staleTime: "static",
          queryKey: userKeys.detail(firstUserId),
          queryFn: () => getUserDetails(firstUserId),
        }),
        queryClient.query({
          staleTime: "static",
          queryKey: userKeys.detail(secondUserId),
          queryFn: () => getUserDetails(secondUserId),
        }),
        queryClient.query({
          staleTime: "static",
          queryKey: gameListKeys.compare(firstUserId, secondUserId),
          queryFn: () => getGameListCompare(firstUserId, secondUserId),
        }),
      ]);
    } catch (error) {
      rethrowAsNotFound(error);
    }
  },
  component: GameListComparePage,
});
