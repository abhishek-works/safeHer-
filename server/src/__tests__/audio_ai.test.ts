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

describe('AI Inference & Audio Emergency Evaluation', () => {
  it('should report AI service health', async () => {
    const res = await request(app)
      .get('/api/ai/health')
      .set('Authorization', `Bearer ${womanToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.online).toBe(true);
  });

  it('should process ambient vision frame without false alarm', async () => {
    const res = await request(app)
      .post('/api/ai/vision-stream')
      .set('Authorization', `Bearer ${womanToken}`)
      .send({
        telemetry: { fps: 30, lux: 50 },
        latitude: 12.9716,
        longitude: 77.6412
      });

    expect(res.status).toBe(200);
    expect(res.body.data.riskLevel).toBe('NORMAL');
  });

  it('should trigger audio distress evaluation on high RMS sound', async () => {
    const res = await request(app)
      .post('/api/ai/audio-stream')
      .set('Authorization', `Bearer ${womanToken}`)
      .send({
        rmsVolume: 0.85,
        latitude: 12.9716,
        longitude: 77.6412
      });

    expect(res.status).toBe(200);
    expect(res.body.data.event).toBe('HELP');
  });
});
