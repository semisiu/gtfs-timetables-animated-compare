export interface ShapePoint {
  lat: number;
  lon: number;
  distance: number;
}

export interface TripStop {
  stopId: string;
  arrival: number;
  departure: number;
  shapeDistance: number;
  lat: number;
  lon: number;
}

export type TripState = "pre-departure" | "moving" | "waiting" | "trip-end" | "outside";

export interface TripFrame {
  state: TripState;
  vehicle: { lat: number; lon: number } | null;
  visibleStops: Array<{ stopId: string; lat: number; lon: number }>;
}

function positionAtDistance(points: ShapePoint[], distance: number): { lat: number; lon: number } {
  if (distance <= points[0].distance) return { lat: points[0].lat, lon: points[0].lon };
  for (let index = 1; index < points.length; index += 1) {
    const end = points[index];
    if (distance <= end.distance) {
      const start = points[index - 1];
      const fraction = end.distance === start.distance ? 0 : (distance - start.distance) / (end.distance - start.distance);
      return {
        lat: start.lat + (end.lat - start.lat) * fraction,
        lon: start.lon + (end.lon - start.lon) * fraction,
      };
    }
  }
  const last = points.at(-1)!;
  return { lat: last.lat, lon: last.lon };
}

export function evaluateTripAt(time: number, stops: TripStop[], shape: ShapePoint[]): TripFrame {
  const visibleStops = stops.map(({ stopId, lat, lon }) => ({ stopId, lat, lon }));
  if (!stops.length || !shape.length || time < stops[0].departure) {
    return { state: "pre-departure", vehicle: null, visibleStops };
  }
  const last = stops.at(-1)!;
  if (time > last.arrival) return { state: "outside", vehicle: null, visibleStops };
  if (time === last.arrival) {
    return { state: "trip-end", vehicle: { lat: last.lat, lon: last.lon }, visibleStops };
  }

  for (let index = 0; index < stops.length - 1; index += 1) {
    const from = stops[index];
    const to = stops[index + 1];
    if (time < from.departure) {
      return {
        state: "waiting",
        vehicle: { lat: from.lat, lon: from.lon },
        visibleStops,
      };
    }
    if (time < to.arrival) {
      const progress = (time - from.departure) / (to.arrival - from.departure);
      const distance = from.shapeDistance + (to.shapeDistance - from.shapeDistance) * progress;
      return { state: "moving", vehicle: positionAtDistance(shape, distance), visibleStops };
    }
    if (time < to.departure) {
      return {
        state: "waiting",
        vehicle: { lat: to.lat, lon: to.lon },
        visibleStops,
      };
    }
  }
  return { state: "outside", vehicle: null, visibleStops };
}
