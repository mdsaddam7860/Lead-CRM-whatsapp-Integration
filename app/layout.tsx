import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'LeadAdmin Portal – B2B Lead Generator, CRM & Telecalling Management',
    template: '%s | LeadAdmin Portal',
  },
  description:
    'LeadAdmin Portal is a full-stack B2B lead generation platform. Scrape Google Maps leads, run automated SEO audits, manage telecalling CRM, track callbacks, and boost conversions with role-based dashboards for Owners, Managers & Callers.',
  keywords: [
    'lead generation',
    'B2B leads',
    'CRM software',
    'telecalling CRM',
    'Google Maps scraper',
    'local business leads',
    'SEO audit tool',
    'lead management system',
    'calling CRM',
    'GMB lead generator',
    'business lead scraper',
    'sales CRM dashboard',
    'lead tracking software',
    'telecaller management',
  ],
  authors: [{ name: 'LeadAdmin Portal' }],
  creator: 'LeadAdmin Portal',
  publisher: 'LeadAdmin Portal',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'LeadAdmin Portal',
    title: 'LeadAdmin Portal – B2B Lead Generator, CRM & Telecalling Management',
    description:
      'Full-stack B2B lead generation platform. Scrape Google Maps leads, run SEO audits, manage telecalling CRM with role-based dashboards.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LeadAdmin Portal – B2B Lead Generator & CRM',
    description:
      'Scrape local business leads, audit websites, and manage telecalling operations with a powerful CRM dashboard.',
  },
  icons: {
    icon: '/lead-admin-portal-logo.svg',
    apple: '/lead-crm-apple-touch-icon.svg',
  },
  manifest: '/site.webmanifest',
  metadataBase: new URL('http://localhost:3000'),
};

import { ToastContainer } from '@/components/crm/ToastContainer';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  // Restore theme immediately to prevent flash
                  var savedTheme = localStorage.getItem('theme');
                  if (savedTheme === 'light') {
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                  }
                  // Restore font size immediately
                  var savedFontSize = localStorage.getItem('lead_font_size');
                  if (savedFontSize) {
                    var size = parseInt(savedFontSize, 10);
                    if (size >= 13 && size <= 18) {
                      document.documentElement.style.fontSize = size + 'px';
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-slate-100 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 antialiased min-h-screen selection:bg-indigo-500 selection:text-white">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
