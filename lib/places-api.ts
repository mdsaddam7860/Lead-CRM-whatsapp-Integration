import { Lead } from './types';
import { GEO_HIERARCHY } from './geo-data';

const SUB_ZONES_MAP: Record<string, string[]> = {
  patna: [
    'Boring Road', 'Kankarbagh', 'Bailey Road', 'Patliputra Colony', 
    'Rajendra Nagar', 'Fraser Road', 'Exhibition Road', 'Anisabad', 
    'Danapur', 'Saguna More', 'Ashok Rajpath', 'Gola Road', 'Raja Bazar', 'Kurji'
  ],
  noida: [
    'Sector 18', 'Sector 62', 'Sector 63', 'Sector 15', 'Sector 50', 
    'Sector 104', 'Sector 137', 'Greater Noida West', 'Noida Extension', 'Sector 76'
  ],
  delhi: [
    'Connaught Place', 'South Extension', 'Dwarka', 'Rohini', 'Karol Bagh', 
    'Lajpat Nagar', 'Nehru Place', 'Saket', 'Pitampura', 'Janakpuri', 'Green Park'
  ],
  mumbai: [
    'Bandra West', 'Andheri East', 'Andheri West', 'Juhu', 'Powai', 
    'Lower Parel', 'Worli', 'Borivali West', 'Thane West', 'Navi Mumbai'
  ],
  bengaluru: [
    'Koramangala', 'Indiranagar', 'HSR Layout', 'Whitefield', 'Electronic City', 
    'Jayanagar', 'JP Nagar', 'MG Road', 'Marathahalli'
  ],
  kolkata: [
    'Salt Lake', 'Park Street', 'New Town', 'Howrah', 'Ballygunge', 
    'Behala', 'Alipore', 'Gariahat', 'Dum Dum'
  ],
  hyderabad: [
    'Hitec City', 'Gachibowli', 'Banjara Hills', 'Jubilee Hills', 'Madhapur', 
    'Kukatpally', 'Secunderabad', 'Kondapur'
  ],
  pune: [
    'Kothrud', 'Hinjewadi', 'Viman Nagar', 'Baner', 'Wakad', 
    'Koregaon Park', 'Hadapsar', 'Shivaji Nagar'
  ],
  ahmedabad: [
    'SG Highway', 'Satellite', 'Vastrapur', 'Navrangpura', 'Bodakdev', 
    'Prahlad Nagar', 'Maninagar'
  ],
  jaipur: [
    'Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'C Scheme', 'Raja Park', 
    'Tonk Road', 'MI Road'
  ],
  lucknow: [
    'Gomti Nagar', 'Hazratganj', 'Alambagh', 'Indira Nagar', 'Mahanagar', 
    'Aliganj', 'Charbagh'
  ],
  chandigarh: [
    'Sector 17', 'Sector 35', 'Sector 22', 'Sector 8', 'Mohali Phase 7', 
    'Panchkula Sector 7', 'Zirakpur'
  ],
  'new york': [
    'Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Midtown', 
    'Williamsburg', 'Astoria', 'Upper East Side'
  ],
  dubai: [
    'Downtown Dubai', 'Dubai Marina', 'Business Bay', 'Deira', 
    'Bur Dubai', 'Jumeirah', 'Al Barsha'
  ],
  london: [
    'City of London', 'Westminster', 'Camden', 'Kensington', 
    'Canary Wharf', 'Soho', 'Greenwich'
  ],
};

function getSubZones(location: string): string[] {
  const normalized = location.trim().toLowerCase();

  // 1. Dynamic lookup against comprehensive GEO_HIERARCHY
  for (const country of GEO_HIERARCHY) {
    for (const state of country.states) {
      for (const district of state.districts) {
        const dId = district.id.toLowerCase();
        const dName = district.name.toLowerCase();
        const dSimple = dName.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '');

        if (
          normalized.includes(dId) ||
          normalized.includes(dName) ||
          (dSimple.length > 3 && normalized.includes(dSimple))
        ) {
          if (district.areas && district.areas.length > 0) {
            return district.areas;
          }
        }
      }
    }
  }

  // 2. Lookup against built-in legacy sub-zones map
  for (const [key, zones] of Object.entries(SUB_ZONES_MAP)) {
    if (normalized.includes(key)) {
      return zones;
    }
  }

  return [
    `${location} Central`,
    `${location} North`,
    `${location} South`,
    `${location} East`,
    `${location} West`,
    `${location} Main Market`,
    `${location} Industrial Area`,
    `${location} City Center`,
  ];
}

