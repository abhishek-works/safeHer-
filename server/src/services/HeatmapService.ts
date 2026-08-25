import { heatmapRepository } from '../repositories/HeatmapRepository.js';
import { HeatmapGridCell } from '../types/index.js';

export class HeatmapService {
  async getAggregatedHeatmap(timeFilterHours?: number, category?: string): Promise<{
    cells: HeatmapGridCell[];
    rawPointCount: number;
    timeFilterHours?: number;
    category?: string;
  }> {
    const rawIncidents = await heatmapRepository.getHistoricalIncidents(timeFilterHours, category);

    const gridSize = 0.0025;
    const gridMap = new Map<string, { latSum: number; lngSum: number; count: number; severitySum: number }>();

    for (const inc of rawIncidents) {
      const gridLat = Math.floor(inc.latitude / gridSize) * gridSize;
      const gridLng = Math.floor(inc.longitude / gridSize) * gridSize;
      const key = `${gridLat.toFixed(4)}_${gridLng.toFixed(4)}`;

      const severityWeight = inc.severity === 'CRITICAL' ? 4 : inc.severity === 'HIGH' ? 3 : inc.severity === 'MEDIUM' ? 2 : 1;

      const existing = gridMap.get(key);
      if (existing) {
        existing.latSum += inc.latitude;
        existing.lngSum += inc.longitude;
        existing.count += 1;
        existing.severitySum += severityWeight;
      } else {
        gridMap.set(key, {
          latSum: inc.latitude,
          lngSum: inc.longitude,
          count: 1,
          severitySum: severityWeight
        });
      }
    }

    const cells: HeatmapGridCell[] = [];
    gridMap.forEach((val, key) => {
      const centerLat = val.latSum / val.count;
      const centerLng = val.lngSum / val.count;
      const weight = Math.min(1.0, val.severitySum / 8);

      cells.push({
        gridId: key,
        centerLat: Number(centerLat.toFixed(4)),
        centerLng: Number(centerLng.toFixed(4)),
        weight: Number(weight.toFixed(2)),
        incidentCount: val.count,
        severityScore: val.severitySum
      });
    });

    return {
      cells,
      rawPointCount: rawIncidents.length,
      timeFilterHours,
      category
    };
  }
}

export const heatmapService = new HeatmapService();
