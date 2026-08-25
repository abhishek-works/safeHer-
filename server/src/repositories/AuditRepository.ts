import { db } from '../config/database.js';
import { AuditLog, PoliceActionLog } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export class AuditRepository {
  async logAction(action: Omit<AuditLog, 'id' | 'createdAt'>): Promise<void> {
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    await db.query(
      `INSERT INTO audit_logs (id, user_id, action, resource, resource_id, ip_address, details, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, action.userId || null, action.action, action.resource, action.resourceId || null, action.ipAddress || null, action.details ? JSON.stringify(action.details) : null, createdAt]
    );
  }

  async logPoliceAction(action: PoliceActionLog): Promise<void> {
    await db.query(
      `INSERT INTO police_actions (id, incident_id, officer_id, officer_name, action, notes, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [action.id, action.incidentId, action.officerId, action.officerName, action.action, action.notes || null, action.createdAt]
    );
  }

  async getRecentAuditLogs(limit = 100): Promise<AuditLog[]> {
    const res = await db.query<any>('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1', [limit]);
    return res.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      action: r.action,
      resource: r.resource,
      resourceId: r.resource_id,
      ipAddress: r.ip_address,
      details: r.details ? JSON.parse(r.details) : undefined,
      createdAt: r.created_at
    }));
  }

  async getPoliceActionsForIncident(incidentId: string): Promise<PoliceActionLog[]> {
    const res = await db.query<any>('SELECT * FROM police_actions WHERE incident_id = $1 ORDER BY created_at ASC', [incidentId]);
    return res.rows.map(r => ({
      id: r.id,
      incidentId: r.incident_id,
      officerId: r.officer_id,
      officerName: r.officer_name,
      action: r.action,
      notes: r.notes,
      createdAt: r.created_at
    }));
  }
}

export const auditRepository = new AuditRepository();
