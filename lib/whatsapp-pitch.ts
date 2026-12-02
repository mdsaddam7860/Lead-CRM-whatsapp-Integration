/**
 * WhatsApp Pitch & Phone Sanitizer Engine
 * Formats clean 10-digit Indian numbers and generates irresistible, 
 * personalized audit messages for web development & SEO services.
 */

export interface PhoneValidation {
  raw: string;
  cleanNumber: string; // e.g. "919876543210"
  formattedDisplay: string; // e.g. "+91 98765 43210"
  isMobile: boolean; // true if 10-digit mobile starting with 6, 7, 8, 9
  isLandline: boolean;
}

export function validateIndianPhone(phone: string | null | undefined): PhoneValidation {
  if (!phone || phone.trim() === '' || phone === 'N/A') {
    return { raw: 'N/A', cleanNumber: '', formattedDisplay: 'N/A', isMobile: false, isLandline: false };
  }

  // Remove all non-numeric characters
  let digits = phone.replace(/\D/g, '');

  // Strip leading 0 or 91 if present
  if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }

  // Valid 10-digit Indian Mobile check (starts with 6, 7, 8, 9)
  const isMobile = digits.length === 10 && /^[6-9]/.test(digits);
  const isLandline = digits.length === 10 && !/^[6-9]/.test(digits);

  const cleanNumber = isMobile ? `91${digits}` : digits;
  const formattedDisplay = isMobile
    ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
    : phone;

  return {
    raw: phone,
    cleanNumber,
    formattedDisplay,
    isMobile,
    isLandline,
  };
}

