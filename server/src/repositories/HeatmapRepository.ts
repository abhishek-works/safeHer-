import { db } from '../config/database.js';
import { HistoricalIncident, RiskZone } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export class HeatmapRepository {
  async getHistoricalIncidents(timeFilterHours?: number, category?: string): Promise<HistoricalIncident[]> {
    let sql = 'SELECT * FROM historical_incidents WHERE 1=1';
    const params: any[] = [];
    let idx = 1;

    if (timeFilterHours && timeFilterHours > 0) {
      const sinceDate = new Date(Date.now() - timeFilterHours * 3600 * 1000).toISOString();
      sql += ` AND timestamp >= $${idx++}`;
      params.push(sinceDate);
    }

    if (category && category !== 'ALL') {
      sql += ` AND category = $${idx++}`;
      params.push(category);
    }

    sql += ' ORDER BY timestamp DESC';

    const res = await db.query<any>(sql, params);
    return res.rows.map(r => ({
      id: r.id,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      category: r.category,
      severity: r.severity,
      timestamp: r.timestamp,
      source: r.source,
      description: r.description
    }));
  }

  async getRiskZones(): Promise<RiskZone[]> {
    const res = await db.query<any>('SELECT * FROM risk_zones ORDER BY created_at DESC');
    return res.rows.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      riskLevel: r.risk_level,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      radiusMeters: Number(r.radius_meters),
      polygonGeojson: r.polygon_geojson,
      timeOfDayRisk: r.time_of_day_risk,
      createdAt: r.created_at
    }));
  }

  async bulkInsertHistorical(records: Array<Omit<HistoricalIncident, 'id'>>): Promise<number> {
    let inserted = 0;
    for (const rec of records) {
      await db.query(
        `INSERT INTO historical_incidents (id, latitude, longitude, category, severity, timestamp, source, description)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [uuidv4(), rec.latitude, rec.longitude, rec.category, rec.severity, rec.timestamp, rec.source || 'BULK_IMPORT', rec.description || null]
      );
      inserted++;
    }
    return inserted;
  }
}

export const heatmapRepository = new HeatmapRepository();
