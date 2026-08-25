import pg from 'pg';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { ENV } from './env.js';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

export interface DatabaseClient {
  query<T = any>(sql: string, params?: any[]): Promise<{ rows: T[]; rowCount: number }>;
  isPostgres(): boolean;
  close(): Promise<void>;
}

class DatabaseManager implements DatabaseClient {
  private pgPool: pg.Pool | null = null;
  private sqliteDb: Database.Database | null = null;
  private isPg: boolean = false;

  async init(): Promise<void> {
    if (this.pgPool || this.sqliteDb) {
      return;
    }

    if (ENV.DATABASE_URL && !ENV.DATABASE_URL.includes('sqlite')) {
      try {
        const isSslNeeded = process.env.NODE_ENV === 'production' || 
          ENV.DATABASE_URL.includes('supabase.co') || 
          ENV.DATABASE_URL.includes('pooler.supabase.com') ||
          ENV.DATABASE_URL.includes('sslmode=require') ||
          ENV.DATABASE_URL.includes('render.com');

        const pool = new Pool({
          connectionString: ENV.DATABASE_URL,
          connectionTimeoutMillis: 10000,
          ssl: isSslNeeded ? { rejectUnauthorized: false } : false
        });

        // Test connection
        const client = await pool.connect();
        const res = await client.query('SELECT NOW()');
        client.release();
        this.pgPool = pool;
        this.isPg = true;
        logger.info('Connected to PostgreSQL successfully at', res.rows[0]);
        return;
      } catch (err: any) {
        logger.warn(`PostgreSQL connection failed (${err.message}). Checking fallback...`);
      }
    }

    if (ENV.DB_FALLBACK_SQLITE) {
      logger.info('Initializing SQLite fallback database...');
      const dbDir = path.resolve(process.cwd(), 'database');
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }
      const dbPath = path.resolve(dbDir, 'safeher.sqlite');
      this.sqliteDb = new Database(dbPath);
      this.sqliteDb.pragma('journal_mode = WAL');
      this.sqliteDb.pragma('foreign_keys = ON');
      this.isPg = false;
      logger.info(`Connected to SQLite database at ${dbPath}`);
    } else {
      throw new Error('Database connection failed and SQLite fallback is disabled.');
    }
  }

  isPostgres(): boolean {
    return this.isPg;
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<{ rows: T[]; rowCount: number }> {
    if (this.isPg && this.pgPool) {
      // Normalize parameter placeholders $1, $2 for Postgres
      const result = await this.pgPool.query(sql, params);
      return {
        rows: result.rows as T[],
        rowCount: result.rowCount || 0
      };
    } else if (this.sqliteDb) {
      // SQLite uses ? instead of $1, $2, etc.
      let normalizedSql = sql;
      // Convert Postgres $1, $2 into ?
      normalizedSql = normalizedSql.replace(/\$\d+/g, '?');

      // Replace Postgres-specific functions / syntax if any
      normalizedSql = normalizedSql
        .replace(/NOW\(\)/gi, "datetime('now')")
        .replace(/CURRENT_TIMESTAMP/gi, "datetime('now')")
        .replace(/RETURNING \*/gi, '') // SQLite RETURNING handled in prepared statements in 3.35+
        .replace(/BOOLEAN/gi, 'INTEGER')
        .replace(/SERIAL PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');

      try {
        const stmt = this.sqliteDb.prepare(normalizedSql);
        if (stmt.reader) {
          const rows = stmt.all(...params) as T[];
          return { rows, rowCount: rows.length };
        } else {
          const info = stmt.run(...params);
          return { rows: [] as T[], rowCount: info.changes };
        }
      } catch (err: any) {
        logger.error(`SQLite Query Error on: ${normalizedSql}`, err);
        throw err;
      }
    } else {
      throw new Error('Database not initialized. Call db.init() first.');
    }
  }

  async close(): Promise<void> {
    if (this.pgPool) {
      await this.pgPool.end();
    }
    if (this.sqliteDb) {
      this.sqliteDb.close();
    }
  }
}

export const db = new DatabaseManager();