export function extractDoctorOrOwnerName(businessName: string, category?: string): string {
  if (!businessName) return 'Business Owner';

  // Check if business has Dr. / Doctor in name
  const drMatch = businessName.match(/(?:Dr\.?|Doctor)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  if (drMatch) {
    return `Dr. ${drMatch[1]}`;
  }

  // Check for Director / Principal
  const directorMatch = businessName.match(/(?:Director|Principal|Founder)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  if (directorMatch) {
    return `${directorMatch[1]}`;
  }

  if (category && /school|college|institute|academy/i.test(category)) {
    return 'Director';
  }

  if (category && /clinic|dental|hospital|doctor|health/i.test(category)) {
    return 'Doctor';
  }

  return 'Business Owner';
}

export interface WebsitePackage {
  id: string;
  name: string;
  price: number;
  priceDisplay: string;
  gstText: string;
  badge?: string;
  badgeColor?: string;
  subtitle: string;
  features: string[];
}

export const WEBSITE_PACKAGES: WebsitePackage[] = [
  {
    id: 'static',
    name: 'Static',
    price: 3499,
    priceDisplay: '₹3,499',
    gstText: '+ GST - One-Time',
    subtitle: 'Individuals & small businesses needing a simple presence',
    features: [
      '5-Page Static Website',
      'Basic UI Design',
      'Mobile-Responsive Layout',
      'Static Contact Form',
      'Google Maps Embed',
      'No CMS / Backend',
      '15 Days Free Support',
    ],
  },
  {
    id: 'launch',
    name: 'Launch',
    price: 6999,
    priceDisplay: '₹6,999',
    gstText: '+ GST - One-Time',
    subtitle: 'Startups & freelancers needing a professional presence',
    features: [
      '5-Page Responsive Website',
      'Modern UI Design (1 Revision)',
      'Mobile-First Development',
      'Basic On-Page SEO',
      'Contact Form Integration',
      'Google Analytics Setup',
      '1 Month Free Support',
    ],
  },
  {
    id: 'business_pro',
    name: 'Business Pro',
    price: 14999,
    priceDisplay: '₹14,999',
    gstText: '+ GST - One-Time',
    badge: 'POPULAR',
    badgeColor: 'bg-red-500 text-white',
    subtitle: 'Growing SMEs who want a powerful business website',
    features: [
      '10-Page Responsive Website',
      'Premium UI/UX Design (3 Revisions)',
      'CMS Integration (WordPress)',
      'SEO-Optimised Structure',
      'Speed & Performance Optimised',
      'Blog + Social Media Links',
      'Enquiry / Booking Forms',
      '3 Months Free Support',
    ],
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce',
    price: 24999,
    priceDisplay: '₹24,999',
    gstText: '+ GST - One-Time',
    badge: 'BEST VALUE',
    badgeColor: 'bg-amber-500 text-white',
    subtitle: 'Enterprises & fast-growing brands wanting premium web',
    features: [
      '20+ Pages + Custom Animations',
      'Full Custom UI/UX Design',
      'Advanced CMS + Admin Panel',
      'Technical SEO + Schema Markup',
      'Core Web Vitals Optimisation',
      'WhatsApp + Chat Integration',
      'Multilingual Option',
      '6 Months Premium Support',
    ],
  },
];

export type WhatsAppTemplate = 'pitch' | 'pricing' | 'meeting' | 'payment';

export function generateWhatsAppPitch(
  lead: any,
  lang: 'hi' | 'en' = 'en',
  template: WhatsAppTemplate = 'pitch'
): string {
  const name = lead.name || 'Your Business';
  const owner = lead.ownerName || lead.owner_name || extractDoctorOrOwnerName(name, lead.category);
  const city = lead.city || lead.subArea || lead.sub_area || 'your city';
  const leadType = lead.lead_type || lead.audit?.leadType || 'NO_WEBSITE';

  // 1. PRICING & PACKAGES TEMPLATE (Website Design & Dev)
  if (template === 'pricing') {
    return `Hello ${owner},

Regarding our Website Design & Development discussion for *${name}*, here is our transparent package summary:

⚡ *1. Static (₹3,499 + GST - One-Time)*
• 5-Page Static Website
• Basic UI Design & Mobile-Responsive Layout
• Static Contact Form & Google Maps Embed
• 15 Days Free Support

🚀 *2. Launch (₹6,999 + GST - One-Time)*
• 5-Page Responsive Website
• Modern UI Design (1 Revision) & Mobile-First Development
• Basic On-Page SEO & Contact Form Integration
• Google Analytics Setup + 1 Month Free Support

🔥 *3. Business Pro [POPULAR] (₹14,999 + GST - One-Time)*
• 10-Page Responsive Website & Premium UI/UX Design (3 Revisions)
• CMS Integration (WordPress) & SEO-Optimised Structure
• Speed & Performance Optimised + Blog & Social Media Links
• Enquiry / Booking Forms + 3 Months Free Support

💎 *4. E-Commerce [BEST VALUE] (₹24,999 + GST - One-Time)*
• 20+ Pages + Custom Animations & Full Custom UI/UX Design
• Advanced CMS + Admin Panel & Technical SEO + Schema Markup
• Core Web Vitals Optimisation & WhatsApp + Chat Integration
• Multilingual Option + 6 Months Premium Support

Which package would best suit your business goals? We can start with a ₹0 free prototype demo!`;
  }

  // 2. MEETING / DEMO INVITATION
  if (template === 'meeting') {
    return `Hello ${owner},

Hope you are having a productive day!

We have prepared a customized live website concept for *${name}*.

Would you be open for a quick 5-minute WhatsApp screen-share or phone call today at 4:00 PM or 6:00 PM to review it together?

Please let me know a convenient time for you. Thank you!`;
  }

  // 3. PAYMENT / ADVANCE TOKEN DETAILS
  if (template === 'payment') {
    return `Hello ${owner},

Thank you for confirming your website project for *${name}*!

To begin work, please find our official payment details below:

💳 *Bank / UPI Details:*
• UPI ID: radarbusiness@upi
• Account Name: LeadRadar Technologies
• Bank: HDFC Bank / ICICI Bank

Once the initial token advance is transferred, our design team will deliver the first revision within 48 hours. Please share the confirmation screenshot here. Thank you!`;
  }

  // 4. DEFAULT ZERO-ADVANCE AUDIT PITCH
  let issueHeadline = '';
  let solutionText = '';

  if (leadType === 'NO_WEBSITE') {
    issueHeadline = `⚠️ *Your business currently does not have an official website listed on Google.*`;
    solutionText = `We can design a *Modern, High-Speed & Mobile-Optimized Website* for your business (with direct 1-Click WhatsApp chat, booking form & Google SEO setup).`;
  } else if (leadType === 'BROKEN_WEBSITE' || leadType === 'EXPIRED_DOMAIN') {
    issueHeadline = `⚠️ *Your website is currently inaccessible (showing 404 Error / Site Down alert).*`;
    solutionText = `We can restore and revamp your website within 24 hours so you never lose valuable inquiries.`;
  } else {
    issueHeadline = `⚠️ *Your website has critical performance issues (SSL Security alert + slow mobile load speed).*`;
    solutionText = `We can fix your SSL security certificate and optimize mobile load speed to a 90+ score.`;
  }

  return `Hello ${owner}! 👋

We recently performed a complimentary technical digital audit of *${name}* (${city}) on Google:

${issueHeadline}
As a result, potential clients searching online may be shifting to nearby competitors.

💡 *Our Solution:*
${solutionText}

🎁 *Zero-Risk Offer:*
We require *₹0 Advance*. We will prepare a live sample prototype of your new website first. You only proceed if you love the design!

May I send you a quick 2-minute live demo link here on WhatsApp?`;
}

export function getWhatsAppUrl(
  lead: any,
  lang: 'hi' | 'en' = 'en',
  template: WhatsAppTemplate = 'pitch'
): string {
  const validation = validateIndianPhone(lead.phone);
  const text = generateWhatsAppPitch(lead, lang, template);
  return `https://wa.me/${validation.cleanNumber}?text=${encodeURIComponent(text)}`;
}
