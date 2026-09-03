import React from 'react';
import { ColumnMapping } from '../types/tank';
import { SlidersHorizontal } from 'lucide-react';

interface ColumnMapperProps {
  availableHeaders: string[];
  mapping: ColumnMapping;
  onMappingChange: (newMapping: ColumnMapping) => void;
  activeSheetName?: string;
}

export const ColumnMapper: React.FC<ColumnMapperProps> = ({
  availableHeaders,
  mapping,
  onMappingChange,
  activeSheetName = 'Tank Sheet',
}) => {
  const handleChange = (key: keyof ColumnMapping, value: string) => {
    onMappingChange({
      ...mapping,
      [key]: value,
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Column Mapping for {activeSheetName}
          </h3>
        </div>
        <span className="text-[11px] text-slate-500">
          Auto-detected ({availableHeaders.length} columns)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Litres Col */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Litres Volume</span>
            <span className="text-[10px] text-cyan-400 font-mono">0, 10, 20...</span>
          </label>
          <select
            value={mapping.litresCol}
            onChange={(e) => handleChange('litresCol', e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {availableHeaders.map((h) => (
              <option key={`litres-${h}`} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Tank Reading Col */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Tank Sensor Reading</span>
            <span className="text-[10px] text-emerald-400 font-mono">Tank 1 / Tank 2</span>
          </label>
          <select
            value={mapping.sensorCol}
            onChange={(e) => handleChange('sensorCol', e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {availableHeaders.map((h) => (
              <option key={`sensor-${h}`} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* JSON C1 Col */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Constant C1 (Final C1)</span>
            <span className="text-[10px] text-amber-400 font-mono font-bold">Prefers Final C1</span>
          </label>
          <select
            value={mapping.c1Col}
            onChange={(e) => handleChange('c1Col', e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {availableHeaders.map((h) => (
              <option key={`c1-${h}`} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* JSON C2 Col */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Constant C2</span>
            <span className="text-[10px] text-indigo-400 font-mono">-1221</span>
          </label>
          <select
            value={mapping.c2Col}
            onChange={(e) => handleChange('c2Col', e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {availableHeaders.map((h) => (
              <option key={`c2-${h}`} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
