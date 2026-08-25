import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../config/database.js';
import { runSchemaMigrations } from '../database/schema.js';
import { runDatabaseSeed } from '../database/seed/seed.js';

const app = createApp();
let womanToken: string;
let policeToken: string;

beforeAll(async () => {
  await db.init();
  await runSchemaMigrations();
  await runDatabaseSeed();
  await db.query("UPDATE incidents SET status = 'RESOLVED' WHERE status NOT IN ('RESOLVED', 'CANCELLED')");

  const womanRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'aditi@safeher.local', password: 'AditiSafe2026!' });
  womanToken = womanRes.body.data.accessToken;

  const policeRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'inspector.sharma@police.gov.in', password: 'PoliceDuty2026!' });
  policeToken = policeRes.body.data.accessToken;
});

afterAll(async () => {
  await db.close();
});

describe('SOS & Incident Workflow Engine', () => {
  let createdIncidentId: string;

  it('should trigger an SOS emergency and create ONE incident with fanout recipients', async () => {
    const res = await request(app)
      .post('/api/incidents/sos')
      .set('Authorization', `Bearer ${womanToken}`)
      .send({
        latitude: 12.9716,
        longitude: 77.6412,
        accuracy: 8.5,
        address: 'MG Road Metro Station',
        idempotencyKey: `idemp-${Date.now()}`
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.type).toBe('SOS');
    expect(res.body.data.status).toBe('CREATED');
    expect(res.body.data.recipients.length).toBeGreaterThanOrEqual(2); // Police + Verified Family

    createdIncidentId = res.body.data.id;
  });

  it('should allow police to acknowledge the active incident', async () => {
    const res = await request(app)
      .post(`/api/police/incidents/${createdIncidentId}/acknowledge`)
      .set('Authorization', `Bearer ${policeToken}`)
      .send({ notes: 'Acknowledged at Central Police Desk. Dispatching unit.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ACKNOWLEDGED');
  });

  it('should allow police to dispatch officer and mark responding', async () => {
    const dispatchRes = await request(app)
      .post(`/api/police/incidents/${createdIncidentId}/dispatch`)
      .set('Authorization', `Bearer ${policeToken}`)
      .send({ notes: 'PCR-904 dispatched to MG Road Metro.' });

    expect(dispatchRes.status).toBe(200);
    expect(dispatchRes.body.data.status).toBe('DISPATCHED');

    const respondRes = await request(app)
      .post(`/api/police/incidents/${createdIncidentId}/respond`)
      .set('Authorization', `Bearer ${policeToken}`)
      .send({ notes: 'Officer arrived on scene.' });

    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.status).toBe('RESPONDING');
  });

  it('should allow police to resolve the incident with mandatory notes', async () => {
    const res = await request(app)
      .post(`/api/police/incidents/${createdIncidentId}/resolve`)
      .set('Authorization', `Bearer ${policeToken}`)
      .send({ resolutionNotes: 'Victim safe and escorted to security kiosk. False alarm resolved.' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('RESOLVED');
  });
});
