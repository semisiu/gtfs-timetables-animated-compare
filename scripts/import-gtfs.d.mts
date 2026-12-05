export interface CalendarRow {
  service_id: string;
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  start_date: string;
  end_date: string;
}

export interface CalendarDateRow {
  service_id: string;
  date: string;
  exception_type: string;
}

export function resolveActiveServiceIds(
  serviceDate: string,
  calendars?: CalendarRow[],
  calendarDates?: CalendarDateRow[],
): string[];

export function matchStopsToShape<T extends Record<string, string>>(
  stopRows: T[],
  shapePoints: Array<Record<string, string>>,
): Array<T & { matchedShapeDistance: number | null; matchedShapePointIndex: number | null }>;
