import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { getCollectionDetail } from "@/features/collections/api/collection";
import CollectionPage from "@/features/collections/pages/CollectionPage";
import { COLLECTION_GAMES_ORDERING_VALUES } from "@/features/collections/utils/collectionGamesOrdering";
import { gameFilterSearchShape } from "@/features/games/utils/gameFilterParams";
import { waitForSession } from "@/lib/keycloak";
import { collectionKeys } from "@/lib/queryKeys";
import { lenientSearch } from "@/lib/searchSchema";
import { idSchema, slugSchema } from "@/lib/validation";
import { rethrowAsNotFound } from "@/utils/routeUtils";

// Rankings only use `q` and `preview`; tier lists use none of these.
const searchSchema = z.object({
  ...gameFilterSearchShape,
  q: z.string().optional(),
  page: z.number().int().positive().optional(),
  ordering: z.enum(COLLECTION_GAMES_ORDERING_VALUES).optional(),
  // The game whose preview is open, so Back closes it and the address can be shared.
  preview: z.number().int().positive().optional(),
});

export const Route = createFileRoute("/collection/$id/$slug")({
  validateSearch: lenientSearch(searchSchema),
  beforeLoad: ({ params }) => {
    const parsedId = idSchema.safeParse(params.id);
    const parsedSlug = slugSchema.safeParse(params.slug);
    if (!parsedId.success || !parsedSlug.success) {
      throw notFound();
    }
  },
  loader: async ({ context: { queryClient }, params }) => {
    // On a direct visit the session check is still running; without its token private data answers 401/404.
    await waitForSession();
    try {
      await queryClient.query({
        staleTime: "static",
        queryKey: collectionKeys.detail(Number(params.id)),
        queryFn: () => getCollectionDetail(Number(params.id)),
      });
    } catch (error) {
      rethrowAsNotFound(error);
    }
  },
  component: CollectionPage,
});
