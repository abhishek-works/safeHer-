import { Incident, PoliceActionLog } from '../../types/index.js';

export interface DispatchAlertResult {
  dispatchId: string;
  assignedPrecinct: string;
  cadTicketNumber: string;
  dispatchedAt: string;
  status: string;
}

export interface IEmergencyDispatchProvider {
  createEmergencyAlert(incident: Incident): Promise<DispatchAlertResult>;
  acknowledgeEmergency(incidentId: string, officerId: string, notes?: string): Promise<PoliceActionLog>;
  updateEmergencyStatus(incidentId: string, officerId: string, status: string, notes?: string): Promise<PoliceActionLog>;
  resolveEmergency(incidentId: string, officerId: string, resolutionNotes: string): Promise<PoliceActionLog>;
}
