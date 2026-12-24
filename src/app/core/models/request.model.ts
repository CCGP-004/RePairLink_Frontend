import { PageQuery } from './common.model';
import { Category, Town } from './location.model';
import { FulfillmentMode, ProviderBrief } from './provider.model';
import { Contact, PersonBrief } from './user.model';

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed';
export type LocationSource = 'gps' | 'manual';

export interface ServiceRequest {
  request_id: number;
  customer: PersonBrief;
  provider: ProviderBrief;
  category: Category;
  town: Town | null;
  fulfillment_mode: FulfillmentMode;
  location_source: LocationSource;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  is_emergency: boolean;
  description: string;
  status: RequestStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionFee {
  fee_id: number;
  request_id: number;
  provider_id: number;
  amount: number;
  reason: string;
  is_multi_day_job: boolean;
  created_at: string;
}

export interface Review {
  review_id: number;
  request_id: number;
  customer_id: number;
  provider_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface ServiceRequestDetail extends ServiceRequest {
  inspection_fees: InspectionFee[];
  total_inspection_fee: number;
  review: Review | null;
  /** Only filled in after the provider accepts. */
  customer_contact: Contact | null;
  provider_contact: Contact | null;
}

export interface ServiceRequestCreate {
  provider_id: number;
  category_id: number;
  fulfillment_mode: FulfillmentMode;
  location_source: LocationSource;
  latitude?: number | null;
  longitude?: number | null;
  /** Required when location_source is 'manual'. */
  town_id?: number | null;
  address?: string | null;
  is_emergency: boolean;
  description: string;
}

export interface RequestListQuery extends PageQuery {
  status?: RequestStatus;
  is_emergency?: boolean;
}

export interface InspectionFeeCreate {
  amount: number;
  reason: string;
  is_multi_day_job: boolean;
}

export interface ReviewCreate {
  rating: number;
  comment?: string | null;
}
