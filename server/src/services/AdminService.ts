import { MockAIInferenceProvider } from '../providers/ai/MockAIInferenceProvider.js';
import { incidentService } from './IncidentService.js';
import { userRepository } from '../repositories/UserRepository.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { heatmapRepository } from '../repositories/HeatmapRepository.js';
import { auditRepository } from '../repositories/AuditRepository.js';
import { HistoricalIncident } from '../types/index.js';
import { logger } from '../utils/logger.js';

export class AdminService {
  async triggerDemoScenario(scenario: 'DEMO_SOS' | 'DEMO_HELP_3X' | 'DEMO_AI_APPROACH' | 'DEMO_AI_STRUGGLE' | 'DEMO_AI_CRITICAL', targetUserId: string) {
    logger.info(`[AdminService] Triggering Demo Scenario '${scenario}' for user ${targetUserId}`);

    if (scenario === 'DEMO_SOS') {
      return incidentService.createSOS({
        userId: targetUserId,
        latitude: 12.9716,
        longitude: 77.6412,
        type: 'SOS',
        source: 'DEMO',
        severity: 'CRITICAL',
        description: 'DEMO MODE: Simulated 3-second SOS panic button trigger.'
      });
    }

    if (scenario === 'DEMO_HELP_3X') {
      MockAIInferenceProvider.setScenario('AUDIO_HELP');
      return incidentService.createSOS({
        userId: targetUserId,
        latitude: 12.9785,
        longitude: 77.6350,
        type: 'AUDIO_EMERGENCY',
        source: 'DEMO',
        severity: 'HIGH',
        description: 'DEMO MODE: Simulated repeated HELP distress detection (3x).'
      });
    }

    if (scenario === 'DEMO_AI_APPROACH') {
      MockAIInferenceProvider.setScenario('APPROACH');
      return { message: 'Demo AI Approach scenario set. Surveillance vision stream will now output RAPID_APPROACH signals.' };
    }

    if (scenario === 'DEMO_AI_STRUGGLE') {
      MockAIInferenceProvider.setScenario('STRUGGLE');
      return { message: 'Demo AI Struggle scenario set. Surveillance vision stream will now output STRUGGLE_DETECTED signals.' };
    }

    if (scenario === 'DEMO_AI_CRITICAL') {
      MockAIInferenceProvider.setScenario('CRITICAL');
      return incidentService.createSOS({
        userId: targetUserId,
        latitude: 12.9690,
        longitude: 77.6280,
        type: 'AI_SAFETY_EVENT',
        source: 'DEMO',
        severity: 'CRITICAL',
        description: 'DEMO MODE: Automated escalation for persistent critical risk detection (STRUGGLE + FALL).'
      });
    }

    throw new Error('Unknown demo scenario');
  }

  async parseAndImportCSV(csvContent: string): Promise<{ importedCount: number; errors: string[] }> {
    const lines = csvContent.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one data row.');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const latIdx = headers.indexOf('latitude');
    const lngIdx = headers.indexOf('longitude');
    const catIdx = headers.indexOf('category');
    const sevIdx = headers.indexOf('severity');
    const timeIdx = headers.indexOf('timestamp');
    const descIdx = headers.indexOf('description');

    if (latIdx === -1 || lngIdx === -1 || catIdx === -1 || sevIdx === -1) {
      throw new Error('CSV headers must include at least: latitude, longitude, category, severity');
    }

    const records: Array<Omit<HistoricalIncident, 'id'>> = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
      const lat = parseFloat(cols[latIdx]);
      const lng = parseFloat(cols[lngIdx]);
      const category = cols[catIdx]?.toUpperCase() as any;
      const severity = cols[sevIdx]?.toUpperCase() as any;
      const timestamp = (timeIdx !== -1 && cols[timeIdx]) ? new Date(cols[timeIdx]).toISOString() : new Date().toISOString();
      const description = descIdx !== -1 ? cols[descIdx] : 'Imported historical record';

      if (isNaN(lat) || lat < -90 || lat > 90) {
        errors.push(`Row ${i}: Invalid latitude '${cols[latIdx]}'`);
        continue;
      }
      if (isNaN(lng) || lng < -180 || lng > 180) {
        errors.push(`Row ${i}: Invalid longitude '${cols[lngIdx]}'`);
        continue;
      }

      records.push({
        latitude: lat,
        longitude: lng,
        category: ['SOS', 'AI_SAFETY_EVENT', 'AUDIO_EMERGENCY', 'VIOLENCE', 'THEFT', 'OTHER'].includes(category) ? category : 'OTHER',
        severity: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(severity) ? severity : 'MEDIUM',
        timestamp,
        source: 'CSV_ADMIN_IMPORT',
        description
      });
    }

    const importedCount = await heatmapRepository.bulkInsertHistorical(records);
    return { importedCount, errors };
  }

  async getSystemStats() {
    const users = await userRepository.listAllUsers();
    const activeIncidents = await incidentRepository.listActiveIncidents();
    const allIncidents = await incidentRepository.listAllIncidents(100);
    const auditLogs = await auditRepository.getRecentAuditLogs(50);
    const riskZones = await heatmapRepository.getRiskZones();

    return {
      totalUsers: users.length,
      usersByRole: {
        woman: users.filter(u => u.role === 'WOMAN').length,
        police: users.filter(u => u.role === 'POLICE').length,
        family: users.filter(u => u.role === 'FAMILY').length,
        admin: users.filter(u => u.role === 'ADMIN').length
      },
      activeIncidentsCount: activeIncidents.length,
      criticalIncidentsCount: activeIncidents.filter(i => i.severity === 'CRITICAL').length,
      totalHistoricalIncidents: allIncidents.length,
      riskZonesCount: riskZones.length,
      recentAuditLogs: auditLogs.slice(0, 10),
      aiProviderStatus: 'ONLINE (Deterministic Demo Engine Active)'
    };
  }
}

export const adminService = new AdminService();
