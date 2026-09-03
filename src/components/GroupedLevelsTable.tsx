import React from 'react';
import { CalibrationLevel } from '../types/tank';
import { Layers, ArrowRight, CheckCircle, Sparkles } from 'lucide-react';

interface GroupedLevelsTableProps {
  levels: CalibrationLevel[];
  stepOffset: number;
}

export const GroupedLevelsTable: React.FC<GroupedLevelsTableProps> = ({
  levels,
  stepOffset,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Calculated JSON Levels ({levels.length} levels)
          </h3>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-cyan-400">
          <span className="px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800/60">
            Continuous C1 grouped
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400">
            +{stepOffset} offset applied
          </span>
        </div>
      </div>

      <div className="overflow-x-auto flex-1 max-h-[420px] scrollbar-thin scrollbar-thumb-slate-800">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-950 text-slate-400 font-medium sticky top-0 z-10 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3 w-12 text-center text-slate-600">Level</th>
              <th className="py-2.5 px-3 text-cyan-400 font-semibold">lower</th>
              <th className="py-2.5 px-3 text-cyan-400 font-semibold">upper</th>
              <th className="py-2.5 px-3 text-amber-400 font-semibold">calibration_const1</th>
              <th className="py-2.5 px-3 text-indigo-400 font-semibold">calibration_const2</th>
              <th className="py-2.5 px-3 text-slate-400 font-medium">Litre Range</th>
              <th className="py-2.5 px-3 text-right text-slate-500">Grouped Rows</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {levels.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No calibration levels generated yet. Upload data or load a sample.
                </td>
              </tr>
            ) : (
              levels.map((lvl, index) => {
                const isGrouped = (lvl.rowCount ?? 1) > 1;

                return (
                  <tr
                    key={lvl.id || index}
                    className={`hover:bg-slate-800/40 transition ${
                      isGrouped ? 'bg-cyan-950/20' : ''
                    }`}
                  >
                    <td className="py-2 px-3 text-center text-slate-500 font-sans font-medium text-[11px]">
                      #{index + 1}
                    </td>

                    <td className="py-2 px-3 text-cyan-300 font-semibold">
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {lvl.lower.toFixed(2)}
                      </span>
                    </td>

                    <td className="py-2 px-3 text-cyan-300 font-semibold">
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {lvl.upper.toFixed(2)}
                      </span>
                    </td>

                    <td className="py-2 px-3 text-amber-300 font-semibold">
                      {lvl.calibration_const1}
                    </td>

                    <td className="py-2 px-3 text-indigo-300 font-semibold">
                      {lvl.calibration_const2}
                    </td>

                    <td className="py-2 px-3 text-slate-400 font-sans text-[11px]">
                      {lvl.startLitres !== undefined && lvl.endLitres !== undefined ? (
                        <span className="flex items-center gap-1">
                          <span>{lvl.startLitres} L</span>
                          <ArrowRight className="w-3 h-3 text-slate-600" />
                          <span>{lvl.endLitres} L</span>
                        </span>
                      ) : (
                        '--'
                      )}
                    </td>

                    <td className="py-2 px-3 text-right">
                      {isGrouped ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cyan-950 text-cyan-300 rounded-full border border-cyan-800/60 text-[10px] font-sans font-medium">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                          {lvl.rowCount} rows merged
                        </span>
                      ) : (
                        <span className="text-slate-600 text-[11px] font-sans">1 row</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <span className="flex items-center gap-1 text-slate-400">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Notice lower bound starts at +{stepOffset} from previous upper level
        </span>
        <span className="font-mono text-slate-500">{levels.length} Total Levels</span>
      </div>
    </div>
  );
};
