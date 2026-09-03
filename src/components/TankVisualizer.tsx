import React, { useState } from 'react';
import { CalibrationLevel } from '../types/tank';
import { ShieldAlert, BarChart3, Info } from 'lucide-react';

interface TankVisualizerProps {
  levels: CalibrationLevel[];
}

export const TankVisualizer: React.FC<TankVisualizerProps> = ({ levels }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (levels.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs">
        No level data available for tank visualization.
      </div>
    );
  }

  const minVal = levels[0].lower;
  const maxVal = levels[levels.length - 1].upper;
  const totalRange = Math.max(0.01, maxVal - minVal);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Interactive Tank Sensor Level Bands
          </h3>
        </div>
        <div className="text-[11px] text-slate-400 font-mono">
          Sensor Height: <span className="text-cyan-300 font-semibold">{minVal}</span> →{' '}
          <span className="text-cyan-300 font-semibold">{maxVal}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* Tank Diagram */}
        <div className="relative h-64 bg-slate-950 border-2 border-slate-700 rounded-2xl overflow-hidden p-2 flex flex-col justify-end shadow-inner">
          {/* Tank Top Lip */}
          <div className="absolute top-0 left-0 right-0 h-3 bg-slate-800 border-b border-slate-700 rounded-t-xl" />

          {/* Level Bands Stack (Bottom to Top) */}
          <div className="w-full h-full pt-4 pb-2 flex flex-col-reverse justify-start relative">
            {levels.map((lvl, index) => {
              const bandHeight = Math.max(4, ((lvl.upper - lvl.lower) / totalRange) * 100);
              const isHovered = hoveredIdx === index;

              // Color cycling for visual separation
              const bgColors = [
                'bg-cyan-600/30 border-cyan-500/50 text-cyan-200',
                'bg-blue-600/30 border-blue-500/50 text-blue-200',
                'bg-teal-600/30 border-teal-500/50 text-teal-200',
                'bg-indigo-600/30 border-indigo-500/50 text-indigo-200',
              ];

              const colorClass = bgColors[index % bgColors.length];

              return (
                <div
                  key={lvl.id || index}
                  onMouseEnter={() => setHoveredIdx(index)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ height: `${bandHeight}%` }}
                  className={`w-full border-b border-slate-800/80 transition-all cursor-pointer flex items-center justify-between px-3 text-[10px] font-mono relative group ${colorClass} ${
                    isHovered ? 'ring-2 ring-cyan-400 z-10 brightness-125 scale-[1.01]' : ''
                  }`}
                >
                  <span className="truncate font-semibold">
                    L#{index + 1}: {lvl.lower} - {lvl.upper}
                  </span>
                  <span className="text-[9px] opacity-80">
                    C1: {lvl.calibration_const1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected / Hovered Level Details */}
        <div className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-64">
          {hoveredIdx !== null ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                  Level Entry #{hoveredIdx + 1}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-mono">
                  {levels[hoveredIdx].rowCount ?? 1} input rows merged
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">Lower Bound</span>
                  <span className="text-base font-bold text-cyan-300">{levels[hoveredIdx].lower}</span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">Upper Bound</span>
                  <span className="text-base font-bold text-cyan-300">{levels[hoveredIdx].upper}</span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">calibration_const1</span>
                  <span className="text-sm font-bold text-amber-300">
                    {levels[hoveredIdx].calibration_const1}
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">calibration_const2</span>
                  <span className="text-sm font-bold text-indigo-300">
                    {levels[hoveredIdx].calibration_const2}
                  </span>
                </div>
              </div>

              {levels[hoveredIdx].startLitres !== undefined && (
                <div className="text-xs text-slate-400 bg-slate-900/60 p-2 rounded border border-slate-800 flex items-center justify-between font-sans">
                  <span>Calculated Litre Range:</span>
                  <span className="font-mono text-cyan-300">
                    {levels[hoveredIdx].startLitres} L → {levels[hoveredIdx].endLitres} L
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 text-xs gap-2">
              <Info className="w-6 h-6 text-slate-600" />
              <p>Hover over or tap any level band in the tank diagram to inspect its exact bounds and calibration constants.</p>
            </div>
          )}

          <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2 flex items-center justify-between font-sans">
            <span>Continuous bands share calibration coefficients.</span>
            <span className="text-slate-400 font-mono">{levels.length} Total Levels</span>
          </div>
        </div>
      </div>
    </div>
  );
};
