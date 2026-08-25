import { locationSearchProvider, GeocodeResult } from '../services/location/PhotonNominatimLocationProvider';

export type { GeocodeResult };

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  return locationSearchProvider.reverseGeocode(lat, lng);
}

export async function searchPlaces(query: string, options?: { lat?: number; lng?: number }): Promise<GeocodeResult[]> {
  return locationSearchProvider.searchPlaces(query, options);
}

export async function geocodeAddress(query: string): Promise<GeocodeResult | null> {
  return locationSearchProvider.geocodeAddress(query);
}
