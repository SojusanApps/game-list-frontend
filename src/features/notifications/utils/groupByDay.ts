import dayjs from "dayjs";

export interface DayGroup<T> {
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  items: T[];
}

/** Splits items (already sorted by time) into consecutive groups sharing a local calendar day. */
export function groupByDay<T extends { timestamp?: string }>(items: readonly T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const day = dayjs(item.timestamp).format("YYYY-MM-DD");
    const last = groups.at(-1);
    if (last?.day === day) {
      last.items.push(item);
    } else {
      groups.push({ day, items: [item] });
    }
  }
  return groups;
}
