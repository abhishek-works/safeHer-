import { db } from '../config/database.js';
import { LocationBreadcrumb } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export class LocationRepository {
  async recordLocation(loc: Omit<LocationBreadcrumb, 'id' | 'recordedAt'>): Promise<LocationBreadcrumb> {
    const id = uuidv4();
    const recordedAt = new Date().toISOString();
    await db.query(
      `INSERT INTO locations (id, incident_id, user_id, latitude, longitude, accuracy, speed, heading, recorded_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, loc.incidentId || null, loc.userId, loc.latitude, loc.longitude, loc.accuracy || null, loc.speed || null, loc.heading || null, recordedAt]
    );
    return {
      id,
      ...loc,
      recordedAt
    };
  }

  async getIncidentLocationHistory(incidentId: string): Promise<LocationBreadcrumb[]> {
    const res = await db.query<any>('SELECT * FROM locations WHERE incident_id = $1 ORDER BY recorded_at ASC', [incidentId]);
    return res.rows.map(r => ({
      id: r.id,
      incidentId: r.incident_id,
      userId: r.user_id,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      accuracy: r.accuracy ? Number(r.accuracy) : undefined,
      speed: r.speed ? Number(r.speed) : undefined,
      heading: r.heading ? Number(r.heading) : undefined,
      recordedAt: r.recorded_at
    }));
  }

  async getLatestUserLocation(userId: string): Promise<LocationBreadcrumb | null> {
    const res = await db.query<any>('SELECT * FROM locations WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1', [userId]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      incidentId: r.incident_id,
      userId: r.user_id,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      accuracy: r.accuracy ? Number(r.accuracy) : undefined,
      speed: r.speed ? Number(r.speed) : undefined,
      heading: r.heading ? Number(r.heading) : undefined,
      recordedAt: r.recorded_at
    };
  }
}

export const locationRepository = new LocationRepository();
