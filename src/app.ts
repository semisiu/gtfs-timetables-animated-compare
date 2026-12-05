export function renderApp(): string {
  return `
    <main class="map-page">
      <div id="map" class="map" role="application" aria-label="Interactive world map"></div>
      <header class="map-heading">
        <p class="eyebrow">Prepared GTFS trip</p>
        <h1>Scheduled replay</h1>
        <label class="test-time-label" for="test-time">Test time</label>
        <input id="test-time" class="test-time" type="time" step="1" aria-label="Test time" />
        <div class="playback-controls">
          <button id="play-replay" type="button">Play</button>
          <button id="pause-replay" type="button" disabled>Pause</button>
        </div>
      </header>
    </main>
  `;
}
