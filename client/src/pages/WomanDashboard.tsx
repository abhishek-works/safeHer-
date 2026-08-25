import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useSocket } from '../socket/socketContext';
import { api } from '../services/api';
import { SOSButton } from '../components/SOSButton';
import { CameraStream } from '../components/CameraStream';
import { AudioVisualizer } from '../components/AudioVisualizer';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';
import { Incident, TrustedContact } from '../types';
import { reverseGeocode } from '../utils/geo';
import { Shield, ShieldAlert, Users, Phone, MapPin, CheckCircle, AlertTriangle, UserPlus, Trash2, Key, Radio, Heart, Activity } from 'lucide-react';

export const WomanDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const { socket, sendLocationUpdate } = useSocket();
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [isTriggeringSOS, setIsTriggeringSOS] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number; accuracy?: number }>({ lat: 12.9716, lng: 77.6412 });
  const [currentAddress, setCurrentAddress] = useState<string>('Detecting GPS location...');
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRel, setNewContactRel] = useState('Mother');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState<{ [key: string]: string }>({});
  const [isAddingContact, setIsAddingContact] = useState(false);

  // 1. GPS Tracking & Reverse Geocoding
  useEffect(() => {
    if ('geolocation' in navigator) {
      const updateLocation = async (pos: GeolocationPosition) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;
        setLocation({ lat, lng, accuracy });

        const address = await reverseGeocode(lat, lng);
        setCurrentAddress(address);

        if (activeIncident) {
          sendLocationUpdate({ latitude: lat, longitude: lng, accuracy, incidentId: activeIncident.id });
        }
      };

      navigator.geolocation.getCurrentPosition(updateLocation, (err) => console.warn(err.message), { enableHighAccuracy: true });
      const watchId = navigator.geolocation.watchPosition(updateLocation, (err) => console.warn(err.message), { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [activeIncident?.id]);

  // 2. Fetch Active Incident & Contacts
  const loadData = async () => {
    try {
      const incRes = await api.getActiveIncident();
      if (incRes.success && incRes.data) {
        setActiveIncident(incRes.data);
      } else {
        setActiveIncident(null);
      }

      const contactsRes = await api.getContacts();
      if (contactsRes.success) {
        setContacts(contactsRes.data);
      }
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 3. Real-time Socket.IO Listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('incident:created', ({ incident }) => {
      if (incident.userId === user?.id) {
        setActiveIncident(incident);
      }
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

    return () => {
      socket.off('incident:created');
      socket.off('incident:updated');
    };
  }, [socket, activeIncident?.id, user?.id]);

  // 4. Trigger SOS
  const handleTriggerSOS = async () => {
    setIsTriggeringSOS(true);
    try {
      const res = await api.createSOS({
        latitude: location.lat,
        longitude: location.lng,
        accuracy: location.accuracy,
        address: currentAddress || profile?.address || 'Current Mobile GPS Location',
        idempotencyKey: `sos-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
      });

      if (res.success && res.data) {
        setActiveIncident(res.data);
      }
    } catch (err: any) {
      alert(`SOS Error: ${err.message}`);
    } finally {
      setIsTriggeringSOS(false);
    }
  };

  // 5. Add Contact
  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName || !newContactPhone || !newContactEmail) return;

    try {
      const res = await api.addContact({
        name: newContactName,
        relationship: newContactRel,
        phone: newContactPhone,
        email: newContactEmail
      });

      if (res.success) {
        setContacts([...contacts, res.data]);
        setNewContactName('');
        setNewContactPhone('');
        setNewContactEmail('');
        setIsAddingContact(false);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 6. Verify Contact
  const handleVerifyContact = async (contactId: string) => {
    const code = verifyCodeInput[contactId];
    if (!code) return;

    try {
      const res = await api.verifyContact(contactId, code);
      if (res.success) {
        setContacts(contacts.map(c => c.id === contactId ? { ...c, isVerified: true, verificationCode: 'VERIFIED' } : c));
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 7. Delete Contact
  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Remove this trusted contact?')) return;
    try {
      await api.deleteContact(contactId);
      setContacts(contacts.filter(c => c.id !== contactId));
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Active Incident Warning Alert Banner */}
      {activeIncident && (
        <div className="p-4 rounded-xl bg-red-50 border-2 border-red-600 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center text-white flex-shrink-0 shadow-sm">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-red-950 uppercase tracking-tight">
                    Emergency Alert Active
                  </h2>
                  <StatusBadge status={activeIncident.status} size="sm" />
                </div>
                <p className="text-xs text-red-800 mt-0.5">
                  Nearest Police Station &amp; {contacts.filter(c => c.isVerified).length} Verified Contacts are monitoring your live location.
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right bg-white px-3 py-2 rounded-lg border border-red-200 text-xs">
              <div className="font-semibold text-slate-700 flex items-center sm:justify-end gap-1.5">
                <Radio className="w-3.5 h-3.5 text-red-600 animate-pulse" />
                Live GPS Vector
              </div>
              <div className="text-slate-600 font-mono text-[11px] mt-0.5 truncate max-w-xs">
                {currentAddress}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Woman Safety Shield
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
              {user?.name || 'Aditi Yadav'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            24/7 Emergency Dispatch, Continuous Hardware AI Surveillance &amp; Verified Guardian Network
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium">
            <MapPin className="w-3.5 h-3.5 text-blue-700" />
            <span className="truncate max-w-xs">{currentAddress}</span>
          </span>
        </div>
      </div>

      {/* Main Grid: Left Column (SOS & Sensors) | Right Column (Map & Contacts) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): SOS Panic Card + Camera & Audio Monitors */}
        <div className="lg:col-span-7 space-y-6">
          {/* SOS Panic Trigger Card */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Emergency Panic Trigger</h3>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                Direct CAD Dispatch Line
              </span>
            </div>

            <SOSButton
              onTriggerSOS={handleTriggerSOS}
              isTriggering={isTriggeringSOS}
              disabled={Boolean(activeIncident && activeIncident.status !== 'RESOLVED')}
            />
          </div>

          {/* Real-time Hardware Sensors Row: Camera & Microphone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CameraStream latitude={location.lat} longitude={location.lng} />
            <AudioVisualizer
              latitude={location.lat}
              longitude={location.lng}
              onAutoEmergencyTriggered={loadData}
            />
          </div>
        </div>

        {/* Right Column (5 cols): Google Tactical Map & Trusted Contacts */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Google Map Preview */}
          <div className="h-64 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
            <LeafletMap
              center={[location.lat, location.lng]}
              zoom={16}
              victimLocation={{
                lat: location.lat,
                lng: location.lng,
                name: user?.name,
                address: currentAddress
              }}
            />
          </div>

          {/* Trusted Family Contacts Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Trusted Family Contacts</h3>
              </div>
              <button
                onClick={() => setIsAddingContact(!isAddingContact)}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition flex items-center gap-1 shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {isAddingContact ? 'Cancel' : 'Add Contact'}
              </button>
            </div>

            {/* Add Contact Form */}
            {isAddingContact && (
              <form onSubmit={handleAddContact} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-900">Add Verified Emergency Contact</h4>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    className="p-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <select
                    value={newContactRel}
                    onChange={(e) => setNewContactRel(e.target.value)}
                    className="p-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Brother">Brother</option>
                    <option value="Sister">Sister</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Friend">Friend</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    placeholder="Phone (+91...)"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    className="p-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    className="p-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition"
                >
                  Save &amp; Generate Verification Code
                </button>
              </form>
            )}

            {/* Contacts List */}
            <div className="space-y-2">
              {contacts.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No trusted contacts registered yet.</p>
              ) : (
                contacts.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{c.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 font-medium border border-slate-200">
                          {c.relationship}
                        </span>
                        {c.isVerified ? (
                          <StatusBadge status="VERIFIED" size="sm" />
                        ) : (
                          <StatusBadge status="PENDING" label={`Code: ${c.verificationCode || '482910'}`} size="sm" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">{c.phone} | {c.email}</div>

                      {!c.isVerified && (
                        <div className="flex items-center gap-1.5 pt-1.5">
                          <input
                            type="text"
                            placeholder="Enter 6-digit code"
                            value={verifyCodeInput[c.id] || ''}
                            onChange={(e) => setVerifyCodeInput({ ...verifyCodeInput, [c.id]: e.target.value })}
                            className="px-2 py-1 rounded bg-white border border-slate-300 text-xs text-slate-900 w-28 font-mono"
                          />
                          <button
                            onClick={() => handleVerifyContact(c.id)}
                            className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-[11px] font-semibold text-white transition"
                          >
                            Verify
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleDeleteContact(c.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-white transition"
                      title="Remove contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Emergency Medical Profile Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-100">
              Emergency Medical Record
            </h3>
            <div className="text-xs text-slate-700 space-y-1.5 pt-1">
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">Blood Group:</span>
                <span className="font-bold text-slate-900">{profile?.bloodGroup || 'B+'}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">Medical Notes:</span>
                <span className="font-medium text-slate-800">{profile?.medicalNotes || 'Asthmatic (carries inhaler)'}</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block mb-0.5">Emergency Dispatch Notes:</span>
                <p className="text-[11px] text-slate-600 leading-normal">
                  {profile?.emergencyInstructions || 'Notify primary contact immediately upon alert.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
