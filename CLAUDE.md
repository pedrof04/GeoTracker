# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

GeoTracker is a client-only React 18 + Vite app (plain JavaScript, no TypeScript) that shows natural events from the NASA EONET v3 API on a Leaflet map. It has no backend and is deployed as a static site on Vercel.

## Commands

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs to dist/
npm run preview   # serves the production build
```

There is no test runner or linter configured. `npm run build` is the only automated check.

`.env` (gitignored) must define `VITE_CARTO_KEY`. Vite inlines it at build time, so restart the dev server after changing it, and set it in the hosting environment for deployed builds.

## Architecture

`App.jsx` owns the UI state (`filters`, `selectedId`, `sidebarOpen`) and passes it down as props; there is no router or state library.

Filters are applied in two places:
- `status`, `days` and `category` are sent to the API. `useEvents` refetches when one of them changes.
- `hidePrescribed` is applied client-side in `App.jsx`, without a refetch. Header and sidebar counts come from this filtered list. A new client-side filter belongs here; a new API filter must also be added to the `load` dependencies in `useEvents` and to `fetchEvents`.

`EventDetail` does not reuse the map's data: it fetches `/events/:id` for the full position history, because the list only keeps each event's latest position.

`src/lib/eonet.js` holds the API calls and the event helpers (staleness, prescribed-fire detection). `src/lib/categoryConfig.js` maps EONET category ids to a color, Portuguese label and icon; unknown ids fall back to a default.

## EONET and CARTO behavior

- `/events/geojson` returns one feature per recorded position, not per event. `latestFeaturePerEvent` reduces this to one per event; skipping it inflates the counts and produces duplicate React keys. The `limit` parameter counts events, not features.
- The two endpoints have different shapes: GeoJSON features have a single `geometry` and `properties.date`, while `/events/:id` has a `geometry` array with a date on each entry.
- `MapView` handles `Point`, `Polygon` and `LineString`. Any other geometry type is silently not drawn. `FlyToSelected` handles the same types separately, so update both.
- Open events are often never closed by their source. Those with no record for more than `STALE_DAYS` are dimmed on the map instead of hidden.
- Prescribed fires have no category of their own and are detected by title.
- CARTO tiles requested without a valid key still return HTTP 200, but the image reads "API KEY REQUIRED". Check the image, not the status code.

## Conventions

- UI text and code comments are in European Portuguese, and dates use the `pt-PT` locale.
- Components use CSS Modules with the design tokens (CSS variables) from `src/index.css`. Themes work by overriding those variables through `data-theme` on `<html>`. Leaflet style overrides are also in `src/index.css`.
- The mobile breakpoint is 768px. It is set in the CSS modules and in the `matchMedia` call in `App.jsx`, so keep them in sync. `EventDetail` uses its own 900px breakpoint.
