/**
 * Attendance utilities — pure functions, no hooks, no Firestore.
 *
 * These are designed to be reusable across:
 *  - Student portal attendance page (F8 shareable card)
 *  - Future: PDF generation, AI insights (F11), Bulk WhatsApp (F14)
 *
 * All date inputs/outputs use "yyyy-MM-dd" internally.
 * UI layer handles display formatting via formatIndianDate().
 */
import { eachDayOfInterval, format, isWeekend, parseISO } from "date-fns";
import { getWorkingDaysInRange } from "@/hooks/use-school-calendar";
import type { CalendarEntry } from "@/lib/types";

export interface AttendanceCardData {
  studentName: string;
  studentClass: string;
  rollNumber?: string;
  /** Display label like "May 2026" */
  monthLabel: string;
  /** "yyyy-MM" */
  month: string;
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  holidayDays: number;
  percentage: number;
}

/**
 * Build the data needed to render an AttendanceCard.
 *
 * @param studentName    Display name of the student
 * @param studentClass   Class standard e.g. "8", "9", "10"
 * @param rollNumber     Optional roll number
 * @param month          "yyyy-MM" — the month to summarise
 * @param records        Attendance records for this student in this month
 * @param calendarEntries Calendar entries for this month (from useSchoolCalendar)
 */
export function buildAttendanceCardData(
  studentName: string,
  studentClass: string,
  rollNumber: string | undefined,
  month: string,
  records: Array<{ date: string; status?: string }>,
  calendarEntries: CalendarEntry[],
): AttendanceCardData {
  const [y, m] = month.split("-").map(Number);

  // Last day of the month (day 0 of next month = last day of current)
  const lastDayOfMonth = new Date(y, m, 0).getDate();
  const monthEndFull = `${month}-${String(lastDayOfMonth).padStart(2, "0")}`;
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const rangeEnd = monthEndFull < todayStr ? monthEndFull : todayStr;
  const rangeStart = `${month}-01`;

  // All working days in the range (excludes weekends + holidays)
  const workingDays = getWorkingDaysInRange(rangeStart, rangeEnd, calendarEntries);

  // Holiday count: weekdays in range that are in the holiday set
  const holidaySet = new Set(
    calendarEntries
      .filter((e) => e.type === "holiday" || e.type === "half_day")
      .map((e) => e.date),
  );
  const startParsed = parseISO(rangeStart);
  const endParsed = parseISO(rangeEnd >= rangeStart ? rangeEnd : rangeStart);
  const allWeekdaysInRange = eachDayOfInterval({ start: startParsed, end: endParsed })
    .filter((d) => !isWeekend(d))
    .map((d) => format(d, "yyyy-MM-dd"));
  const holidayDays = allWeekdaysInRange.filter((d) => holidaySet.has(d)).length;

  // Present days — only count days within the actual working days set
  const presentSet = new Set(
    records
      .filter((r) => !r.status || r.status === "Present")
      .map((r) => r.date),
  );
  const totalWorkingDays = workingDays.length;
  const presentDays = workingDays.filter((d) => presentSet.has(d)).length;
  const absentDays = totalWorkingDays - presentDays;
  const percentage =
    totalWorkingDays > 0 ? Math.round((presentDays / totalWorkingDays) * 100) : 0;

  // Human-readable month label e.g. "May 2026"
  const monthLabel = format(new Date(y, m - 1, 1), "MMMM yyyy");

  return {
    studentName,
    studentClass,
    rollNumber,
    monthLabel,
    month,
    totalWorkingDays,
    presentDays,
    absentDays,
    holidayDays,
    percentage,
  };
}

/**
 * Build the WhatsApp share text for an attendance card.
 * Returns a plain string ready to be URL-encoded in a wa.me link.
 */
export function buildWhatsAppText(data: AttendanceCardData): string {
  const badge =
    data.percentage >= 85
      ? "🟢 Excellent"
      : data.percentage >= 75
        ? "🟡 Needs Attention"
        : "🔴 Critical — Action Needed";

  const lines = [
    `Dear Parent / Guardian,`,
    ``,
    `Please find below the attendance summary for your child:`,
    ``,
    `👤 *Name:* ${data.studentName}`,
    `🏫 *Class:* ${data.studentClass}${data.rollNumber ? `  |  *Roll No:* ${data.rollNumber}` : ""}`,
    `📅 *Month:* ${data.monthLabel}`,
    ``,
    `✅ *Present:* ${data.presentDays} day${data.presentDays !== 1 ? "s" : ""}`,
    `❌ *Absent:* ${data.absentDays} day${data.absentDays !== 1 ? "s" : ""}`,
    `🎌 *Holidays:* ${data.holidayDays} day${data.holidayDays !== 1 ? "s" : ""}`,
    `📆 *Working Days:* ${data.totalWorkingDays} day${data.totalWorkingDays !== 1 ? "s" : ""}`,
    `📈 *Attendance:* ${data.percentage}% ${badge}`,
    ``,
    `Regards,`,
    `GHS Kotabagi High School`,
  ];
  return lines.join("\n");
}
