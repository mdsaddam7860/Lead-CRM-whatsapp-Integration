'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  MessageSquare,
  CheckCircle2,
  Clock,
  Calendar,
  FileText,
  Loader2,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ChevronRight,
  AlertTriangle,
  Lightbulb,
  Check,
  User,
  MapPin,
  Star,
  Flame,
  IndianRupee,
  Globe,
  Package,
} from 'lucide-react';
import {
  validateIndianPhone,
  extractDoctorOrOwnerName,
  getWhatsAppUrl,
  WhatsAppTemplate,
  WEBSITE_PACKAGES,
  WebsitePackage,
} from '@/lib/whatsapp-pitch';
import { toast } from '@/lib/toast';
import { QuotationModal } from '@/components/crm/QuotationModal';

interface CallDispositionModalProps {
  isOpen?: boolean;
  lead: any;
  onClose: () => void;
  onSuccess?: () => void;
  onSubmitSuccess?: () => void;
  onNextLead?: () => void;
  hasNextLead?: boolean;
}

export const CallDispositionModal: React.FC<CallDispositionModalProps> = ({
  isOpen = true,
  lead,
  onClose,
  onSuccess,
  onSubmitSuccess,
  onNextLead,
  hasNextLead = false,
}) => {
  if (!isOpen || !lead) return null;

  const [status, setStatus] = useState<string>(lead.status === 'NEW' ? 'CALLED' : lead.status);
  const [dealValue, setDealValue] = useState<string>(lead.deal_value ? String(lead.deal_value) : '');
  const [pitchLang, setPitchLang] = useState<'hi' | 'en'>('en');
  const [waTemplate, setWaTemplate] = useState<WhatsAppTemplate>('pitch');
  const [notes, setNotes] = useState<string>('');
  const [followUpDate, setFollowUpDate] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeObjection, setActiveObjection] = useState<number>(0);
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [showBlacklistConfirm, setShowBlacklistConfirm] = useState<boolean>(false);
  const [showPricingModal, setShowPricingModal] = useState<boolean>(false);
  const [showQuotationModal, setShowQuotationModal] = useState<boolean>(false);

  const phoneVal = validateIndianPhone(lead.phone);
  const ownerName = lead.owner_name || lead.ownerName || extractDoctorOrOwnerName(lead.name, lead.category);
  const city = lead.sub_area || lead.subArea || lead.city || 'Patna';
  const leadType = lead.lead_type || lead.audit?.leadType || 'NO_WEBSITE';
  const rating = lead.rating || 4.5;
  const reviewCount = lead.review_count || lead.reviewCount || 10;
  const rawWebsite = lead.website_url || lead.websiteUrl || lead.website || lead.audit?.websiteUrl;
  const websiteUrl = rawWebsite && rawWebsite !== 'null' && rawWebsite !== 'undefined' && typeof rawWebsite === 'string' && rawWebsite.trim() ? rawWebsite.trim() : null;
  const mapsUrl = lead.maps_url || lead.mapsUrl;

  // Dynamic Calling Script based on Lead Type and Language (Hindi / English)
  const getCallingScript = (lang: 'hi' | 'en') => {
    if (lang === 'en') {
      if (leadType === 'NO_WEBSITE') {
        return {
          tagline: '🚨 No Official Website Found (High Conversion Opportunity)',
          opening: `Hello ${ownerName}! I am calling from the local digital & web systems team in ${city}.`,
          body: `I saw your business "${lead.name}" is very popular on Google Maps—with a ${rating}⭐ rating and ${reviewCount}+ reviews. However, you do not have an official website listed. Every day, 50+ local clients search on Google, but end up going to competitors because you don't have a direct website.`,
          hook: `We are not asking for any advance payment (₹0 Advance). We would like to create a modern, high-speed Sample Website Preview for your business and share it directly on WhatsApp. You only proceed if you like it.`,
          question: `May I share a 2-minute live demo link with you on WhatsApp right now?`,
        };
      } else if (leadType === 'BROKEN_WEBSITE' || leadType === 'EXPIRED_DOMAIN') {
        return {
          tagline: '⚠️ Broken Website / Site Down Alert',
          opening: `Hello ${ownerName}! I am calling from the technical web audit team in ${city}.`,
          body: `The website listed on Google for "${lead.name}" is currently down or not opening (showing a 404 / Connection error). Because of this, potential clients finding you on Google Maps are bouncing immediately.`,
          hook: `We can restore your website within 24 hours with a modern, ultra-fast mobile version. We will create a live sample preview first, completely ₹0 Advance.`,
          question: `May I send you the error screenshot and the fix preview on WhatsApp?`,
        };
      } else {
        return {
          tagline: '⚡ SSL Security & Mobile Speed Optimization',
          opening: `Hello ${ownerName}! I am calling from the web performance team in ${city}.`,
          body: `We performed a technical audit on "${lead.name}". Your website currently displays a "Not Secure" browser warning and takes over 6 seconds to load on mobile phones.`,
          hook: `Google is lowering your ranking because of this. We can install an SSL certificate and boost your mobile speed score to 90+ guaranteed.`,
          question: `Sir, may I share the free speed & security audit report on your WhatsApp?`,
        };
      }
    }

    // Hindi Calling Script (when telecaller chooses Hindi)
    if (leadType === 'NO_WEBSITE') {
      return {
        tagline: '🚨 No Official Website Found (High Conversion Opportunity)',
        opening: `Namaskar ${ownerName} ji! Main ${city} se local web & digital systems team se bol raha hoon.`,
        body: `Maine dekha Google Maps par aapka "${lead.name}" bohot popular hai—${rating}⭐ rating aur ${reviewCount}+ reviews hain. Lekin aapki koi official website Google par nahi hai. Roz 50 se zyada log aapke area me service Google par search karte hain, par website na hone ki wajah se wo doosre competitors ke paas chale jaate hain.`,
        hook: `Hum aapse koi advance payment nahi maang rahe hain (₹0 Advance). Hum pehle aapke business ke liye ek Modern, Fast Sample Website Preview ready karke WhatsApp par dikhana chahte hain. Pasand aane par hi aage baat kariyega.`,
        question: `Kya main aapko ek 2-minute live demo link yahan WhatsApp par share kar doon?`,
      };
    } else if (leadType === 'BROKEN_WEBSITE' || leadType === 'EXPIRED_DOMAIN') {
      return {
        tagline: '⚠️ Broken Website / Site Down Alert',
        opening: `Namaskar ${ownerName} ji! Main ${city} se bol raha hoon technical web support team se.`,
        body: `Aapke business "${lead.name}" ki jo website Google par listed hai, wo filhal open nahi ho rahi hai (404 Error / Site Down show ho raha hai). Iski wajah se Google Maps se aane wale naye clients direct bounce ho rahe hain.`,
        hook: `Hum aapki site ko 24 ghante ke andar restore karke ek fresh, super-fast mobile version ready kar sakte hain. Hum pehle live sample preview bana kar dikhayenge, bilkul ₹0 Advance me.`,
        question: `Kya main WhatsApp par is error ka screenshot aur fix preview bhej doon?`,
      };
    } else {
      return {
        tagline: '⚡ SSL Security & Mobile Speed Optimization',
        opening: `Namaskar ${ownerName} ji! Main ${city} se bol raha hoon website optimization team se.`,
        body: `Aapke business "${lead.name}" ki website humne check ki. Site me 2 major technical issues hain: Google Chrome par "Not Secure" warning aa rahi hai aur mobile phone par khulne me 6 second se zyada samay lag raha hai.`,
        hook: `Iski wajah se Google aapki ranking down kar raha hai. Hum iska complete SSL Certificate aur Mobile Speed 90+ Score fix karke denge.`,
        question: `Sir, kya main aapke WhatsApp par free speed audit report share kar doon?`,
      };
    }
  };

  const script = getCallingScript(pitchLang);

  // Dynamic Objection Busters based on language
  const getObjections = (lang: 'hi' | 'en') => {
    if (lang === 'en') {
      return [
        {
          title: "Don't have time right now",
          response: `I completely understand you're busy! I only took 30 seconds to let you know that we're sending a 1-minute Sample Preview to your WhatsApp. Whenever you're free this evening or tonight, please take a quick look. Is this your direct WhatsApp number?`,
        },
        {
          title: 'No budget / Might be expensive',
          response: `Sir, unlike large agencies, we don't charge ₹20,000 to ₹30,000! Our initial sample preview is 100% Free (₹0 Advance). If you like it, we have very nominal packages with zero risk and 100% satisfaction.`,
        },
        {
          title: 'No need for website, business is offline',
          response: `Sir, your offline reputation is already great! But today, over 80% of new customers search on Google and book appointments directly via WhatsApp. A clean website brings 15–20 additional direct clients every month without spending on ads.`,
        },
        {
          title: 'Had a website earlier, got no results',
          response: `Traditional websites were just static brochures. We build conversion machines with 1-Click WhatsApp Chat, Direct Call Buttons, and Local Google SEO that actually generate client calls. Let me show you a live example on WhatsApp!`,
        },
      ];
    }

    return [
      {
        title: 'Time nahi hai abhi',
        response: `Bilkul sir, main samajh sakta hoon aap busy hain! Sirf 30 second lene ka maksad ye tha ki hum aapke WhatsApp par ek 1-minute Sample Preview bhej rahe hain. Jab bhi sham ko ya raat me 2 minute free hon, dekh lijiyega. Number yahi WhatsApp hai na sir?`,
      },
      {
        title: 'Budget nahi hai / Mehenga hoga',
        response: `Sir hum badi agency ki tarah ₹20,000 - ₹30,000 charge nahi karte! Pehle sample preview bilkul ₹0 (Free) hai. Pasand aane par ek bohot hi nominal charge hota hai, wo bhi 100% satisfaction ke baad hi.`,
      },
      {
        title: 'Website ki zaroorat nahi, offline chalta hai',
        response: `Sir offline to aapka bohot naam hai hi! Lekin aaj kal 80% naye log pehle Google par search karke direct WhatsApp appointment karte hain. Ek simple website lagane se har mahine 15-20 direct naye customers aane lagte hain bina kisi advertising kharch ke.`,
      },
      {
        title: 'Pehle banwaya tha, koi fayda nahi hua',
        response: `Sir purane websites sirf showpiece hote the. Hum usme Direct "1-Click WhatsApp Chat", "Direct Call Button", aur "Google SEO Location Map" connect karte hain jisse real customer call aati hai. Main aapko ek live example WhatsApp par dikhata hoon sir.`,
      },
    ];
  };

  const objections = getObjections(pitchLang);

  const handleCopyPitch = () => {
    const fullPitch = `${script.opening}\n\n${script.body}\n\n${script.hook}\n\n${script.question}`;
    navigator.clipboard.writeText(fullPitch);
    setCopiedPitch(true);
    toast.info(`${pitchLang === 'hi' ? 'Hindi' : 'English'} calling pitch copied to clipboard!`, 'Script Copied');
    setTimeout(() => setCopiedPitch(false), 2000);
  };

  const handleOpenGoogleTranslate = () => {
    const fullPitch = `${script.opening}\n\n${script.body}\n\n${script.hook}\n\n${script.question}`;
    const targetLang = pitchLang === 'hi' ? 'en' : 'hi';
    const url = `https://translate.google.com/?sl=auto&tl=${targetLang}&text=${encodeURIComponent(fullPitch)}&op=translate`;
    window.open(url, '_blank', 'noopener,noreferrer');
    toast.info('Opening Google Translate with calling script pre-loaded!', 'Google Translate');
  };

  const executeSave = async (shouldAdvance: boolean, isBlacklist: boolean = false) => {
    if (status === 'CALLBACK' && !isBlacklist && !followUpDate) {
      setError('Please select a scheduled follow-up date and time.');
      toast.warning('Scheduled follow-up date and time is required', 'Date Required');
      return;
    }

    setIsLoading(true);
    setError(null);

    const finalNotes = isBlacklist
      ? `[DND / BLACKLISTED]: ${notes || 'Client requested never to call again'}`
      : `${notes || ''}`.trim();

    try {
      const res = await fetch('/api/crm/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: lead.id,
          status: isBlacklist ? 'NOT_INTERESTED' : status,
          notes: finalNotes,
          followUpDate: followUpDate || null,
          dealValue: dealValue ? parseFloat(dealValue) : 0,
          isBlacklisted: isBlacklist,
          blacklistReason: isBlacklist ? (notes || 'Client marked as DND / Do Not Call') : undefined,
          isArchived: isBlacklist || status === 'WRONG_NUMBER' || status === 'NOT_INTERESTED',
        }),
      });

      let data: any = null;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          res.ok
            ? 'Invalid response from server'
            : `Server Error (${res.status}): Please check backend or database connection.`
        );
      }

      if (data && data.success) {
        if (isBlacklist) {
          toast.warning('Client marked as DND & archived', 'DND Registered');
        } else {
          toast.success(`Call disposition saved as ${status}!`, 'Call Logged');
        }

        if (onSuccess) onSuccess();
        if (onSubmitSuccess) onSubmitSuccess();

        if (shouldAdvance && onNextLead) {
          onNextLead();
        } else {
          onClose();
        }
      } else {
        setError(data.error || 'Failed to log call');
        toast.error(data.error || 'Failed to log call');
      }
    } catch (err: any) {
      setError(err.message || 'Error submitting call log');
      toast.error(err.message || 'Error submitting call log');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickNote = (snippet: string) => {
    setNotes((prev) => (prev ? `${prev} | ${snippet}` : snippet));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-[98vw] max-w-[1700px] rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
        {/* Top Header Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/95">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Phone className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-bold text-white text-lg sm:text-2xl leading-tight truncate max-w-2xl">
                  {lead.name}
                </h3>
                {lead.lead_score === 'HOT' && (
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-sm">
                    <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> HOT DEAL
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 flex items-center flex-wrap gap-2 mt-0.5">
                <span className="text-amber-300 font-semibold">👤 {ownerName}</span>
                <span>•</span>
                <span className="font-mono text-white font-semibold">{phoneVal.formattedDisplay}</span>
                <span>•</span>
                <span className="text-slate-300">{city}</span>
                <span>•</span>
                <span className="text-amber-400 font-medium">★ {rating} ({reviewCount})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              title="Close"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* 1-Click Action Bar with Multiple Templates */}
        <div className="px-4 py-2.5 sm:px-6 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center flex-wrap gap-2.5 flex-1 min-w-[320px]">
            {/* Direct Dial Link */}
            {phoneVal.formattedDisplay !== 'N/A' && (phoneVal.cleanNumber || lead.phone) ? (
              <a
                href={`tel:${phoneVal.cleanNumber || lead.phone}`}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-3.5 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-indigo-600/30 transition-all active:scale-95 text-xs sm:text-sm shrink-0"
              >
                <Phone className="w-4 h-4" />
                <span>📞 Dial {phoneVal.formattedDisplay}</span>
              </a>
            ) : (
              <div className="bg-slate-800 text-slate-400 py-2 px-3.5 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm shrink-0 cursor-not-allowed border border-slate-700">
                <Phone className="w-4 h-4 text-slate-500" />
                <span>📞 No Phone Number</span>
              </div>
            )}

            {/* Language Switcher for Calling Script & WhatsApp */}
            <div className="inline-flex items-center rounded-xl bg-slate-800/90 border border-slate-700 p-0.5 text-xs shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPitchLang('hi');
                  setActiveObjection(0);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  pitchLang === 'hi'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🇮🇳 Hindi
              </button>
              <button
                type="button"
                onClick={() => {
                  setPitchLang('en');
                  setActiveObjection(0);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  pitchLang === 'en'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🇬🇧 English
              </button>
            </div>

            {/* 3 Cold Calling WhatsApp Template Pickers */}
            <div className="inline-flex items-center rounded-xl bg-slate-800/90 border border-slate-700 p-0.5 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setWaTemplate('pitch')}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  waTemplate === 'pitch' ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                🌟 Pitch
              </button>
              <button
                type="button"
                onClick={() => setWaTemplate('pricing')}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  waTemplate === 'pricing' ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                💼 Packages
              </button>
              <button
                type="button"
                onClick={() => setWaTemplate('meeting')}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  waTemplate === 'meeting' ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                📅 Demo
              </button>
            </div>

            {/* Direct WhatsApp Pitch Link */}
            <a
              href={getWhatsAppUrl(lead, pitchLang, waTemplate)}
              target="_blank"
              rel="noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95 text-xs sm:text-sm shrink-0"
            >
              <MessageSquare className="w-4 h-4 fill-current" />
              <span>
                💬 Send {waTemplate === 'pricing' ? 'Packages' : waTemplate === 'meeting' ? 'Demo Preview' : 'Pitch'}
              </span>
            </a>

            {/* Plans & Pricing Modal Trigger */}
            <button
              type="button"
              onClick={() => setShowPricingModal(true)}
              className="bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-red-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 hover:text-white border border-amber-500/40 text-xs sm:text-sm font-bold py-2 px-3.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-950/30 transition-all active:scale-95 shrink-0 cursor-pointer"
              title="View full Website Design & Dev packages and feature list"
            >
              <Package className="w-4 h-4 text-amber-400" />
              <span>📦 Plans & Pricing</span>
            </button>

            {/* 1-Click Printable / PDF Quotation Generator */}
            <button
              type="button"
              onClick={() => setShowQuotationModal(true)}
              className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs sm:text-sm font-bold py-2 px-3.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-950/30 transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Generate a branded PDF Quotation / Proposal for this client"
            >
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>📄 Quotation</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {websiteUrl && (
              <a
                href={websiteUrl.startsWith('http://') || websiteUrl.startsWith('https://') ? websiteUrl : `https://${websiteUrl}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-all shadow-sm shrink-0"
                title={websiteUrl}
              >
                <Globe className="w-4 h-4 text-indigo-400" />
                <span>Visit Website</span>
                <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
              </a>
            )}

            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-all shrink-0"
              >
                <span>View Maps Profile</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* 2-Column Body: Left (Cheat Sheet & Objections) + Right (Disposition Form) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* LEFT COLUMN: Smart Telecaller Cheat-Sheet (7 cols on lg) */}
          <div className="lg:col-span-7 p-4 sm:p-5 space-y-4 bg-slate-950/40 overflow-y-auto">
            {/* Dynamic Hindi Script Box */}
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm sm:text-base font-bold text-indigo-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>Word-for-Word {pitchLang === 'hi' ? 'Hindi' : 'English'} Calling Script</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-amber-300 bg-amber-950/50 border border-amber-500/30 px-3 py-1 rounded-lg hidden sm:inline-block">
                    {script.tagline}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPitch}
                    className="text-xs px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
                  >
                    {copiedPitch ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : null}
                    <span>{copiedPitch ? 'Copied!' : 'Copy Script'}</span>
                  </button>
                </div>
              </div>

              {/* 2x2 Grid for Script Elements to fit comfortably without scrolling */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm sm:text-[15px] xl:text-base text-slate-100 leading-relaxed font-sans">
                <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800/80 flex flex-col justify-between">
                  <strong className="text-indigo-300 font-bold block mb-1 text-xs sm:text-sm">1. Opening:</strong>
                  <span className="text-slate-200">&ldquo;{script.opening}&rdquo;</span>
                </div>
                <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800/80 flex flex-col justify-between">
                  <strong className="text-indigo-300 font-bold block mb-1 text-xs sm:text-sm">2. Problem (Audit):</strong>
                  <span className="text-slate-200">&ldquo;{script.body}&rdquo;</span>
                </div>
                <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800/80 flex flex-col justify-between">
                  <strong className="text-amber-300 font-bold block mb-1 text-xs sm:text-sm">3. ₹0 Advance Hook:</strong>
                  <span className="text-amber-200/90">&ldquo;{script.hook}&rdquo;</span>
                </div>
                <div className="bg-emerald-950/40 border border-emerald-500/30 p-3.5 rounded-xl shadow-sm flex flex-col justify-between">
                  <strong className="text-emerald-400 font-bold block mb-1 text-xs sm:text-sm">👉 Ask (Closing Question):</strong>
                  <span className="font-semibold text-emerald-300">&ldquo;{script.question}&rdquo;</span>
                </div>
              </div>
            </div>

            {/* Objection Busters Tab Box - Side by Side layout */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-100">
                <Lightbulb className="w-5 h-5 text-amber-400" />
                <span>Client Objection Busters ({pitchLang === 'hi' ? 'Agar client ye bole to kya bolein' : 'Handling common client pushbacks'}):</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
                {/* Objection Tabs on Left (5 cols) */}
                <div className="md:col-span-5 flex flex-col gap-1.5">
                  {objections.map((obj, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveObjection(idx)}
                      className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all text-left cursor-pointer ${
                        activeObjection === idx
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-500/50 font-bold shadow-sm'
                          : 'bg-slate-800/90 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700/50'
                      }`}
                    >
                      🗣️ &ldquo;{obj.title}&rdquo;
                    </button>
                  ))}
                </div>

                {/* Active Objection Answer on Right (7 cols) */}
                <div className="md:col-span-7 p-4 rounded-xl bg-slate-900 border border-slate-800 text-sm sm:text-[15px] xl:text-base text-amber-200/95 leading-relaxed font-sans animate-fade-in shadow-inner flex items-center">
                  <p className="font-medium text-slate-200">
                    &ldquo;{objections[activeObjection].response}&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Disposition & Follow-up Log (5 cols on lg) */}
          <div className="lg:col-span-5 p-4 sm:p-5 space-y-3.5 bg-slate-900/40 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Previous Call Record Memory */}
            {(lead.last_call_notes || lead.total_calls > 0 || lead.status !== 'NEW') && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs sm:text-sm space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5 text-amber-300 text-xs sm:text-sm">
                    <Clock className="w-4 h-4" /> Last Call History
                  </span>
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {lead.status}
                  </span>
                </div>
                {lead.last_call_notes && (
                  <p className="text-xs sm:text-sm text-slate-300 italic pt-0.5 leading-relaxed">
                    &ldquo;{lead.last_call_notes}&rdquo;
                  </p>
                )}
              </div>
            )}

            {/* Outcome Status Picker (3 cols grid for compact height & wide buttons) */}
            <div className="space-y-1.5">
              <label className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-400" /> Select Call Outcome
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { key: 'INTERESTED', label: '🟢 INTERESTED', desc: 'Positive discussion' },
                  { key: 'CALLBACK', label: '⏰ CALLBACK', desc: 'Call back later' },
                  { key: 'CONVERTED', label: '🎉 CONVERTED', desc: 'Deal closed' },
                  { key: 'CALLED', label: '📞 CALLED', desc: 'Spoke / Left info' },
                  { key: 'NOT_INTERESTED', label: '❌ NOT INTERESTED', desc: 'Refused offer' },
                  { key: 'WRONG_NUMBER', label: '🚫 WRONG NUMBER', desc: 'Unreachable' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatus(item.key)}
                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                      status === item.key
                        ? 'bg-indigo-600/35 border-indigo-400 text-white font-bold shadow-md shadow-indigo-600/25 ring-1 ring-indigo-400/50'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold truncate">{item.label}</div>
                    <div className="text-[10px] sm:text-xs text-slate-400 truncate mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional Callback Date & Expected Deal Value (Only when relevant) */}
            {(status === 'CALLBACK' || status === 'INTERESTED' || status === 'CONVERTED') && (
              <div className={`grid gap-3 ${status === 'INTERESTED' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                {(status === 'CALLBACK' || status === 'INTERESTED') && (
                  <div className="space-y-1 animate-fade-in p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30">
                    <label className="text-xs sm:text-sm font-bold text-amber-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-amber-400" />
                        <span>Callback Date & Time {status === 'CALLBACK' ? '*' : '(Optional)'}</span>
                      </span>
                      {status === 'CALLBACK' && (
                        <span className="text-[10px] text-amber-400 font-semibold">Required</span>
                      )}
                    </label>
                    <input
                      type="datetime-local"
                      value={followUpDate}
                      onChange={(e) => {
                        setFollowUpDate(e.target.value);
                        if (error) setError(null);
                      }}
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                    <p className="text-[10px] text-amber-400/80">Select scheduled callback date and time</p>
                  </div>
                )}

                {status === 'CONVERTED' && (
                  <div className="space-y-1.5 p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/50 animate-fade-in shadow-lg shadow-emerald-950/30">
                    <label className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <IndianRupee className="w-4 h-4 text-emerald-400" />
                        <span>Deal Closed Value (Confirmed Client Revenue ₹) *</span>
                      </span>
                      <span className="text-[10px] sm:text-xs text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30 font-semibold">
                        Adds to Monthly Target 🎯
                      </span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-emerald-400 font-bold text-sm">₹</span>
                      <input
                        type="number"
                        placeholder="e.g. 14999"
                        value={dealValue}
                        onChange={(e) => setDealValue(e.target.value)}
                        className="w-full bg-slate-900 border border-emerald-500/60 rounded-xl pl-7 pr-3 py-2 text-xs sm:text-sm text-emerald-300 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    {/* 1-Click Package Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-slate-400 font-semibold mr-0.5">Quick Package:</span>
                      {WEBSITE_PACKAGES.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setDealValue(String(pkg.price))}
                          className={`text-[11px] px-2 py-0.5 rounded-lg font-bold border transition-all cursor-pointer ${
                            dealValue === String(pkg.price)
                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border-slate-700'
                          }`}
                        >
                          {pkg.priceDisplay} ({pkg.name})
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      This revenue will be credited live towards your monthly sales quota.
                    </p>
                  </div>
                )}

                {status === 'INTERESTED' && (
                  <div className="space-y-1.5 animate-fade-in p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <label className="text-xs sm:text-sm font-bold text-slate-200 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <IndianRupee className="w-4 h-4 text-amber-400" /> Expected Deal Budget (₹)
                      </span>
                      <span className="text-[10px] sm:text-xs text-slate-400">Auto-saved to pipeline</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-amber-400 font-bold text-sm">₹</span>
                      <input
                        type="number"
                        placeholder="e.g. 6999"
                        value={dealValue}
                        onChange={(e) => setDealValue(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-7 pr-3 py-2 text-xs sm:text-sm text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    {/* 1-Click Package Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold mr-0.5">Quick Package:</span>
                      {WEBSITE_PACKAGES.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setDealValue(String(pkg.price))}
                          className={`text-[11px] px-2 py-0.5 rounded-lg font-bold border transition-all cursor-pointer ${
                            dealValue === String(pkg.price)
                              ? 'bg-amber-600 text-white border-amber-400 shadow-sm'
                              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border-slate-700'
                          }`}
                        >
                          {pkg.priceDisplay} ({pkg.name})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Note Snippets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-400" /> Discussion Notes
                </span>
                <span className="text-[10px] text-slate-400">Quick tags:</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Sent WhatsApp preview link',
                  'Owner busy, call later',
                  'Agreed for meeting',
                  'Wants price quote',
                  'Needs appointment booking',
                  'Client called back',
                ].map((tag, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleQuickNote(tag)}
                    className="text-xs px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer font-medium"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Spoke with owner... discussed website benefits... agreed for WhatsApp preview..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              />
            </div>

            {/* Action Buttons: Save & Save + Next */}
            <div className="pt-1 space-y-2">
              {hasNextLead && onNextLead && (
                <button
                  type="button"
                  onClick={() => executeSave(true)}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl py-2.5 text-sm sm:text-base shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <span>Save & Call Next Lead ➡️</span>
                      <ChevronRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => executeSave(false)}
                disabled={isLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl py-2.5 text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <span>Save Call Outcome</span>
                )}
              </button>
            </div>

            {/* Block / DND Section */}
            <div className="pt-1 border-t border-slate-800">
              {showBlacklistConfirm ? (
                <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs sm:text-sm space-y-1.5 animate-shake">
                  <p className="text-red-300 font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-400" />
                    Block & Permanently Archive this Number?
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Lead will disappear from active pipeline and be permanently added to Do Not Call (DND) list.
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => executeSave(false, true)}
                      disabled={isLoading}
                      className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                    >
                      Confirm DND & Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBlacklistConfirm(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowBlacklistConfirm(true)}
                  className="w-full py-1 text-xs text-slate-400 hover:text-red-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Client Rude / Abusive? Mark DND & Block</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===================== FULL WEBSITE DESIGN & DEV PRICING MODAL ===================== */}
      {showPricingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="glass-panel w-full max-w-6xl rounded-3xl border border-slate-700 bg-slate-950 shadow-2xl p-5 sm:p-7 space-y-6 animate-scale-up my-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-red-600 to-amber-600 text-white font-extrabold text-xs shadow-md shadow-red-600/30">
                    Website Design & Dev
                  </span>
                  <span className="text-xs text-slate-400">
                    Official Agency Pricing Packages
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  Website Design & Development Packages
                </h3>
                <p className="text-xs text-slate-400">
                  Select or quote any package for <strong className="text-white">{lead.name}</strong> ({ownerName})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPricingModal(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* 4 Cards Grid - Matches user's uploaded screenshot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {WEBSITE_PACKAGES.map((pkg) => {
                const isSelected = dealValue === String(pkg.price);
                const isPopular = pkg.badge === 'POPULAR';
                const isBestValue = pkg.badge === 'BEST VALUE';

                return (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 border transition-all relative ${
                      isPopular
                        ? 'border-red-500/80 bg-red-950/20 shadow-xl shadow-red-950/40 ring-1 ring-red-500/50'
                        : isBestValue
                        ? 'border-amber-500/80 bg-amber-950/20 shadow-xl shadow-amber-950/40 ring-1 ring-amber-500/50'
                        : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    {/* Badge if POPULAR or BEST VALUE */}
                    {pkg.badge && (
                      <span
                        className={`absolute -top-3 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-md ${
                          isPopular
                            ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white'
                            : 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                        }`}
                      >
                        {pkg.badge}
                      </span>
                    )}

                    <div className="space-y-2">
                      <h4 className="text-lg font-bold text-white tracking-tight">{pkg.name}</h4>
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl sm:text-3xl font-black text-white font-mono">{pkg.priceDisplay}</span>
                          <span className="text-[10px] text-slate-400 font-semibold">{pkg.gstText}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 italic leading-tight">
                          {pkg.subtitle}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 space-y-2">
                        {pkg.features.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                            <Check className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                            <span className="leading-snug">{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 space-y-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => {
                          setDealValue(String(pkg.price));
                          if (status !== 'CONVERTED' && status !== 'INTERESTED') {
                            setStatus('INTERESTED');
                          }
                          setShowPricingModal(false);
                          toast.success(`Selected ${pkg.name} (${pkg.priceDisplay})!`, 'Package Selected');
                        }}
                        className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                            : isPopular
                            ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30'
                            : isBestValue
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30'
                            : 'bg-slate-800 hover:bg-slate-700 text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isSelected ? 'Selected (Active)' : `Choose ${pkg.name}`}</span>
                      </button>

                      {phoneVal.isMobile && (
                        <a
                          href={`https://wa.me/${phoneVal.cleanNumber}?text=${encodeURIComponent(
                            `Hello ${ownerName}!\n\nRegarding ${pkg.name} Package (${pkg.priceDisplay} + GST) for *${lead.name}*:\n\n• ${pkg.features.join('\n• ')}\n\nWould you like us to start with a ₹0 free prototype demo for your business?`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full py-1.5 px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1 border border-emerald-500/30 transition-all"
                        >
                          <MessageSquare className="w-3 h-3 text-emerald-400" />
                          <span>Quote this on WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Branded A4 Quotation / Proposal Generator Modal */}
      {showQuotationModal && (
        <QuotationModal
          isOpen={showQuotationModal}
          lead={lead}
          onClose={() => setShowQuotationModal(false)}
          onSelectPackage={(pkg) => {
            setDealValue(String(pkg.price));
            if (status !== 'CONVERTED' && status !== 'INTERESTED') {
              setStatus('INTERESTED');
            }
          }}
        />
      )}
    </div>
  );
};

