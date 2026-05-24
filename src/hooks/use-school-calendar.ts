/**
 * School Calendar — reusable data layer.
 *
 * This module is the SINGLE SOURCE OF TRUTH for school calendar data.
 * All other features (attendance %, exams, academics) import from here.
 * They never query the `school_calendar` collection directly.
 *
 * ⚠️  `school_calendar` is NEVER demo-prefixed.
 *      Like `staff_roles`, holidays are real school config, not test data.
 *
 * Firestore document ID = the date in "yyyy-MM-dd" format.
 * All dates passed to and returned from these hooks use "yyyy-MM-dd" internally.
 * Display formatting (dd/MM/yyyy) is handled by formatIndianDate() at the UI layer.
 */
import { useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/auth-context";
import type { CalendarEntry, CalendarDayType } from "@/lib/types";
import {
  eachDayOfInterval,
  format,
  isWeekend,
  parseISO,
  startOfMonth,
} from "date-fns";

// ── Collection name ────────────────────────────────────────────────────────────
// Always real — never demo-prefixed.
const CALENDAR_COLLECTION = "school_calendar";

// ── Query keys ─────────────────────────────────────────────────────────────────
export function calendarMonthKey(month: string) {
  return ["school_calendar", month] as const;
}

// ── useSchoolCalendar ──────────────────────────────────────────────────────────
/**
 * Realtime subscription to all calendar entries for a given month.
 * month format: "yyyy-MM"  e.g. "2026-05"
 */
export function useSchoolCalendar(month: string) {
  const queryClient = useQueryClient();
  const key = calendarMonthKey(month);

  useEffect(() => {
    if (typeof window === "undefined" || !month) return;
    const db = getDb();
    const monthStart = `${month}-01`;
    // Last day of month: next month minus one day
    const [y, m] = month.split("-").map(Number);
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const monthEnd = new Date(nextMonth);
    monthEnd.setDate(monthEnd.getDate() - 1);
    const monthEndStr = format(monthEnd, "yyyy-MM-dd");

    const q = query(
      collection(db, CALENDAR_COLLECTION),
      where("date", ">=", monthStart),
      where("date", "<=", monthEndStr),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const entries = snap.docs.map((d) => ({ ...d.data() } as CalendarEntry));
        queryClient.setQueryData(key, entries);
      },
      (err) => console.error("[school_calendar] snapshot error:", err),
    );
    return () => unsub();
  }, [month, queryClient]);

  return useQuery<CalendarEntry[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const monthStart = `${month}-01`;
      const [y, m] = month.split("-").map(Number);
      const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
      const monthEnd = new Date(nextMonth);
      monthEnd.setDate(monthEnd.getDate() - 1);
      const monthEndStr = format(monthEnd, "yyyy-MM-dd");
      const snap = await getDocs(
        query(
          collection(db, CALENDAR_COLLECTION),
          where("date", ">=", monthStart),
          where("date", "<=", monthEndStr),
        ),
      );
      return snap.docs.map((d) => ({ ...d.data() } as CalendarEntry));
    },
    enabled: !!month,
    staleTime: 5 * 60 * 1000, // calendar changes rarely — 5 min cache
  });
}

// ── useUpcomingHolidays ────────────────────────────────────────────────────────
/**
 * Returns the next N upcoming holidays from today.
 * Used by the student portal dashboard to show "No school on X — Diwali".
 */
export function useUpcomingHolidays(limit = 3) {
  const today = format(new Date(), "yyyy-MM");
  const { data: thisMonth = [] } = useSchoolCalendar(today);
  // Also fetch next month so we don't miss holidays at month boundaries
  const [y, m] = today.split("-").map(Number);
  const nextMonthStr = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const { data: nextMonth = [] } = useSchoolCalendar(nextMonthStr);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  return [...thisMonth, ...nextMonth]
    .filter((e) => e.type === "holiday" && e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
}

// ── useWorkingDaysInRange ──────────────────────────────────────────────────────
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
 * Future features (academics, exams) can use this to calculate term working days
 * without knowing anything about the attendance system.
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

// ── useSetCalendarDay ─────────────────────────────────────────────────────────
/**
 * Admin mutation: mark or update a date on the school calendar.
 * date must be "yyyy-MM-dd" format.
 */
export function useSetCalendarDay() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      date,
      type,
      label,
    }: {
      date: string;
      type: CalendarDayType;
      label: string;
    }) => {
      const db = getDb();
      await setDoc(doc(db, CALENDAR_COLLECTION, date), {
        date,
        type,
        label,
        createdBy: user?.email ?? "admin",
        createdAt: serverTimestamp(),
      });
    },
    onSuccess: (_, { date }) => {
      // Invalidate the month that was affected
      const month = date.slice(0, 7);
      queryClient.invalidateQueries({ queryKey: calendarMonthKey(month) });
    },
  });
}

// ── useDeleteCalendarDay ───────────────────────────────────────────────────────
/**
 * Admin mutation: remove a calendar entry (resets day to normal working day).
 * date must be "yyyy-MM-dd" format.
 */
export function useDeleteCalendarDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (date: string) => {
      const db = getDb();
      await deleteDoc(doc(db, CALENDAR_COLLECTION, date));
    },
    onSuccess: (_, date) => {
      const month = date.slice(0, 7);
      queryClient.invalidateQueries({ queryKey: calendarMonthKey(month) });
    },
  });
}
