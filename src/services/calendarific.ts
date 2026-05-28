import { createServerFn } from "@tanstack/react-start";

/**
 * Service to interact with the Calendarific API.
 * Fetches Indian holidays and maps them to our application's calendar format.
 */

export interface CalendarificHoliday {
  name: string;
  description: string;
  date: {
    iso: string; // e.g., "2026-01-26" or "2026-01-26T00:00:00+05:30"
    datetime: {
      year: number;
      month: number;
      day: number;
    };
  };
  type: string[];
}

export interface CalendarificResponse {
  meta: {
    code: number;
    error_type?: string;
    error_detail?: string;
  };
  response: {
    holidays?: CalendarificHoliday[];
  };
}

/**
 * Server Function: Fetches Indian holidays from Calendarific for a specific year.
 * Executes EXCLUSIVELY on the backend server to hide/protect the API key.
 * Uses default POST server function which has robust support for .validator() and .handler().
 */
export const fetchIndianHolidaysServer = createServerFn()
  .inputValidator((year: number) => year)
  .handler(async ({ data: year }): Promise<CalendarificHoliday[]> => {
    // Read the secret key on the server-side (supports Node process.env and bundler scopes)
    const apiKey = process.env.CALENDARIFIC_API_KEY || (import.meta.env && import.meta.env.CALENDARIFIC_API_KEY);
    
    if (!apiKey) {
      throw new Error(
        "Calendarific API Key is missing on the server. Please check your server environment configuration."
      );
    }

    // Fetch holidays for India (IN)
    const url = `https://calendarific.com/api/v2/holidays?api_key=${apiKey}&country=IN&year=${year}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch holidays from Calendarific: HTTP ${res.status}`);
    }

    const data: CalendarificResponse = await res.json();

    if (data.meta.code !== 200) {
      throw new Error(
        data.meta.error_detail || `Calendarific API Error: Code ${data.meta.code}`
      );
    }

    return data.response.holidays || [];
  });
