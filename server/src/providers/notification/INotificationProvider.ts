import { Incident, TrustedContact } from '../../types/index.js';

export interface NotificationPayload {
  incident: Incident;
  recipient: {
    id: string;
    type: 'POLICE' | 'FAMILY';
    name: string;
    phone?: string;
    email?: string;
  };
  message: string;
  liveMapUrl: string;
}

export interface INotificationProvider {
  channelName: string;
  sendNotification(payload: NotificationPayload): Promise<{ success: boolean; messageId?: string; error?: string }>;
}
