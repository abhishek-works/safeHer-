import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken, TokenPayload } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { locationRepository } from '../repositories/LocationRepository.js';
import { trustedContactRepository } from '../repositories/TrustedContactRepository.js';
import { Incident, LocationBreadcrumb, AIRiskLevel } from '../types/index.js';

export interface AuthenticatedSocket extends Socket {
  user?: TokenPayload;
}

export class SocketHub {
  private io: Server | null = null;

  init(httpServer: HttpServer, corsOrigin: string) {
    this.io = new Server(httpServer, {
      cors: {
        origin: corsOrigin === '*' ? true : corsOrigin,
        credentials: true
      },
      pingTimeout: 30000,
      pingInterval: 10000
    });

    this.io.use((socket: AuthenticatedSocket, next) => {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) {
        logger.warn(`Socket connection rejected: No token (ID: ${socket.id})`);
        return next(new Error('Authentication required'));
      }
      const decoded = verifyAccessToken(token);
      if (!decoded) {
        logger.warn(`Socket connection rejected: Invalid token (ID: ${socket.id})`);
        return next(new Error('Invalid token'));
      }
      socket.user = decoded;
      next();
    });

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      this.handleConnection(socket);
    });

    logger.info('Socket.IO hub initialized with authenticated handshake');
  }

  private handleConnection(socket: AuthenticatedSocket) {
    const user = socket.user!;
    logger.info(`Socket connected: User ${user.name} (${user.email}) | Role: ${user.role}`);

    socket.join(`user:${user.userId}`);

    if (user.role === 'POLICE' || user.role === 'ADMIN') {
      socket.join('police_room');
      socket.join('admin_room');
    }

    if (user.role === 'FAMILY') {
      socket.join(`family:${user.userId}`);
    }

    socket.on('incident:join', async ({ incidentId }: { incidentId: string }) => {
      try {
        const incident = await incidentRepository.findById(incidentId);
        if (!incident) {
          socket.emit('error', { message: 'Incident not found' });
          return;
        }

        const isOwner = incident.userId === user.userId;
        const isPolice = user.role === 'POLICE' || user.role === 'ADMIN';
        let isAuthorizedFamily = false;

        if (user.role === 'FAMILY') {
          const verifiedContacts = await trustedContactRepository.findVerifiedByUserId(incident.userId);
          isAuthorizedFamily = verifiedContacts.some(c => c.contactUserId === user.userId || c.email === user.email);
        }

        if (isOwner || isPolice || isAuthorizedFamily) {
          socket.join(`incident:${incidentId}`);
          socket.emit('incident:joined', { incidentId, status: 'AUTHORIZED' });
        } else {
          socket.emit('error', { message: 'Unauthorized to view this incident room' });
        }
      } catch (err: any) {
        logger.error('Error in incident:join:', err);
      }
    });

    socket.on('location:update', async (payload: { latitude: number; longitude: number; accuracy?: number; speed?: number; heading?: number; incidentId?: string }) => {
      try {
        await locationRepository.recordLocation({
          userId: user.userId,
          incidentId: payload.incidentId,
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracy: payload.accuracy,
          speed: payload.speed,
          heading: payload.heading
        });

        if (payload.incidentId) {
          this.io?.to(`incident:${payload.incidentId}`).emit('location:updated', {
            userId: user.userId,
            incidentId: payload.incidentId,
            latitude: payload.latitude,
            longitude: payload.longitude,
            accuracy: payload.accuracy,
            speed: payload.speed,
            heading: payload.heading,
            timestamp: new Date().toISOString()
          });
        }

        this.io?.to('police_room').emit('police:location_stream', {
          userId: user.userId,
          incidentId: payload.incidentId,
          latitude: payload.latitude,
          longitude: payload.longitude,
          timestamp: new Date().toISOString()
        });
      } catch (err: any) {
        logger.error('Error handling location:update:', err);
      }
    });
  }

  broadcastIncidentCreated(incident: Incident, verifiedFamilyIds: string[]) {
    if (!this.io) return;
    this.io.to('police_room').emit('incident:created', { incident, timestamp: new Date().toISOString() });
    this.io.to(`user:${incident.userId}`).emit('incident:created', { incident, timestamp: new Date().toISOString() });
    for (const famId of verifiedFamilyIds) {
      this.io.to(`family:${famId}`).emit('incident:created', { incident, timestamp: new Date().toISOString() });
    }
    this.io.to(`incident:${incident.id}`).emit('incident:created', { incident, timestamp: new Date().toISOString() });
  }

  broadcastIncidentStatusUpdate(incidentId: string, status: string, payload: any) {
    if (!this.io) return;
    const data = { incidentId, status, ...payload, timestamp: new Date().toISOString() };
    this.io.to(`incident:${incidentId}`).emit('incident:updated', data);
    this.io.to('police_room').emit('incident:updated', data);

    if (status === 'ACKNOWLEDGED') {
      this.io.to(`incident:${incidentId}`).emit('incident:acknowledged', data);
      this.io.to('police_room').emit('incident:acknowledged', data);
    } else if (status === 'DISPATCHED') {
      this.io.to(`incident:${incidentId}`).emit('incident:dispatched', data);
      this.io.to('police_room').emit('incident:dispatched', data);
    } else if (status === 'RESPONDING') {
      this.io.to(`incident:${incidentId}`).emit('incident:responding', data);
      this.io.to('police_room').emit('incident:responding', data);
    } else if (status === 'RESOLVED') {
      this.io.to(`incident:${incidentId}`).emit('incident:resolved', data);
      this.io.to('police_room').emit('incident:resolved', data);
    }
  }

  broadcastAIRiskUpdate(userId: string, riskData: { riskLevel: AIRiskLevel; riskScore: number; reasonCodes: string[]; message: string; incidentId?: string }) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit('ai:risk-update', riskData);
    if (riskData.incidentId) {
      this.io.to(`incident:${riskData.incidentId}`).emit('ai:risk-update', riskData);
    }
    if (riskData.riskLevel === 'HIGH' || riskData.riskLevel === 'CRITICAL') {
      this.io.to('police_room').emit('ai:risk-update', { userId, ...riskData });
    }
  }

  getIO(): Server | null { return this.io; }
}

export const socketHub = new SocketHub();
