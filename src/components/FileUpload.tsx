import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx-js-style';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { TankSheet } from '../types/tank';
import { detectColumns } from '../utils/tankProcessor';

interface FileUploadProps {
  onSheetsLoaded: (sheets: TankSheet[], filename: string) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onSheetsLoaded,
  isLoading,
  setIsLoading,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const fileName = file.name;
      const fileExt = fileName.split('.').pop()?.toLowerCase();

      if (fileExt === 'xlsx' || fileExt === 'xls') {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: 'array' });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('No worksheets found in the Excel workbook.');
        }

        const sheets: TankSheet[] = [];

        workbook.SheetNames.forEach((sheetName, idx) => {
          const worksheet = workbook.Sheets[sheetName];
          const rawJson: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          if (rawJson && rawJson.length > 0) {
            const headersSet = new Set<string>();
            rawJson.forEach((row) => {
              Object.keys(row).forEach((k) => headersSet.add(k));
            });

            const headers = Array.from(headersSet);
            if (headers.length > 0) {
              const mapping = detectColumns(headers);
              sheets.push({
                id: `sheet-${idx + 1}`,
                name: sheetName.trim(),
                headers,
                rawData: rawJson,
                mapping,
              });
            }
          }
        });

        if (sheets.length === 0) {
          throw new Error('The uploaded Excel sheets appear to be empty or missing data.');
        }

        onSheetsLoaded(sheets, fileName);
      } else if (fileExt === 'csv' || fileExt === 'txt' || fileExt === 'tsv') {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: 'greedy',
          dynamicTyping: true,
          complete: (results) => {
            const headers = results.meta.fields || [];
            if (headers.length === 0) {
              setErrorMsg('No header columns detected in CSV file.');
              setIsLoading(false);
              return;
            }

            const rows = (results.data as Record<string, any>[]).filter((r) =>
              Object.values(r).some((v) => v !== null && v !== undefined && String(v).trim() !== '')
            );

            if (rows.length === 0) {
              setErrorMsg('No data rows found in CSV file.');
              setIsLoading(false);
              return;
            }

            // Check if CSV contains multiple tank sensor columns (e.g. Tank 1, Tank 2)
            const tankCols = headers.filter((h) => {
              const lower = h.toLowerCase().trim();
              return (
                (lower.includes('tank') || lower.includes('sensor')) &&
                !lower.includes('cont') &&
                !lower.includes('const') &&
                !lower.includes('c1') &&
                !lower.includes('c2')
              );
            });

            if (tankCols.length > 1) {
              const multiSheets: TankSheet[] = tankCols.map((colName, idx) => {
                const sheetName = colName.replace(/reading/i, '').trim() || `Tank ${idx + 1}`;
                const mapping = detectColumns(headers);
                mapping.sensorCol = colName;
                return {
                  id: `sheet-${idx + 1}`,
                  name: sheetName,
                  headers,
                  rawData: rows,
                  mapping,
                };
              });
              onSheetsLoaded(multiSheets, fileName);
              return;
            }

            const mapping = detectColumns(headers);
            const singleSheet: TankSheet = {
              id: 'sheet-1',
              name: 'Tank 1',
              headers,
              rawData: rows,
              mapping,
            };

            onSheetsLoaded([singleSheet], fileName);
          },
          error: (err) => {
            setErrorMsg(`Failed to parse CSV: ${err.message}`);
            setIsLoading(false);
          },
        });
      } else {
        throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
      }
    } catch (err: any) {
      console.error('File parse error:', err);
      setErrorMsg(err.message || 'An error occurred while reading the file.');
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
          isDragging
            ? 'border-cyan-500 bg-cyan-950/20 scale-[1.01]'
            : 'border-slate-700 bg-slate-900/60 hover:bg-slate-800/80 hover:border-slate-600'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".csv, .xlsx, .xls, .tsv, .txt"
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-cyan-950/60 border border-cyan-800/50 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition">
            <Upload className="w-7 h-7" />
          </div>

          <div>
            <h3 className="text-base font-semibold text-slate-200">
              Upload Manufacturing Tank Calibration File
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Drag & drop your Excel (<span className="text-cyan-400 font-mono">.xlsx, .xls</span>) with multiple sub-sheets (Tank 1, Tank 2) or CSV file
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-800/80 mt-1 flex-wrap justify-center">
            <span className="flex items-center gap-1 text-slate-400">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Multi-Sheet Excel Support
            </span>
            <span>•</span>
            <span>Auto-detects: Litres, Tank 1, Tank 2, Final C1</span>
            <span>•</span>
            <span>Combined Multi-Tank JSON Generation</span>
          </div>
        </div>

        {isLoading && (
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm rounded-2xl flex items-center justify-center z-10">
            <div className="flex items-center gap-3 text-cyan-400 text-sm font-medium">
              <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              Parsing sub-sheets (Tank 1, Tank 2)...
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mt-3 p-3 bg-red-950/50 border border-red-800/60 rounded-xl flex items-center gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
