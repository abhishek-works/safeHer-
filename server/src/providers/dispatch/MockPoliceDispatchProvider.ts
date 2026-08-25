import { v4 as uuidv4 } from 'uuid';
import { IEmergencyDispatchProvider, DispatchAlertResult } from './IEmergencyDispatchProvider.js';
import { Incident, PoliceActionLog } from '../../types/index.js';
import { logger } from '../../utils/logger.js';

export interface PoliceStationInfo {
  id: string;
  name: string;
  precinct: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  patrolUnit: string;
  distanceKm?: number;
  estimatedArrivalMins?: number;
}

export const POLICE_STATIONS_ROSTER: PoliceStationInfo[] = [
  {
    id: 'ps-indiranagar',
    name: 'Indiranagar Police Station',
    precinct: 'East Division - Sector 4',
    address: '100 Feet Rd, HAL 2nd Stage, Indiranagar, Bengaluru',
    phone: '+91 80 2294 2542',
    latitude: 12.9784,
    longitude: 77.6408,
    patrolUnit: 'PCR-904'
  },
  {
    id: 'ps-ulsoor',
    name: 'Ulsoor Police Station',
    precinct: 'East Division - Sector 2',
    address: 'Old Madras Rd, Halasuru, Bengaluru',
    phone: '+91 80 2294 2544',
    latitude: 12.9818,
    longitude: 77.6254,
    patrolUnit: 'PCR-208'
  },
  {
    id: 'ps-ashok-nagar',
    name: 'Ashok Nagar Police Station',
    precinct: 'Central Division - Sector 1',
    address: 'Commissariat Rd, Ashok Nagar, Bengaluru',
    phone: '+91 80 2294 2531',
    latitude: 12.9698,
    longitude: 77.6095,
    patrolUnit: 'PCR-115'
  },
  {
    id: 'ps-koramangala',
    name: 'Koramangala Police Station',
    precinct: 'South-East Division - Sector 3',
    address: '80 Feet Rd, 6th Block, Koramangala, Bengaluru',
    phone: '+91 80 2294 2568',
    latitude: 12.9352,
    longitude: 77.6245,
    patrolUnit: 'PCR-412'
  },
  {
    id: 'ps-cubbon-park',
    name: 'Cubbon Park Police Station & Central Control',
    precinct: 'Central Command HQ',
    address: 'Kasturba Rd, Shantala Nagar, Bengaluru',
    phone: '+91 80 2294 2581',
    latitude: 12.9767,
    longitude: 77.5925,
    patrolUnit: 'PCR-101'
  },
  {
    id: 'ps-hal',
    name: 'HAL Police Station',
    precinct: 'Whitefield Division - Sector 1',
    address: 'HAL Airport Rd, Vimanapura, Bengaluru',
    phone: '+91 80 2294 2555',
    latitude: 12.9553,
    longitude: 77.6658,
    patrolUnit: 'PCR-518'
  }
];

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function findNearestPoliceStation(lat: number, lng: number): PoliceStationInfo {
  let nearest = POLICE_STATIONS_ROSTER[0];
  let minDistance = calculateDistanceKm(lat, lng, nearest.latitude, nearest.longitude);

  for (let i = 1; i < POLICE_STATIONS_ROSTER.length; i++) {
    const d = calculateDistanceKm(lat, lng, POLICE_STATIONS_ROSTER[i].latitude, POLICE_STATIONS_ROSTER[i].longitude);
    if (d < minDistance) {
      minDistance = d;
      nearest = POLICE_STATIONS_ROSTER[i];
    }
  }

  // Estimated emergency response time (~30 km/h in city traffic)
  const etaMins = Math.max(2, Math.round((minDistance / 35) * 60) + 1);

  return {
    ...nearest,
    distanceKm: minDistance,
    estimatedArrivalMins: etaMins
  };
}

export class MockPoliceDispatchProvider implements IEmergencyDispatchProvider {
  async createEmergencyAlert(incident: Incident): Promise<DispatchAlertResult> {
    const nearestStation = findNearestPoliceStation(incident.latitude, incident.longitude);
    const cadTicket = `CAD-${nearestStation.patrolUnit}-${Date.now().toString().slice(-6)}`;
    
    logger.info(
      `[PoliceCAD] Routing Emergency to NEAREST Station: ${nearestStation.name} (${nearestStation.distanceKm} km away, ETA: ${nearestStation.estimatedArrivalMins} mins) | Unit: ${nearestStation.patrolUnit} | Ticket: ${cadTicket}`
    );

    return {
      dispatchId: uuidv4(),
      assignedPrecinct: `${nearestStation.name} (${nearestStation.precinct})`,
      cadTicketNumber: cadTicket,
      dispatchedAt: new Date().toISOString(),
      status: 'DISPATCHED_TO_NEAREST_PATROL'
    };
  }

  async acknowledgeEmergency(incidentId: string, officerId: string, notes?: string): Promise<PoliceActionLog> {
    const log: PoliceActionLog = {
      id: uuidv4(),
      incidentId,
      officerId,
      officerName: 'Inspector Vikram Rathore (Nearest Station Command)',
      action: 'ACKNOWLEDGE',
      notes: notes || 'Incident acknowledged at nearest station CAD console.',
      createdAt: new Date().toISOString()
    };
    logger.info(`[MockPoliceDispatch] Acknowledged Incident ${incidentId} by Officer ${officerId}`);
    return log;
  }

  async updateEmergencyStatus(incidentId: string, officerId: string, status: string, notes?: string): Promise<PoliceActionLog> {
    const action = status === 'DISPATCHED' ? 'DISPATCH' : 'RESPOND';
    const log: PoliceActionLog = {
      id: uuidv4(),
      incidentId,
      officerId,
      officerName: 'Inspector Vikram Rathore (Patrol Commander)',
      action,
      notes: notes || `Status transitioned to ${status}`,
      createdAt: new Date().toISOString()
    };
    logger.info(`[MockPoliceDispatch] Incident ${incidentId} status updated to ${status}`);
    return log;
  }

  async resolveEmergency(incidentId: string, officerId: string, resolutionNotes: string): Promise<PoliceActionLog> {
    const log: PoliceActionLog = {
      id: uuidv4(),
      incidentId,
      officerId,
      officerName: 'Inspector Vikram Rathore (Station House Officer)',
      action: 'RESOLVE',
      notes: resolutionNotes,
      createdAt: new Date().toISOString()
    };
    logger.info(`[MockPoliceDispatch] Incident ${incidentId} resolved: ${resolutionNotes}`);
    return log;
  }
}
