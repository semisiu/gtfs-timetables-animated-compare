/** Convert a GTFS HH:MM:SS time to seconds from the start of its service day. */
export function gtfsTimeToSeconds(time: string): number {
  const match = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(time);
  if (!match) {
    throw new Error(`Invalid GTFS time: ${time}`);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  return hours * 3600 + minutes * 60 + seconds;
}
