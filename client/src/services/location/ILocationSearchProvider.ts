export interface GeocodeResult {
  displayName: string;
  name?: string;
  road?: string;
  suburb?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  lat: number;
  lng: number;
}

export interface ILocationSearchProvider {
  /**
   * Search places as-you-type with autocomplete suggestions.
   */
  searchPlaces(query: string, options?: { lat?: number; lng?: number }): Promise<GeocodeResult[]>;

  /**
   * Geocode a specific address or place name to coordinates.
   */
  geocodeAddress(query: string): Promise<GeocodeResult | null>;

  /**
   * Reverse geocode latitude/longitude coordinates into a formatted readable address.
   */
  reverseGeocode(lat: number, lng: number): Promise<string>;
}
