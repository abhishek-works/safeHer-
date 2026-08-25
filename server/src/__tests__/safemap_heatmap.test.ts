import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../config/database.js';
import { runSchemaMigrations } from '../database/schema.js';
import { runDatabaseSeed } from '../database/seed/seed.js';

const app = createApp();
let womanToken: string;

beforeAll(async () => {
  await db.init();
  await runSchemaMigrations();
  await runDatabaseSeed();

  const womanRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'aditi@safeher.local', password: 'AditiSafe2026!' });
  womanToken = womanRes.body.data.accessToken;
});

afterAll(async () => {
  await db.close();
});

describe('SafeMap & Heatmap Aggregator', () => {
  it('should calculate safe routes and provide safety scoring comparison', async () => {
    const res = await request(app)
      .get('/api/safemap/routes?originLat=12.9716&originLng=77.6412&destLat=12.9785&destLng=77.6350')
      .set('Authorization', `Bearer ${womanToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.routes.length).toBe(3);
    expect(res.body.data.routes[0].safetyScore).toBeGreaterThan(0);
    expect(res.body.data.disclaimer).toBeDefined();
  });

  it('should return grid-aggregated privacy-preserving heatmap cells', async () => {
    const res = await request(app)
      .get('/api/heatmap?timeFilter=90d')
      .set('Authorization', `Bearer ${womanToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.cells).toBeDefined();
    expect(Array.isArray(res.body.data.cells)).toBe(true);
  });
});
