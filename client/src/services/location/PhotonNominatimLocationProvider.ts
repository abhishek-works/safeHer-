import { ILocationSearchProvider, GeocodeResult } from './ILocationSearchProvider';

export type { GeocodeResult };

export class PhotonNominatimLocationProvider implements ILocationSearchProvider {
  private reverseCache = new Map<string, string>();
  private userAgent = 'SafeHer-PublicSafety-Portal/1.0';

  /**
   * Fast autocomplete place search using Photon API (Komoot OpenStreetMap)
   * with automatic fallback to Nominatim search.
   */
  async searchPlaces(query: string, options?: { lat?: number; lng?: number }): Promise<GeocodeResult[]> {
    const cleanQuery = (query || '').trim();
    if (cleanQuery.length < 2) return [];

    try {
      // 1. Primary: Photon API (Fast, typo-tolerant OpenStreetMap autocomplete)
      let photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&limit=8`;
      if (options?.lat && options?.lng) {
        photonUrl += `&lat=${options.lat}&lon=${options.lng}`;
      }

      const res = await fetch(photonUrl);
      if (res.ok) {
        const data = await res.json();
        if (data && data.features && data.features.length > 0) {
          const results: GeocodeResult[] = data.features.map((f: any) => {
            const p = f.properties || {};
            const [lon, lat] = f.geometry?.coordinates || [0, 0];

            // Build clean human-readable address line
            const parts: string[] = [];
            if (p.name) parts.push(p.name);
            if (p.street && p.street !== p.name) parts.push(p.street);
            if (p.district && p.district !== p.name) parts.push(p.district);
            if (p.city && p.city !== p.name && !parts.includes(p.city)) parts.push(p.city);
            if (p.state && !parts.includes(p.state)) parts.push(p.state);
            if (p.country && !parts.includes(p.country)) parts.push(p.country);

            const displayName = parts.length > 0 ? parts.join(', ') : (p.name || 'Location');

            return {
              displayName,
              name: p.name,
              road: p.street,
              suburb: p.district,
              city: p.city,
              state: p.state,
              postcode: p.postcode,
              country: p.country,
              lat: Number(lat),
              lng: Number(lon)
            };
          });

          if (results.length > 0) return results;
        }
      }
    } catch (err) {
      console.warn('[LocationProvider] Photon search error, trying Nominatim fallback:', err);
    }

    // 2. Fallback: OpenStreetMap Nominatim Search API
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(cleanQuery)}&limit=6&addressdetails=1`;
      const res = await fetch(nomUrl, {
        headers: {
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': this.userAgent
        }
      });

      if (res.ok) {
        const data = await res.json();
        return (data || []).map((item: any) => ({
          displayName: item.display_name,
          name: item.name || item.display_name?.split(',')[0],
          road: item.address?.road || item.address?.pedestrian,
          suburb: item.address?.suburb || item.address?.neighbourhood,
          city: item.address?.city || item.address?.town || item.address?.county,
          state: item.address?.state,
          postcode: item.address?.postcode,
          country: item.address?.country,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon)
        }));
      }
    } catch (err) {
      console.warn('[LocationProvider] Nominatim search failed:', err);
    }

    return [];
  }

  /**
   * Geocode a specific address or landmark to coordinates.
   */
  async geocodeAddress(query: string): Promise<GeocodeResult | null> {
    const results = await this.searchPlaces(query);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Reverse geocodes latitude/longitude into a clean readable street/locality address.
   */
  async reverseGeocode(lat: number, lng: number): Promise<string> {
    const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (this.reverseCache.has(key)) {
      return this.reverseCache.get(key)!;
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        {
          headers: {
            'Accept-Language': 'en-US,en;q=0.9',
            'User-Agent': this.userAgent
          }
        }
      );

      if (res.ok) {
        const data = await res.json();
        if (data && data.display_name) {
          const parts = data.display_name.split(',').map((p: string) => p.trim());
          const shortAddress = parts.slice(0, 4).join(', ');
          this.reverseCache.set(key, shortAddress);
          return shortAddress;
        }
      }
    } catch (err) {
      console.warn('[LocationProvider] Reverse geocode error:', err);
    }

    const fallback = `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    this.reverseCache.set(key, fallback);
    return fallback;
  }
}

export const locationSearchProvider: ILocationSearchProvider = new PhotonNominatimLocationProvider();
