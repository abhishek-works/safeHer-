import { db } from '../config/database.js';
import { Incident, IncidentRecipient, IncidentEvent, IncidentStatus, IncidentType, IncidentSeverity } from '../types/index.js';

export class IncidentRepository {
  async createIncident(incident: Incident): Promise<Incident> {
    await db.query(
      `INSERT INTO incidents (id, user_id, type, source, severity, status, latitude, longitude, accuracy, address, description, idempotency_key, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        incident.id,
        incident.userId,
        incident.type,
        incident.source,
        incident.severity,
        incident.status,
        incident.latitude,
        incident.longitude,
        incident.accuracy || null,
        incident.address || null,
        incident.description || null,
        incident.idempotencyKey || null,
        incident.createdAt
      ]
    );

    // Initial event
    await this.addIncidentEvent(incident.id, 'INCIDENT_CREATED', `Emergency ${incident.type} triggered via ${incident.source}`, {
      latitude: incident.latitude,
      longitude: incident.longitude,
      severity: incident.severity
    });

    return incident;
  }

  async findById(id: string): Promise<Incident | null> {
    const res = await db.query<any>(
      `SELECT i.*, u.name as user_name, u.phone as user_phone 
        FROM incidents i 
        LEFT JOIN users u ON i.user_id = u.id 
        WHERE i.id = $1`,
      [id]
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    const incident = this.mapRow(r);

    // Populate recipients and events
    incident.recipients = await this.getRecipients(id);
    incident.events = await this.getEvents(id);
    return incident;
  }

  async findActiveByUserId(userId: string): Promise<Incident | null> {
    // 1. Direct active incident for this user
    let res = await db.query<any>(
      `SELECT i.*, u.name as user_name, u.phone as user_phone 
        FROM incidents i 
        LEFT JOIN users u ON i.user_id = u.id 
        WHERE i.user_id = $1 AND i.status NOT IN ('RESOLVED', 'CANCELLED') 
        ORDER BY i.created_at DESC LIMIT 1`,
      [userId]
    );

    // 2. If no direct active incident, check if user is a linked family trusted contact
    if (res.rows.length === 0) {
      res = await db.query<any>(
        `SELECT i.*, u.name as user_name, u.phone as user_phone 
          FROM incidents i 
          JOIN users u ON i.user_id = u.id 
          JOIN trusted_contacts tc ON tc.user_id = i.user_id 
          WHERE tc.contact_user_id = $1 
            AND tc.is_verified = 1 
            AND tc.is_active = 1 
            AND i.status NOT IN ('RESOLVED', 'CANCELLED') 
          ORDER BY i.created_at DESC LIMIT 1`,
        [userId]
      );
    }

    if (res.rows.length === 0) return null;
    const incident = this.mapRow(res.rows[0]);
    incident.recipients = await this.getRecipients(incident.id);
    incident.events = await this.getEvents(incident.id);
    return incident;
  }

  async findByIdempotencyKey(key: string): Promise<Incident | null> {
    const res = await db.query<any>('SELECT * FROM incidents WHERE idempotency_key = $1', [key]);
    if (res.rows.length === 0) return null;
    return this.mapRow(res.rows[0]);
  }

  async listActiveIncidents(): Promise<Incident[]> {
    const res = await db.query<any>(
      `SELECT i.*, u.name as user_name, u.phone as user_phone 
        FROM incidents i 
        LEFT JOIN users u ON i.user_id = u.id 
        WHERE i.status NOT IN ('RESOLVED', 'CANCELLED') 
        ORDER BY 
          CASE 
            WHEN i.severity = 'CRITICAL' THEN 1 
            WHEN i.severity = 'HIGH' THEN 2 
            WHEN i.severity = 'MEDIUM' THEN 3 
            ELSE 4 
          END ASC, 
          i.created_at DESC`
    );
    return res.rows.map(this.mapRow);
  }

  async listAllIncidents(limit = 50): Promise<Incident[]> {
    const res = await db.query<any>(
      `SELECT i.*, u.name as user_name, u.phone as user_phone 
        FROM incidents i 
        LEFT JOIN users u ON i.user_id = u.id 
        ORDER BY i.created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(this.mapRow);
  }

  async updateStatus(
    id: string,
    status: IncidentStatus,
    extra: { acknowledgedAt?: string; dispatchedAt?: string; respondingAt?: string; resolvedAt?: string; notes?: string } = {}
  ): Promise<void> {
    const fields: string[] = ['status = $1'];
    const values: any[] = [status];
    let idx = 2;

    if (extra.acknowledgedAt) { fields.push(`acknowledged_at = $${idx++}`); values.push(extra.acknowledgedAt); }
    if (extra.dispatchedAt) { fields.push(`dispatched_at = $${idx++}`); values.push(extra.dispatchedAt); }
    if (extra.respondingAt) { fields.push(`responding_at = $${idx++}`); values.push(extra.respondingAt); }
    if (extra.resolvedAt) { fields.push(`resolved_at = $${idx++}`); values.push(extra.resolvedAt); }
    if (extra.notes) { fields.push(`resolution_notes = $${idx++}`); values.push(extra.notes); }

    values.push(id);
    await db.query(`UPDATE incidents SET ${fields.join(', ')} WHERE id = $${idx}`, values);
  }

  async addRecipient(recipient: IncidentRecipient): Promise<void> {
    await db.query(
      `INSERT INTO incident_recipients (id, incident_id, recipient_type, recipient_id, recipient_name, recipient_phone, recipient_email, delivery_status, delivered_at, acknowledged_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        recipient.id,
        recipient.incidentId,
        recipient.recipientType,
        recipient.recipientId,
        recipient.recipientName || null,
        recipient.recipientPhone || null,
        recipient.recipientEmail || null,
        recipient.deliveryStatus || 'SENT',
        recipient.deliveredAt || new Date().toISOString(),
        recipient.acknowledgedAt || null
      ]
    );
  }

  async getRecipients(incidentId: string): Promise<IncidentRecipient[]> {
    const res = await db.query<any>('SELECT * FROM incident_recipients WHERE incident_id = $1', [incidentId]);
    return res.rows.map(r => ({
      id: r.id,
      incidentId: r.incident_id,
      recipientType: r.recipient_type,
      recipientId: r.recipient_id,
      recipientName: r.recipient_name,
      recipientPhone: r.recipient_phone,
      recipientEmail: r.recipient_email,
      deliveryStatus: r.delivery_status,
      deliveredAt: r.delivered_at,
      acknowledgedAt: r.acknowledged_at
    }));
  }

  async addIncidentEvent(incidentId: string, eventType: string, description: string, metadata?: Record<string, any>): Promise<IncidentEvent> {
    const event: IncidentEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      incidentId,
      eventType,
      description,
      metadata,
      createdAt: new Date().toISOString()
    };
    await db.query(
      `INSERT INTO incident_events (id, incident_id, event_type, description, metadata, created_at)
        VALUES ($1, $2, $3, $4, $5, $6)`,
      [event.id, event.incidentId, event.eventType, event.description, metadata ? JSON.stringify(metadata) : null, event.createdAt]
    );
    return event;
  }

  async getEvents(incidentId: string): Promise<IncidentEvent[]> {
    const res = await db.query<any>('SELECT * FROM incident_events WHERE incident_id = $1 ORDER BY created_at ASC', [incidentId]);
    return res.rows.map(r => ({
      id: r.id,
      incidentId: r.incident_id,
      eventType: r.event_type,
      description: r.description,
      metadata: r.metadata ? JSON.parse(r.metadata) : undefined,
      createdAt: r.created_at
    }));
  }

  private mapRow(r: any): Incident {
    return {
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userPhone: r.user_phone,
      type: r.type,
      source: r.source,
      severity: r.severity,
      status: r.status,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      accuracy: r.accuracy ? Number(r.accuracy) : undefined,
      address: r.address,
      description: r.description,
      idempotencyKey: r.idempotency_key,
      createdAt: r.created_at,
      acknowledgedAt: r.acknowledged_at,
      dispatchedAt: r.dispatched_at,
      respondingAt: r.responding_at,
      resolvedAt: r.resolved_at,
      resolutionNotes: r.resolution_notes
    };
  }
}

export const incidentRepository = new IncidentRepository();
