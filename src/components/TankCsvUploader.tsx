import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { Upload, FileText, AlertCircle, Plus } from 'lucide-react';
import { detectColumns } from '../utils/tankProcessor';
import { TankSheet } from '../types/tank';

interface TankCsvUploaderProps {
  sheet?: TankSheet;
  onLoad: (name: string, rawData: any[], headers: string[], mapping: any) => void;
  isNew?: boolean;
}

export const TankCsvUploader: React.FC<TankCsvUploaderProps> = ({ sheet, onLoad, isNew }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      Papa.parse(file, {
        header: true,
        skipEmptyLines: 'greedy',
        dynamicTyping: true,
        complete: (results) => {
          const headers = results.meta.fields || [];
          if (headers.length === 0) {
            setError('No headers found');
            return;
          }
          const rows = (results.data as Record<string, any>[]).filter((r) =>
            Object.values(r).some((v) => v !== null && v !== undefined && String(v).trim() !== '')
          );
          if (rows.length === 0) {
            setError('No data rows found');
            return;
          }
          const mapping = detectColumns(headers);
          
          let name = sheet ? sheet.name : file.name.replace(/\.[^/.]+$/, '');
          // Make sure name starts with Tank if it's a new one and doesn't have it
          if (isNew && !name.toLowerCase().includes('tank')) {
            name = `Tank - ${name}`;
          }
          
          onLoad(name, rows, headers, mapping);
          setError(null);
        },
        error: (err) => setError(err.message)
      });
      // reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`border bg-slate-800/40 rounded-lg p-3 flex flex-col gap-2 relative group transition ${isNew ? 'border-dashed border-slate-600 hover:border-cyan-500' : 'border-slate-700 hover:border-cyan-600'}`}>
      <input type="file" accept=".csv,.txt,.tsv" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
      
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 truncate pr-2">
          {isNew ? (
            <Plus className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          )}
          <span className="truncate">{isNew ? 'Add New Tank CSV' : sheet?.name}</span>
        </span>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0 text-[10px] bg-cyan-950 hover:bg-cyan-900 text-cyan-200 px-2 py-1 rounded transition flex items-center gap-1 border border-cyan-800/50"
        >
          {isNew ? <Plus className="w-3 h-3" /> : <Upload className="w-3 h-3" />}
          {isNew ? 'Select CSV' : 'Replace'}
        </button>
      </div>
      
      {sheet && (
        <div className="text-[10px] text-slate-500 font-mono">
          {sheet.rawData.length} rows loaded
        </div>
      )}
      
      {error && (
        <div className="text-[10px] text-red-400 flex items-center gap-1 mt-1">
          <AlertCircle className="w-3 h-3" />
          <span className="truncate">{error}</span>
        </div>
      )}
    </div>
  );
};
