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
        <div class="speed-controls">
          <label for="playback-speed">Playback speed</label>
          <select id="playback-speed">
            <option value="1" selected>1×</option>
            <option value="2">2×</option>
            <option value="5">5×</option>
            <option value="10">10×</option>
            <option value="custom">Custom…</option>
          </select>
          <label id="custom-speed-wrap" for="custom-speed" hidden>Custom speed (×)
            <input id="custom-speed" type="number" min="0" step="any" placeholder="e.g. 1.5" />
          </label>
          <output id="speed-readout" aria-live="polite">1×</output>
        </div>
      </header>
    </main>
  `;
}
