import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { CompanyDetailPage } from "@/features/games";
import { getCompanyDetail } from "@/features/games/api/game";
import { gamePreviewSearchShape } from "@/features/games/utils/previewGames";
import { gameKeys } from "@/lib/queryKeys";
import { lenientSearch } from "@/lib/searchSchema";
import { slugSchema, idSchema } from "@/lib/validation";
import { rethrowAsNotFound } from "@/utils/routeUtils";

export const Route = createFileRoute("/company/$id/$slug")({
  validateSearch: lenientSearch(z.object(gamePreviewSearchShape)),
  beforeLoad: ({ params }) => {
    const parsedSlug = slugSchema.safeParse(params.slug);
    const parsedId = idSchema.safeParse(params.id);
    if (!parsedSlug.success || !parsedId.success) {
      throw notFound();
    }
  },
  loader: async ({ context: { queryClient }, params }) => {
    try {
      await queryClient.query({
        staleTime: "static",
        queryKey: gameKeys.companyDetail(Number(params.id)),
        queryFn: () => getCompanyDetail(Number(params.id)),
      });
    } catch (error) {
      rethrowAsNotFound(error);
    }
  },
  component: CompanyDetailPage,
});
