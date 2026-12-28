import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ReportStatusEnum, SourceEnum, TargetTypeEnum } from "@/client";
import { AdminReportsPage } from "@/features/admin";
import { requireStaff } from "@/features/auth";
import { lenientSearch } from "@/lib/searchSchema";

// Filters and page are part of the URL, so Back restores the place in the queue. No status means pending.
const searchSchema = z.object({
  status: z.union([z.literal("all"), z.enum(ReportStatusEnum)]).optional(),
  type: z.enum(TargetTypeEnum).optional(),
  source: z.enum(SourceEnum).optional(),
  user: z.number().int().positive().optional(),
  page: z.number().int().positive().optional(),
});

export const Route = createFileRoute("/admin-panel_/reports")({
  validateSearch: lenientSearch(searchSchema),
  beforeLoad: requireStaff,
  component: AdminReportsPage,
});
