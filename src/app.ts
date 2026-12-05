export function renderApp(): string {
  return `
    <main class="map-page">
      <div id="map" class="map" role="application" aria-label="Interactive world map"></div>
      <header class="map-heading">
        <p class="eyebrow">Prepared GTFS trip</p>
        <h1>Scheduled replay</h1>
        <p class="replay-time">Replay time <output id="replay-time" aria-live="off"></output></p>
        <label class="timeline-label" for="replay-timeline">Trip timeline</label>
        <input id="replay-timeline" class="replay-timeline" type="range" step="1" aria-label="Trip timeline" />
        <div class="playback-controls">
          <button id="play-replay" type="button">Play</button>
          <button id="pause-replay" type="button" disabled>Pause</button>
        </div>
        <div class="jump-controls" aria-label="Jump by five minutes">
          <button id="jump-back" type="button">−5 min</button>
          <button id="jump-forward" type="button">+5 min</button>
        </div>
      </header>
    </main>
  `;
}
