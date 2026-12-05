import { renderApp } from "./app";
import L from "leaflet";
import preparedTripJson from "./data/prepared-trip.v1.json";
import { evaluatePreparedTripAt, FIXED_TEST_TIME_SECONDS, type PreparedTripFile } from "./prepared-trip";
import { ReplayClock } from "./replay-clock";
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
for (const stop of preparedTrip.stops) {
  L.circleMarker([stop.lat, stop.lon], {
    radius: 4,
    color: "#ffffff",
    weight: 2,
    fillColor: "#16745a",
    fillOpacity: 1,
  }).bindTooltip(stop.name).addTo(map);
}

const timeline = document.querySelector<HTMLInputElement>("#replay-timeline");
const replayTimeDisplay = document.querySelector<HTMLOutputElement>("#replay-time");
const playButton = document.querySelector<HTMLButtonElement>("#play-replay");
const pauseButton = document.querySelector<HTMLButtonElement>("#pause-replay");
const jumpBackButton = document.querySelector<HTMLButtonElement>("#jump-back");
const jumpForwardButton = document.querySelector<HTMLButtonElement>("#jump-forward");
const speedSelect = document.querySelector<HTMLSelectElement>("#playback-speed");
const customSpeedWrap = document.querySelector<HTMLLabelElement>("#custom-speed-wrap");
const customSpeedInput = document.querySelector<HTMLInputElement>("#custom-speed");
const speedReadout = document.querySelector<HTMLOutputElement>("#speed-readout");
if (!timeline || !replayTimeDisplay || !playButton || !pauseButton || !jumpBackButton || !jumpForwardButton ||
    !speedSelect || !customSpeedWrap || !customSpeedInput || !speedReadout) {
  throw new Error("Replay controls were not rendered");
}
const timelineInput = timeline;
const timeDisplay = replayTimeDisplay;
const playControl = playButton;
const pauseControl = pauseButton;
const jumpBackControl = jumpBackButton;
const jumpForwardControl = jumpForwardButton;
const speedControl = speedSelect;
const customSpeedContainer = customSpeedWrap;
const customSpeedControl = customSpeedInput;
const speedDisplay = speedReadout;

function toClockTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${remainingSeconds}`;
}

const tripStart = preparedTrip.stops[0].departureSeconds;
const tripEnd = preparedTrip.stops.at(-1)!.arrivalSeconds;
timelineInput.min = String(tripStart);
timelineInput.max = String(tripEnd);
const replayClock = new ReplayClock(
  FIXED_TEST_TIME_SECONDS,
  tripStart,
  tripEnd,
);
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

function renderTime(time: number): void {
  updateVehicle(time);
  const displayTime = Math.floor(time);
  timeDisplay.value = toClockTime(displayTime);
  if (document.activeElement !== timelineInput && timelineInput.value !== String(displayTime)) {
    timelineInput.value = String(displayTime);
  }
  playControl.disabled = replayClock.isPlaying;
  pauseControl.disabled = !replayClock.isPlaying;
}

playControl.addEventListener("click", () => replayClock.play(performance.now()));
pauseControl.addEventListener("click", () => replayClock.pause(performance.now()));
timelineInput.addEventListener("input", () => {
  const now = performance.now();
  replayClock.seek(Number(timelineInput.value), now);
  renderTime(replayClock.currentTime(now));
});

function jumpBy(seconds: number): void {
  const now = performance.now();
  replayClock.seek(replayClock.currentTime(now) + seconds, now);
  renderTime(replayClock.currentTime(now));
}

jumpBackControl.addEventListener("click", () => jumpBy(-300));
jumpForwardControl.addEventListener("click", () => jumpBy(300));

function applySpeed(speed: number): boolean {
  const now = performance.now();
  try {
    replayClock.setSpeed(speed, now);
    speedDisplay.value = `${speed}×`;
    renderTime(replayClock.currentTime(now));
    return true;
  } catch {
    return false;
  }
}

speedControl.addEventListener("change", () => {
  const isCustom = speedControl.value === "custom";
  customSpeedContainer.hidden = !isCustom;
  if (!isCustom) applySpeed(Number(speedControl.value));
});

customSpeedControl.addEventListener("input", () => customSpeedControl.setCustomValidity(""));
customSpeedControl.addEventListener("change", () => {
  const speed = Number(customSpeedControl.value);
  if (!Number.isFinite(speed) || speed <= 0) {
    customSpeedControl.setCustomValidity("Enter a speed greater than zero.");
    customSpeedControl.reportValidity();
    return;
  }
  if (!applySpeed(speed)) {
    customSpeedControl.setCustomValidity("Enter a speed greater than zero.");
    customSpeedControl.reportValidity();
  }
});

function animationFrame(wallMilliseconds: number): void {
  renderTime(replayClock.currentTime(wallMilliseconds));
  requestAnimationFrame(animationFrame);
}

requestAnimationFrame(animationFrame);
