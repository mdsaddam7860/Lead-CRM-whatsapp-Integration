import { Lead, LeadType, AuditResult } from './types';

const MOCK_SUB_AREAS = [
  'Boring Road', 'Kankarbagh', 'Bailey Road', 'Patliputra', 
  'Rajendra Nagar', 'Fraser Road', 'Exhibition Road', 'Anisabad', 
  'Danapur', 'Saguna More', 'Ashok Rajpath', 'Kurji', 'Raja Bazar', 'Gola Road'
];

const MOCK_PREFIXES = [
  'Apex', 'Vanguard', 'Global', 'Apex City', 'Metro', 'Sunlight', 
  'CarePlus', 'Prime', 'Royal', 'Divine', 'Healing Touch', 'Benchmark', 
  'Pioneer', 'Horizon', 'TrustCare', 'Zenith', 'Elevate', 'Signature'
];

const MOCK_OWNERS = [
  'Dr. Aishwarya Verma', 'Dr. Sanjay Kumar', 'Dr. Manish Gupta', 'Director R.K. Sharma',
  'Dr. Pooja Singh', 'Dr. Alok Nath', 'Director Vikash Roy', 'Dr. Neha Prasad',
  'Dr. Arvind Pandey', 'Director Anuj Sinha', 'Dr. Meenakshi Jha', 'Dr. Amit Trivedi'
];

const MOCK_LANDMARKS = [
  'Near A.N. College', 'Opp. Pantaloons Mall', 'Behind SBI Main Branch', 
  'Near Metro Pillar 42', 'Opp. City Hospital', 'Beside Domino\'s Pizza',
  'Main Market Chowk', 'Near Golghar Roundabout'
];

export function generateMockLeads(location: string, niche: string, count: number = 40): Lead[] {
  const leads: Lead[] = [];
  const cleanLoc = location || 'Patna';
  const cleanNiche = niche || 'IVF Centre';

  const leadTypeDistribution: LeadType[] = [
    'NO_WEBSITE',
    'NO_WEBSITE',
    'NO_WEBSITE',
    'BROKEN_WEBSITE',
    'EXPIRED_DOMAIN',
    'POOR_SEO',
    'POOR_SEO',
    'HEALTHY',
  ];

  for (let i = 1; i <= count; i++) {
    const subArea = MOCK_SUB_AREAS[(i - 1) % MOCK_SUB_AREAS.length];
    const prefix = MOCK_PREFIXES[(i - 1) % MOCK_PREFIXES.length];
    const ownerName = MOCK_OWNERS[(i - 1) % MOCK_OWNERS.length];
    const landmark = MOCK_LANDMARKS[(i - 1) % MOCK_LANDMARKS.length];
    const name = `${prefix} ${cleanNiche} & Research Institute`;
    const placeId = `mock_place_${cleanLoc.toLowerCase()}_${i}_${Date.now()}`;
    const phone = `+91 ${98 + (i % 2)}${Math.floor(10000000 + Math.random() * 90000000)}`.slice(0, 15);
    const isMobile = true;
    const pinCode = `800${10 + (i % 20)}`;
    const address = `Plot No. ${12 + i * 3}, ${subArea}, ${landmark}, ${cleanLoc}, Bihar ${pinCode}`;
    const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(name + ' ' + address)}`;
    const rating = parseFloat((3.6 + (i % 14) * 0.1).toFixed(1));
    const reviewCount = Math.floor(15 + (i * 17) % 350);

    const leadType = leadTypeDistribution[(i - 1) % leadTypeDistribution.length];

    const leadScore: 'HOT' | 'WARM' | 'COLD' = 
      (leadType === 'NO_WEBSITE' || leadType === 'BROKEN_WEBSITE' || leadType === 'EXPIRED_DOMAIN') && reviewCount >= 20
        ? 'HOT'
        : reviewCount >= 10
        ? 'WARM'
        : 'COLD';

    let websiteUrl: string | null = null;
    let audit: AuditResult;

    if (leadType === 'NO_WEBSITE') {
      websiteUrl = null;
      audit = {
        status: 0,
        statusText: 'No Website Listed',
        leadType: 'NO_WEBSITE',
        score: 0,
        issues: ['No website listed on Google Business Profile'],
        isParked: false,
        hasSsl: false,
        hasViewport: false,
        hasTitle: false,
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs: 0,
        checkedAt: new Date().toISOString(),
      };
    } else if (leadType === 'BROKEN_WEBSITE') {
      const domain = `${prefix.toLowerCase()}${cleanNiche.replace(/\s+/g, '').toLowerCase()}${i}.org`;
      websiteUrl = `http://${domain}`;
      audit = {
        status: 404,
        statusText: 'Not Found',
        leadType: 'BROKEN_WEBSITE',
        score: 0,
        issues: ['HTTP 404 Not Found - Website down or broken URL'],
        isParked: false,
        hasSsl: false,
        hasViewport: false,
        hasTitle: false,
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs: 4200,
        checkedAt: new Date().toISOString(),
      };
    } else if (leadType === 'EXPIRED_DOMAIN') {
      const domain = `${prefix.toLowerCase()}-${cleanLoc.toLowerCase()}.com`;
      websiteUrl = `http://${domain}`;
      audit = {
        status: 200,
        statusText: 'Parked Domain',
        leadType: 'EXPIRED_DOMAIN',
        score: 0,
        issues: ['Domain is parked for sale (GoDaddy / Dan.com parking page)'],
        isParked: true,
        hasSsl: false,
        hasViewport: false,
        hasTitle: false,
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs: 1200,
        checkedAt: new Date().toISOString(),
      };
    } else if (leadType === 'POOR_SEO') {
      const domain = `${prefix.toLowerCase()}${cleanLoc.toLowerCase()}.in`;
      websiteUrl = `http://${domain}`;
      audit = {
        status: 200,
        statusText: '200 OK',
        leadType: 'POOR_SEO',
        score: 35,
        issues: [
          'Missing viewport meta tag (not mobile friendly)',
          'Missing <meta name="description"> tag',
          'Missing <h1> heading tag',
          'Insecure website (No SSL / HTTP only)',
        ],
        isParked: false,
        hasSsl: false,
        hasViewport: false,
        hasTitle: true,
        titleText: 'Home Page',
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs: 3800,
        checkedAt: new Date().toISOString(),
      };
    } else {
      const domain = `${prefix.toLowerCase()}${cleanNiche.replace(/\s+/g, '').toLowerCase()}.com`;
      websiteUrl = `https://${domain}`;
      audit = {
        status: 200,
        statusText: '200 OK',
        leadType: 'HEALTHY',
        score: 92,
        issues: ['No critical issues detected'],
        isParked: false,
        hasSsl: true,
        hasViewport: true,
        hasTitle: true,
        titleText: `${prefix} ${cleanNiche} - Best Specialty Center in ${cleanLoc}`,
        hasMetaDescription: true,
        h1Count: 1,
        loadTimeMs: 850,
        checkedAt: new Date().toISOString(),
      };
    }

    leads.push({
      id: placeId,
      placeId,
      name,
      ownerName,
      phone,
      isMobile,
      leadScore,
      landmark,
      address,
      pinCode,
      city: cleanLoc,
      category: cleanNiche,
      rating,
      reviewCount,
      mapsUrl,
      websiteUrl,
      claimed: i % 3 !== 0,
      subArea,
      audit,
    });
  }

  return leads;
}
