import { eachDayOfInterval, format, isWeekend, parseISO } from "date-fns";
import type { CalendarEntry } from "@/lib/types";

/**
 * The core utility for attendance % calculations.
 *
 * Returns an array of "yyyy-MM-dd" strings that are actual school working days
 * between startDate and endDate (inclusive).
 *
 * Excludes:
 *  - Weekends (Saturday / Sunday)
 *  - Dates marked as "holiday" in school_calendar
 *  - Dates marked as "half_day" (counted as 0 working days — configurable)
 *
 * @param startDate  "yyyy-MM-dd"
 * @param endDate    "yyyy-MM-dd"
 * @param holidays   CalendarEntry[] from useSchoolCalendar (pass empty array if not loaded yet)
 */
export function getWorkingDaysInRange(
  startDate: string,
  endDate: string,
  holidays: CalendarEntry[],
): string[] {
  if (!startDate || !endDate || startDate > endDate) return [];

  const holidaySet = new Set(
    holidays
      .filter((e) => e.type === "holiday" || e.type === "half_day")
      .map((e) => e.date),
  );

  const start = parseISO(startDate);
  const end = parseISO(endDate);

  return eachDayOfInterval({ start, end })
    .filter((d) => !isWeekend(d))
    .map((d) => format(d, "yyyy-MM-dd"))
    .filter((d) => !holidaySet.has(d));
}