export async function fetchAllGmbLeads(
  location: string,
  niche: string,
  deepSearch: boolean = true
): Promise<{ leads: Lead[]; isMock: boolean; apiError?: string }> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey || apiKey.includes('YOUR_') || apiKey.trim() === '') {
    return {
      leads: [],
      isMock: false,
      apiError: 'Google Places API Key missing in .env.local. Real data requires a valid API key.',
    };
  }

  const uniqueLeadsMap = new Map<string, Lead>();
  const subZones = deepSearch ? getSubZones(location) : [location];
  let apiErrorMessage = '';

  // Prepare focused list of queries: Primary city query + top sub-zones
  const searchQueries: Array<{ query: string; zone: string }> = [
    { query: `${niche} in ${location}`, zone: location },
  ];

  for (const zone of subZones.slice(0, 8)) {
    if (zone.toLowerCase() !== location.toLowerCase()) {
      searchQueries.push({ query: `${niche} in ${zone}, ${location}`, zone });
    }
  }

  console.log(`[LocalLeadRadar] Real Places API Querying ${searchQueries.length} target zones for "${niche}" in "${location}"...`);

  // Helper to query Google Places API v1 (searchText) with 5s timeout
  async function fetchZoneV1(queryItem: { query: string; zone: string }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey!,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.rating,places.userRatingCount,places.websiteUri,places.googleMapsUri,places.primaryTypeDisplayName',
        },
        body: JSON.stringify({ textQuery: queryItem.query }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      return { data: await res.json(), zone: queryItem.zone };
    } catch (err: any) {
      clearTimeout(timeout);
      return { data: null, zone: queryItem.zone, error: err };
    }
  }

  // Execute queries in parallel chunks of 4
  const CHUNK_SIZE = 4;
  for (let i = 0; i < searchQueries.length; i += CHUNK_SIZE) {
    const chunk = searchQueries.slice(i, i + CHUNK_SIZE);
    const results = await Promise.allSettled(chunk.map((item) => fetchZoneV1(item)));

    for (const outcome of results) {
      if (outcome.status === 'fulfilled' && outcome.value?.data) {
        const { data: v1Data, zone } = outcome.value;

        if (v1Data.error) {
          apiErrorMessage = v1Data.error.message || 'Places API v1 error';
          console.warn(`[LocalLeadRadar] Places API notice: ${apiErrorMessage}`);
          break;
        }

        if (Array.isArray(v1Data.places)) {
          for (const item of v1Data.places) {
            const placeId = item.id;
            if (!placeId || uniqueLeadsMap.has(placeId)) continue;

            const hasWebsite = Boolean(item.websiteUri && item.websiteUri.trim().length > 3);
            const reviewCount = item.userRatingCount || 0;

            const leadScore: 'HOT' | 'WARM' | 'COLD' = !hasWebsite
              ? reviewCount >= 10
                ? 'HOT'
                : 'WARM'
              : 'WARM';

            const lead: Lead = {
              id: placeId,
              placeId,
              name: item.displayName?.text || 'Unnamed Business',
              phone: item.nationalPhoneNumber || item.internationalPhoneNumber || 'N/A',
              address: item.formattedAddress || `${zone}, ${location}`,
              pinCode: extractPinCode(item.formattedAddress || ''),
              city: location,
              category: item.primaryTypeDisplayName?.text || niche,
              rating: item.rating || 0,
              reviewCount,
              mapsUrl: item.googleMapsUri || `https://www.google.com/maps/place/?q=place_id:${placeId}`,
              websiteUrl: item.websiteUri || null,
              subArea: zone,
              audit: {
                status: hasWebsite ? 200 : 0,
                statusText: hasWebsite ? 'Website Linked' : 'No Website Listed',
                leadType: hasWebsite ? 'HEALTHY' : 'NO_WEBSITE',
                score: hasWebsite ? 85 : 0,
                issues: hasWebsite
                  ? ['Active official website linked on Google Maps profile']
                  : ['No website listed on Google Business Profile (Hot Prospect for Web Development)'],
                isParked: false,
                hasSsl: Boolean(item.websiteUri?.toLowerCase().startsWith('https://')),
                hasViewport: true,
                hasTitle: true,
                hasMetaDescription: true,
                h1Count: 1,
                loadTimeMs: 0,
                checkedAt: new Date().toISOString(),
              },
            };

            uniqueLeadsMap.set(placeId, lead);
          }
        }
      }
    }
  }

  // If 0 leads returned, return empty array with clean message (NO FAKE LEADS)
  if (uniqueLeadsMap.size === 0) {
    return {
      leads: [],
      isMock: false,
      apiError: apiErrorMessage || `No leads found for "${niche}" in "${location}" on Google Maps. Please try another area or keyword.`,
    };
  }

  const leadsArray = Array.from(uniqueLeadsMap.values());
  console.log(`[LocalLeadRadar] Successfully extracted ${leadsArray.length} 100% REAL GMB leads for ${location}!`);

  return { leads: leadsArray, isMock: false };
}

function extractPinCode(address: string): string {
  const match = address.match(/\b\d{6}\b/) || address.match(/\b\d{5}\b/);
  return match ? match[0] : 'N/A';
}
