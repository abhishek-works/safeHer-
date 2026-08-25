import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/AuthService.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { verifyRefreshToken, generateAccessToken, generateRefreshToken } from '../utils/crypto.js';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, phone, name, password, role } = req.body;
      if (!email || !phone || !name || !password) {
        res.status(400).json({ success: false, message: 'Please provide email, phone, name, and password.' });
        return;
      }

      const result = await authService.register({ email, phone, name, password, role });
      res.status(201).json({
        success: true,
        message: 'Account registered successfully.',
        data: result
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ success: false, message: 'Please provide email and password.' });
        return;
      }

      const result = await authService.login(email, password);
      res.json({
        success: true,
        message: 'Login successful.',
        data: result
      });
    } catch (err: any) {
      res.status(401).json({ success: false, message: err.message });
    }
  }

  async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const result = await authService.getCurrentUser(req.user.userId);
      res.json({ success: true, data: result });
    } catch (err: any) {
      res.status(404).json({ success: false, message: err.message });
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        res.status(400).json({ success: false, message: 'Refresh token required.' });
        return;
      }

      const decoded = verifyRefreshToken(refreshToken);
      if (!decoded) {
        res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
        return;
      }

      const newAccessToken = generateAccessToken({
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name
      });
      const newRefreshToken = generateRefreshToken({
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name
      });

      res.json({
        success: true,
        data: { accessToken: newAccessToken, refreshToken: newRefreshToken }
      });
    } catch (err: any) {
      res.status(401).json({ success: false, message: err.message });
    }
  }
}

export const authController = new AuthController();
