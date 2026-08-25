const DEFAULT_PROD_BACKEND = 'https://safeher-backend-t1fb.onrender.com';
const BASE_URL = import.meta.env.VITE_API_URL || 
  (typeof window !== 'undefined' && window.location.hostname.includes('render.com') ? `${DEFAULT_PROD_BACKEND}/api` : '/api');
const DIRECT_BACKEND_URL = (typeof window !== 'undefined' && window.location.hostname.includes('render.com'))
  ? `${DEFAULT_PROD_BACKEND}/api`
  : 'http://localhost:5000/api';

export async function apiRequest<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('safeher_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });
  } catch (netErr: any) {
    // If relative proxy failed, try direct connection to backend on port 5000
    try {
      res = await fetch(`${DIRECT_BACKEND_URL}${endpoint}`, {
        ...options,
        headers
      });
    } catch (fallbackErr: any) {
      throw new Error('Unable to connect to SafeHer backend server. Please ensure the backend is running on port 5000 (run: cd server && npm run dev).');
    }
  }

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch (jsonErr) {
    if (!res.ok) {
      throw new Error(`Server returned status ${res.status}: ${res.statusText || 'Backend offline'}. Ensure backend is running.`);
    }
    throw new Error('Invalid JSON response received from server.');
  }

  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials: any) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (data: any) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => apiRequest('/auth/me'),

  // Incidents & SOS
  createSOS: (payload: any) => apiRequest('/incidents/sos', { method: 'POST', body: JSON.stringify(payload) }),
  getActiveIncident: () => apiRequest('/incidents/active'),
  getIncidentDetails: (id: string) => apiRequest(`/incidents/${id}`),

  // Police
  getPoliceActiveIncidents: () => apiRequest('/police/incidents/active'),
  getPoliceAllIncidents: () => apiRequest('/police/incidents/all'),
  acknowledgeIncident: (id: string, notes?: string) => apiRequest(`/police/incidents/${id}/acknowledge`, { method: 'POST', body: JSON.stringify({ notes }) }),
  dispatchOfficer: (id: string, notes?: string) => apiRequest(`/police/incidents/${id}/dispatch`, { method: 'POST', body: JSON.stringify({ notes }) }),
  markResponding: (id: string, notes?: string) => apiRequest(`/police/incidents/${id}/respond`, { method: 'POST', body: JSON.stringify({ notes }) }),
  resolveIncident: (id: string, resolutionNotes: string) => apiRequest(`/police/incidents/${id}/resolve`, { method: 'POST', body: JSON.stringify({ resolutionNotes }) }),

  // Trusted Contacts
  getContacts: () => apiRequest('/contacts'),
  addContact: (data: any) => apiRequest('/contacts', { method: 'POST', body: JSON.stringify(data) }),
  updateContact: (id: string, data: any) => apiRequest(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContact: (id: string) => apiRequest(`/contacts/${id}`, { method: 'DELETE' }),
  verifyContact: (id: string, code: string) => apiRequest(`/contacts/${id}/verify`, { method: 'POST', body: JSON.stringify({ code }) }),

  // AI & Streaming
  sendVisionFrame: (data: any) => apiRequest('/ai/vision-stream', { method: 'POST', body: JSON.stringify(data) }),
  sendAudioStream: (data: any) => apiRequest('/ai/audio-stream', { method: 'POST', body: JSON.stringify(data) }),
  getAIHealth: () => apiRequest('/ai/health'),
  setMockScenario: (scenario: string | null) => apiRequest('/ai/mock-scenario', { method: 'POST', body: JSON.stringify({ scenario }) }),

  // SafeMap & Heatmap
  getSafeRoutes: (originLat: number, originLng: number, destLat: number, destLng: number) =>
    apiRequest(`/safemap/routes?originLat=${originLat}&originLng=${originLng}&destLat=${destLat}&destLng=${destLng}`),
  getRiskZones: () => apiRequest('/safemap/risk-zones'),
  getHeatmap: (timeFilter?: string, category?: string) =>
    apiRequest(`/heatmap?timeFilter=${timeFilter || 'all'}&category=${category || 'ALL'}`),

  // Admin
  getAdminStats: () => apiRequest('/admin/stats'),
  getAdminUsers: () => apiRequest('/admin/users'),
  getAdminIncidents: () => apiRequest('/admin/incidents'),
  triggerDemoScenario: (scenario: string, targetUserId?: string) =>
    apiRequest('/admin/demo', { method: 'POST', body: JSON.stringify({ scenario, targetUserId }) }),
  importCSVData: (csvContent: string) => apiRequest('/admin/import-csv', { method: 'POST', body: JSON.stringify({ csvContent }) }),
  clearActiveIncidents: () => apiRequest('/admin/clear-incidents', { method: 'POST' })
};
