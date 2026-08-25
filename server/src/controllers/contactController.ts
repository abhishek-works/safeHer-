import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { trustedContactRepository } from '../repositories/TrustedContactRepository.js';
import { v4 as uuidv4 } from 'uuid';

export class ContactController {
  async getContacts(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const contacts = await trustedContactRepository.findByUserId(userId);
      res.json({ success: true, data: contacts });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async addContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { name, relationship, phone, email, notificationPreference } = req.body;

      if (!name || !relationship || !phone || !email) {
        res.status(400).json({ success: false, message: 'Name, relationship, phone, and email are required.' });
        return;
      }

      // Generate 6-digit verification code
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

      const newContact = await trustedContactRepository.create({
        id: `tc-${uuidv4().substring(0, 8)}`,
        userId,
        name,
        relationship,
        phone,
        email,
        notificationPreference: notificationPreference || 'ALL',
        isVerified: false,
        isActive: true,
        verificationCode,
        createdAt: new Date().toISOString()
      });

      res.status(201).json({
        success: true,
        message: 'Trusted contact added. Verification code generated.',
        data: newContact
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async updateContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const contactId = String(req.params.contactId);
      const contact = await trustedContactRepository.findById(contactId);

      if (!contact || contact.userId !== userId) {
        res.status(404).json({ success: false, message: 'Contact not found.' });
        return;
      }

      await trustedContactRepository.update(contactId, req.body);
      const updated = await trustedContactRepository.findById(contactId);
      res.json({ success: true, message: 'Contact updated.', data: updated });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async deleteContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const contactId = String(req.params.contactId);
      const deleted = await trustedContactRepository.delete(contactId, userId);

      if (!deleted) {
        res.status(404).json({ success: false, message: 'Contact not found or already deleted.' });
        return;
      }

      res.json({ success: true, message: 'Contact removed.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async verifyContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const contactId = String(req.params.contactId);
      const { code } = req.body;

      if (!code) {
        res.status(400).json({ success: false, message: 'Verification code required.' });
        return;
      }

      const verified = await trustedContactRepository.verifyCode(contactId, code);
      if (!verified) {
        res.status(400).json({ success: false, message: 'Invalid verification code.' });
        return;
      }

      res.json({ success: true, message: 'Contact successfully verified and activated for SOS alerts.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const contactController = new ContactController();
