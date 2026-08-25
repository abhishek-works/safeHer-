import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../config/database.js';
import { runSchemaMigrations } from '../database/schema.js';
import { runDatabaseSeed } from '../database/seed/seed.js';

const app = createApp();

beforeAll(async () => {
  await db.init();
  await runSchemaMigrations();
  await runDatabaseSeed();
});

afterAll(async () => {
  await db.close();
});

describe('SafeHer Auth & RBAC Suite', () => {
  it('should login default woman account with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aditi@safeher.local',
        password: 'AditiSafe2026!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('WOMAN');
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('should reject login with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aditi@safeher.local',
        password: 'WrongPassword!'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should register a new woman user and generate JWT tokens', async () => {
    const uniqueEmail = `user_${Date.now()}@safeher.local`;
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Kavita Sen',
        email: uniqueEmail,
        phone: '+919876500000',
        password: 'KavitaPassword2026!',
        role: 'WOMAN'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(uniqueEmail);
    expect(res.body.data.accessToken).toBeDefined();
  });
});
