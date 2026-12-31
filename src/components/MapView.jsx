import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polygon,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";
import { getCategoryConfig } from "../lib/categoryConfig.js";
import { daysSince, formatDaysAgo, isStale } from "../lib/eonet.js";
import { regionBounds } from "../lib/geo.js";

function FlyToSelected({ selectedId, events }) {
  const map = useMap();
  useEffect(() => {
    if (!selectedId) return;
    const feature = events.find((e) => e.properties?.id === selectedId);
    if (!feature?.geometry) return;
    const g = feature.geometry;
    if (g.type === "Point") {
      map.flyTo(
        [g.coordinates[1], g.coordinates[0]],
        Math.max(map.getZoom(), 5),
        { duration: 1.2 },
      );
      return;
    }
    const coords =
      g.type === "Polygon" ? g.coordinates[0] : g.type === "LineString" ? g.coordinates : null;
    if (!coords?.length) return;
    const lats = coords.map((c) => c[1]);
    const lngs = coords.map((c) => c[0]);
    map.flyToBounds(
      [
        [Math.min(...lats), Math.min(...lngs)],
        [Math.max(...lats), Math.max(...lngs)],
      ],
      { duration: 1.2, maxZoom: 8 },
    );
  }, [selectedId]);
  return null;
}

const WORLD_VIEW = { center: [20, 0], zoom: 2 };

function FlyToRegion({ region }) {
  const map = useMap();
  const previous = useRef(region);
  useEffect(() => {
    if (previous.current === region) return; // não mexer no mapa ao abrir a app
    previous.current = region;
    const bounds = regionBounds(region);
    if (bounds) map.flyToBounds(bounds, { duration: 1.2 });
    else map.flyTo(WORLD_VIEW.center, WORLD_VIEW.zoom, { duration: 1.2 });
  }, [region, map]);
  return null;
}

// Nos sismos o tamanho do marcador segue a magnitude, para um M2 não parecer um M6
function markerRadius({ instant, magnitudeValue }) {
  return instant ? Math.min(12, Math.max(3, magnitudeValue * 1.5)) : 7;
}

export function MapView({ events, selectedId, onSelectEvent, theme, region }) {
  const tileUrl = useMemo(() => {
    const style = theme === "light" ? "light_all" : "dark_all";
    return `https://basemaps.cartocdn.com/rastertiles/${style}/{z}/{x}/{y}{r}.png?key=${import.meta.env.VITE_CARTO_KEY}`;
  }, [theme]);

  return (
    <MapContainer
      center={WORLD_VIEW.center}
      zoom={WORLD_VIEW.zoom}
      minZoom={1}
      maxZoom={14}
      style={{ height: "100%", width: "100%" }}
      worldCopyJump
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://carto.com/attributions" target="_blank">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
        maxZoom={20}
      />
      <FlyToRegion region={region} />
      <FlyToSelected selectedId={selectedId} events={events} />

      {events.map((feature) => {
        const props = feature.properties;
        if (!props || !feature.geometry) return null;
        const { id, title, categories, closed, date, source, instant } = props;
        const stale = !instant && !closed && isStale(date);
        const lastSeen = (
          <div style={{ fontSize: 11, marginTop: 4, opacity: 0.7 }}>
            {instant ? "Ocorreu" : "Último registo"} {formatDaysAgo(daysSince(date))}
            {stale && " · sem atualizações recentes"}
            {source && ` · ${source}`}
          </div>
        );
        const catId = categories?.[0]?.id;
        const cfg = getCategoryConfig(catId);
        const color = cfg.color;
        const geom = feature.geometry;
        const isSelected = id === selectedId;

        if (geom.type === "Point") {
          const [lng, lat] = geom.coordinates;
          return (
            <CircleMarker
              key={id}
              center={[lat, lng]}
              radius={markerRadius(props) + (isSelected ? 4 : 0)}
              pathOptions={{
                color: isSelected ? "#fff" : color,
                fillColor: color,
                fillOpacity: closed ? 0.35 : stale ? 0.3 : 0.82,
                opacity: stale && !isSelected ? 0.5 : 1,
                dashArray: stale && !isSelected ? "2 3" : null,
                weight: isSelected ? 2.5 : 1.2,
              }}
              eventHandlers={{ click: () => onSelectEvent(id) }}
            >
              <Popup>
                <div style={{ fontFamily: "var(--font-body)", minWidth: 160 }}>
                  <div
                    style={{
                      fontSize: 11,
                      color: color,
                      fontWeight: 600,
                      marginBottom: 4,
                    }}
                  >
                    {cfg.icon} {cfg.label}
                  </div>
                  <strong style={{ fontSize: 13 }}>{title}</strong>
                  {!instant && (
                    <div style={{ fontSize: 11, marginTop: 6, opacity: 0.7 }}>
                      {closed ? "⬤ Encerrado" : "⬤ Ativo"}
                    </div>
                  )}
                  {lastSeen}
                  <button
                    onClick={() => onSelectEvent(id)}
                    style={{
                      marginTop: 8,
                      fontSize: 11,
                      color: color,
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      fontFamily: "inherit",
                    }}
                  >
                    Ver detalhes →
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        }

        if (geom.type === "Polygon") {
          const positions = geom.coordinates[0].map(([lng, lat]) => [lat, lng]);
          return (
            <Polygon
              key={id}
              positions={positions}
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: closed || stale ? 0.1 : 0.2,
                opacity: stale && !isSelected ? 0.5 : 1,
                weight: isSelected ? 2.5 : 1.5,
              }}
              eventHandlers={{ click: () => onSelectEvent(id) }}
            >
              <Popup>
                <div style={{ fontFamily: "var(--font-body)", minWidth: 160 }}>
                  <div
                    style={{
                      fontSize: 11,
                      color: color,
                      fontWeight: 600,
                      marginBottom: 4,
                    }}
                  >
                    {cfg.icon} {cfg.label}
                  </div>
                  <strong style={{ fontSize: 13 }}>{title}</strong>
                  {lastSeen}
                </div>
              </Popup>
            </Polygon>
          );
        }

        if (geom.type === "LineString") {
          const positions = geom.coordinates.map(([lng, lat]) => [lat, lng]);
          return (
            <Polyline
              key={id}
              positions={positions}
              pathOptions={{
                color,
                opacity: closed || stale ? 0.45 : 0.9,
                weight: isSelected ? 5 : 3,
              }}
              eventHandlers={{ click: () => onSelectEvent(id) }}
            >
              <Popup>
                <div style={{ fontFamily: "var(--font-body)", minWidth: 160 }}>
                  <div style={{ fontSize: 11, color, fontWeight: 600, marginBottom: 4 }}>
                    {cfg.icon} {cfg.label}
                  </div>
                  <strong style={{ fontSize: 13 }}>{title}</strong>
                  {lastSeen}
                </div>
              </Popup>
            </Polyline>
          );
        }

        return null;
      })}
    </MapContainer>
  );
}
