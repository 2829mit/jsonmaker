import React from 'react';
import { Database, Sparkles, RefreshCw, Download, Layers } from 'lucide-react';

interface HeaderProps {
  onReset: () => void;
  onLoadSample: (index: number) => void;
  hasData: boolean;
  onExportJson: () => void;
  sheetCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  onReset,
  onLoadSample,
  hasData,
  onExportJson,
  sheetCount = 1,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 py-4 px-6 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">
                Tank Calibration JSON Generator
              </h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60 flex items-center gap-1">
                <Layers className="w-3 h-3 text-cyan-400" />
                Multi-Sheet (Tank 1 & 2)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Automated sensor reading grouping, boundary offset calculations, and multi-subsheet JSON generation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-stretch md:self-auto justify-end">
          <div className="flex items-center bg-slate-800/80 rounded-lg p-1 border border-slate-700/60 text-xs text-slate-300">
            <span className="px-2 py-1 text-slate-400 font-medium flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Multi-Sheet Samples:
            </span>
            <button
              onClick={() => onLoadSample(0)}
              className="px-2 py-1 hover:bg-slate-700 rounded text-cyan-300 hover:text-cyan-200 transition"
              title="Tank 1 & Tank 2 Workbook (Final C1)"
            >
              Dual Tank (Tank 1 & 2)
            </button>
            <span className="text-slate-600">|</span>
            <button
              onClick={() => onLoadSample(1)}
              className="px-2 py-1 hover:bg-slate-700 rounded text-cyan-300 hover:text-cyan-200 transition"
              title="Discrete Level Example"
            >
              Discrete Tank Sample
            </button>
          </div>

          {hasData && (
            <>
              <button
                onClick={onReset}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition flex items-center gap-1.5"
                title="Clear current dataset"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Clear
              </button>
              <button
                onClick={onExportJson}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg shadow-sm shadow-cyan-900/50 transition flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download Complete JSON ({sheetCount} Tanks)
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
