import { renderApp } from "./app";
import L from "leaflet";
import preparedTripJson from "./data/prepared-trip.v1.json";
import { evaluatePreparedTripAt, FIXED_TEST_TIME_SECONDS, type PreparedTripFile } from "./prepared-trip";
import "leaflet/dist/leaflet.css";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App root element #app was not found");
}

app.innerHTML = renderApp();

const preparedTrip = preparedTripJson as PreparedTripFile;
const shape = preparedTrip.shape.map((point) => [point.lat, point.lon] as [number, number]);
const map = L.map("map", {
  center: shape[0],
  zoom: 14,
  zoomControl: true,
  attributionControl: true,
});

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

const route = L.polyline(shape, { color: "#16745a", weight: 6, opacity: 0.9 }).addTo(map);
map.fitBounds(route.getBounds(), { padding: [48, 48] });

const testTimeInput = document.querySelector<HTMLInputElement>("#test-time");
if (!testTimeInput) throw new Error("Test time input was not rendered");

function toClockTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${remainingSeconds}`;
}

function fromClockTime(value: string): number | null {
  const match = /^(\d{2,}):([0-5]\d):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

testTimeInput.value = toClockTime(FIXED_TEST_TIME_SECONDS);
let vehicleMarker: L.CircleMarker | undefined;

function updateVehicle(time: number): void {
  const frame = evaluatePreparedTripAt(preparedTrip, time);
  if (!frame.vehicle) {
    if (vehicleMarker) map.removeLayer(vehicleMarker);
    vehicleMarker = undefined;
    return;
  }
  if (!vehicleMarker) {
    vehicleMarker = L.circleMarker([frame.vehicle.lat, frame.vehicle.lon], {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#d94f30",
      fillOpacity: 1,
    }).addTo(map);
  } else {
    vehicleMarker.setLatLng([frame.vehicle.lat, frame.vehicle.lon]);
  }
}

updateVehicle(FIXED_TEST_TIME_SECONDS);
testTimeInput.addEventListener("input", () => {
  const time = fromClockTime(testTimeInput.value);
  if (time !== null) updateVehicle(time);
});
