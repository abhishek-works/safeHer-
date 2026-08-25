import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useSocket } from '../socket/socketContext';
import { api } from '../services/api';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';
import { Incident } from '../types';
import { Shield, ShieldAlert, Phone, Navigation, Clock, CheckCircle, HeartHandshake, User, MapPin, Radio, ShieldCheck } from 'lucide-react';

export const FamilyDashboard: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [victimLocation, setVictimLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<[number, number][]>([]);

  const loadFamilyData = async () => {
    try {
      const incRes = await api.getActiveIncident();
      if (incRes.success && incRes.data) {
        setActiveIncident(incRes.data);
        setVictimLocation({ lat: incRes.data.latitude, lng: incRes.data.longitude });
        setBreadcrumbs([[incRes.data.latitude, incRes.data.longitude]]);
      } else {
        setActiveIncident(null);
      }
    } catch (err) {
      console.error('Error fetching family emergency status:', err);
    }
  };

  useEffect(() => {
    loadFamilyData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('incident:created', ({ incident }) => {
      console.log('[FamilyPortal] Member Emergency Incident received:', incident);
      setActiveIncident(incident);
      setVictimLocation({ lat: incident.latitude, lng: incident.longitude });
      setBreadcrumbs([[incident.latitude, incident.longitude]]);
    });

    socket.on('incident:updated', (payload) => {
      if (activeIncident && activeIncident.id === payload.incidentId) {
        if (payload.status === 'RESOLVED' || payload.status === 'CANCELLED') {
          setActiveIncident(null);
        } else {
          setActiveIncident(prev => prev ? { ...prev, status: payload.status } : null);
        }
      }
    });

    socket.on('police:location_stream', (payload) => {
      if (activeIncident && activeIncident.id === payload.incidentId) {
        setVictimLocation({ lat: payload.latitude, lng: payload.longitude });
        setBreadcrumbs(prev => [...prev, [payload.latitude, payload.longitude]]);
      }
    });

    return () => {
      socket.off('incident:created');
      socket.off('incident:updated');
      socket.off('police:location_stream');
    };
  }, [socket, activeIncident?.id]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Family Guardian Safety Console
            </h1>
            <StatusBadge status={activeIncident ? 'CRITICAL' : 'SAFE'} label={activeIncident ? 'Alert in Progress' : 'Protected Members Safe'} size="sm" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-Time Guardian Monitoring, Police Dispatch Progress &amp; Emergency Location Vectors
          </p>
        </div>
      </div>

      {activeIncident ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Emergency Alert & Actions Card (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-xl bg-white border-2 border-red-600 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm flex-shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-red-700 uppercase tracking-wider">
                    Emergency Alert Triggered
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 leading-tight">
                    {activeIncident.userName || 'Aditi (Family Member)'} is in Distress
                  </h2>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Incident Status:</span>
                  <StatusBadge status={activeIncident.status} size="sm" />
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Alert Channel:</span>
                  <span className="font-semibold text-slate-900">{activeIncident.type}</span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-0.5">Current GPS Location:</span>
                  <p className="text-xs font-semibold text-slate-900 leading-snug">
                    {activeIncident.address || 'HAL 2nd Stage, Indiranagar, Bengaluru'}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Solid Blue Primary vs Outlined Secondary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <a
                  href={`tel:${activeIncident.userPhone || '+919876543210'}`}
                  className="py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Phone className="w-4 h-4" />
                  Call {activeIncident.userName?.split(' ')[0] || 'User'}
                </a>

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activeIncident.latitude},${activeIncident.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-4 h-4 text-blue-700" />
                  Open in Google Maps
                </a>
              </div>
            </div>

            {/* Police Response Card */}
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Radio className="w-4 h-4 text-blue-700" />
                Police CAD Dispatch Status
              </h3>
              <div className="text-xs text-slate-700 space-y-2">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-600">Assigned Response Unit:</span>
                  <span className="font-bold text-slate-900">PCR-904 (Indiranagar Division)</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-600">Dispatch Progress:</span>
                  <StatusBadge status={activeIncident.status} size="sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Google Tactical Map (7 cols) */}
          <div className="lg:col-span-7 h-[640px] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
            <LeafletMap
              center={victimLocation ? [victimLocation.lat, victimLocation.lng] : [12.9716, 77.6412]}
              zoom={16}
              victimLocation={
                victimLocation && activeIncident
                  ? {
                      lat: victimLocation.lat,
                      lng: victimLocation.lng,
                      name: activeIncident.userName,
                      address: activeIncident.address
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
      ) : (
        <div className="p-12 rounded-xl bg-white border border-slate-200 shadow-sm text-center space-y-4 max-w-lg mx-auto my-12">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700 shadow-sm">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">All Protected Contacts Safe</h2>
          <p className="text-xs text-slate-500 leading-normal max-w-md mx-auto">
            You are actively enrolled as an authorized family guardian. When any protected member triggers an SOS alert or distress AI detects an event, this console will automatically display their real-time Google Map coordinates and emergency dispatch progress.
          </p>
        </div>
      )}
    </div>
  );
};
