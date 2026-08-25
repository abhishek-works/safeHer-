import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useSocket } from '../socket/socketContext';
import { api } from '../services/api';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';
import { Incident, PoliceActionLog } from '../types';
import { ShieldAlert, Radio, CheckCircle, Navigation, Clock, User, Phone, MapPin, FileText, Send, UserCheck, ShieldCheck, AlertOctagon } from 'lucide-react';

export const PoliceDashboard: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [victimLocation, setVictimLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<[number, number][]>([]);

  const loadIncidents = async () => {
    try {
      const res = await api.getPoliceActiveIncidents();
      if (res.success && res.data) {
        setIncidents(res.data);
        if (res.data.length > 0 && !selectedIncident) {
          selectIncident(res.data[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching police incidents:', err);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const selectIncident = async (inc: Incident) => {
    setSelectedIncident(inc);
    setVictimLocation({ lat: inc.latitude, lng: inc.longitude });
    setBreadcrumbs([[inc.latitude, inc.longitude]]);

    try {
      const details = await api.getIncidentDetails(inc.id);
      if (details.success && details.data) {
        setSelectedIncident(details.data);
        if (details.data.locations && details.data.locations.length > 0) {
          const coords: [number, number][] = details.data.locations.map((l: any) => [l.latitude, l.longitude]);
          setBreadcrumbs(coords);
          setVictimLocation({ lat: coords[coords.length - 1][0], lng: coords[coords.length - 1][1] });
        }
      }
    } catch (err) {
      console.error('Error fetching incident details:', err);
    }
  };

  useEffect(() => {
    if (!socket) return;

    socket.on('incident:created', ({ incident }) => {
      console.log('[PoliceCAD] New Emergency Incident Received:', incident);
      setIncidents(prev => [incident, ...prev.filter(i => i.id !== incident.id)]);
      if (!selectedIncident) {
        selectIncident(incident);
      }
    });

    socket.on('incident:updated', (payload) => {
      setIncidents(prev => prev.map(i => i.id === payload.incidentId ? { ...i, status: payload.status } : i));
      if (selectedIncident && selectedIncident.id === payload.incidentId) {
        setSelectedIncident(prev => prev ? { ...prev, status: payload.status } : null);
      }
    });

    socket.on('police:location_stream', (payload) => {
      if (selectedIncident && selectedIncident.id === payload.incidentId) {
        setVictimLocation({ lat: payload.latitude, lng: payload.longitude });
        setBreadcrumbs(prev => [...prev, [payload.latitude, payload.longitude]]);
      }
    });

    return () => {
      socket.off('incident:created');
      socket.off('incident:updated');
      socket.off('police:location_stream');
    };
  }, [socket, selectedIncident?.id]);

  const handleAcknowledge = async () => {
    if (!selectedIncident) return;
    try {
      const res = await api.acknowledgeIncident(selectedIncident.id, actionNotes || 'Acknowledged by command desk officer');
      if (res.success) {
        setSelectedIncident(res.data);
        setActionNotes('');
        loadIncidents();
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDispatch = async () => {
    if (!selectedIncident) return;
    try {
      const res = await api.dispatchOfficer(selectedIncident.id, actionNotes || 'PCR-904 Dispatched to victim location');
      if (res.success) {
        setSelectedIncident(res.data);
        setActionNotes('');
        loadIncidents();
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRespond = async () => {
    if (!selectedIncident) return;
    try {
      const res = await api.markResponding(selectedIncident.id, actionNotes || 'Patrol unit arrived on scene');
      if (res.success) {
        setSelectedIncident(res.data);
        setActionNotes('');
        loadIncidents();
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResolve = async () => {
    if (!selectedIncident || !resolutionNotes) {
      alert('Please provide mandatory resolution findings to close this emergency incident.');
      return;
    }
    try {
      const res = await api.resolveIncident(selectedIncident.id, resolutionNotes);
      if (res.success) {
        setSelectedIncident(null);
        setResolutionNotes('');
        loadIncidents();
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Police CAD Response Console
            </h1>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
              Unit PCR-904
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Emergency Dispatch Queue, Automatic Nearest-Station Routing &amp; Victim Telemetry
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center gap-2">
            <span className="text-slate-500">Active Queue:</span>
            <span className="text-blue-700 font-bold text-sm">{incidents.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center gap-2">
            <span className="text-slate-500">Critical Priority:</span>
            <span className="text-red-600 font-bold text-sm">
              {incidents.filter(i => i.severity === 'CRITICAL').length}
            </span>
          </div>
        </div>
      </div>

      {/* 3-Pane Tactical CAD Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[720px]">
        {/* Left Pane: Active Queue (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between overflow-hidden shadow-sm">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-blue-700" />
                Distress Queue ({incidents.length})
              </h3>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[620px] pr-1">
              {incidents.length === 0 ? (
                <div className="text-center py-16 text-slate-400 text-xs space-y-2">
                  <CheckCircle className="w-8 h-8 mx-auto text-emerald-600" />
                  <p className="font-medium text-slate-600">All quiet in precinct.</p>
                  <p className="text-[11px]">No active emergency distress signals.</p>
                </div>
              ) : (
                incidents.map((inc) => {
                  const isSelected = selectedIncident?.id === inc.id;
                  const borderStripe =
                    inc.severity === 'CRITICAL'
                      ? 'border-l-4 border-l-red-600'
                      : inc.severity === 'HIGH'
                      ? 'border-l-4 border-l-blue-600'
                      : 'border-l-4 border-l-amber-500';

                  return (
                    <div
                      key={inc.id}
                      onClick={() => selectIncident(inc)}
                      className={`p-3 rounded-lg border transition cursor-pointer ${borderStripe} ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue-300 shadow-sm'
                          : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">
                          {inc.userName || 'Emergency Call'}
                        </span>
                        <StatusBadge status={inc.severity} size="sm" />
                      </div>

                      <div className="text-[11px] text-slate-600 flex items-center gap-1 truncate mt-1">
                        <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{inc.address || `Lat ${inc.latitude.toFixed(3)}, Lng ${inc.longitude.toFixed(3)}`}</span>
                      </div>

                      <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-200/60 text-[10px]">
                        <span className="text-slate-500 font-mono font-medium">{inc.type}</span>
                        <StatusBadge status={inc.status} size="sm" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Center Pane: Google Tactical Live Map (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5 text-blue-800 font-bold">
              <Navigation className="w-4 h-4 text-blue-700" />
              Tactical GPS Tracking
            </span>
            {selectedIncident && (
              <span className="font-mono text-[11px] text-slate-600 truncate max-w-[200px]">
                {selectedIncident.address}
              </span>
            )}
          </div>

          <div className="flex-1 w-full h-full">
            <LeafletMap
              center={victimLocation ? [victimLocation.lat, victimLocation.lng] : [12.9716, 77.6412]}
              zoom={16}
              victimLocation={
                victimLocation && selectedIncident
                  ? {
                      lat: victimLocation.lat,
                      lng: victimLocation.lng,
                      name: selectedIncident.userName,
                      address: selectedIncident.address
                    }
                  : undefined
              }
              policeLocations={[
                { lat: 12.9716, lng: 77.6412, badge: 'BLR-PCR-904', name: 'PCR-904 Unit' }
              ]}
              breadcrumbs={breadcrumbs}
            />
          </div>
        </div>

        {/* Right Pane: Incident Details & Police Dispatch Actions (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between overflow-y-auto shadow-sm space-y-4">
          {selectedIncident ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-[11px] font-mono text-slate-500">ID: {selectedIncident.id}</span>
                  <StatusBadge status={selectedIncident.status} size="sm" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-blue-700" />
                    {selectedIncident.userName || 'Distress Caller'}
                  </h3>
                  <div className="text-xs text-slate-600 font-mono flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {selectedIncident.userPhone || '+91 98765 43210'}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Verified Location:</div>
                  <div className="font-medium text-slate-900 leading-snug">
                    {selectedIncident.address}
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedIncident.latitude},${selectedIncident.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:text-blue-800 font-semibold pt-1"
                  >
                    <Navigation className="w-3 h-3" />
                    Open Turn-by-Turn in Google Maps &rarr;
                  </a>
                </div>
              </div>

              {/* Recipients List */}
              <div className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Alerted Responders</h4>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {selectedIncident.recipients?.map((r) => (
                    <div key={r.id} className="text-xs p-2 rounded-lg bg-slate-50 flex items-center justify-between text-slate-700 border border-slate-200">
                      <span>{r.recipientType === 'POLICE' ? '👮 Nearest Police Station' : `👨‍👧 ${r.recipientName || 'Family Contact'}`}</span>
                      <StatusBadge status={r.deliveryStatus} size="sm" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">CAD Dispatch Controls</h4>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={handleAcknowledge}
                    disabled={selectedIncident.status !== 'CREATED'}
                    className={`py-2 rounded-lg text-xs font-semibold transition border ${
                      selectedIncident.status === 'CREATED'
                        ? 'bg-white border-blue-700 text-blue-700 hover:bg-blue-50 shadow-sm'
                        : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    Acknowledge
                  </button>

                  <button
                    onClick={handleDispatch}
                    disabled={selectedIncident.status === 'RESOLVED' || selectedIncident.status === 'CANCELLED'}
                    className="py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white shadow-sm transition"
                  >
                    Dispatch Unit
                  </button>

                  <button
                    onClick={handleRespond}
                    disabled={selectedIncident.status === 'RESOLVED'}
                    className="py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition"
                  >
                    On-Scene
                  </button>
                </div>

                {/* Resolution Form */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-blue-700" />
                    Mandatory Resolution Findings:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter station officer resolution summary..."
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    className="w-full p-2 rounded-md bg-white border border-slate-300 text-xs text-slate-900 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleResolve}
                    className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Resolve &amp; Close Incident
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 text-xs py-16 space-y-2">
              <ShieldAlert className="w-8 h-8 text-slate-300" />
              <p className="text-slate-600 font-medium">Select an incident from the queue to review telemetry and take dispatch actions.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
