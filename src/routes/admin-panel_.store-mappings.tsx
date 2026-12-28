import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PlatformEnum, ReportStatusEnum } from "@/client";
import { AdminStoreMappingsPage } from "@/features/admin";
import { MAPPING_MATCHES } from "@/features/admin/utils/storeMapping";
import { requireStaff } from "@/features/auth";
import { lenientSearch } from "@/lib/searchSchema";

// Filters and page are part of the URL, so Back restores the place in the queue. No status means pending.
const searchSchema = z.object({
  status: z.union([z.literal("all"), z.enum(ReportStatusEnum)]).optional(),
  platform: z.enum(PlatformEnum).optional(),
  match: z.enum(MAPPING_MATCHES).optional(),
  q: z.preprocess(value => (typeof value === "number" ? String(value) : value), z.string().optional()),
  user: z.number().int().positive().optional(),
  page: z.number().int().positive().optional(),
});

export const Route = createFileRoute("/admin-panel_/store-mappings")({
  validateSearch: lenientSearch(searchSchema),
  beforeLoad: requireStaff,
  component: AdminStoreMappingsPage,
});
