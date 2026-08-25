import { db } from '../config/database.js';
import { AIEvent } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

export class AIRiskRepository {
  async recordAIEvent(event: Omit<AIEvent, 'id'>): Promise<AIEvent> {
    const id = uuidv4();
    await db.query(
      `INSERT INTO ai_events (id, user_id, incident_id, timestamp, risk_level, risk_score, confidence, objects, reason_codes, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        event.userId,
        event.incidentId || null,
        event.timestamp,
        event.riskLevel,
        event.riskScore,
        event.confidence,
        JSON.stringify(event.objects || []),
        JSON.stringify(event.reasonCodes || []),
        event.metadata ? JSON.stringify(event.metadata) : null
      ]
    );
    return {
      id,
      ...event
    };
  }

  async getRecentEventsForUser(userId: string, secondsWindow = 30): Promise<AIEvent[]> {
    const thresholdTime = new Date(Date.now() - secondsWindow * 1000).toISOString();
    const res = await db.query<any>(
      'SELECT * FROM ai_events WHERE user_id = $1 AND timestamp >= $2 ORDER BY timestamp DESC',
      [userId, thresholdTime]
    );
    return res.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      incidentId: r.incident_id,
      timestamp: r.timestamp,
      riskLevel: r.risk_level,
      riskScore: Number(r.risk_score),
      confidence: Number(r.confidence),
      objects: r.objects ? JSON.parse(r.objects) : [],
      reasonCodes: r.reason_codes ? JSON.parse(r.reason_codes) : [],
      metadata: r.metadata ? JSON.parse(r.metadata) : undefined
    }));
  }
}

export const aiRiskRepository = new AIRiskRepository();
