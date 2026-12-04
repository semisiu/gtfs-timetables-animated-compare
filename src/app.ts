export function renderApp(): string {
  return `
    <main class="map-page">
      <div id="map" class="map" role="application" aria-label="Interactive world map"></div>
      <header class="map-heading">
        <p class="eyebrow">Scheduled service, over time</p>
        <h1>Public Transport Timetable Player</h1>
      </header>
    </main>
  `;
}
