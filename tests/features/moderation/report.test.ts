import { describe, expect, it } from "vitest";

import { ReportStatusEnum, SourceEnum, TargetTypeEnum } from "@/client/types.gen";
import {
  buildReportFilters,
  canReport,
  REPORT_REASON_MIN_LENGTH,
  validateReportReason,
} from "@/features/moderation/utils/report";

describe("canReport", () => {
  it("returns true when the viewer does not own the target", () => {
    expect(canReport(7, 42)).toBe(true);
  });

  it("returns false when the viewer owns the target", () => {
    expect(canReport(42, 42)).toBe(false);
  });

  it("returns false when the viewer is logged out", () => {
    expect(canReport(42, null)).toBe(false);
  });
});

describe("validateReportReason", () => {
  it("returns null for a well-formed reason", () => {
    expect(validateReportReason("This review contains harassment.")).toBeNull();
  });

  it('returns "required" for an empty or whitespace-only reason', () => {
    expect(validateReportReason("")).toBe("required");
    expect(validateReportReason("      ")).toBe("required");
  });

  it('returns "tooShort" one character under the minimum, and null exactly at it', () => {
    const atLimit = "a".repeat(REPORT_REASON_MIN_LENGTH);
    const underLimit = atLimit.slice(0, -1);
    expect(validateReportReason(underLimit)).toBe("tooShort");
    expect(validateReportReason(atLimit)).toBeNull();
  });
});

describe("buildReportFilters", () => {
  it("defaults to pending status when no status is given", () => {
    expect(buildReportFilters({})).toEqual({ status: "pending", page: undefined });
  });

  it("respects an explicit status override", () => {
    expect(buildReportFilters({ status: ReportStatusEnum.ACCEPTED })).toEqual({
      status: "accepted",
      page: undefined,
    });
  });

  it('omits the status filter entirely when "all" is selected', () => {
    expect(buildReportFilters({ status: "all" })).toEqual({ page: undefined });
  });

  it("combines target_type, reported_user, status and page filters together", () => {
    expect(buildReportFilters({ status: "all", targetType: TargetTypeEnum.AVATAR, reportedUser: 9, page: 2 })).toEqual({
      target_type: "avatar",
      reported_user: "9",
      page: 2,
    });
  });
});
