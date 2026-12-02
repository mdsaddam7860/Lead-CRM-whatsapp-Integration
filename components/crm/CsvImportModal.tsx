'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  AlertTriangle,
} from 'lucide-react';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: () => void;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Simple, robust CSV line parser handling quotes
  const parseCsvText = (text: string) => {
    const lines = text.split(/\r\n|\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV file must contain at least 1 header and 1 data row.');
    }

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const headerRow = parseLine(lines[0]);
    const cleanHeaders = headerRow.map((h) => h.replace(/^["']|["']$/g, '').trim());

    const rows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseLine(lines[i]);
      if (values.length === 0 || (values.length === 1 && values[0] === '')) continue;
      const rowObj: any = {};
      cleanHeaders.forEach((header, idx) => {
        rowObj[header] = values[idx] !== undefined ? values[idx].replace(/^["']|["']$/g, '').trim() : '';
      });
      rows.push(rowObj);
    }

    return { headers: cleanHeaders, rows };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResultMessage(null);
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.name.endsWith('.csv') && selected.type !== 'text/csv') {
      setError('Please select a valid .csv file.');
      return;
    }

    setFile(selected);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const { headers: h, rows: r } = parseCsvText(content);
        setHeaders(h);
        setParsedRows(r);
      } catch (err: any) {
        setError(err.message || 'Error reading CSV file.');
      }
    };
    reader.readAsText(selected);
  };

  const handleDownloadSample = () => {
    const sampleHeaders = [
      'Business Name',
      'Owner Name',
      'Phone Number',
      'City',
      'Area',
      'Category',
      'Website URL',
      'Deal Value',
    ];
    const sampleRows = [
      [
        'Dr Sharma Dental Care',
        'Dr. Rajesh Sharma',
        '+919876543210',
        'Patna',
        'Kankarbagh',
        'Dental Clinic',
        'https://drsharmadental.com',
        '25000',
      ],
      [
        'Apex International School',
        'Amit Verma',
        '9811223344',
        'Noida',
        'Sector 62',
        'School',
        '',
        '50000',
      ],
      [
        'Royal Auto Garage',
        'Mohd Imran',
        '9988776655',
        'Delhi',
        'Karol Bagh',
        'Car Repair',
        '',
        '15000',
      ],
    ];

    const csvContent =
      '\uFEFF' +
      sampleHeaders.map((h) => `"${h}"`).join(',') +
      '\r\n' +
      sampleRows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample_leads_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUploadSubmit = async () => {
    if (parsedRows.length === 0) {
      setError('No leads found to import.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResultMessage(null);

    try {
      const res = await fetch('/api/crm/leads/csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: parsedRows }),
      });

      const data = await res.json();
      if (data.success) {
        setResultMessage(data.message || `Successfully imported ${data.importedCount} leads!`);
        setTimeout(() => {
          onImportSuccess();
          onClose();
        }, 2000);
      } else {
        setError(data.error || 'Failed to import leads.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred during import.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 text-white relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Import Leads via Excel (CSV)</h3>
              <p className="text-xs text-slate-400">
                Bulk import external leads into MySQL database (Phone duplicates are automatically filtered)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sample Template Helper */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/20">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-indigo-300">Supported Format Guide</p>
            <p className="text-[11px] text-slate-400">
              CSV file must contain <strong>Business Name</strong> and <strong>Phone Number</strong> columns.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Sample CSV</span>
          </button>
        </div>

        {/* Drag & Drop File Selector */}
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv"
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-700 hover:border-indigo-500/60 rounded-3xl p-6 text-center cursor-pointer transition-all hover:bg-slate-800/40 space-y-2 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-800 group-hover:bg-indigo-600/20 text-slate-400 group-hover:text-indigo-400 flex items-center justify-center mx-auto transition-colors">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                {file ? file.name : 'Click to upload or drag and drop CSV file here'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {file
                  ? `${parsedRows.length} leads detected`
                  : 'Supports .csv format only (Export from Excel as CSV)'}
              </p>
            </div>
          </div>
        </div>

        {/* Preview of Parsed Rows */}
        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300">
                Preview (First 3 of {parsedRows.length} Leads):
              </span>
              <span className="text-[11px] font-mono text-emerald-400">
                Ready for import
              </span>
            </div>
            <div className="max-h-40 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-2 text-xs divide-y divide-slate-800/60 font-mono">
              {parsedRows.slice(0, 3).map((r, i) => (
                <div key={i} className="py-1.5 flex items-center justify-between gap-4">
                  <span className="text-white font-sans font-bold truncate max-w-[200px]">
                    {r['Business Name'] || r['name'] || Object.values(r)[0]}
                  </span>
                  <span className="text-indigo-300 truncate">
                    {r['Phone Number'] || r['phone'] || Object.values(r)[1]}
                  </span>
                  <span className="text-slate-400 truncate max-w-[120px]">
                    {r['City'] || r['city'] || 'India'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Feedback Alerts */}
        {error && (
          <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {resultMessage && (
          <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{resultMessage}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUploadSubmit}
            disabled={isLoading || parsedRows.length === 0}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Importing to MySQL...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Import {parsedRows.length} Leads Now</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
