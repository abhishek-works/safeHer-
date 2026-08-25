import { db } from '../config/database.js';
import { User, UserProfile, PoliceOfficer } from '../types/index.js';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const res = await db.query<any>('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      email: r.email,
      phone: r.phone,
      name: r.name,
      role: r.role,
      passwordHash: r.password_hash,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at
    };
  }

  async findById(id: string): Promise<User | null> {
    const res = await db.query<any>('SELECT * FROM users WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      email: r.email,
      phone: r.phone,
      name: r.name,
      role: r.role,
      passwordHash: r.password_hash,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at
    };
  }

  async create(user: Omit<User, 'isActive' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const now = new Date().toISOString();
    await db.query(
      `INSERT INTO users (id, email, phone, name, role, password_hash, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [user.id, user.email.toLowerCase().trim(), user.phone, user.name, user.role, user.passwordHash, 1, now, now]
    );
    return {
      ...user,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const res = await db.query<any>('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      avatarUrl: r.avatar_url,
      address: r.address,
      bloodGroup: r.blood_group,
      medicalNotes: r.medical_notes,
      emergencyInstructions: r.emergency_instructions
    };
  }

  async getPoliceOfficerByUserId(userId: string): Promise<PoliceOfficer | null> {
    const res = await db.query<any>('SELECT * FROM police_officers WHERE user_id = $1', [userId]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      badgeNumber: r.badge_number,
      precinct: r.precinct,
      rank: r.rank,
      stationName: r.station_name,
      currentLat: r.current_lat,
      currentLng: r.current_lng,
      isOnDuty: Boolean(r.is_on_duty)
    };
  }

  async listAllUsers(): Promise<User[]> {
    const res = await db.query<any>('SELECT id, email, phone, name, role, is_active, created_at, updated_at FROM users ORDER BY created_at DESC');
    return res.rows.map(r => ({
      id: r.id,
      email: r.email,
      phone: r.phone,
      name: r.name,
      role: r.role,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
  }
}

export const userRepository = new UserRepository();
