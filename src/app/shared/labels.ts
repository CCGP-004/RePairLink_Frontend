/** Human-readable labels for the API's enum values. */
const LABELS: Record<string, string> = {
  // request status
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  completed: 'Completed',
  // report / inquiry status
  open: 'Open',
  under_review: 'Under review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
  in_progress: 'In progress',
  // fulfillment
  home_visit: 'Home visit',
  shop_visit: 'Shop visit',
  // location source
  gps: 'Live GPS',
  manual: 'Selected town',
  // provider type
  individual: 'Individual',
  company: 'Company',
  // roles
  customer: 'Customer',
  provider: 'Service provider',
  admin: 'Admin',
};

export function label(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return LABELS[value] ?? value.replace(/_/g, ' ');
}
