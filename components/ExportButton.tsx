'use client';

import React from 'react';
import { Download, FileSpreadsheet, FileJson, Check } from 'lucide-react';
import { Lead } from '@/lib/types';

interface ExportButtonProps {
  leads: Lead[];
  filenamePrefix?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  leads,
  filenamePrefix = 'LocalLeadRadar_Export',
}) => {
  const [copied, setCopied] = React.useState(false);

  const exportToCSV = () => {
    if (!leads || leads.length === 0) return;

    const headers = [
      'Lead Status',
      'SEO Score',
      'Business Name',
      'Phone Number',
      'Category',
      'Rating',
      'Review Count',
      'Sub Area',
      'Address',
      'Pin Code',
      'Website URL',
      'Google Maps URL',
      'Audit Issues Summary',
    ];

    const rows = leads.map((l) => [
      `"${l.audit.leadType}"`,
      `"${l.audit.score}"`,
      `"${l.name.replace(/"/g, '""')}"`,
      `"${l.phone}"`,
      `"${l.category}"`,
      `"${l.rating}"`,
      `"${l.reviewCount}"`,
      `"${l.subArea || ''}"`,
      `"${l.address.replace(/"/g, '""')}"`,
      `"${l.pinCode}"`,
      `"${l.websiteUrl || 'NO_WEBSITE'}"`,
      `"${l.mapsUrl}"`,
      `"${l.audit.issues.join(' | ').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filenamePrefix}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJSON = () => {
    if (!leads || leads.length === 0) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(leads, null, 2)
    )}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', `${filenamePrefix}_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={exportToCSV}
        disabled={leads.length === 0}
        className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>Export CSV ({leads.length})</span>
      </button>

      <button
        onClick={exportToJSON}
        disabled={leads.length === 0}
        className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium text-xs py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <FileJson className="w-4 h-4 text-indigo-400" />
        <span>JSON</span>
      </button>
    </div>
  );
};
