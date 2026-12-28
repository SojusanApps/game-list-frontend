import dayjs from "dayjs";

import i18n from "@/lib/i18n";

/**
 * Formats a Date object using simple format tokens.
 * Supports: YYYY, MM, DD
 */
export function formatDate(date?: Date | null, format = "YYYY-MM-DD"): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;

  const year = date.getFullYear().toString();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  let result = format;
  result = result.replace("YYYY", year);
  result = result.replace("MM", month);
  result = result.replace("DD", day);

  return result;
}

/**
 * Locale for formatting: the browser's own when it matches the interface language (so an `en-GB` browser keeps
 * day-first dates), otherwise the interface language.
 */
export function displayLocale(): string {
  const language = i18n.language || "en";
  const base = language.split("-")[0];
  return globalThis.navigator?.languages?.find(locale => locale.split("-")[0] === base) ?? language;
}

type DateInput = Date | string | number | null | undefined;
/**
 * App-wide display format for dates without time, in the interface language.
 */
export function formatDisplayDate(dateInput?: DateInput): string | null {
  if (!dateInput) return null;
  const d = dayjs(dateInput);
  return d.isValid() ? d.toDate().toLocaleDateString(displayLocale()) : null;
}

/**
 * App-wide display format for dates with time, in the interface language.
 */
export function formatDisplayDateTime(dateInput?: DateInput): string | null {
  if (!dateInput) return null;
  const d = dayjs(dateInput);
  return d.isValid()
    ? d.toDate().toLocaleString(displayLocale(), {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
}

/** Hours and minutes only, for places that already show the day. */
export function formatDisplayTime(dateInput?: DateInput): string | null {
  if (!dateInput) return null;
  const d = dayjs(dateInput);
  return d.isValid() ? d.toDate().toLocaleTimeString(displayLocale(), { hour: "2-digit", minute: "2-digit" }) : null;
}

/**
 * Returns a relative time string (e.g., "5 minutes ago", "just now").
 */
export function timeAgo(dateInput?: Date | string | number | null): string | null {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return i18n.t("timeAgo.justNow");

  const intervals: Array<[number, (n: number) => string]> = [
    [31_536_000, n => i18n.t("timeAgo.year", { count: n })],
    [2_592_000, n => i18n.t("timeAgo.month", { count: n })],
    [86_400, n => i18n.t("timeAgo.day", { count: n })],
    [3600, n => i18n.t("timeAgo.hour", { count: n })],
    [60, n => i18n.t("timeAgo.minute", { count: n })],
  ];

  for (const [threshold, format] of intervals) {
    const count = Math.floor(seconds / threshold);
    if (count >= 1) return format(count);
  }

  return i18n.t("timeAgo.justNow");
}
