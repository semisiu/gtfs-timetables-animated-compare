import { evaluateTripAt, type ShapePoint, type TripStop } from "./trip-playback";

export interface PreparedTripFile {
  schemaVersion: number;
  serviceDate: string;
  trip: { tripId: string; routeId: string; serviceId: string; shapeId: string };
  stops: Array<{
    stopId: string;
    name: string;
    sequence: number;
    arrivalSeconds: number;
    departureSeconds: number;
    shapeDistance: number;
    shapePointIndex?: number | null;
    lat: number;
    lon: number;
  }>;
  shape: Array<{ lat: number; lon: number; distance: number | null }>;
}

export interface PreparedTripsFile {
  schemaVersion: number;
  serviceDate: string;
  trips: Array<Pick<PreparedTripFile, "trip" | "stops" | "shape">>;
}

export const FIXED_TEST_TIME_SECONDS = 54_120;

function metresBetween(a: Pick<ShapePoint, "lat" | "lon">, b: Pick<ShapePoint, "lat" | "lon">): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latA = radians(a.lat);
  const latB = radians(b.lat);
  const deltaLat = latB - latA;
  const deltaLon = radians(b.lon - a.lon);
  const haversine = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(latA) * Math.cos(latB) * Math.sin(deltaLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function prepareTripPlaybackData(data: PreparedTripFile): { shape: ShapePoint[]; stops: TripStop[] } {
  const hasPreparedDistances = data.shape.every((point) => point.distance !== null && Number.isFinite(point.distance)) &&
    data.shape.every((point, index) => index === 0 || point.distance! >= data.shape[index - 1].distance!);
  const cumulativeMetres: number[] = [];
  for (let index = 0; index < data.shape.length; index += 1) {
    cumulativeMetres.push(index === 0
      ? 0
      : cumulativeMetres[index - 1] + metresBetween(data.shape[index - 1], data.shape[index]));
  }
  const shape: ShapePoint[] = data.shape.map((point, index) => ({
    lat: point.lat,
    lon: point.lon,
    distance: hasPreparedDistances ? point.distance! : cumulativeMetres[index],
  }));
  const stops: TripStop[] = data.stops.map((stop) => ({
    stopId: stop.stopId,
    arrival: stop.arrivalSeconds,
    departure: stop.departureSeconds,
    shapeDistance: hasPreparedDistances
      ? stop.shapeDistance
      : cumulativeMetres[Number.isInteger(stop.shapePointIndex)
        ? stop.shapePointIndex!
        : stop.shapeDistance],
    lat: stop.lat,
    lon: stop.lon,
  }));
  return { shape, stops };
}

export function evaluatePreparedTripAt(data: PreparedTripFile, time: number) {
  const { shape, stops } = prepareTripPlaybackData(data);
  return evaluateTripAt(time, stops, shape);
}

export function evaluatePreparedTripsAt(data: PreparedTripsFile, time: number) {
  return data.trips.flatMap((trip) => {
    const frame = evaluatePreparedTripAt({
      schemaVersion: data.schemaVersion,
      serviceDate: data.serviceDate,
      ...trip,
    }, time);
    return frame.vehicle ? [{ tripId: trip.trip.tripId, frame }] : [];
  });
}
