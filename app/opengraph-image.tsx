import { ImageResponse } from 'next/og';

// Route segment config
export const runtime = 'edge';

// Image metadata — standard OG image dimensions
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';
export const alt = 'LeadAdmin Portal - B2B Lead Generator, CRM & Telecalling Management Platform';

// OG Image generation
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
          padding: '80px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            marginBottom: '30px',
          }}
        >
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #6366f1, #9333ea, #ec4899)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              fontWeight: 900,
              color: 'white',
            }}
          >
            LR
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '48px', fontWeight: 800, color: 'white', display: 'flex' }}>
              Lead<span style={{ color: '#818cf8' }}>Admin</span>&nbsp;Portal
            </div>
            <div style={{ fontSize: '20px', color: '#94a3b8', fontWeight: 500 }}>
              B2B Lead Generator • CRM • Telecalling Management
            </div>
          </div>
        </div>

        {/* Feature tags */}
        <div
          style={{
            display: 'flex',
            gap: '16px',
            marginTop: '20px',
          }}
        >
          <div
            style={{
              padding: '12px 24px',
              borderRadius: '24px',
              background: 'rgba(99, 102, 241, 0.2)',
              border: '1px solid rgba(99, 102, 241, 0.4)',
              color: '#a5b4fc',
              fontSize: '18px',
              fontWeight: 600,
            }}
          >
            🎯 Lead Scraping
          </div>
          <div
            style={{
              padding: '12px 24px',
              borderRadius: '24px',
              background: 'rgba(147, 51, 234, 0.2)',
              border: '1px solid rgba(147, 51, 234, 0.4)',
              color: '#c4b5fd',
              fontSize: '18px',
              fontWeight: 600,
            }}
          >
            📊 SEO Audits
          </div>
          <div
            style={{
              padding: '12px 24px',
              borderRadius: '24px',
              background: 'rgba(236, 72, 153, 0.2)',
              border: '1px solid rgba(236, 72, 153, 0.4)',
              color: '#f9a8d4',
              fontSize: '18px',
              fontWeight: 600,
            }}
          >
            📞 Telecalling CRM
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
