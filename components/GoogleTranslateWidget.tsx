'use client';

import React, { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

declare global {
  interface Window {
    google?: any;
    googleTranslateElementInit?: () => void;
  }
}

interface GoogleTranslateWidgetProps {
  id?: string;
  className?: string;
  showCustomDropdown?: boolean;
  onLanguageChange?: (lang: string) => void;
}

export const INDIAN_LANGUAGES = [
  { code: 'hi', label: '🇮🇳 Hindi (हिन्दी)' },
  { code: 'en', label: '🇬🇧 English' },
  { code: 'bn', label: '🇮🇳 Bengali (বাংলা)' },
  { code: 'mr', label: '🇮🇳 Marathi (मराठी)' },
  { code: 'gu', label: '🇮🇳 Gujarati (ગુજરાતી)' },
  { code: 'pa', label: '🇮🇳 Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'te', label: '🇮🇳 Telugu (తెలుగు)' },
  { code: 'ta', label: '🇮🇳 Tamil (தமிழ்)' },
  { code: 'ur', label: '🇮🇳 Urdu (اردو)' },
  { code: 'kn', label: '🇮🇳 Kannada (ಕನ್ನಡ)' },
  { code: 'ml', label: '🇮🇳 Malayalam (മലയാളം)' },
];

export const GoogleTranslateWidget: React.FC<GoogleTranslateWidgetProps> = ({
  id = 'google_translate_element',
  className = '',
  showCustomDropdown = true,
  onLanguageChange,
}) => {
  const [selectedLang, setSelectedLang] = useState<string>('hi');

  useEffect(() => {
    // Check existing cookie
    const cookies = document.cookie.split(';');
    const googtransCookie = cookies.find((c) => c.trim().startsWith('googtrans='));
    if (googtransCookie) {
      const match = googtransCookie.trim().split('=')[1];
      if (match) {
        const parts = match.split('/');
        const currentLang = parts[parts.length - 1];
        if (currentLang) setSelectedLang(currentLang);
      }
    }

    // Define the initialization callback
    window.googleTranslateElementInit = () => {
      if (window.google && window.google.translate) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: 'hi,en,bn,mr,gu,pa,te,ta,ur,kn,ml,or',
            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false,
          },
          id
        );
      }
    };

    // Load official Google Translate script if not yet loaded
    const scriptId = 'google-translate-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google && window.google.translate) {
      window.googleTranslateElementInit();
    }

    // Suppress Google Translate Top Banner and body top shift
    const cleanupGoogleBanner = () => {
      if (document.body.style.top && document.body.style.top !== '0px') {
        document.body.style.top = '0px';
      }
      const bannerFrames = document.querySelectorAll('iframe.goog-te-banner-frame, .goog-te-banner-frame');
      bannerFrames.forEach((el) => {
        (el as HTMLElement).style.display = 'none';
        (el as HTMLElement).style.visibility = 'hidden';
      });
      const skipElements = document.querySelectorAll('body > .skiptranslate');
      skipElements.forEach((el) => {
        if (!el.classList.contains('google-translate-wrapper')) {
          (el as HTMLElement).style.display = 'none';
        }
      });
    };

    cleanupGoogleBanner();
    const interval = setInterval(cleanupGoogleBanner, 500);

    const observer = new MutationObserver(cleanupGoogleBanner);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'], childList: true });

    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, [id]);

  const handleSelectLanguage = (langCode: string) => {
    setSelectedLang(langCode);
    if (onLanguageChange) onLanguageChange(langCode);

    // Set standard Google Translate cookie
    const cookieVal = `/auto/${langCode}`;
    document.cookie = `googtrans=${cookieVal}; path=/;`;
    if (typeof window !== 'undefined' && window.location.hostname) {
      document.cookie = `googtrans=${cookieVal}; path=/; domain=${window.location.hostname};`;
    }

    // Try finding Google's dropdown select and triggering change
    const googleSelect = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (googleSelect) {
      googleSelect.value = langCode;
      googleSelect.dispatchEvent(new Event('change'));
    } else {
      // Reload page to let Google translate cookie take full effect
      window.location.reload();
    }
  };

  return (
    <div className={`google-translate-wrapper inline-flex items-center gap-1.5 ${className}`}>
      {showCustomDropdown && (
        <div className="relative inline-flex items-center">
          <Globe className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 pointer-events-none" />
          <select
            value={selectedLang}
            onChange={(e) => handleSelectLanguage(e.target.value)}
            className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-sky-200 hover:text-white border border-slate-700 hover:border-sky-500/50 text-xs font-semibold shadow-sm outline-none cursor-pointer transition-all appearance-none"
            title="Google Translate: Select Language"
          >
            {INDIAN_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-slate-900 text-slate-100 py-1">
                {l.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Hidden Official Google Translate Container (Never renders visible ugly box) */}
      <div id={id} className="notranslate" style={{ display: 'none', position: 'absolute', width: 0, height: 0, opacity: 0 }} />
    </div>
  );
};
