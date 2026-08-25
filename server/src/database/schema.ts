import { db } from '../config/database.js';
import { logger } from '../utils/logger.js';

export async function runSchemaMigrations(): Promise<void> {
  const isPg = db.isPostgres();

  try {
    const tableCheck = await db.query(
      isPg
        ? "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users' LIMIT 1"
        : "SELECT 1 FROM sqlite_master WHERE type='table' AND name='users' LIMIT 1"
    );
    if (tableCheck.rows.length > 0) {
      logger.info('Database schema is already up to date.');
      return;
    }
  } catch (checkErr) {
    // Proceed with full migration if check fails
  }

  logger.info('Executing database schema migrations...');

  const createTablesSql = `
    -- 1. Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('WOMAN', 'POLICE', 'FAMILY', 'ADMIN')),
      password_hash TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 2. User profiles
    CREATE TABLE IF NOT EXISTS user_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      avatar_url TEXT,
      address TEXT,
      blood_group TEXT,
      medical_notes TEXT,
      emergency_instructions TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 3. Police officers
    CREATE TABLE IF NOT EXISTS police_officers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      badge_number TEXT UNIQUE NOT NULL,
      precinct TEXT NOT NULL,
      rank TEXT NOT NULL,
      station_name TEXT NOT NULL,
      current_lat REAL,
      current_lng REAL,
      is_on_duty INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 4. Trusted contacts
    CREATE TABLE IF NOT EXISTS trusted_contacts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      contact_user_id TEXT,
      name TEXT NOT NULL,
      relationship TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      notification_preference TEXT DEFAULT 'ALL',
      is_verified INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      verification_code TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 5. Trusted contact invitations
    CREATE TABLE IF NOT EXISTS trusted_contact_invitations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      contact_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      status TEXT DEFAULT 'PENDING',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (contact_id) REFERENCES trusted_contacts(id) ON DELETE CASCADE
    );

    -- 6. Incidents table (ONE emergency = ONE incident)
    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('SOS', 'AUDIO_EMERGENCY', 'AI_SAFETY_EVENT')),
      source TEXT NOT NULL CHECK (source IN ('USER_SOS', 'AUDIO', 'AI', 'DEMO')),
      severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
      status TEXT NOT NULL CHECK (status IN ('CREATED', 'ACKNOWLEDGED', 'DISPATCHED', 'RESPONDING', 'RESOLVED', 'CANCELLED')),
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      accuracy REAL,
      address TEXT,
      description TEXT,
      idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL,
      acknowledged_at TEXT,
      dispatched_at TEXT,
      responding_at TEXT,
      resolved_at TEXT,
      resolution_notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 7. Incident events log
    CREATE TABLE IF NOT EXISTS incident_events (
      id TEXT PRIMARY KEY,
      incident_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
    );

    -- 8. Incident recipients (Police + Family contacts)
    CREATE TABLE IF NOT EXISTS incident_recipients (
      id TEXT PRIMARY KEY,
      incident_id TEXT NOT NULL,
      recipient_type TEXT NOT NULL CHECK (recipient_type IN ('POLICE', 'FAMILY')),
      recipient_id TEXT NOT NULL,
      recipient_name TEXT,
      recipient_phone TEXT,
      recipient_email TEXT,
      delivery_status TEXT DEFAULT 'SENT',
      delivered_at TEXT,
      acknowledged_at TEXT,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
    );

    -- 9. Locations breadcrumbs
    CREATE TABLE IF NOT EXISTS locations (
      id TEXT PRIMARY KEY,
      incident_id TEXT,
      user_id TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      accuracy REAL,
      speed REAL,
      heading REAL,
      recorded_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE SET NULL
    );

    -- 10. AI Ingested events
    CREATE TABLE IF NOT EXISTS ai_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      incident_id TEXT,
      timestamp TEXT NOT NULL,
      risk_level TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      confidence REAL NOT NULL,
      objects TEXT,
      reason_codes TEXT,
      metadata TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE SET NULL
    );

    -- 11. Risk zones
    CREATE TABLE IF NOT EXISTS risk_zones (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      risk_level TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      radius_meters REAL NOT NULL,
      polygon_geojson TEXT,
      time_of_day_risk TEXT,
      created_at TEXT NOT NULL
    );

    -- 12. Historical incidents for heatmap & routing
    CREATE TABLE IF NOT EXISTS historical_incidents (
      id TEXT PRIMARY KEY,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      source TEXT NOT NULL,
      description TEXT
    );

    -- 13. Police actions audit trail
    CREATE TABLE IF NOT EXISTS police_actions (
      id TEXT PRIMARY KEY,
      incident_id TEXT NOT NULL,
      officer_id TEXT NOT NULL,
      officer_name TEXT NOT NULL,
      action TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
    );

    -- 14. Audit logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      resource TEXT NOT NULL,
      resource_id TEXT,
      ip_address TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );
  `;

  const statements = createTablesSql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  for (const stmt of statements) {
    try {
      await db.query(stmt);
    } catch (err: any) {
      logger.error(`Schema statement failed: ${stmt.substring(0, 40)}...`, err);
      throw err;
    }
  }

  // Create indexes for optimal spatial & temporal lookups
  const indexStatements = [
    'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
    'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)',
    'CREATE INDEX IF NOT EXISTS idx_incidents_user_id ON incidents(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status)',
    'CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_recipients_incident_id ON incident_recipients(incident_id)',
    'CREATE INDEX IF NOT EXISTS idx_locations_incident_id ON locations(incident_id)',
    'CREATE INDEX IF NOT EXISTS idx_locations_user_id ON locations(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_historical_coords ON historical_incidents(latitude, longitude)',
    'CREATE INDEX IF NOT EXISTS idx_historical_timestamp ON historical_incidents(timestamp)'
  ];

  for (const idx of indexStatements) {
    try {
      await db.query(idx);
    } catch (err) {
      // Index might already exist
    }
  }

  // If PostgreSQL, enable Row Level Security on all tables for cloud compliance
  if (isPg) {
    const rlsTables = [
      'users', 'user_profiles', 'police_officers', 'trusted_contacts',
      'trusted_contact_invitations', 'incidents', 'incident_events',
      'incident_recipients', 'locations', 'ai_events', 'risk_zones',
      'historical_incidents', 'police_actions', 'audit_logs'
    ];
    for (const t of rlsTables) {
      try {
        await db.query(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`);
      } catch (err) {
        // Ignored if already enabled
      }
    }
  }

  logger.info('Database schema and indexes initialized successfully.');
}
