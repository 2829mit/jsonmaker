import React from 'react';
import { ProcessingSettings } from '../types/tank';
import { Settings, Info } from 'lucide-react';

interface SettingsPanelProps {
  settings: ProcessingSettings;
  onSettingsChange: (newSettings: ProcessingSettings) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSettingsChange,
}) => {
  const handleChange = (key: keyof ProcessingSettings, value: any) => {
    onSettingsChange({
      ...settings,
      [key]: value,
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Calculation & Output Settings
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
          <Info className="w-3 h-3" />
          Auto-step offset = +{settings.stepOffset}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Step Offset */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Boundary Step Offset
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.01"
              value={settings.stepOffset}
              onChange={(e) => handleChange('stepOffset', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <span className="text-[10px] text-slate-500 font-mono">e.g. 0.01</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">
            Added to prev upper (14.02 → 14.03)
          </p>
        </div>

        {/* Decimal Precision */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Decimal Precision
          </label>
          <select
            value={settings.decimalPlaces}
            onChange={(e) => handleChange('decimalPlaces', parseInt(e.target.value))}
            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value={1}>1 decimal (0.1)</option>
            <option value={2}>2 decimals (0.01)</option>
            <option value={3}>3 decimals (0.001)</option>
            <option value={4}>4 decimals (0.0001)</option>
          </select>
          <p className="text-[10px] text-slate-500 mt-1">
            Rounding for lower/upper levels
          </p>
        </div>

        {/* Default Const 1 */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            default_const1
          </label>
          <input
            type="number"
            step="0.01"
            value={settings.defaultConst1}
            onChange={(e) => handleChange('defaultConst1', parseFloat(e.target.value) || 0)}
            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          />
          <p className="text-[10px] text-slate-500 mt-1">
            Global fallback C1 constant
          </p>
        </div>

        {/* Default Const 2 */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            default_const2
          </label>
          <input
            type="number"
            value={settings.defaultConst2}
            onChange={(e) => handleChange('defaultConst2', parseFloat(e.target.value) || 0)}
            className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          />
          <p className="text-[10px] text-slate-500 mt-1">
            Global fallback C2 constant
          </p>
        </div>

        {/* Options */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 flex flex-col justify-center">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.sortByLitres}
              onChange={(e) => handleChange('sortByLitres', e.target.checked)}
              className="accent-cyan-500 rounded bg-slate-900 border-slate-700"
            />
            <span>Sort rows by Litres</span>
          </label>
          <p className="text-[10px] text-slate-500 mt-1 pl-5">
            Ensures ascending tank volume order
          </p>
        </div>
      </div>
    </div>
  );
};
