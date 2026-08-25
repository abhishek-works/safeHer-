export type UserRole = 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN';

export type IncidentType = 'SOS' | 'AUDIO_EMERGENCY' | 'AI_SAFETY_EVENT';
export type IncidentSource = 'USER_SOS' | 'AUDIO' | 'AI' | 'DEMO';
export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'CREATED' | 'ACKNOWLEDGED' | 'DISPATCHED' | 'RESPONDING' | 'RESOLVED' | 'CANCELLED';

export type RecipientType = 'POLICE' | 'FAMILY';
export type DeliveryStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'ACKNOWLEDGED';

export type AIRiskLevel = 'NORMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AIReasonCode = 
  | 'PERSON_APPROACHING'
  | 'RAPID_APPROACH'
  | 'PROLONGED_PROXIMITY'
  | 'FALL_DETECTED'
  | 'FIGHTING_DETECTED'
  | 'STRUGGLE_DETECTED'
  | 'CHASE_DETECTED'
  | 'WEAPON_DETECTED'
  | 'DISTRESS_AUDIO'
  | 'REPEATED_HELP';

export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: UserRole;
  passwordHash?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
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
  userId: string; // The woman who added this contact
  contactUserId?: string; // If registered as a user
  name: string;
  relationship: string;
  phone: string;
  email: string;
  notificationPreference: 'ALL' | 'SMS' | 'EMAIL' | 'PUSH';
  isVerified: boolean;
  isActive: boolean;
  verificationCode?: string;
  createdAt: string;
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
  idempotencyKey?: string;
  createdAt: string;
  acknowledgedAt?: string;
  dispatchedAt?: string;
  respondingAt?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  recipients?: IncidentRecipient[];
  events?: IncidentEvent[];
  aiEvents?: AIEvent[];
  locations?: LocationBreadcrumb[];
}

export interface IncidentRecipient {
  id: string;
  incidentId: string;
  recipientType: RecipientType;
  recipientId: string;
  recipientName?: string;
  recipientPhone?: string;
  recipientEmail?: string;
  deliveryStatus: DeliveryStatus;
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

export interface AIEvent {
  id: string;
  userId: string;
  incidentId?: string;
  timestamp: string;
  riskLevel: AIRiskLevel;
  riskScore: number; // 0-100
  confidence: number; // 0-1
  objects: string[];
  reasonCodes: AIReasonCode[];
  metadata?: Record<string, any>;
}

export interface RiskZone {
  id: string;
  name: string;
  description: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  latitude: number;
  longitude: number;
  radiusMeters: number;
  polygonGeojson?: string;
  timeOfDayRisk?: string;
  createdAt: string;
}

export interface HistoricalIncident {
  id: string;
  latitude: number;
  longitude: number;
  category: 'SOS' | 'AI_SAFETY_EVENT' | 'AUDIO_EMERGENCY' | 'VIOLENCE' | 'THEFT' | 'OTHER';
  severity: IncidentSeverity;
  timestamp: string;
  source: string;
  description?: string;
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

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  details?: Record<string, any>;
  createdAt: string;
}

export interface SafeRouteOption {
  id: string;
  name: string;
  distanceKm: number;
  durationMinutes: number;
  safetyScore: number; // 0-100 (100 = highest safety)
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
