import { Lead, ColdPitch } from './types';

export function generateColdPitch(lead: Lead): ColdPitch {
  const name = lead.name;
  const city = lead.city || 'your area';
  const niche = lead.category || 'business';

  let whatsappMessage = '';
  let emailSubject = '';
  let emailBody = '';

  switch (lead.audit.leadType) {
    case 'NO_WEBSITE':
      whatsappMessage = `Hi ${name} team! I noticed your Google Business profile in ${city} has no website link attached. Over 70% of local ${niche} customers skip businesses without a site — we can build you a high-converting mobile site in 48h. Can I send a quick preview?`;
      emailSubject = `Quick question regarding ${name}'s Google Business profile in ${city}`;
      emailBody = `Hi ${name} Management,\n\nWhile auditing local ${niche} listings in ${city}, I noticed your Google Business Profile currently has no website listed.\n\nPotential clients searching for ${niche} services are going to competitors simply because there is no website link to click.\n\nWe specialize in creating fast, mobile-friendly websites for ${niche}s that convert Google Maps traffic into direct inquiries.\n\nWould you be open to a 2-minute quick look at a custom design draft for ${name}?\n\nBest regards,\nAgency Growth Team`;
      break;

    case 'BROKEN_WEBSITE':
      whatsappMessage = `Hi ${name} team! Quick heads up: your website link (${lead.websiteUrl}) on Google Maps is currently returning a 404/Server Error. You are losing potential customers daily — would you like us to fix or replace it immediately?`;
      emailSubject = `URGENT: ${name}'s website link on Google Maps is returning an error`;
      emailBody = `Hi ${name} Management,\n\nI was reviewing ${niche} listings on Google Maps in ${city} and noticed your profile website link (${lead.websiteUrl}) is currently throwing a broken server error (${lead.audit.statusText || '404 Error'}).\n\nWhen local clients click your profile link, they land on a broken error page, which damages credibility and wastes your GMB ranking.\n\nWe can get your website restored or replaced within 24 hours.\n\nWould you like me to send over a quick diagnostic report?\n\nBest regards,\nTechnical Audit Team`;
      break;

    case 'EXPIRED_DOMAIN':
      whatsappMessage = `Hi ${name}! I noticed your Google Maps website link is leading to a parked/expired domain page ("Domain for sale"). This can mislead your clients — can we help you reclaim your site or launch a fresh link today?`;
      emailSubject = `Attention: ${name}'s Google Maps link points to a Parked/Expired Domain`;
      emailBody = `Hi ${name} Management,\n\nI wanted to drop a quick alert: your website link listed on your Google Business Profile (${lead.websiteUrl}) currently displays a Domain Parked / For Sale page.\n\nCustomers looking for ${niche} services in ${city} who click your link see a domain broker banner instead of your official business page.\n\nWe can rapidly setup a secure, modern web landing page for ${name} to restore your professional image.\n\nLet me know if you would like us to resolve this for you.\n\nBest regards,\nWeb Management Team`;
      break;

    case 'POOR_SEO':
      const issueSummary = lead.audit.issues.slice(0, 2).join(' & ');
      whatsappMessage = `Hi ${name}! We ran a fast tech audit on your site (${lead.websiteUrl}): it scored ${lead.audit.score}/100 due to ${issueSummary}. Fixing these can double your Google Maps bookings. Want a free 1-page report?`;
      emailSubject = `Technical Audit for ${name}: ${lead.audit.issues.length} critical SEO fixes found`;
      emailBody = `Hi ${name} Management,\n\nOur automated SEO scanner audited ${niche} websites in ${city} and identified a few critical technical bottlenecks on ${lead.websiteUrl}:\n\nKey issues detected:\n${lead.audit.issues.map((iss) => ` - ${iss}`).join('\n')}\n\nFixing these technical items will significantly boost your mobile Google search rank and page conversion rate.\n\nWould you be open to receiving our full complimentary audit checklist?\n\nBest regards,\nSEO Growth Team`;
      break;

    default:
      whatsappMessage = `Hi ${name}! Great work on your Google profile with ${lead.reviewCount} reviews (${lead.rating}★). We help top-rated ${niche}s scale local search traffic. Open to a quick chat?`;
      emailSubject = `Growth opportunity for ${name} in ${city}`;
      emailBody = `Hi ${name} Team,\n\nCongratulations on building a top-rated ${niche} profile in ${city} with ${lead.reviewCount} reviews!\n\nWe help leading ${niche}s convert more of their search traffic into paying clients.\n\nWould you be interested in seeing how we can scale your monthly patient/client inquiries?\n\nBest regards,\nGrowth Partner`;
      break;
  }

  return {
    leadId: lead.id,
    businessName: lead.name,
    phone: lead.phone,
    leadType: lead.audit.leadType,
    whatsappMessage,
    emailSubject,
    emailBody,
  };
}
