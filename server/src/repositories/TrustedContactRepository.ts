import { db } from '../config/database.js';
import { TrustedContact } from '../types/index.js';

export class TrustedContactRepository {
  async findByUserId(userId: string): Promise<TrustedContact[]> {
    const res = await db.query<any>('SELECT * FROM trusted_contacts WHERE user_id = $1 ORDER BY created_at ASC', [userId]);
    return res.rows.map(this.mapRow);
  }

  async findVerifiedByUserId(userId: string): Promise<TrustedContact[]> {
    const res = await db.query<any>(
      'SELECT * FROM trusted_contacts WHERE user_id = $1 AND is_verified = 1 AND is_active = 1',
      [userId]
    );
    return res.rows.map(this.mapRow);
  }

  async findById(id: string): Promise<TrustedContact | null> {
    const res = await db.query<any>('SELECT * FROM trusted_contacts WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    return this.mapRow(res.rows[0]);
  }

  async create(contact: TrustedContact): Promise<TrustedContact> {
    await db.query(
      `INSERT INTO trusted_contacts (id, user_id, contact_user_id, name, relationship, phone, email, notification_preference, is_verified, is_active, verification_code, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        contact.id,
        contact.userId,
        contact.contactUserId || null,
        contact.name,
        contact.relationship,
        contact.phone,
        contact.email,
        contact.notificationPreference,
        contact.isVerified ? 1 : 0,
        contact.isActive ? 1 : 0,
        contact.verificationCode || null,
        contact.createdAt
      ]
    );
    return contact;
  }

  async update(id: string, updates: Partial<TrustedContact>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (updates.name !== undefined) { fields.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.relationship !== undefined) { fields.push(`relationship = $${idx++}`); values.push(updates.relationship); }
    if (updates.phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(updates.phone); }
    if (updates.email !== undefined) { fields.push(`email = $${idx++}`); values.push(updates.email); }
    if (updates.notificationPreference !== undefined) { fields.push(`notification_preference = $${idx++}`); values.push(updates.notificationPreference); }
    if (updates.isVerified !== undefined) { fields.push(`is_verified = $${idx++}`); values.push(updates.isVerified ? 1 : 0); }
    if (updates.isActive !== undefined) { fields.push(`is_active = $${idx++}`); values.push(updates.isActive ? 1 : 0); }
    if (updates.verificationCode !== undefined) { fields.push(`verification_code = $${idx++}`); values.push(updates.verificationCode); }
    if (updates.contactUserId !== undefined) { fields.push(`contact_user_id = $${idx++}`); values.push(updates.contactUserId); }

    if (fields.length === 0) return;

    values.push(id);
    await db.query(`UPDATE trusted_contacts SET ${fields.join(', ')} WHERE id = $${idx}`, values);
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const res = await db.query('DELETE FROM trusted_contacts WHERE id = $1 AND user_id = $2', [id, userId]);
    return res.rowCount > 0;
  }

  async verifyCode(id: string, code: string): Promise<boolean> {
    const contact = await this.findById(id);
    if (!contact || contact.verificationCode !== code) return false;
    await this.update(id, { isVerified: true, verificationCode: 'VERIFIED' });
    return true;
  }

  private mapRow(r: any): TrustedContact {
    return {
      id: r.id,
      userId: r.user_id,
      contactUserId: r.contact_user_id,
      name: r.name,
      relationship: r.relationship,
      phone: r.phone,
      email: r.email,
      notificationPreference: r.notification_preference || 'ALL',
      isVerified: Boolean(r.is_verified),
      isActive: Boolean(r.is_active),
      verificationCode: r.verification_code,
      createdAt: r.created_at
    };
  }
}

export const trustedContactRepository = new TrustedContactRepository();
