import { Category, Town } from './location.model';
import { PageQuery } from './common.model';
import { PersonBrief } from './user.model';

export type ProviderType = 'individual' | 'company';
export type FulfillmentMode = 'home_visit' | 'shop_visit';

/** A service (category + price range) that a provider offers. */
export interface ProviderServiceItem {
  provider_service_id: number;
  category: Category;
  price_min: number;
  price_max: number;
}

export interface ProviderBrief {
  provider_id: number;
  business_name: string;
  provider_type: ProviderType;
  avg_rating: number;
  review_count: number;
  is_verified: boolean;
}

export interface ServiceProvider extends ProviderBrief {
  user_id: number;
  description: string | null;
  address: string | null;
  supports_home_visit: boolean;
  supports_shop_visit: boolean;
  latitude: number | null;
  longitude: number | null;
  town: Town | null;
  services: ProviderServiceItem[];
  created_at: string;
}

export interface ProviderSearchResult extends ServiceProvider {
  distance_km: number | null;
}

export interface ProviderSearchQuery extends PageQuery {
  /** Live GPS position. */
  lat?: number;
  lng?: number;
  /** Manual town override (e.g. Matale). Wins over GPS. */
  town_id?: number;
  category_id?: number;
  fulfillment_mode?: FulfillmentMode;
  radius_km?: number;
}

export interface ProviderProfileInput {
  business_name: string;
  provider_type: ProviderType;
  description?: string | null;
  address?: string | null;
  supports_home_visit: boolean;
  supports_shop_visit: boolean;
  town_id?: number | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ProviderServiceInput {
  category_id: number;
  price_min: number;
  price_max: number;
}

export interface ProviderServiceUpdate {
  price_min: number;
  price_max: number;
}

export interface ProviderReview {
  review_id: number;
  request_id: number;
  customer_id: number;
  provider_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  customer: PersonBrief;
}
