import { Incident, IncidentRecipient, TrustedContact } from '../../types/index.js';
import { INotificationProvider, NotificationPayload } from './INotificationProvider.js';
import { SocketNotificationProvider } from './SocketNotificationProvider.js';
import { logger } from '../../utils/logger.js';
import { db } from '../../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export class NotificationService {
  private providers: INotificationProvider[] = [new SocketNotificationProvider()];

  async notifyIncidentCreated(incident: Incident, verifiedContacts: TrustedContact[]): Promise<void> {
    logger.info(`Broadcasting emergency notifications for Incident ${incident.id} to ${verifiedContacts.length} verified contacts & Police Command`);

    const liveMapUrl = `/family/dashboard?incidentId=${incident.id}`;
    const message = `EMERGENCY ALERT: SafeHer SOS triggered by ${incident.userName || 'User'}. Location: Lat ${incident.latitude.toFixed(4)}, Lng ${incident.longitude.toFixed(4)}. Police command alerted.`;

    // 1. Police Notification Payload
    const policePayload: NotificationPayload = {
      incident,
      recipient: {
        id: 'police_command_hub',
        type: 'POLICE',
        name: 'Police Command Hub'
      },
      message,
      liveMapUrl: `/police/dashboard?incidentId=${incident.id}`
    };

    await this.dispatchToAllProviders(policePayload);

    // 2. Family Notifications (Isolated: One failed family notification must not stop others)
    for (const contact of verifiedContacts) {
      if (!contact.isActive || !contact.isVerified) continue;

      const familyPayload: NotificationPayload = {
        incident,
        recipient: {
          id: contact.contactUserId || contact.id,
          type: 'FAMILY',
          name: contact.name,
          phone: contact.phone,
          email: contact.email
        },
        message,
        liveMapUrl
      };

      try {
        await this.dispatchToAllProviders(familyPayload);
      } catch (err: any) {
        logger.error(`Failed to deliver notification to contact ${contact.id}: ${err.message}`);
      }
    }
  }

  private async dispatchToAllProviders(payload: NotificationPayload) {
    for (const provider of this.providers) {
      try {
        const result = await provider.sendNotification(payload);
        logger.debug(`Provider ${provider.channelName} sent notification for ${payload.recipient.id}: ${result.success}`);
      } catch (err: any) {
        logger.error(`Provider ${provider.channelName} error for recipient ${payload.recipient.id}:`, err);
      }
    }
  }
}

export const notificationService = new NotificationService();
