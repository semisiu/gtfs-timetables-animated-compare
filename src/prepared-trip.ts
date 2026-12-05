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
    lat: number;
    lon: number;
  }>;
  shape: Array<{ lat: number; lon: number; distance: number | null }>;
}

export const FIXED_TEST_TIME_SECONDS = 54_120;

export function evaluatePreparedTripAt(data: PreparedTripFile, time: number) {
  const hasPreparedDistances = data.shape.every((point) => Number.isFinite(point.distance)) &&
    data.shape.every((point, index) => index === 0 || point.distance! >= data.shape[index - 1].distance!);
  const shape: ShapePoint[] = data.shape.map((point, index) => ({
    lat: point.lat,
    lon: point.lon,
    distance: hasPreparedDistances ? point.distance! : index,
  }));
  const stops: TripStop[] = data.stops.map((stop) => ({
    stopId: stop.stopId,
    arrival: stop.arrivalSeconds,
    departure: stop.departureSeconds,
    shapeDistance: stop.shapeDistance,
    lat: stop.lat,
    lon: stop.lon,
  }));
  return evaluateTripAt(time, stops, shape);
}
