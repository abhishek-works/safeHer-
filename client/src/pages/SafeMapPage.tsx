import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';
import { SafeRouteOption, HeatmapGridCell, RiskZone } from '../types';
import { reverseGeocode, searchPlaces, geocodeAddress, GeocodeResult } from '../utils/geo';
import { Map, Navigation, ShieldCheck, AlertTriangle, Flame, Filter, Info, Search, MapPin, LocateFixed, Check, Clock, ShieldAlert, Loader2, AlertCircle } from 'lucide-react';

export const SafeMapPage: React.FC = () => {
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number }>({ lat: 12.9716, lng: 77.6412 });
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number }>({ lat: 12.9754, lng: 77.6065 });
  const [originQuery, setOriginQuery] = useState('Indiranagar, Bengaluru');
  const [destQuery, setDestQuery] = useState('MG Road Metro Station, Bengaluru');

  const [originSuggestions, setOriginSuggestions] = useState<GeocodeResult[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<GeocodeResult[]>([]);
  const [isSearchingOrigin, setIsSearchingOrigin] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [originSearchError, setOriginSearchError] = useState<string | null>(null);
  const [destSearchError, setDestSearchError] = useState<string | null>(null);

  const [routes, setRoutes] = useState<SafeRouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [heatmapCells, setHeatmapCells] = useState<HeatmapGridCell[]>([]);
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [timeFilter, setTimeFilter] = useState('90d');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [disclaimer, setDisclaimer] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);

  const originTimerRef = useRef<NodeJS.Timeout | null>(null);
  const destTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize with browser GPS if available
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setOriginCoords({ lat, lng });
          const address = await reverseGeocode(lat, lng);
          setOriginQuery(address);
        },
        (err) => console.warn('Geolocation lookup notice:', err.message),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, []);

  // Calculate real safe routes between origin and destination coordinates
  const calculateRoutes = useCallback(async (customOrigin?: { lat: number; lng: number }, customDest?: { lat: number; lng: number }) => {
    const oLat = customOrigin ? customOrigin.lat : originCoords.lat;
    const oLng = customOrigin ? customOrigin.lng : originCoords.lng;
    const dLat = customDest ? customDest.lat : destCoords.lat;
    const dLng = customDest ? customDest.lng : destCoords.lng;

    setLoading(true);
    setRoutingError(null);

    try {
      const routeRes = await api.getSafeRoutes(oLat, oLng, dLat, dLng);
      if (routeRes.success && routeRes.data && routeRes.data.routes.length > 0) {
        setRoutes(routeRes.data.routes);
        setDisclaimer(routeRes.data.disclaimer);

        const rec = routeRes.data.routes.find((r: any) => r.isRecommended) || routeRes.data.routes[0];
        if (rec) setSelectedRouteId(rec.id);
      } else {
        setRoutingError('Could not calculate safe route for these coordinates.');
      }

      const heatRes = await api.getHeatmap(timeFilter, categoryFilter);
      if (heatRes.success && heatRes.data) {
        setHeatmapCells(heatRes.data.cells);
      }

      const rzRes = await api.getRiskZones();
      if (rzRes.success && rzRes.data) {
        setRiskZones(rzRes.data);
      }
    } catch (err: any) {
      console.error('Error calculating safe routes:', err);
      setRoutingError(err.message || 'Route calculation error.');
    } finally {
      setLoading(false);
    }
  }, [originCoords, destCoords, timeFilter, categoryFilter]);

  useEffect(() => {
    calculateRoutes();
  }, [calculateRoutes]);

  // Debounced Origin Search (350ms)
  const handleOriginSearch = (val: string) => {
    setOriginQuery(val);
    setOriginSearchError(null);

    if (originTimerRef.current) clearTimeout(originTimerRef.current);

    if (val.trim().length >= 2) {
      setIsSearchingOrigin(true);
      originTimerRef.current = setTimeout(async () => {
        try {
          const results = await searchPlaces(val, { lat: originCoords.lat, lng: originCoords.lng });
          setOriginSuggestions(results);
          if (results.length === 0) {
            setOriginSearchError("Couldn't find that location — try a more specific address");
          }
        } catch (e) {
          setOriginSearchError("Error searching place. Check your internet connection.");
        } finally {
          setIsSearchingOrigin(false);
        }
      }, 350);
    } else {
      setOriginSuggestions([]);
      setIsSearchingOrigin(false);
    }
  };

  // Debounced Destination Search (350ms)
  const handleDestSearch = (val: string) => {
    setDestQuery(val);
    setDestSearchError(null);

    if (destTimerRef.current) clearTimeout(destTimerRef.current);

    if (val.trim().length >= 2) {
      setIsSearchingDest(true);
      destTimerRef.current = setTimeout(async () => {
        try {
          const results = await searchPlaces(val, { lat: originCoords.lat, lng: originCoords.lng });
          setDestSuggestions(results);
          if (results.length === 0) {
            setDestSearchError("Couldn't find that location — try a more specific address");
          }
        } catch (e) {
          setDestSearchError("Error searching place. Check your internet connection.");
        } finally {
          setIsSearchingDest(false);
        }
      }, 350);
    } else {
      setDestSuggestions([]);
      setIsSearchingDest(false);
    }
  };

  const selectOrigin = (item: GeocodeResult) => {
    const coords = { lat: item.lat, lng: item.lng };
    setOriginCoords(coords);
    setOriginQuery(item.displayName);
    setOriginSuggestions([]);
    setOriginSearchError(null);
    calculateRoutes(coords, undefined);
  };

  const selectDest = (item: GeocodeResult) => {
    const coords = { lat: item.lat, lng: item.lng };
    setDestCoords(coords);
    setDestQuery(item.displayName);
    setDestSuggestions([]);
    setDestSearchError(null);
    calculateRoutes(undefined, coords);
  };

  const useCurrentLocationAsOrigin = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const coords = { lat, lng };
        setOriginCoords(coords);
        const address = await reverseGeocode(lat, lng);
        setOriginQuery(address);
        setOriginSuggestions([]);
        calculateRoutes(coords, undefined);
      });
    }
  };

  const handleManualCalculate = async (e: React.FormEvent) => {
    e.preventDefault();

    let targetOrigin = originCoords;
    let targetDest = destCoords;

    // If user changed typed query without clicking suggestion, geocode dynamically
    if (originQuery && originSuggestions.length > 0) {
      targetOrigin = { lat: originSuggestions[0].lat, lng: originSuggestions[0].lng };
      setOriginCoords(targetOrigin);
    } else if (originQuery) {
      const geoO = await geocodeAddress(originQuery);
      if (geoO) {
        targetOrigin = { lat: geoO.lat, lng: geoO.lng };
        setOriginCoords(targetOrigin);
      }
    }

    if (destQuery && destSuggestions.length > 0) {
      targetDest = { lat: destSuggestions[0].lat, lng: destSuggestions[0].lng };
      setDestCoords(targetDest);
    } else if (destQuery) {
      const geoD = await geocodeAddress(destQuery);
      if (geoD) {
        targetDest = { lat: geoD.lat, lng: geoD.lng };
        setDestCoords(targetDest);
      }
    }

    setOriginSuggestions([]);
    setDestSuggestions([]);
    calculateRoutes(targetOrigin, targetDest);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            SafeMap Navigation &amp; Risk Heatmap
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real OSRM Turn-by-Turn Routing, Incident Corridor Scoring &amp; Density Heatmap
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 border ${
              showHeatmap
                ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Heatmap Layer: {showHeatmap ? 'Visible' : 'Hidden'}
          </button>
        </div>
      </div>

      {/* Main Grid: Search & Routes (5 cols) | Map (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Search Inputs & Routes */}
        <div className="lg:col-span-5 space-y-5">
          {/* Search Card */}
          <form onSubmit={handleManualCalculate} className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-blue-700" />
                Find Safe Directions
              </h3>
              <button
                type="button"
                onClick={useCurrentLocationAsOrigin}
                className="text-[11px] text-blue-700 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Use My GPS Location
              </button>
            </div>

            {/* Origin Input */}
            <div className="relative space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                <span>Start Location (Origin):</span>
                {isSearchingOrigin && <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={originQuery}
                  onChange={(e) => handleOriginSearch(e.target.value)}
                  placeholder="Search any place, street, landmark..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {originSearchError && (
                <p className="text-[11px] text-amber-700 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {originSearchError}
                </p>
              )}

              {originSuggestions.length > 0 && (
                <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden max-h-56 overflow-y-auto">
                  {originSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => selectOrigin(item)}
                      className="p-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 text-xs text-slate-800 flex items-start gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
                      <div className="truncate">
                        <div className="font-semibold text-slate-900">{item.name || item.displayName.split(',')[0]}</div>
                        <div className="text-[11px] text-slate-500 truncate">{item.displayName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Destination Input */}
            <div className="relative space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                <span>Destination (Where to?):</span>
                {isSearchingDest && <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={destQuery}
                  onChange={(e) => handleDestSearch(e.target.value)}
                  placeholder="Search any destination city, station, hotel..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {destSearchError && (
                <p className="text-[11px] text-amber-700 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {destSearchError}
                </p>
              )}

              {destSuggestions.length > 0 && (
                <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden max-h-56 overflow-y-auto">
                  {destSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => selectDest(item)}
                      className="p-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 text-xs text-slate-800 flex items-start gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0 mt-0.5" />
                      <div className="truncate">
                        <div className="font-semibold text-slate-900">{item.name || item.displayName.split(',')[0]}</div>
                        <div className="text-[11px] text-slate-500 truncate">{item.displayName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {routingError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {routingError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition flex items-center justify-center gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Calculating OSRM Path &amp; Corridor Score...
                </>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5" />
                  Calculate Safe Routes
                </>
              )}
            </button>
          </form>

          {/* Evaluated Route Options */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600">Evaluated Path Options</h3>
            {routes.map((r) => {
              const isSelected = selectedRouteId === r.id;

              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRouteId(r.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-white border-blue-700 shadow-sm ring-1 ring-blue-700'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{r.name}</span>
                      {r.isRecommended && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-300">
                          Recommended
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded border ${
                        r.safetyScore >= 80
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : r.safetyScore >= 65
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      {r.safetyScore}% Safety Score
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-600 font-mono">
                    <span>Distance: {r.distanceKm} km</span>
                    <span>ETA: ~{r.durationMinutes} mins</span>
                    <span className="text-slate-400 font-sans text-[11px] capitalize">({r.safetyLevel?.replace('_', ' ').toLowerCase()})</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.riskFactors.map((rf, idx) => (
                      <span
                        key={idx}
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          rf.includes('risk zone') || rf.includes('incident(s)')
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : rf.includes('Police')
                            ? 'bg-blue-50 text-blue-900 border-blue-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {rf}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Heatmap Filters */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              Incident Density Filters
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">Time Window:</label>
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  className="w-full p-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs"
                >
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="all">All Available</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 block mb-1">Category:</label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full p-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs"
                >
                  <option value="ALL">All Categories</option>
                  <option value="SOS">SOS Panic Alerts</option>
                  <option value="AI_SAFETY_EVENT">AI Safety Signals</option>
                  <option value="AUDIO_EMERGENCY">Audio Emergencies</option>
                  <option value="VIOLENCE">Physical Altercations</option>
                  <option value="THEFT">Theft & Snatching</option>
                </select>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-1">
              <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
              <span>{disclaimer || 'Corridor scoring factors in police station proximity and historical incident records.'}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Tactical Live Map */}
        <div className="lg:col-span-7 h-[680px] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
          <LeafletMap
            center={[originCoords.lat, originCoords.lng]}
            zoom={14}
            safeRoutes={routes.map(r => ({
              waypoints: r.waypoints,
              isRecommended: r.id === selectedRouteId,
              name: r.name
            }))}
            heatmapCells={showHeatmap ? heatmapCells : []}
          />
        </div>
      </div>
    </div>
  );
};
