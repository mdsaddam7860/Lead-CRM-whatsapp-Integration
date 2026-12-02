'use client';

import React, { useState } from 'react';
import {
  X,
  Printer,
  Download,
  Share2,
  Check,
  Building2,
  Phone,
  MapPin,
  Calendar,
  Sparkles,
  ShieldCheck,
  Clock,
  IndianRupee,
  MessageSquare,
} from 'lucide-react';
import { WEBSITE_PACKAGES, WebsitePackage, validateIndianPhone } from '@/lib/whatsapp-pitch';
import { toast } from '@/lib/toast';

interface QuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: {
    id: number | string;
    name: string;
    owner_name?: string | null;
    ownerName?: string | null;
    phone: string;
    city?: string;
    sub_area?: string;
    category?: string;
  };
  initialPackageId?: string;
  onSelectPackage?: (pkg: WebsitePackage) => void;
}

export const QuotationModal: React.FC<QuotationModalProps> = ({
  isOpen,
  onClose,
  lead,
  initialPackageId = 'business_pro',
  onSelectPackage,
}) => {
  const [selectedPkgId, setSelectedPkgId] = useState<string>(initialPackageId);
  const selectedPkg = WEBSITE_PACKAGES.find((p) => p.id === selectedPkgId) || WEBSITE_PACKAGES[2];

  if (!isOpen || !lead) return null;

  const phoneVal = validateIndianPhone(lead.phone);
  const ownerName = lead.owner_name || lead.ownerName || 'Business Owner';
  const city = lead.sub_area || lead.city || 'India';
  const quoteNumber = `LR-QT-${new Date().getFullYear()}-${String(lead.id).padStart(4, '0')}`;
  const currentDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const validUntil = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const basePrice = selectedPkg.price;
  const gstAmount = Math.round(basePrice * 0.18);
  const totalAmount = basePrice + gstAmount;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const waText = `*COMMERCIAL PROPOSAL & QUOTATION*
📄 Quote No: *${quoteNumber}*
🏢 Business: *${lead.name}*
👤 Attn: *${ownerName}*

💼 *Selected Package: ${selectedPkg.name}*
• Investment: *${selectedPkg.priceDisplay}* (+ 18% GST = ₹${totalAmount.toLocaleString('en-IN')})
• Deliverables:
${selectedPkg.features.map((f) => `  ✓ ${f}`).join('\n')}

🚀 *Zero Risk Guarantee:*
• ₹0 Advance - We build a live working sample prototype first!
• Free revision & 100% satisfaction before payment.

Would you like to schedule a 5-minute preview call today?`;

    const cleanNum = phoneVal.cleanNumber;
    const url = cleanNum
      ? `https://wa.me/${cleanNum}?text=${encodeURIComponent(waText)}`
      : `https://wa.me/?text=${encodeURIComponent(waText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      {/* Modal Container */}
      <div className="glass-panel w-full max-w-4xl rounded-3xl border border-slate-700 bg-slate-950 shadow-2xl overflow-hidden flex flex-col max-h-[95vh] my-auto">
        {/* Top Controls Bar (Hidden during printing) */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Instant Branded PDF Quotation</h3>
              <p className="text-xs text-slate-400">
                Official commercial proposal for <strong className="text-white">{lead.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Share via WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Package Selector Strip (Hidden during printing) */}
        <div className="p-3 bg-slate-900/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0 print:hidden">
          <span className="text-xs font-semibold text-slate-400 whitespace-nowrap ml-1">
            Choose Package:
          </span>
          {WEBSITE_PACKAGES.map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              onClick={() => setSelectedPkgId(pkg.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                selectedPkgId === pkg.id
                  ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
              }`}
            >
              <span>{pkg.name}</span>
              <span className="font-mono text-[11px] opacity-90">({pkg.priceDisplay})</span>
            </button>
          ))}
        </div>

        {/* Printable Sheet Viewport */}
        <div className="overflow-y-auto p-4 sm:p-8 flex-1 bg-white text-slate-900 font-sans print:p-0 print:m-0 print:overflow-visible">
          <div className="max-w-3xl mx-auto space-y-6 print:max-w-none">
            {/* Header: Agency Letterhead */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-lg">
                    LR
                  </div>
                  <div>
                    <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                    Srev Digital Systems
                    </h1>
                    <p className="text-[11px] font-semibold text-indigo-700 uppercase tracking-widest">
                      Web Engineering • Local SEO • Digital Growth
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  B-402, Cyber Tower, Sector 62, Noida, UP - 201301<br />
                  Email: contact@srevlabs.com • Web: www.srevlabs.com
                </p>
              </div>

              {/* Quotation Metadata */}
              <div className="sm:text-right space-y-1">
                <span className="inline-block px-3 py-1 rounded-md bg-indigo-100 text-indigo-900 text-xs font-black tracking-wider uppercase">
                  Commercial Proposal
                </span>
                <p className="text-xs font-mono font-bold text-slate-800">
                  Quote No: <span className="text-indigo-600">{quoteNumber}</span>
                </p>
                <p className="text-xs text-slate-600">Date: {currentDate}</p>
                <p className="text-xs text-amber-700 font-semibold">Valid Till: {validUntil}</p>
              </div>
            </div>

            {/* Client Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                  Client / Prepared For:
                </span>
                <h2 className="text-sm font-black text-slate-900">{lead.name}</h2>
                <p className="text-slate-700">Attn: <strong>{ownerName}</strong></p>
                <p className="text-slate-600 flex items-center gap-1">
                  <span>📍</span> {city}
                </p>
                <p className="font-mono text-slate-700 font-semibold">
                  📞 {phoneVal.formattedDisplay}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                  Project Scope:
                </span>
                <p className="text-slate-800">
                  <strong>Service:</strong> Website Design &amp; Development
                </p>
                <p className="text-slate-800">
                  <strong>Package Tier:</strong> {selectedPkg.name} Package
                </p>
                <p className="text-slate-800">
                  <strong>Delivery Estimate:</strong> 3 – 5 Business Days
                </p>
                <p className="text-emerald-700 font-bold">
                  ✓ Prototype Guarantee: ₹0 Advance Preview
                </p>
              </div>
            </div>

            {/* Selected Package Specifications & Deliverables */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide">
                  1. Deliverables &amp; Scope of Work ({selectedPkg.name})
                </h3>
                <span className="text-xs font-semibold text-slate-600">
                  {selectedPkg.subtitle}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {selectedPkg.features.map((feature, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-start gap-2"
                  >
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-slate-800 font-medium leading-snug">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Commercial Pricing Table */}
            <div className="space-y-2 pt-2">
              <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide border-b border-slate-200 pb-2">
                2. Investment Summary
              </h3>

              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Item Description</th>
                    <th className="py-2.5 px-3 text-center">Type</th>
                    <th className="py-2.5 px-3 text-right">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                  <tr>
                    <td className="py-2.5 px-3">
                      <strong>{selectedPkg.name} Package</strong> — Complete Web Design &amp; Development
                      <p className="text-[11px] text-slate-500">
                        Including UI Design, Mobile Optimization, Domain &amp; Cloud Setup
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-600">One-Time</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                      ₹{basePrice.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600">Applicable GST (18%)</td>
                    <td className="py-2 px-3 text-center text-slate-500">Statutory Tax</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-600">
                      ₹{gstAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr className="bg-indigo-50/80 font-black text-sm text-indigo-950 border-t-2 border-slate-300">
                    <td className="py-3 px-3">Total Investment (All-Inclusive)</td>
                    <td className="py-3 px-3 text-center text-xs text-indigo-700">Net Payable</td>
                    <td className="py-3 px-3 text-right font-mono text-base text-indigo-900">
                      ₹{totalAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Terms and Sign-off */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-[11px] text-slate-600">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 uppercase tracking-wide">
                  Project Terms &amp; Conditions:
                </h4>
                <p>• <strong>₹0 Advance Policy:</strong> First live working preview is delivered at zero advance.</p>
                <p>• <strong>Revisions:</strong> Minor layout revisions are included prior to final launch.</p>
                <p>• <strong>Handover:</strong> Admin credentials and full ownership are transferred on completion.</p>
              </div>

              <div className="sm:text-right space-y-1">
                <h4 className="font-bold text-slate-800 uppercase tracking-wide">
                  Authorized Signatory
                </h4>
                <div className="h-10"></div>
                <p className="font-bold text-slate-900">LeadRadar Solutions Team</p>
                <p className="text-[10px] text-slate-500">Digital Architecture Division</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer (Hidden during printing) */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Includes 100% Free Prototype Guarantee</span>
          </div>

          <div className="flex items-center gap-2">
            {onSelectPackage && (
              <button
                type="button"
                onClick={() => {
                  onSelectPackage(selectedPkg);
                  toast.success(`Selected ${selectedPkg.name} (${selectedPkg.priceDisplay})!`);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Apply as Deal Closed Value</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
