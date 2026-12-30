import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Loader2 } from 'lucide-react';
import {
  DEFAULT_MAP_ZOOM,
  RISK_META,
  TREINTA_Y_TRES_CENTER,
  type DogReport,
  type RiskLevel,
} from '../types/alert';
import {
  isWithinUruguay,
  requestCurrentPosition,
  roundTo100m,
  type TileProviderConfig,
} from '../lib/geo';

interface AlertMapProps {
  reports: DogReport[];
  selectedReportId: string | null;
  onSelectReport: (reportId: string) => void;
  reportMode: boolean;
  draftCoords: [number, number];
  onDraftCoordsChange: (coords: [number, number]) => void;
  tileProvider: TileProviderConfig;
  focusCoords?: [number, number] | null;
  onNotify?: (message: string) => void;
}

function createRiskMarkerIcon(level: RiskLevel, isSelected: boolean, injuryOnly: boolean): L.DivIcon {
  const color = RISK_META[level].color;
  const size = isSelected ? 40 : 32;
  const strokeW = isSelected ? 3 : 2;
  const ringOpacity = isSelected ? 0.3 : 0;
  let shapeSvg = '';
  if (level === 'informational') {
    shapeSvg = `<circle cx="20" cy="20" r="12" fill="${color}" stroke="#FFFFFF" stroke-width="${strokeW}"/><text x="20" y="25" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">i</text>`;
  } else if (level === 'attention') {
    shapeSvg = `<rect x="8" y="8" width="24" height="24" rx="7" fill="${color}" stroke="#FFFFFF" stroke-width="${strokeW}"/><text x="20" y="25" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">!</text>`;
  } else if (level === 'high') {
    shapeSvg = `<polygon points="20,5 35,32 5,32" fill="${color}" stroke="#FFFFFF" stroke-width="${strokeW}" stroke-linejoin="round"/><text x="20" y="28" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">!</text>`;
  } else {
    shapeSvg = `<polygon points="13,5 27,5 35,13 35,27 27,35 13,35 5,27 5,13" fill="${color}" stroke="#FFFFFF" stroke-width="${strokeW}" stroke-linejoin="round"/><text x="20" y="25" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">!</text>`;
  }
  const dashedClass = injuryOnly ? 'opacity-85' : '';
  return L.divIcon({
    className: 'alerta-marker-wrapper', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="${dashedClass}" style="filter: drop-shadow(0 2px 6px rgba(15,23,42,0.28));"><circle cx="20" cy="20" r="19" fill="${color}" fill-opacity="${ringOpacity}"/>${shapeSvg}</svg>`,
  });
}
function createDraftPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'alerta-report-pin', iconSize: [44, 52], iconAnchor: [22, 48],
    html: `<svg width="44" height="52" viewBox="0 0 44 52" style="filter: drop-shadow(0 3px 8px rgba(15,92,92,0.42));"><path d="M22 3C12.6 3 5 10.6 5 20c0 12.6 17 28 17 28s17-15.4 17-28C39 10.6 31.4 3 22 3z" fill="#0F5C5C" stroke="#FFFFFF" stroke-width="3"/><circle cx="22" cy="19.5" r="6.5" fill="#FFFFFF"/><circle cx="22" cy="19.5" r="3" fill="#0F5C5C"/></svg>`,
  });
}

export const AlertMap: React.FC<AlertMapProps> = ({ reports, selectedReportId, onSelectReport, reportMode, draftCoords, onDraftCoordsChange, tileProvider, focusCoords, onNotify }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const draftMarkerRef = useRef<L.Marker | null>(null);
  const draftCircleRef = useRef<L.Circle | null>(null);
  const gpsCircleRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelectReport);
  const onDraftChangeRef = useRef(onDraftCoordsChange);
  const reportModeRef = useRef(reportMode);
  const [locating, setLocating] = useState(false);
  onSelectRef.current = onSelectReport;
  onDraftChangeRef.current = onDraftCoordsChange;
  reportModeRef.current = reportMode;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { center: TREINTA_Y_TRES_CENTER, zoom: DEFAULT_MAP_ZOOM, zoomControl: false });
    L.control.zoom({ position: 'topright' }).addTo(map);
    const layerGroup = L.layerGroup().addTo(map);
    map.on('click', (ev: L.LeafletMouseEvent) => {
      if (!reportModeRef.current) return;
      const lat = roundTo100m(ev.latlng.lat); const lng = roundTo100m(ev.latlng.lng);
      if (isWithinUruguay(lat, lng)) onDraftChangeRef.current([lat, lng]);
      else onNotify?.('Seleccioná un punto dentro de Uruguay.');
    });
    mapRef.current = map; markersLayerRef.current = layerGroup;
    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(containerRef.current);
    return () => {
      resizeObserver.disconnect(); map.remove(); mapRef.current = null; tileLayerRef.current = null;
      markersLayerRef.current = null; draftMarkerRef.current = null; draftCircleRef.current = null;
    };
  }, [onNotify]);

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(tileProvider.url, { attribution: tileProvider.attribution, maxZoom: 19, minZoom: 5 }).addTo(map);
  }, [tileProvider.url, tileProvider.attribution]);

  useEffect(() => {
    const group = markersLayerRef.current; if (!group) return; group.clearLayers();
    for (const report of reports) {
      const selected = report.id === selectedReportId;
      L.circle([report.lat, report.lng], {
        radius: selected ? 115 : 85, color: RISK_META[report.riskLevel].color,
        weight: selected ? 2 : 1, opacity: selected ? 0.7 : 0.28,
        fillColor: RISK_META[report.riskLevel].color, fillOpacity: selected ? 0.16 : 0.06, interactive: false,
      }).addTo(group);
      const marker = L.marker([report.lat, report.lng], {
        icon: createRiskMarkerIcon(report.riskLevel, selected, report.injuryOccurred && !report.animalPresent),
        title: `${RISK_META[report.riskLevel].label} — ${report.zoneLabel}`,
        alt: `Alerta ${RISK_META[report.riskLevel].label} en ${report.zoneLabel}`,
        zIndexOffset: selected ? 500 : RISK_META[report.riskLevel].rank * 50,
      });
      marker.on('click', () => { if (!reportModeRef.current) onSelectRef.current(report.id); });
      marker.addTo(group);
    }
  }, [reports, selectedReportId]);

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    if (reportMode) {
      if (!draftMarkerRef.current) {
        const pin = L.marker(draftCoords, { draggable: true, icon: createDraftPinIcon(), zIndexOffset: 900, title: 'Arrastrá para ajustar la ubicación aproximada' }).addTo(map);
        pin.on('dragend', () => {
          const pos = pin.getLatLng(); const lat = roundTo100m(pos.lat); const lng = roundTo100m(pos.lng);
          if (isWithinUruguay(lat, lng)) onDraftChangeRef.current([lat, lng]);
          else { onNotify?.('La ubicación debe permanecer dentro de Uruguay.'); pin.setLatLng(draftCoords); }
        });
        draftMarkerRef.current = pin;
      } else draftMarkerRef.current.setLatLng(draftCoords);
      if (!draftCircleRef.current) draftCircleRef.current = L.circle(draftCoords, { radius: 110, color: '#0F5C5C', weight: 2, dashArray: '5 5', fillColor: '#0F5C5C', fillOpacity: 0.14, interactive: false }).addTo(map);
      else draftCircleRef.current.setLatLng(draftCoords);
    } else {
      if (draftMarkerRef.current) { map.removeLayer(draftMarkerRef.current); draftMarkerRef.current = null; }
      if (draftCircleRef.current) { map.removeLayer(draftCircleRef.current); draftCircleRef.current = null; }
    }
  }, [reportMode, draftCoords, onNotify]);

  useEffect(() => {
    const map = mapRef.current; if (!map || !focusCoords) return;
    map.flyTo(focusCoords, Math.max(map.getZoom(), 15), { duration: 0.45 });
  }, [focusCoords]);

  const handleRecenterGPS = async () => {
    const map = mapRef.current; if (!map) return; setLocating(true);
    try {
      const pos = await requestCurrentPosition();
      if (!isWithinUruguay(pos.lat, pos.lng)) { onNotify?.('Tu ubicación GPS está fuera de Uruguay. Mostrando Treinta y Tres.'); map.flyTo(TREINTA_Y_TRES_CENTER, DEFAULT_MAP_ZOOM, { duration: 0.5 }); return; }
      map.flyTo([pos.lat, pos.lng], 15, { duration: 0.5 });
      if (gpsCircleRef.current) gpsCircleRef.current.setLatLng([pos.lat, pos.lng]);
      else gpsCircleRef.current = L.circleMarker([pos.lat, pos.lng], { radius: 7, color: '#FFFFFF', weight: 2, fillColor: '#0F5C5C', fillOpacity: 1 }).addTo(map);
      if (reportModeRef.current) { onDraftChangeRef.current([pos.lat, pos.lng]); onNotify?.(`Pin aproximado a ~100 m (${pos.lat.toFixed(3)}, ${pos.lng.toFixed(3)}).`); }
    } catch (err) { onNotify?.(err instanceof Error ? err.message : 'No se pudo obtener el GPS.'); }
    finally { setLocating(false); }
  };

  return <div className="relative h-full w-full">
    <div ref={containerRef} className="h-full w-full" aria-label="Mapa comunitario interactivo centrado en Treinta y Tres, Uruguay" />
    <button type="button" onClick={() => void handleRecenterGPS()} disabled={locating} aria-label="Usar mi ubicación GPS aproximada" className="absolute right-3 top-28 z-[400] flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#DCE2E0] bg-white text-[#172126] shadow-md hover:bg-[#F2F5F4] disabled:opacity-60">
      {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Crosshair className="h-5 w-5" />}
    </button>
    {reportMode && <div className="pointer-events-none absolute left-3 right-14 top-3 z-[400] flex justify-center lg:right-3"><div className="rounded-xl border border-[#0F5C5C]/25 bg-white/95 px-3.5 py-2 text-xs font-medium text-[#172126] shadow-sm backdrop-blur-sm">Tocá el mapa o arrastrá el pin. La ubicación pública se redondea a ~100 m.</div></div>}
  </div>;
};
