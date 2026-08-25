import { INotificationProvider, NotificationPayload } from './INotificationProvider.js';
import { logger } from '../../utils/logger.js';

export class SocketNotificationProvider implements INotificationProvider {
  channelName = 'SOCKET_IO';

  async sendNotification(payload: NotificationPayload): Promise<{ success: boolean; messageId?: string }> {
    // Handled in coordination with SocketHub
    logger.info(`[SocketNotification] Dispatched emergency payload to ${payload.recipient.type} (${payload.recipient.id})`);
    return {
      success: true,
      messageId: `sock-${Date.now()}-${payload.recipient.id}`
    };
  }
}
