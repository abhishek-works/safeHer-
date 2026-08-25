import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/database.js';
import { runSchemaMigrations } from '../schema.js';
import { hashPassword } from '../../utils/crypto.js';
import { logger } from '../../utils/logger.js';

export async function runDatabaseSeed(): Promise<void> {
  await db.init();
  await runSchemaMigrations();

  logger.info('Checking if database needs seeding...');
  const userCheck = await db.query('SELECT COUNT(*) as count FROM users');
  const count = parseInt(userCheck.rows[0]?.count || '0', 10);

  if (count > 0) {
    logger.info('Database already contains records. Skipping initial seed.');
    return;
  }

  logger.info('Seeding default test accounts and mock environment data...');

  const now = new Date().toISOString();
  const womanPass = await hashPassword('AditiSafe2026!');
  const policePass = await hashPassword('PoliceDuty2026!');
  const familyPass = await hashPassword('FamilySafe2026!');
  const adminPass = await hashPassword('AdminSecret2026!');

  // Fixed Demo IDs
  const womanUserId = 'usr-woman-aditi-01';
  const policeUserId = 'usr-police-sharma-02';
  const familyUserId = 'usr-family-rajesh-03';
  const adminUserId = 'usr-admin-safeher-04';

  // 1. Insert Users
  const users = [
    {
      id: womanUserId,
      email: 'aditi@safeher.local',
      phone: '+919876543210',
      name: 'Aditi Yadav',
      role: 'WOMAN',
      password_hash: womanPass,
      is_active: 1,
      created_at: now,
      updated_at: now
    },
    {
      id: policeUserId,
      email: 'inspector.sharma@police.gov.in',
      phone: '+911123456789',
      name: 'Inspector Vikram Rathore',
      role: 'POLICE',
      password_hash: policePass,
      is_active: 1,
      created_at: now,
      updated_at: now
    },
    {
      id: familyUserId,
      email: 'rajesh.father@family.local',
      phone: '+919811223344',
      name: 'Rajesh Yadav (Father)',
      role: 'FAMILY',
      password_hash: familyPass,
      is_active: 1,
      created_at: now,
      updated_at: now
    },
    {
      id: adminUserId,
      email: 'admin@safeher.local',
      phone: '+919900112233',
      name: 'SafeHer Admin Core',
      role: 'ADMIN',
      password_hash: adminPass,
      is_active: 1,
      created_at: now,
      updated_at: now
    }
  ];

  for (const u of users) {
    await db.query(
      `INSERT INTO users (id, email, phone, name, role, password_hash, is_active, created_at, updated_at) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [u.id, u.email, u.phone, u.name, u.role, u.password_hash, u.is_active, u.created_at, u.updated_at]
    );
  }

  // 2. User Profile for Woman
  await db.query(
    `INSERT INTO user_profiles (id, user_id, avatar_url, address, blood_group, medical_notes, emergency_instructions)
      VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      uuidv4(),
      womanUserId,
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      'Flat 402, Lotus Heights, Tech Park Road, Bengaluru',
      'B+',
      'Asthmatic (carries inhaler)',
      'Notify father and sister immediately. Preferred hospital: Manipal Hospital.'
    ]
  );

  // 3. Police Officer Record
  await db.query(
    `INSERT INTO police_officers (id, user_id, badge_number, precinct, rank, station_name, current_lat, current_lng, is_on_duty)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      uuidv4(),
      policeUserId,
      'BLR-PCR-904',
      'Central Tech Corridor Division',
      'Inspector',
      'Indiranagar Police Station & Command Hub',
      12.9716,
      77.6412,
      1
    ]
  );

  // 4. Trusted Contacts for Aditi (Father verified + Mother + Sister)
  const contacts = [
    {
      id: 'tc-rajesh-yadav-father',
      userId: womanUserId,
      contactUserId: familyUserId,
      name: 'Rajesh Yadav',
      relationship: 'Father',
      phone: '+919811223344',
      email: 'rajesh.father@family.local',
      notificationPreference: 'ALL',
      isVerified: 1,
      isActive: 1,
      verificationCode: 'VERIFIED',
      createdAt: now
    },
    {
      id: 'tc-sunita-yadav-mother',
      userId: womanUserId,
      contactUserId: null,
      name: 'Sunita Yadav',
      relationship: 'Mother',
      phone: '+919822334455',
      email: 'sunita.yadav@example.com',
      notificationPreference: 'ALL',
      isVerified: 1,
      isActive: 1,
      verificationCode: 'VERIFIED',
      createdAt: now
    },
    {
      id: 'tc-ananya-yadav-sister',
      userId: womanUserId,
      contactUserId: null,
      name: 'Ananya Yadav',
      relationship: 'Sister',
      phone: '+919833445566',
      email: 'ananya.sister@example.com',
      notificationPreference: 'SMS',
      isVerified: 0,
      isActive: 1,
      verificationCode: '482910',
      createdAt: now
    }
  ];

  for (const c of contacts) {
    await db.query(
      `INSERT INTO trusted_contacts (id, user_id, contact_user_id, name, relationship, phone, email, notification_preference, is_verified, is_active, verification_code, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [c.id, c.userId, c.contactUserId, c.name, c.relationship, c.phone, c.email, c.notificationPreference, c.isVerified, c.isActive, c.verificationCode, c.createdAt]
    );
  }

  // 5. Risk Zones
  const riskZones = [
    {
      id: uuidv4(),
      name: 'Dark Stretch - Metro Underpass',
      description: 'Dimly lit pedestrian walkway with low late-night surveillance visibility.',
      risk_level: 'HIGH',
      latitude: 12.9785,
      longitude: 77.6350,
      radius_meters: 250,
      time_of_day_risk: '20:00 - 05:00',
      created_at: now
    },
    {
      id: uuidv4(),
      name: 'Old Industrial Lane',
      description: 'Isolated warehouse corridor with infrequent patrolling.',
      risk_level: 'MEDIUM',
      latitude: 12.9690,
      longitude: 77.6280,
      radius_meters: 350,
      time_of_day_risk: '22:00 - 06:00',
      created_at: now
    },
    {
      id: uuidv4(),
      name: 'City Central Station Plaza',
      description: 'High footfall area with 24/7 CCTV surveillance and active police kiosk.',
      risk_level: 'LOW',
      latitude: 12.9774,
      longitude: 77.5729,
      radius_meters: 500,
      time_of_day_risk: 'All hours',
      created_at: now
    }
  ];

  for (const rz of riskZones) {
    await db.query(
      `INSERT INTO risk_zones (id, name, description, risk_level, latitude, longitude, radius_meters, time_of_day_risk, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [rz.id, rz.name, rz.description, rz.risk_level, rz.latitude, rz.longitude, rz.radius_meters, rz.time_of_day_risk, rz.created_at]
    );
  }

  // 6. Historical Incidents (for Heatmap and Safe Routing)
  const historicalSeed = [
    { lat: 12.9782, lng: 77.6348, cat: 'SOS', sev: 'HIGH', daysAgo: 2, desc: 'Late night SOS triggered near underpass' },
    { lat: 12.9790, lng: 77.6360, cat: 'AUDIO_EMERGENCY', sev: 'HIGH', daysAgo: 5, desc: 'Repeated help vocal distress detected' },
    { lat: 12.9685, lng: 77.6275, cat: 'AI_SAFETY_EVENT', sev: 'MEDIUM', daysAgo: 8, desc: 'Rapid approach & struggle signal' },
    { lat: 12.9695, lng: 77.6290, cat: 'THEFT', sev: 'LOW', daysAgo: 14, desc: 'Snatching reported' },
    { lat: 12.9720, lng: 77.6400, cat: 'SOS', sev: 'CRITICAL', daysAgo: 25, desc: 'Emergency SOS responded by PCR-904' },
    { lat: 12.9750, lng: 77.6320, cat: 'VIOLENCE', sev: 'HIGH', daysAgo: 40, desc: 'Physical altercation in alley' },
    { lat: 12.9810, lng: 77.6390, cat: 'AI_SAFETY_EVENT', sev: 'MEDIUM', daysAgo: 60, desc: 'Prolonged proximity warning' },
    { lat: 12.9650, lng: 77.6210, cat: 'SOS', sev: 'HIGH', daysAgo: 75, desc: 'Verified SOS alert resolved' }
  ];

  for (const h of historicalSeed) {
    const itemDate = new Date(Date.now() - h.daysAgo * 86400000).toISOString();
    await db.query(
      `INSERT INTO historical_incidents (id, latitude, longitude, category, severity, timestamp, source, description)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [uuidv4(), h.lat, h.lng, h.cat, h.sev, itemDate, 'POLICE_HISTORICAL', h.desc]
    );
  }

  logger.info('Database seeded successfully with default accounts and sample data!');
}

if (process.argv[1]?.includes('seed.ts')) {
  runDatabaseSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error('Seed error:', err);
      process.exit(1);
    });
}
