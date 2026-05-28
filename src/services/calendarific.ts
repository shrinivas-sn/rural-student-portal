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
 * Fetches Indian holidays from Calendarific for a specific year.
 * Uses the API key defined in VITE_CALENDARIFIC_API_KEY.
 */
export async function fetchIndianHolidays(year: number): Promise<CalendarificHoliday[]> {
  const apiKey = import.meta.env.VITE_CALENDARIFIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Calendarific API Key is missing. Please add VITE_CALENDARIFIC_API_KEY to your .env file."
    );
  }

  // Fetch holidays for India (IN)
  const url = `https://calendarific.com/api/v2/holidays?api_key=${apiKey}&country=IN&year=${year}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch holidays: HTTP ${res.status}`);
  }

  const data: CalendarificResponse = await res.json();

  if (data.meta.code !== 200) {
    throw new Error(
      data.meta.error_detail || `Calendarific API Error: Code ${data.meta.code}`
    );
  }

  return data.response.holidays || [];
}
