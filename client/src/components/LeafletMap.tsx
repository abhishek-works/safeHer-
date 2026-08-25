import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Navigation, Shield, Compass, MapPin } from 'lucide-react';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const createPin = (bgColor: string, text: string) => {
  return new L.DivIcon({
    className: 'custom-inst-pin',
    html: `
      <div class="relative flex items-center justify-center -translate-x-1/2 -translate-y-full">
        <div class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shadow-md border-2 border-white text-xs ${bgColor}">
          ${text}
        </div>
      </div>
    `,
    iconSize: [32, 36],
    iconAnchor: [16, 36],
    popupAnchor: [0, -36]
  });
};

const victimPin = new L.DivIcon({
  className: 'custom-victim-pin',
  html: `
    <div class="relative flex items-center justify-center -translate-x-1/2 -translate-y-full">
      <div class="absolute -top-1 w-10 h-10 rounded-full bg-red-600/30 animate-ping"></div>
      <div class="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold shadow-lg border-2 border-white text-xs">
        🆘
      </div>
    </div>
  `,
  iconSize: [32, 36],
  iconAnchor: [16, 36],
  popupAnchor: [0, -36]
});

const devicePin = new L.DivIcon({
  className: 'custom-device-pin',
  html: `
    <div class="relative flex items-center justify-center -translate-x-1/2 -translate-y-1/2">
      <div class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow"></div>
    </div>
  `,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -8]
});

const policePin = createPin('bg-blue-700', '👮');
const destinationPin = createPin('bg-emerald-700', '🏁');
const originPin = createPin('bg-blue-800', '📍');

