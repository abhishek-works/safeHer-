import { v4 as uuidv4 } from 'uuid';
import { userRepository } from '../repositories/UserRepository.js';
import { hashPassword, verifyPassword, generateAccessToken, generateRefreshToken, TokenPayload } from '../utils/crypto.js';
import { User, UserRole, UserProfile, PoliceOfficer } from '../types/index.js';
import { auditRepository } from '../repositories/AuditRepository.js';

export class AuthService {
  async register(data: { email: string; phone: string; name: string; password: string; role?: UserRole }): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(data.password);
    const userId = uuidv4();
    const role: UserRole = data.role || 'WOMAN';

    const user = await userRepository.create({
      id: userId,
      email: data.email,
      phone: data.phone,
      name: data.name,
      role,
      passwordHash
    });

    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await auditRepository.logAction({
      userId: user.id,
      action: 'USER_REGISTER',
      resource: 'users',
      resourceId: user.id,
      details: { role: user.role, email: user.email }
    });

    return { user, accessToken, refreshToken };
  }

  async login(email: string, password: string): Promise<{ user: User; profile: UserProfile | null; officer: PoliceOfficer | null; accessToken: string; refreshToken: string }> {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.passwordHash) {
      throw new Error('Invalid email or password.');
    }

    if (!user.isActive) {
      throw new Error('Your account is currently disabled. Please contact support.');
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid email or password.');
    }

    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    const profile = await userRepository.getProfile(user.id);
    const officer = user.role === 'POLICE' ? await userRepository.getPoliceOfficerByUserId(user.id) : null;

    await auditRepository.logAction({
      userId: user.id,
      action: 'USER_LOGIN',
      resource: 'users',
      resourceId: user.id
    });

    return { user, profile, officer, accessToken, refreshToken };
  }

  async getCurrentUser(userId: string): Promise<{ user: User; profile: UserProfile | null; officer: PoliceOfficer | null }> {
    const user = await userRepository.findById(userId);
    if (!user) throw new Error('User not found.');

    const profile = await userRepository.getProfile(userId);
    const officer = user.role === 'POLICE' ? await userRepository.getPoliceOfficerByUserId(userId) : null;

    return { user, profile, officer };
  }
}

export const authService = new AuthService();
