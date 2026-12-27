import L from 'leaflet';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GOOGLE_CALM_MAP_STYLE } from '@/constants/mapStyle';
import type { Coordinates } from '@/types/models';
import { clusterMosquePins, MosquePinItem } from '@/utils/maps';

export interface MapFocusTarget {
  coords: Coordinates;
  zoom?: number;
  nonce: number;
}

interface MapCanvasProps {
  center: Coordinates;
  zoom: number;
  focusTarget?: MapFocusTarget | null;
  pins?: MosquePinItem[];
  selectedMosqueId?: string | null;
  userCoords?: Coordinates | null;
  pickerMode?: boolean;
  pickedCoords?: Coordinates | null;
  onSelectMosque?: (mosqueId: string) => void;
  onClearSelection?: () => void;
  onPickCoords?: (coords: Coordinates) => void;
  className?: string;
}

type GoogleMapsGlobal = {
  maps?: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
      setCenter: (pos: { lat: number; lng: number }) => void;
      setZoom: (z: number) => void;
      getZoom: () => number | undefined;
      addListener: (event: string, fn: (e?: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      setMap: (m: unknown) => void;
      addListener: (event: string, fn: () => void) => void;
    };
  };
};

let googleMapsLoaderPromise: Promise<boolean> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<boolean> {
  if (!apiKey) return Promise.resolve(false);
  const w = window as unknown as { google?: GoogleMapsGlobal };
  if (w.google?.maps) return Promise.resolve(true);
  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&language=ar`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean((window as unknown as { google?: GoogleMapsGlobal }).google?.maps));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return googleMapsLoaderPromise;
}

function buildMarkerHtml(funeralCount: number, selected: boolean): string {
  const hasFuneral = funeralCount > 0;
  const bg = hasFuneral ? '#141414' : '#1B4332';
  const border = hasFuneral ? '#C5A869' : '#FFFFFF';
  const iconColor = hasFuneral ? '#C5A869' : '#FFFFFF';
  const scale = selected ? 'transform: scale(1.16);' : '';
  const badge =
    funeralCount > 1
      ? `<span style="position:absolute;top:-5px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#C5A869;color:#141414;border:2px solid #141414;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;line-height:1;">${funeralCount}</span>`
      : '';
  const iconSvg = hasFuneral
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="${iconColor}"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M6 21V9l6-4 6 4v12"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/></svg>`;

  return `<div style="position:relative;display:flex;flex-direction:column;align-items:center;${scale}transition:transform 150ms ease;">
    <div style="width:38px;height:38px;border-radius:999px;background:${bg};border:2.5px solid ${border};box-shadow:0 4px 12px rgba(20,20,20,0.28);display:flex;align-items:center;justify-content:center;">
      ${iconSvg}
    </div>
    <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${bg};margin-top:-2px;"></div>
    ${badge}
  </div>`;
}

function buildClusterHtml(mosqueCount: number, funeralCount: number): string {
  const hasFunerals = funeralCount > 0;
  const outerBg = hasFunerals ? 'rgba(197,168,105,0.32)' : 'rgba(27,67,50,0.2)';
  const innerBg = hasFunerals ? '#141414' : '#1B4332';
  const border = hasFunerals ? '#C5A869' : '#FFFFFF';
  const funeralPill =
    funeralCount > 0
      ? `<span style="position:absolute;top:-2px;right:-2px;min-width:19px;height:19px;padding:0 4px;border-radius:999px;background:#C5A869;color:#141414;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;">${funeralCount}</span>`
      : '';

  return `<div style="position:relative;width:52px;height:52px;border-radius:999px;background:${outerBg};display:flex;align-items:center;justify-content:center;">
    <div style="width:38px;height:38px;border-radius:999px;background:${innerBg};border:2px solid ${border};color:#FFFFFF;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(20,20,20,0.25);">${mosqueCount}</div>
    ${funeralPill}
  </div>`;
}

/**
 * Cost-Safe Web Map Adapter:
 * - Defaults to Leaflet + calm muted Carto/OpenStreetMap tiles (zero paid SDK lock-in)
 * - Optional Google Maps JS API mode controlled by VITE_MAP_PROVIDER=google + VITE_GOOGLE_MAPS_JS_API_KEY
 */
