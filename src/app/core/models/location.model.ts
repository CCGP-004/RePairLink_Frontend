export interface Town {
  town_id: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface NearestTown {
  town: Town;
  distance_km: number;
}

export interface TownInput {
  name: string;
  latitude: number;
  longitude: number;
}

export interface Category {
  category_id: number;
  name: string;
  description: string | null;
}

export interface CategoryInput {
  name: string;
  description?: string | null;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

/** A browser position fix. `accuracy` is the radius in metres the browser vouches for. */
export interface GeoPosition extends Coordinates {
  accuracy: number;
}
