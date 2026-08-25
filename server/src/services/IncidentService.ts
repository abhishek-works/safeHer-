import { v4 as uuidv4 } from 'uuid';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { trustedContactRepository } from '../repositories/TrustedContactRepository.js';
import { userRepository } from '../repositories/UserRepository.js';
import { locationRepository } from '../repositories/LocationRepository.js';
import { auditRepository } from '../repositories/AuditRepository.js';
import { notificationService } from '../providers/notification/NotificationService.js';
import { MockPoliceDispatchProvider, findNearestPoliceStation } from '../providers/dispatch/MockPoliceDispatchProvider.js';
import { socketHub } from '../sockets/socketHub.js';
import { Incident, IncidentType, IncidentSource, IncidentSeverity, IncidentStatus, IncidentRecipient } from '../types/index.js';
import { logger } from '../utils/logger.js';

export class IncidentService {
  private dispatchProvider = new MockPoliceDispatchProvider();

  async createSOS(data: {
    userId: string;
    latitude: number;
    longitude: number;
    accuracy?: number;
    address?: string;
    description?: string;
    idempotencyKey?: string;
    type?: IncidentType;
    source?: IncidentSource;
    severity?: IncidentSeverity;
  }): Promise<Incident> {
    if (data.idempotencyKey) {
      const existing = await incidentRepository.findByIdempotencyKey(data.idempotencyKey);
      if (existing) {
        logger.info(`Returning idempotent SOS incident: ${existing.id}`);
        return existing;
      }
    }

    const existingActive = await incidentRepository.findActiveByUserId(data.userId);
    if (existingActive) {
      logger.info(`Active incident ${existingActive.id} already exists for user ${data.userId}. Updating location.`);
      await incidentRepository.addIncidentEvent(
        existingActive.id,
        'SOS_RETRIGGERED',
        `User re-triggered SOS signal. Location updated.`,
        { latitude: data.latitude, longitude: data.longitude }
      );
      await locationRepository.recordLocation({
        userId: data.userId,
        incidentId: existingActive.id,
        latitude: data.latitude,
        longitude: data.longitude,
        accuracy: data.accuracy
      });
      socketHub.broadcastIncidentStatusUpdate(existingActive.id, existingActive.status, {
        retriggered: true,
        latitude: data.latitude,
        longitude: data.longitude
      });
      return existingActive;
    }

    const user = await userRepository.findById(data.userId);
    if (!user) throw new Error('User not found.');

    const incidentId = `inc-${Date.now()}-${uuidv4().substring(0, 6)}`;
    const now = new Date().toISOString();

    const incident: Incident = {
      id: incidentId,
      userId: data.userId,
      userName: user.name,
      userPhone: user.phone,
      type: data.type || 'SOS',
      source: data.source || 'USER_SOS',
      severity: data.severity || 'CRITICAL',
      status: 'CREATED',
      latitude: data.latitude,
      longitude: data.longitude,
      accuracy: data.accuracy,
      address: data.address || `Near Lat ${data.latitude.toFixed(4)}, Lng ${data.longitude.toFixed(4)}`,
      description: data.description || 'Emergency SOS initiated via SafeHer Mobile Shield.',
      idempotencyKey: data.idempotencyKey,
      createdAt: now
    };

    await incidentRepository.createIncident(incident);

    await locationRepository.recordLocation({
      userId: data.userId,
      incidentId: incident.id,
      latitude: data.latitude,
      longitude: data.longitude,
      accuracy: data.accuracy
    });

    const verifiedContacts = await trustedContactRepository.findVerifiedByUserId(data.userId);
    const recipients: IncidentRecipient[] = [];

    const nearestStation = findNearestPoliceStation(data.latitude, data.longitude);

    recipients.push({
      id: uuidv4(),
      incidentId: incident.id,
      recipientType: 'POLICE',
      recipientId: nearestStation.id,
      recipientName: `${nearestStation.name} (${nearestStation.distanceKm}km • Unit ${nearestStation.patrolUnit})`,
      recipientPhone: nearestStation.phone,
      deliveryStatus: 'SENT',
      deliveredAt: now
    });

    const verifiedFamilyUserIds: string[] = [];
    for (const c of verifiedContacts) {
      recipients.push({
        id: uuidv4(),
        incidentId: incident.id,
        recipientType: 'FAMILY',
        recipientId: c.contactUserId || c.id,
        recipientName: c.name,
        recipientPhone: c.phone,
        recipientEmail: c.email,
        deliveryStatus: 'SENT',
        deliveredAt: now
      });
      if (c.contactUserId) {
        verifiedFamilyUserIds.push(c.contactUserId);
      }
    }

    for (const r of recipients) {
      await incidentRepository.addRecipient(r);
    }
    incident.recipients = recipients;

    try {
      const cadResult = await this.dispatchProvider.createEmergencyAlert(incident);
      await incidentRepository.addIncidentEvent(
        incident.id,
        'POLICE_CAD_TRANSMITTED',
        `Transmitted to ${cadResult.assignedPrecinct} | Ticket: ${cadResult.cadTicketNumber}`,
        cadResult
      );
    } catch (err: any) {
      logger.error('Police CAD transmission error:', err);
    }

    await notificationService.notifyIncidentCreated(incident, verifiedContacts);
    socketHub.broadcastIncidentCreated(incident, verifiedFamilyUserIds);

    await auditRepository.logAction({
      userId: user.id,
      action: 'INCIDENT_CREATED',
      resource: 'incidents',
      resourceId: incident.id,
      details: { type: incident.type, source: incident.source, severity: incident.severity }
    });

    return incident;
  }

  async getIncidentDetails(incidentId: string): Promise<Incident | null> {
    return incidentRepository.findById(incidentId);
  }

  async getActiveIncidentForUser(userId: string): Promise<Incident | null> {
    return incidentRepository.findActiveByUserId(userId);
  }

  async listActiveIncidents(): Promise<Incident[]> {
    return incidentRepository.listActiveIncidents();
  }

  async updateIncidentStatus(
    incidentId: string,
    officerId: string,
    status: IncidentStatus,
    notes?: string
  ): Promise<Incident> {
    const incident = await incidentRepository.findById(incidentId);
    if (!incident) throw new Error('Incident not found.');

    const now = new Date().toISOString();
    const updatePayload: any = { notes };

    if (status === 'ACKNOWLEDGED') updatePayload.acknowledgedAt = now;
    if (status === 'DISPATCHED') updatePayload.dispatchedAt = now;
    if (status === 'RESPONDING') updatePayload.respondingAt = now;
    if (status === 'RESOLVED') updatePayload.resolvedAt = now;

    await incidentRepository.updateStatus(incidentId, status, updatePayload);
    await incidentRepository.addIncidentEvent(incidentId, `STATUS_${status}`, notes || `Status changed to ${status}`, { officerId });

    if (status === 'ACKNOWLEDGED') {
      const action = await this.dispatchProvider.acknowledgeEmergency(incidentId, officerId, notes);
      await auditRepository.logPoliceAction(action);
    } else if (status === 'RESOLVED') {
      const action = await this.dispatchProvider.resolveEmergency(incidentId, officerId, notes || 'Resolved by police command.');
      await auditRepository.logPoliceAction(action);
    } else {
      const action = await this.dispatchProvider.updateEmergencyStatus(incidentId, officerId, status, notes);
      await auditRepository.logPoliceAction(action);
    }

    socketHub.broadcastIncidentStatusUpdate(incidentId, status, { officerId, notes, updatedAt: now });

    const updated = await incidentRepository.findById(incidentId);
    return updated!;
  }
}

export const incidentService = new IncidentService();
