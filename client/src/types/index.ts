export type UserRole = 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN';
export type IncidentType = 'SOS' | 'AUDIO_EMERGENCY' | 'AI_SAFETY_EVENT';
export type IncidentSource = 'USER_SOS' | 'AUDIO' | 'AI' | 'DEMO';
export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'CREATED' | 'ACKNOWLEDGED' | 'DISPATCHED' | 'RESPONDING' | 'RESOLVED' | 'CANCELLED';

export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

export interface UserProfile {
  id: string;
  userId: string;
  avatarUrl?: string;
  address?: string;
  bloodGroup?: string;
  medicalNotes?: string;
  emergencyInstructions?: string;
}

export interface PoliceOfficer {
  id: string;
  userId: string;
  badgeNumber: string;
  precinct: string;
  rank: string;
  stationName: string;
  currentLat?: number;
  currentLng?: number;
  isOnDuty: boolean;
}

export interface TrustedContact {
  id: string;
  userId: string;
  contactUserId?: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  notificationPreference: string;
  isVerified: boolean;
  isActive: boolean;
  verificationCode?: string;
  createdAt: string;
}

export interface IncidentRecipient {
  id: string;
  incidentId: string;
  recipientType: 'POLICE' | 'FAMILY';
  recipientId: string;
  recipientName?: string;
  recipientPhone?: string;
  recipientEmail?: string;
  deliveryStatus: string;
  deliveredAt?: string;
  acknowledgedAt?: string;
}

export interface IncidentEvent {
  id: string;
  incidentId: string;
  eventType: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface LocationBreadcrumb {
  id: string;
  incidentId?: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  recordedAt: string;
}

export interface Incident {
  id: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  type: IncidentType;
  source: IncidentSource;
  severity: IncidentSeverity;
  status: IncidentStatus;
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  description?: string;
  createdAt: string;
  acknowledgedAt?: string;
  dispatchedAt?: string;
  respondingAt?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  recipients?: IncidentRecipient[];
  events?: IncidentEvent[];
  locations?: LocationBreadcrumb[];
}

export interface PoliceActionLog {
  id: string;
  incidentId: string;
  officerId: string;
  officerName: string;
  action: 'ACKNOWLEDGE' | 'DISPATCH' | 'RESPOND' | 'RESOLVE' | 'NOTE';
  notes?: string;
  createdAt: string;
}

export interface SafeRouteOption {
  id: string;
  name: string;
  distanceKm: number;
  durationMinutes: number;
  safetyScore: number;
  safetyLevel: 'HIGHER_SAFETY' | 'MODERATE_SAFETY' | 'CAUTION_ADVISED';
  riskFactors: string[];
  waypoints: [number, number][];
  isRecommended: boolean;
}

export interface HeatmapGridCell {
  gridId: string;
  centerLat: number;
  centerLng: number;
  weight: number;
  incidentCount: number;
  severityScore: number;
}

export interface RiskZone {
  id: string;
  name: string;
  description: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  latitude: number;
  longitude: number;
  radiusMeters: number;
  timeOfDayRisk?: string;
}
