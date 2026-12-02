export type LeadType = 'NO_WEBSITE' | 'BROKEN_WEBSITE' | 'EXPIRED_DOMAIN' | 'POOR_SEO' | 'HEALTHY';

export interface AuditResult {
  status: number; // 200, 404, 500, 0 (network/timeout)
  statusText?: string;
  leadType: LeadType;
  score: number; // 0 - 100
  issues: string[];
  isParked: boolean;
  hasSsl: boolean;
  hasViewport: boolean;
  hasTitle: boolean;
  titleText?: string;
  hasMetaDescription: boolean;
  h1Count: number;
  loadTimeMs: number;
  checkedAt: string;
}

export type LeadScore = 'HOT' | 'WARM' | 'COLD';

export interface Lead {
  id: string;
  placeId: string;
  name: string;
  ownerName?: string;
  phone: string;
  isMobile?: boolean;
  leadScore?: LeadScore;
  landmark?: string;
  address: string;
  pinCode: string;
  city: string;
  category: string;
  rating: number;
  reviewCount: number;
  mapsUrl: string;
  websiteUrl: string | null;
  claimed?: boolean;
  subArea?: string;
  audit: AuditResult;
}

export interface LeadFilters {
  noWebsite: boolean;
  brokenWebsite: boolean;
  expiredDomain: boolean;
  poorSeo: boolean;
  healthy: boolean;
  minRating: number;
  minReviews: number;
  searchQuery: string;
}

export interface SearchParams {
  location: string;
  niche: string;
  deepSearch: boolean;
  maxLeads?: number;
  filters?: Partial<LeadFilters>;
}

export interface GridProgress {
  status: 'idle' | 'searching' | 'auditing' | 'complete' | 'error';
  currentStep: string;
  subAreasScraped: number;
  totalSubAreas: number;
  rawLeadsFound: number;
  uniqueLeadsCount: number;
  auditedCount: number;
  errorMessage?: string;
}

export interface ColdPitch {
  leadId: string;
  businessName: string;
  phone: string;
  leadType: LeadType;
  whatsappMessage: string;
  emailSubject: string;
  emailBody: string;
}
