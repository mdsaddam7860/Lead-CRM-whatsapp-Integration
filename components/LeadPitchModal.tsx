'use client';

import React, { useState } from 'react';
import { X, Send, Copy, Check, Sparkles, MessageSquare, Mail, ExternalLink, Phone } from 'lucide-react';
import { Lead } from '@/lib/types';
import { generateColdPitch } from '@/lib/pitch-generator';
import { generateWhatsAppPitch, validateIndianPhone } from '@/lib/whatsapp-pitch';

interface LeadPitchModalProps {
  lead: Lead | null;
  onClose: () => void;
}

export const LeadPitchModal: React.FC<LeadPitchModalProps> = ({ lead, onClose }) => {
  if (!lead) return null;

  const pitch = generateColdPitch(lead);
  const smartWaMsg = generateWhatsAppPitch(lead);
  const [whatsappMsg, setWhatsappMsg] = useState(smartWaMsg || pitch.whatsappMessage);
  const [emailSub, setEmailSub] = useState(pitch.emailSubject);
  const [emailText, setEmailText] = useState(pitch.emailBody);
  const [copiedWa, setCopiedWa] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'email'>('whatsapp');

  const phoneVal = validateIndianPhone(lead.phone);

  const handleCopyWa = () => {
    navigator.clipboard.writeText(whatsappMsg);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
  };

  const handleCopyEmail = () => {
    const fullText = `Subject: ${emailSub}\n\n${emailText}`;
    navigator.clipboard.writeText(fullText);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const openWhatsApp = () => {
    const encoded = encodeURIComponent(whatsappMsg);
    window.open(`https://wa.me/${phoneVal.cleanNumber || lead.phone.replace(/[^\d+]/g, '')}?text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">{lead.name}</h3>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span>{lead.category}</span> • <span>{lead.city}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-indigo-300">
                  Defect: {lead.audit.leadType}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Audit Defect Alert Banner */}
          <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-200 space-y-1">
            <div className="font-semibold flex items-center gap-1.5 text-indigo-300">
              <span>🎯 Custom Pitch Strategy</span>
            </div>
            <p className="text-slate-300">
              Primary Audit Issues:{' '}
              <span className="font-semibold text-amber-300">
                {lead.audit.issues.join(', ')}
              </span>
            </p>
          </div>

          {/* Outreach Channel Tabs */}
          <div className="flex items-center border-b border-slate-800 gap-4">
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`pb-2.5 text-sm font-semibold flex items-center gap-2 transition-all border-b-2 ${
                activeTab === 'whatsapp'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              WhatsApp Pitch (High Response)
            </button>

            <button
              onClick={() => setActiveTab('email')}
              className={`pb-2.5 text-sm font-semibold flex items-center gap-2 transition-all border-b-2 ${
                activeTab === 'email'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mail className="w-4 h-4 text-indigo-400" />
              Cold Email Template
            </button>
          </div>

          {/* WhatsApp View */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Customized WhatsApp Message</span>
                  <span className="text-[11px] text-slate-500">2-Sentence High Converting Hook</span>
                </label>
                <textarea
                  rows={4}
                  value={whatsappMsg}
                  onChange={(e) => setWhatsappMsg(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-sans leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={handleCopyWa}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-all active:scale-95"
                >
                  {copiedWa ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Pitch Text</span>
                    </>
                  )}
                </button>

                <button
                  onClick={openWhatsApp}
                  disabled={!lead.phone || lead.phone === 'N/A'}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                  <span>Launch WhatsApp ({lead.phone})</span>
                </button>
              </div>
            </div>
          )}

          {/* Email View */}
          {activeTab === 'email' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Email Subject</label>
                <input
                  type="text"
                  value={emailSub}
                  onChange={(e) => setEmailSub(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl p-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Email Body</label>
                <textarea
                  rows={7}
                  value={emailText}
                  onChange={(e) => setEmailText(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleCopyEmail}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied Subject & Body!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Full Email Template</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
