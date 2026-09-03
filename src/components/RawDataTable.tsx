import React, { useState } from 'react';
import { RawTankRow, ColumnMapping } from '../types/tank';
import { Table, Plus, Trash2, Edit2, Search, AlertCircle, CheckCircle2 } from 'lucide-react';

interface RawDataTableProps {
  rows: RawTankRow[];
  mapping: ColumnMapping;
  onUpdateRow: (index: number, field: 'litres' | 'sensorReading' | 'c1' | 'c2', value: number | null) => void;
  onAddRow: () => void;
  onDeleteRow: (index: number) => void;
}

export const RawDataTable: React.FC<RawDataTableProps> = ({
  rows,
  mapping,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredRows = rows.filter((r) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      String(r.litres ?? '').includes(term) ||
      String(r.sensorReading ?? '').includes(term) ||
      String(r.c1 ?? '').includes(term) ||
      String(r.c2 ?? '').includes(term)
    );
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Raw Manufacturing Input Data ({rows.length} rows)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search readings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 w-36 sm:w-44"
            />
          </div>
          <button
            onClick={onAddRow}
            className="px-2.5 py-1 text-xs font-medium bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 rounded-lg transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Row
          </button>
        </div>
      </div>

      <div className="overflow-x-auto flex-1 max-h-[420px] scrollbar-thin scrollbar-thumb-slate-800">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-950 text-slate-400 font-medium sticky top-0 z-10 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3 w-12 text-center text-slate-600">#</th>
              <th className="py-2.5 px-3 text-cyan-400 font-semibold">
                Litres <span className="text-[10px] text-slate-500 font-normal">({mapping.litresCol})</span>
              </th>
              <th className="py-2.5 px-3 text-emerald-400 font-semibold">
                Tank 1 Reading <span className="text-[10px] text-slate-500 font-normal">({mapping.sensorCol})</span>
              </th>
              <th className="py-2.5 px-3 text-amber-400 font-semibold">
                JSON C1 <span className="text-[10px] text-slate-500 font-normal">({mapping.c1Col})</span>
              </th>
              <th className="py-2.5 px-3 text-indigo-400 font-semibold">
                JSON C2 <span className="text-[10px] text-slate-500 font-normal">({mapping.c2Col})</span>
              </th>
              <th className="py-2.5 px-2 text-right w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No matching data rows found.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const isRepeatedC1 =
                  idx > 0 &&
                  row.c1 !== null &&
                  filteredRows[idx - 1].c1 === row.c1 &&
                  row.sensorReading !== null;

                const isEmptyReading = row.sensorReading === null || row.sensorReading === undefined;

                return (
                  <tr
                    key={row.id}
                    className={`hover:bg-slate-800/40 transition group ${
                      isEmptyReading ? 'opacity-50 bg-slate-950/40' : ''
                    } ${isRepeatedC1 ? 'bg-amber-950/10' : ''}`}
                  >
                    <td className="py-1.5 px-3 text-center text-slate-600 text-[11px]">
                      {row.originalIndex + 1}
                    </td>

                    {/* Litres */}
                    <td className="py-1.5 px-3">
                      <input
                        type="number"
                        value={row.litres ?? ''}
                        onChange={(e) =>
                          onUpdateRow(
                            row.originalIndex,
                            'litres',
                            e.target.value === '' ? null : parseFloat(e.target.value)
                          )
                        }
                        placeholder="--"
                        className="w-full bg-transparent hover:bg-slate-950/80 focus:bg-slate-950 border border-transparent focus:border-cyan-500/60 rounded px-1.5 py-0.5 text-cyan-300 focus:outline-none"
                      />
                    </td>

                    {/* Sensor Reading */}
                    <td className="py-1.5 px-3">
                      <input
                        type="number"
                        step="0.01"
                        value={row.sensorReading ?? ''}
                        onChange={(e) =>
                          onUpdateRow(
                            row.originalIndex,
                            'sensorReading',
                            e.target.value === '' ? null : parseFloat(e.target.value)
                          )
                        }
                        placeholder="(empty)"
                        className="w-full bg-transparent hover:bg-slate-950/80 focus:bg-slate-950 border border-transparent focus:border-emerald-500/60 rounded px-1.5 py-0.5 text-emerald-300 focus:outline-none"
                      />
                    </td>

                    {/* JSON C1 */}
                    <td className="py-1.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          value={row.c1 ?? ''}
                          onChange={(e) =>
                            onUpdateRow(
                              row.originalIndex,
                              'c1',
                              e.target.value === '' ? null : parseFloat(e.target.value)
                            )
                          }
                          placeholder="--"
                          className="w-full bg-transparent hover:bg-slate-950/80 focus:bg-slate-950 border border-transparent focus:border-amber-500/60 rounded px-1.5 py-0.5 text-amber-300 focus:outline-none"
                        />
                        {isRepeatedC1 && (
                          <span className="text-[10px] px-1.5 py-0.2 bg-amber-950/80 text-amber-300 rounded border border-amber-800/40 whitespace-nowrap" title="Continuous repeat C1 (will group)">
                            Grouped
                          </span>
                        )}
                      </div>
                    </td>

                    {/* JSON C2 */}
                    <td className="py-1.5 px-3">
                      <input
                        type="number"
                        value={row.c2 ?? ''}
                        onChange={(e) =>
                          onUpdateRow(
                            row.originalIndex,
                            'c2',
                            e.target.value === '' ? null : parseFloat(e.target.value)
                          )
                        }
                        placeholder="--"
                        className="w-full bg-transparent hover:bg-slate-950/80 focus:bg-slate-950 border border-transparent focus:border-indigo-500/60 rounded px-1.5 py-0.5 text-indigo-300 focus:outline-none"
                      />
                    </td>

                    {/* Delete Action */}
                    <td className="py-1.5 px-2 text-right">
                      <button
                        onClick={() => onDeleteRow(row.originalIndex)}
                        className="text-slate-600 hover:text-red-400 p-1 rounded opacity-0 group-hover:opacity-100 transition"
                        title="Delete row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
        <span>Rows with blank sensor readings are excluded from JSON bounds.</span>
        <span className="text-slate-400">
          Showing {filteredRows.length} of {rows.length} rows
        </span>
      </div>
    </div>
  );
};