export function MapCanvas({
  center,
  zoom,
  focusTarget,
  pins = [],
  selectedMosqueId = null,
  userCoords = null,
  pickerMode = false,
  pickedCoords = null,
  onSelectMosque,
  onClearSelection,
  onPickCoords,
  className = '',
}: MapCanvasProps) {
  const provider =
    import.meta.env.VITE_MAP_PROVIDER === 'google' &&
    Boolean(import.meta.env.VITE_GOOGLE_MAPS_JS_API_KEY)
      ? 'google'
      : 'osm';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  const googleMapRef = useRef<InstanceType<NonNullable<GoogleMapsGlobal['maps']>['Map']> | null>(null);
  const googleMarkersRef = useRef<Array<{ setMap: (m: unknown) => void }>>([]);

  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [googleReady, setGoogleReady] = useState(false);

  const clustered = useMemo(
    () => clusterMosquePins(pins, currentZoom),
    [pins, currentZoom]
  );

  // Initialize Leaflet Map (Default OSM/Carto provider)
  useEffect(() => {
    if (provider !== 'osm' || !containerRef.current || leafletMapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.latitude, center.longitude],
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    // Free, keyless OpenStreetMap tiles styled calmly via CSS filter in index.css
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    leafletMapRef.current = map;
    markersLayerRef.current = layer;

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickerMode && onPickCoords) {
        onPickCoords({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      } else if (onClearSelection) {
        onClearSelection();
      }
    });

    return () => {
      map.remove();
      leafletMapRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

  // Optional Google Maps JS API initialization
  useEffect(() => {
    if (provider !== 'google' || !containerRef.current) return;
    let active = true;
    loadGoogleMapsScript(import.meta.env.VITE_GOOGLE_MAPS_JS_API_KEY ?? '').then((ok) => {
      if (!active || !ok || !containerRef.current) return;
      const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
      if (!g?.maps) return;
      const gMap = new g.maps.Map(containerRef.current, {
        center: { lat: center.latitude, lng: center.longitude },
        zoom,
        disableDefaultUI: true,
        styles: GOOGLE_CALM_MAP_STYLE,
      });
      gMap.addListener('zoom_changed', () => {
        const z = gMap.getZoom();
        if (typeof z === 'number') setCurrentZoom(z);
      });
      gMap.addListener('click', (e) => {
        if (pickerMode && onPickCoords && e?.latLng) {
          onPickCoords({ latitude: e.latLng.lat(), longitude: e.latLng.lng() });
        } else if (onClearSelection) {
          onClearSelection();
        }
      });
      googleMapRef.current = gMap;
      setGoogleReady(true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

  // Animate camera on explicit focusTarget changes (city change, recenter, card tap)
  useEffect(() => {
    if (!focusTarget) return;
    if (provider === 'osm' && leafletMapRef.current) {
      leafletMapRef.current.flyTo(
        [focusTarget.coords.latitude, focusTarget.coords.longitude],
        focusTarget.zoom ?? leafletMapRef.current.getZoom(),
        { duration: 0.55 }
      );
    } else if (provider === 'google' && googleMapRef.current) {
      googleMapRef.current.setCenter({
        lat: focusTarget.coords.latitude,
        lng: focusTarget.coords.longitude,
      });
      if (focusTarget.zoom) googleMapRef.current.setZoom(focusTarget.zoom);
    }
  }, [focusTarget, provider]);

  // Render Leaflet clustered pins
  useEffect(() => {
    if (provider !== 'osm' || !markersLayerRef.current || !leafletMapRef.current) return;
    const layer = markersLayerRef.current;
    const map = leafletMapRef.current;
    layer.clearLayers();

    if (pickerMode) return;

    for (const node of clustered) {
      if (node.type === 'cluster') {
        const icon = L.divIcon({
          className: 'janaza-leaflet-icon',
          html: buildClusterHtml(node.mosqueCount, node.funeralCount),
          iconSize: [52, 52],
          iconAnchor: [26, 26],
        });
        const marker = L.marker([node.coords.latitude, node.coords.longitude], { icon });
        marker.on('click', () => {
          map.flyTo(
            [node.coords.latitude, node.coords.longitude],
            Math.min(map.getZoom() + 2, 16),
            { duration: 0.45 }
          );
        });
        marker.addTo(layer);
      } else {
        const isSelected = selectedMosqueId === node.item.mosque.id;
        const count = node.item.activeFunerals.length;
        const icon = L.divIcon({
          className: 'janaza-leaflet-icon',
          html: buildMarkerHtml(count, isSelected),
          iconSize: [42, 48],
          iconAnchor: [21, 46],
        });
        const marker = L.marker([node.coords.latitude, node.coords.longitude], {
          icon,
          zIndexOffset: count > 0 ? (isSelected ? 500 : 300) : isSelected ? 200 : 50,
        });
        marker.on('click', () => {
          onSelectMosque?.(node.item.mosque.id);
        });
        marker.addTo(layer);
      }
    }
  }, [clustered, selectedMosqueId, pickerMode, onSelectMosque, provider]);

  // Render Google Maps markers if optional Google provider is enabled
  useEffect(() => {
    if (provider !== 'google' || !googleReady || !googleMapRef.current) return;
    const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
    if (!g?.maps) return;

    for (const m of googleMarkersRef.current) m.setMap(null);
    googleMarkersRef.current = [];

    if (pickerMode && pickedCoords) {
      const m = new g.maps.Marker({
        position: { lat: pickedCoords.latitude, lng: pickedCoords.longitude },
        map: googleMapRef.current,
      });
      googleMarkersRef.current.push(m);
      return;
    }

    for (const node of clustered) {
      const marker = new g.maps.Marker({
        position: { lat: node.coords.latitude, lng: node.coords.longitude },
        map: googleMapRef.current,
        label:
          node.type === 'cluster'
            ? String(node.mosqueCount)
            : node.item.activeFunerals.length > 1
              ? String(node.item.activeFunerals.length)
              : undefined,
      });
      marker.addListener('click', () => {
        if (node.type === 'cluster') {
          googleMapRef.current?.setCenter({
            lat: node.coords.latitude,
            lng: node.coords.longitude,
          });
          googleMapRef.current?.setZoom(Math.min(currentZoom + 2, 16));
        } else {
          onSelectMosque?.(node.item.mosque.id);
        }
      });
      googleMarkersRef.current.push(marker);
    }
  }, [clustered, googleReady, pickerMode, pickedCoords, onSelectMosque, provider, currentZoom]);

  // User GPS blue dot on Leaflet
  useEffect(() => {
    if (provider !== 'osm' || !leafletMapRef.current) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (userCoords) {
      userMarkerRef.current = L.circleMarker(
        [userCoords.latitude, userCoords.longitude],
        {
          radius: 8,
          fillColor: '#1B4332',
          color: '#FFFFFF',
          weight: 3,
          fillOpacity: 0.95,
        }
      ).addTo(leafletMapRef.current);
    }
  }, [userCoords, provider]);

  // Interactive Picker Pin on Leaflet
  useEffect(() => {
    if (provider !== 'osm' || !leafletMapRef.current || !pickerMode) return;
    const map = leafletMapRef.current;
    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }
    if (pickedCoords) {
      const icon = L.divIcon({
        className: 'janaza-leaflet-icon',
        html: buildMarkerHtml(1, true),
        iconSize: [42, 48],
        iconAnchor: [21, 46],
      });
      const marker = L.marker([pickedCoords.latitude, pickedCoords.longitude], {
        icon,
        draggable: true,
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPickCoords?.({ latitude: pos.lat, longitude: pos.lng });
      });
      pickerMarkerRef.current = marker;
    }
  }, [pickedCoords, pickerMode, onPickCoords, provider]);

  return (
    <div
      ref={containerRef}
      className={`relative isolate z-0 h-full w-full ${className}`}
      aria-label="Janaza Map"
    />
  );
}
