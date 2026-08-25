import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { AdminPersonaIcon, WomanPersonaIcon, PolicePersonaIcon, FamilyPersonaIcon } from '../components/BrandIcons';
import { Activity, PlayCircle, FileSpreadsheet, Upload, RefreshCw, Server, ShieldCheck, Users, AlertTriangle } from 'lucide-react';

export const AdminPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [csvText, setCsvText] = useState(`latitude,longitude,category,severity,timestamp,description
12.9730,77.6380,SOS,HIGH,2026-08-20T22:00:00.000Z,Admin imported incident test
12.9810,77.6420,AI_SAFETY_EVENT,CRITICAL,2026-08-21T23:30:00.000Z,Simulated high danger cluster`);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [demoStatus, setDemoStatus] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'DEMO' | 'STATS' | 'USERS' | 'CSV'>('DEMO');

  const loadAdminData = async () => {
    try {
      const statsRes = await api.getAdminStats();
      if (statsRes.success) setStats(statsRes.data);

      const usersRes = await api.getAdminUsers();
      if (usersRes.success) setUsers(usersRes.data);
    } catch (err) {
      console.error('Admin data fetch failed:', err);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleTriggerDemo = async (scenario: string) => {
    setDemoStatus(`Dispatching '${scenario}' across real-time system...`);
    try {
      const res = await api.triggerDemoScenario(scenario, 'usr-woman-aditi-01');
      if (res.success) {
        setDemoStatus(`✅ Successfully triggered '${scenario}'. Event broadcasted to Police CAD and Family Guardians.`);
        loadAdminData();
      }
    } catch (err: any) {
      setDemoStatus(`❌ Demo trigger failed: ${err.message}`);
    }
  };

  const handleClearIncidents = async () => {
    setDemoStatus('Resetting all active emergency incidents...');
    try {
      const res = await api.clearActiveIncidents();
      if (res.success) {
        setDemoStatus('✅ CAD Queue Cleared: All active demo and test incidents have been cleanly resolved.');
        loadAdminData();
      }
    } catch (err: any) {
      setDemoStatus(`❌ Reset failed: ${err.message}`);
    }
  };

  const handleCSVImport = async () => {
    setImportStatus('Validating and importing historical dataset...');
    try {
      const res = await api.importCSVData(csvText);
      if (res.success) {
        setImportStatus(`✅ Imported ${res.data.importedCount} historical records successfully!`);
        loadAdminData();
      }
    } catch (err: any) {
      setImportStatus(`❌ Import error: ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            System Administration &amp; Simulation Suite
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Deterministic CAD Simulation, Operational Telemetry &amp; Historical Dataset Ingestion
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm text-xs font-semibold">
          <button
            onClick={() => setActiveTab('DEMO')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'DEMO' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Simulation Suite
          </button>
          <button
            onClick={() => setActiveTab('STATS')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'STATS' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            System Health
          </button>
          <button
            onClick={() => setActiveTab('USERS')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'USERS' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Personas ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('CSV')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'CSV' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Dataset Ingestion
          </button>
        </div>
      </div>

      {activeTab === 'DEMO' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                Deterministic Emergency Scenarios
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-2">
                Simulated Public Safety Events
              </h2>
              <p className="text-xs text-slate-600 leading-normal max-w-3xl mt-0.5">
                Every scenario below triggers real database transactions, calculates nearest-police CAD routing, and delivers live Socket.IO broadcasts across all connected screens.
              </p>
            </div>

            {demoStatus && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs font-mono text-blue-900">
                {demoStatus}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">1. Emergency SOS Panic (3s)</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Simulates user holding 3-second SOS. Generates 1 emergency incident, fans out to Nearest Police Station + Verified Guardians.
                  </p>
                </div>
                <button
                  onClick={() => handleTriggerDemo('DEMO_SOS')}
                  className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" /> Trigger Demo SOS
                </button>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">2. Acoustic 3x HELP Event</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Simulates 3 consecutive HELP distress acoustic triggers within sliding 15s window.
                  </p>
                </div>
                <button
                  onClick={() => handleTriggerDemo('DEMO_HELP_3X')}
                  className="w-full py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" /> Trigger Audio 3x HELP
                </button>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">3. AI Rapid Approach</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Sets AI vision stream to detect RAPID_APPROACH trajectory with medium risk score.
                  </p>
                </div>
                <button
                  onClick={() => handleTriggerDemo('DEMO_AI_APPROACH')}
                  className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" /> Set AI Approach
                </button>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">4. AI Struggle Signal</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Sets vision stream to STRUGGLE_DETECTED pattern with elevated risk warning.
                  </p>
                </div>
                <button
                  onClick={() => handleTriggerDemo('DEMO_AI_STRUGGLE')}
                  className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" /> Set AI Struggle
                </button>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">5. AI Critical Fall Event</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Triggers automated safety incident escalation due to persistent CRITICAL risk (FIGHT + FALL).
                  </p>
                </div>
                <button
                  onClick={() => handleTriggerDemo('DEMO_AI_CRITICAL')}
                  className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" /> Trigger AI Critical SOS
                </button>
              </div>

              <div className="p-4 rounded-lg bg-red-50 border border-red-200 space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-red-900">7. Clear Active CAD Queue</h4>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Resolves and closes all open test/demo incidents so Police and Family queues start 100% clean.
                  </p>
                </div>
                <button
                  onClick={handleClearIncidents}
                  className="w-full py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <RefreshCw className="w-4 h-4" /> Reset CAD Queue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'STATS' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">Total Registered Users</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalUsers}</div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">Active Incidents</span>
            <div className="text-2xl font-bold text-red-600 mt-1">{stats.activeIncidentsCount}</div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">Historical Incident Records</span>
            <div className="text-2xl font-bold text-blue-700 mt-1">{stats.totalHistoricalIncidents}</div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">AI Inference Engine</span>
            <div className="text-xs font-semibold text-emerald-700 mt-2">{stats.aiProviderStatus}</div>
          </div>
        </div>
      )}

      {activeTab === 'USERS' && (
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-slate-900 pb-2 border-b border-slate-100">
            Registered Personas &amp; Authorities
          </h3>
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  {u.role === 'WOMAN' && <WomanPersonaIcon className="w-5 h-5 text-blue-700" />}
                  {u.role === 'POLICE' && <PolicePersonaIcon className="w-5 h-5 text-blue-700" />}
                  {u.role === 'FAMILY' && <FamilyPersonaIcon className="w-5 h-5 text-blue-700" />}
                  {u.role === 'ADMIN' && <AdminPersonaIcon className="w-5 h-5 text-blue-700" />}
                  <div>
                    <div className="font-bold text-slate-900">{u.name} ({u.email})</div>
                    <div className="text-slate-500 font-mono text-[11px]">{u.phone}</div>
                  </div>
                </div>
                <StatusBadge status={u.role} size="sm" />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'CSV' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-blue-700" />
            Historical Police &amp; Crime Dataset Bulk Importer
          </h3>
          {importStatus && (
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs font-mono text-blue-900">
              {importStatus}
            </div>
          )}
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            onClick={handleCSVImport}
            className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition flex items-center gap-2 shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Validate &amp; Import CSV Dataset
          </button>
        </div>
      )}
    </div>
  );
};