function MapRecenter({ center, safeRoutes }: { center: [number, number]; safeRoutes?: Array<{ waypoints: [number, number][] }> }) {
  const map = useMap();

  useEffect(() => {
    if (safeRoutes && safeRoutes.length > 0 && safeRoutes[0].waypoints.length > 1) {
      const allPoints: [number, number][] = [];
      safeRoutes.forEach(r => allPoints.push(...r.waypoints));
      const bounds = L.latLngBounds(allPoints.map(p => L.latLng(p[0], p[1])));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, safeRoutes, map]);

  return null;
}

interface MapProps {
  center: [number, number];
  zoom?: number;
  victimLocation?: { lat: number; lng: number; name?: string; address?: string };
  policeLocations?: Array<{ lat: number; lng: number; badge: string; name: string }>;
  breadcrumbs?: Array<[number, number]>;
  safeRoutes?: Array<{ waypoints: [number, number][]; isRecommended: boolean; name: string }>;
  heatmapCells?: Array<{ centerLat: number; centerLng: number; weight: number; incidentCount: number }>;
}

export const LeafletMap: React.FC<MapProps> = ({
  center,
  zoom = 15,
  victimLocation,
  policeLocations = [],
  breadcrumbs = [],
  safeRoutes = [],
  heatmapCells = []
}) => {
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');

  const tileUrl = mapType === 'satellite'
    ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
    : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-sm border border-slate-200 bg-slate-100">
      {/* Top Map Layer Control Toolbar */}
      <div className="absolute top-3 right-3 z-[1000] flex items-center bg-white rounded-lg shadow-sm border border-slate-200 text-xs font-semibold overflow-hidden p-0.5">
        <button
          onClick={() => setMapType('roadmap')}
          className={`px-2.5 py-1 rounded transition ${
            mapType === 'roadmap' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          Map
        </button>
        <button
          onClick={() => setMapType('satellite')}
          className={`px-2.5 py-1 rounded transition ${
            mapType === 'satellite' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          Satellite
        </button>
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://maps.google.com">Google Maps</a>'
          url={tileUrl}
          maxZoom={20}
          subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
        />
        <MapRecenter center={center} safeRoutes={safeRoutes} />

        {/* Current Device Pin */}
        {!victimLocation && safeRoutes.length === 0 && (
          <Marker position={center} icon={devicePin}>
            <Popup>
              <div className="font-sans text-xs">
                <div className="font-bold text-blue-700">Current Position</div>
                <div className="text-slate-600 font-mono text-[11px]">
                  {center[0].toFixed(5)}, {center[1].toFixed(5)}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Victim Location & Distress Radius */}
        {victimLocation && (
          <>
            <Marker position={[victimLocation.lat, victimLocation.lng]} icon={victimPin}>
              <Popup>
                <div className="font-sans min-w-[200px] text-xs">
                  <div className="font-bold text-red-700 flex items-center gap-1">
                    🚨 {victimLocation.name || 'User in Distress'}
                  </div>
                  <div className="text-slate-800 font-medium mt-0.5">
                    {victimLocation.address || 'Active SOS Location'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">
                    GPS: {victimLocation.lat.toFixed(5)}, {victimLocation.lng.toFixed(5)}
                  </div>
                </div>
              </Popup>
            </Marker>
            <Circle
              center={[victimLocation.lat, victimLocation.lng]}
              radius={100}
              pathOptions={{ color: '#DC2626', fillColor: '#DC2626', fillOpacity: 0.2 }}
            />
          </>
        )}

        {/* Police Patrol Units */}
        {policeLocations.map((p, idx) => (
          <Marker key={idx} position={[p.lat, p.lng]} icon={policePin}>
            <Popup>
              <div className="font-sans text-xs">
                <div className="font-bold text-blue-800">Officer Unit: {p.name}</div>
                <div className="text-slate-600 font-mono">Badge: {p.badge}</div>
                <div className="text-emerald-700 font-semibold text-[10px]">● Active Patrol</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Breadcrumb Trail */}
        {breadcrumbs.length > 1 && (
          <Polyline
            positions={breadcrumbs}
            pathOptions={{ color: '#DC2626', weight: 4, opacity: 0.85, dashArray: '6, 6' }}
          />
        )}

        {/* SafeMap Route Polylines */}
        {safeRoutes.map((r, idx) => (
          <React.Fragment key={idx}>
            <Polyline
              positions={r.waypoints}
              pathOptions={{
                color: r.isRecommended ? '#15803D' : '#1D4ED8',
                weight: r.isRecommended ? 6 : 4,
                opacity: r.isRecommended ? 0.95 : 0.65
              }}
            />
            {r.waypoints.length > 0 && idx === 0 && (
              <>
                <Marker position={r.waypoints[0]} icon={originPin}>
                  <Popup><span className="text-xs font-bold text-slate-900">Start Location (Origin)</span></Popup>
                </Marker>
                <Marker position={r.waypoints[r.waypoints.length - 1]} icon={destinationPin}>
                  <Popup><span className="text-xs font-bold text-slate-900">Destination</span></Popup>
                </Marker>
              </>
            )}
          </React.Fragment>
        ))}

        {/* Heatmap Density Rings */}
        {heatmapCells.map((c, idx) => (
          <Circle
            key={idx}
            center={[c.centerLat, c.centerLng]}
            radius={160 * (c.weight + 0.5)}
            pathOptions={{
              color: c.weight > 0.6 ? '#DC2626' : c.weight > 0.3 ? '#D97706' : '#2563EB',
              fillColor: c.weight > 0.6 ? '#DC2626' : c.weight > 0.3 ? '#D97706' : '#2563EB',
              fillOpacity: 0.3 + c.weight * 0.25,
              stroke: false
            }}
          >
            <Popup>
              <div className="font-sans text-xs">
                <div className="font-bold text-slate-900">Historical Incident Density</div>
                <div className="text-slate-600">Incident Count: {c.incidentCount}</div>
                <div className="text-slate-800 font-semibold">Weight: {Math.round(c.weight * 100)}%</div>
              </div>
            </Popup>
          </Circle>
        ))}
      </MapContainer>
    </div>
  );
};
