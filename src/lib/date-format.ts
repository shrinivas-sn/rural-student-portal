/**
 * Centralised date formatting for GHS Kotabagi Student Portal.
 * All user-facing dates use Indian format: dd/MM/yyyy.
 *
 * IMPORTANT: Do NOT use these functions for internal Firestore date keys.
 * Keys must stay as "yyyy-MM-dd" or "yyyy-MM" to keep queries working correctly.
 * These helpers are ONLY for displaying dates to the user on screen or in PDFs.
 */
import { format, parseISO, isValid } from "date-fns";

/**
 * Convert an ISO date string (yyyy-MM-dd) → Indian display format (dd/MM/yyyy).
 * Example: "2010-05-22" → "22/05/2010"
 * Returns the fallback string if the input is missing or invalid.
 */
export function formatIndianDate(
  dateStr: string | null | undefined,
  fallback = "Not provided",
): string {
  if (!dateStr) return fallback;
  try {
    const date = parseISO(dateStr);
    if (!isValid(date)) return fallback;
    return format(date, "dd/MM/yyyy");
  } catch {
    return fallback;
  }
}

/**
 * Format a JS Date object as Indian dd/MM/yyyy.
 * Example: new Date("2026-05-22") → "22/05/2026"
 */
export function formatDateDisplay(
  date: Date | null | undefined,
  fallback = "–",
): string {
  if (!date || !isValid(date)) return fallback;
  return format(date, "dd/MM/yyyy");
}

/**
 * Format as long Indian style: "22 May 2026" (unambiguous, no separators).
 */
export function formatDateLong(
  date: Date | null | undefined,
  fallback = "–",
): string {
  if (!date || !isValid(date)) return fallback;
  return format(date, "d MMMM yyyy");
}
