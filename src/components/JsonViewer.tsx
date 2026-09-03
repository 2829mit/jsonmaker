import React, { useState } from 'react';
import { Copy, Check, Download, FileJson, Layers } from 'lucide-react';
import { stringifyTankJson } from '../utils/tankProcessor';
import { JsonOutputFormat } from '../types/tank';

interface JsonViewerProps {
  jsonOutput: any;
  filename?: string;
  jsonFormat?: JsonOutputFormat;
  setJsonFormat?: (fmt: JsonOutputFormat) => void;
  hasMultipleSheets?: boolean;
  sheetCount?: number;
}

export const JsonViewer: React.FC<JsonViewerProps> = ({
  jsonOutput,
  filename = 'tank_calibration.json',
  jsonFormat = 'final',
  setJsonFormat,
  hasMultipleSheets = false,
  sheetCount = 1,
}) => {
  const [copied, setCopied] = useState(false);

  const formattedJson = typeof jsonOutput === 'string'
    ? jsonOutput
    : stringifyTankJson(jsonOutput);

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const downloadName = filename.toLowerCase().replace(/\.[^/.]+$/, '') + '_calibration.json';
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Calculate total levels count across all keys in jsonOutput
  let totalLevelsCount = 0;
  if (typeof jsonOutput === 'string') {
    const matches = jsonOutput.match(/"lower":/g);
    totalLevelsCount = matches ? matches.length : 0;
  } else if (jsonOutput) {
    if (Array.isArray(jsonOutput.levels)) {
      totalLevelsCount = jsonOutput.levels.length;
    } else if (Array.isArray(jsonOutput.tanks)) {
      jsonOutput.tanks.forEach((t: any) => {
        if (Array.isArray(t.levels)) totalLevelsCount += t.levels.length;
      });
    } else if (typeof jsonOutput === 'object') {
      Object.values(jsonOutput).forEach((val: any) => {
        if (val && Array.isArray(val.levels)) {
          totalLevelsCount += val.levels.length;
        }
      });
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileJson className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Generated Calibration Output
          </h3>
          {hasMultipleSheets && (
            <span className="px-2 py-0.5 text-[10px] font-medium bg-cyan-950 text-cyan-300 border border-cyan-800 rounded-full flex items-center gap-1">
              <Layers className="w-3 h-3 text-cyan-400" />
              {sheetCount} Sub-Sheets Included
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasMultipleSheets && setJsonFormat && (
            <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
              <button
                onClick={() => setJsonFormat('final')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  jsonFormat === 'final'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Final delineated format with TANK-1 / TANK-2 banners & summary constant records"
              >
                Final Format (TANK-1/TANK-2)
              </button>
              <button
                onClick={() => setJsonFormat('keys')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  jsonFormat === 'keys'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Combine into { tank1: {...}, tank2: {...} }"
              >
                Combined Object
              </button>
              <button
                onClick={() => setJsonFormat('array')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  jsonFormat === 'array'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Format as { tanks: [...] }"
              >
                Tanks List
              </button>
              <button
                onClick={() => setJsonFormat('activeOnly')}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  jsonFormat === 'activeOnly'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Output active tank only"
              >
                Active Tank
              </button>
            </div>
          )}

          <button
            onClick={handleCopy}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition flex items-center gap-1.5 ${
              copied
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Output
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="px-2.5 py-1 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition shadow-sm flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download .json
          </button>
        </div>
      </div>

      <div className="relative flex-1 bg-slate-950 p-4 font-mono text-xs overflow-auto max-h-[440px] scrollbar-thin scrollbar-thumb-slate-800">
        <pre className="text-slate-300 leading-relaxed">
          <code>
            {formattedJson.split('\n').map((line, idx) => {
              const trimmed = line.trim();

              // Special delineated banners or divider lines: e.g. ******************TANK-1************************
              if (trimmed.startsWith('***')) {
                const isTankHeader = trimmed.toUpperCase().includes('TANK');
                return (
                  <div
                    key={idx}
                    className={`my-1.5 py-1 px-3 rounded text-center tracking-wider text-xs font-bold ${
                      isTankHeader
                        ? 'bg-cyan-950/80 border border-cyan-700/70 text-cyan-300 shadow-inner'
                        : 'bg-slate-900/80 border border-slate-700/60 text-slate-400'
                    }`}
                  >
                    {line}
                  </div>
                );
              }

              // Summary constant block: "a": 0, "d": 13.80, "e": -1195
              if (/"[abcde]":/.test(line)) {
                const parts = line.split(':');
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded font-semibold text-emerald-300">
                    <span className="text-emerald-400">{parts[0]}</span>
                    <span className="text-slate-400">:</span>
                    <span className="text-emerald-200">{parts.slice(1).join(':')}</span>
                  </div>
                );
              }

              if (line.includes('"tank1"') || line.includes('"tank2"') || line.includes('"tank_1"') || line.includes('"tank_2"')) {
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded bg-slate-900/30 py-0.5 my-0.5">
                    <span className="text-cyan-300 font-bold">{line}</span>
                  </div>
                );
              }
              if (line.includes('"lower"')) {
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded">
                    <span className="text-cyan-400 font-semibold">&quot;lower&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-emerald-300">{line.split(':')[1]}</span>
                  </div>
                );
              }
              if (line.includes('"upper"')) {
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded">
                    <span className="text-cyan-400 font-semibold">&quot;upper&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-emerald-300">{line.split(':')[1]}</span>
                  </div>
                );
              }
              if (line.includes('"calibration_const1"')) {
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded">
                    <span className="text-amber-400 font-semibold">&quot;calibration_const1&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-amber-200">{line.split(':')[1]}</span>
                  </div>
                );
              }
              if (line.includes('"calibration_const2"')) {
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded">
                    <span className="text-indigo-400 font-semibold">&quot;calibration_const2&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-indigo-200">{line.split(':')[1]}</span>
                  </div>
                );
              }
              if (line.includes('"default_const1"') || line.includes('"default_const2"')) {
                const parts = line.split(':');
                return (
                  <div key={idx} className="hover:bg-slate-900/50 px-1 rounded font-bold">
                    <span className="text-purple-400">{parts[0]}</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-purple-200">{parts[1]}</span>
                  </div>
                );
              }
              return (
                <div key={idx} className="hover:bg-slate-900/50 px-1 rounded text-slate-400">
                  {line}
                </div>
              );
            })}
          </code>
        </pre>
      </div>

      <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
        <span>Combined Full JSON based upon sub sheet data</span>
        <span className="font-mono text-cyan-400">{totalLevelsCount} Total Level Elements</span>
      </div>
    </div>
  );
};
