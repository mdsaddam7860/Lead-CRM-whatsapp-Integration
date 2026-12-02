import * as cheerio from 'cheerio';
import { AuditResult, LeadType } from './types';

const PARKER_KEYWORDS = [
  'domain for sale',
  'buy this domain',
  'godaddy parked',
  'namecheap parking',
  'dan.com',
  'sedo.com',
  'hugedomains',
  'this domain is parked',
  'renew your domain',
  'domain expired',
  'parked page',
  'under construction'
];

export async function auditWebsite(websiteUrl: string | null | undefined): Promise<AuditResult> {
  const checkedAt = new Date().toISOString();

  // Case A: No website listed on GMB profile
  if (!websiteUrl || !websiteUrl.trim() || websiteUrl.trim().toLowerCase() === 'n/a') {
    return {
      status: 0,
      statusText: 'No Website Listed',
      leadType: 'NO_WEBSITE',
      score: 0,
      issues: ['No website listed on Google Business Profile (Highest Priority Lead)'],
      isParked: false,
      hasSsl: false,
      hasViewport: false,
      hasTitle: false,
      hasMetaDescription: false,
      h1Count: 0,
      loadTimeMs: 0,
      checkedAt,
    };
  }

  let formattedUrl = websiteUrl.trim();
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = `https://${formattedUrl}`;
  }

  const startTime = Date.now();
  const TIMEOUT_MS = 6000; // Increased to 6 seconds for realistic Indian hosting

  // Helper fetcher function with timeout
  const attemptFetch = async (targetUrl: string) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
        },
        signal: controller.signal,
        redirect: 'follow',
      });
      clearTimeout(timeoutId);
      return { res, error: null };
    } catch (err: any) {
      clearTimeout(timeoutId);
      return { res: null, error: err };
    }
  };

  try {
    let { res: response, error: fetchErr } = await attemptFetch(formattedUrl);

    // If HTTPS failed due to SSL or connection refused, fallback to HTTP
    if (!response && formattedUrl.startsWith('https://')) {
      const httpUrl = formattedUrl.replace(/^https:\/\//i, 'http://');
      const fallbackResult = await attemptFetch(httpUrl);
      if (fallbackResult.res) {
        response = fallbackResult.res;
        formattedUrl = httpUrl;
        fetchErr = null;
      }
    }

    if (!response) {
      throw fetchErr || new Error('Connection failed');
    }

    const hasSsl = formattedUrl.toLowerCase().startsWith('https://');
    const loadTimeMs = Date.now() - startTime;
    const status = response.status;
    const statusText = response.statusText;

    // HTTP Error Status (4xx, 5xx)
    if (!response.ok) {
      return {
        status,
        statusText,
        leadType: 'BROKEN_WEBSITE',
        score: 0,
        issues: [`HTTP ${status} ${statusText || 'Server Error'}`],
        isParked: false,
        hasSsl,
        hasViewport: false,
        hasTitle: false,
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs,
        checkedAt,
      };
    }

    let htmlText = '';
    try {
      const rawText = await response.text();
      htmlText = rawText.length > 250000 ? rawText.slice(0, 250000) : rawText;
    } catch {
      htmlText = '';
    }
    const $ = cheerio.load(htmlText);

    // Parked domain detection
    const pageText = $('body').text().toLowerCase();
    const isParked = PARKER_KEYWORDS.some((kw) => pageText.includes(kw));

    if (isParked) {
      return {
        status,
        statusText: 'Domain Parked / For Sale',
        leadType: 'EXPIRED_DOMAIN',
        score: 0,
        issues: ['Domain is parked, expired, or listed for sale'],
        isParked: true,
        hasSsl,
        hasViewport: false,
        hasTitle: false,
        hasMetaDescription: false,
        h1Count: 0,
        loadTimeMs,
        checkedAt,
      };
    }

    // Technical SEO Audit
    const issues: string[] = [];
    let score = 100;

    // Viewport check (Mobile friendliness)
    const viewport = $('meta[name="viewport"]').attr('content');
    const hasViewport = Boolean(viewport && viewport.includes('width'));
    if (!hasViewport) {
      score -= 25;
      issues.push('Missing viewport tag (not mobile-friendly)');
    }

    // Title check
    const titleText = $('title').text().trim();
    const hasTitle = Boolean(titleText && titleText.length >= 5);
    if (!hasTitle) {
      score -= 20;
      issues.push('Missing or inadequate <title> tag');
    }

    // Meta description check
    const metaDesc = $('meta[name="description"]').attr('content');
    const hasMetaDescription = Boolean(metaDesc && metaDesc.trim().length >= 10);
    if (!hasMetaDescription) {
      score -= 20;
      issues.push('Missing <meta name="description"> tag');
    }

    // H1 check
    const h1Count = $('h1').length;
    if (h1Count === 0) {
      score -= 20;
      issues.push('Missing <h1> heading tag');
    } else if (h1Count > 2) {
      score -= 10;
      issues.push(`Too many <h1> tags found (${h1Count})`);
    }

    // Page Load speed check (TTFB)
    if (loadTimeMs > 3000) {
      score -= 15;
      issues.push(`Slow page load speed (${(loadTimeMs / 1000).toFixed(1)}s > 3.0s)`);
    }

    // SSL check
    if (!hasSsl) {
      score -= 10;
      issues.push('Insecure website (No SSL / HTTP only)');
    }

    // Final score clamp
    score = Math.max(0, Math.min(100, score));

    const leadType: LeadType = score < 50 ? 'POOR_SEO' : 'HEALTHY';

    return {
      status,
      statusText: '200 OK',
      leadType,
      score,
      issues: issues.length > 0 ? issues : ['No critical issues detected'],
      isParked: false,
      hasSsl,
      hasViewport,
      hasTitle,
      titleText,
      hasMetaDescription,
      h1Count,
      loadTimeMs,
      checkedAt,
    };
  } catch (err: any) {
    const loadTimeMs = Date.now() - startTime;
    const isTimeout = err.name === 'AbortError' || err.message?.includes('aborted');

    return {
      status: 0,
      statusText: isTimeout ? 'Timeout (>6s)' : 'Connection Failed',
      leadType: isTimeout ? 'BROKEN_WEBSITE' : 'EXPIRED_DOMAIN',
      score: 0,
      issues: [isTimeout ? 'Server timeout (>6s unreachable)' : `Connection failed: ${err.message || 'DNS / Network Error'}`],
      isParked: false,
      hasSsl: formattedUrl.toLowerCase().startsWith('https://'),
      hasViewport: false,
      hasTitle: false,
      hasMetaDescription: false,
      h1Count: 0,
      loadTimeMs,
      checkedAt,
    };
  }
}
