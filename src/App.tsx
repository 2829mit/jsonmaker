import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { ColumnMapper } from './components/ColumnMapper';
import { SettingsPanel } from './components/SettingsPanel';
import { RawDataTable } from './components/RawDataTable';
import { GroupedLevelsTable } from './components/GroupedLevelsTable';
import { JsonViewer } from './components/JsonViewer';
import { TankVisualizer } from './components/TankVisualizer';
import { TankCsvUploader } from './components/TankCsvUploader';

import {
  RawTankRow,
  ColumnMapping,
  ProcessingSettings,
  TankSheet,
  JsonOutputFormat,
} from './types/tank';

import {
  detectColumns,
  parseRawRows,
  generateCalibrationLevels,
  generateCombinedMultiTankJson,
  stringifyTankJson,
  DEFAULT_SETTINGS,
} from './utils/tankProcessor';

import { SAMPLE_MULTI_SHEET_DATASETS } from './utils/sampleData';

import {
  Layers,
  Table,
  FileJson,
  BarChart3,
  FileSpreadsheet,
  CheckCircle2,
  Plus,
  Trash2,
  Edit3,
} from 'lucide-react';

export default function App() {
  const [filename, setFilename] = useState<string>('');
  const [sheets, setSheets] = useState<TankSheet[]>([]);
  const [activeSheetId, setActiveSheetId] = useState<string>('');
  const [jsonFormat, setJsonFormat] = useState<JsonOutputFormat>('final');

  const [settings, setSettings] = useState<ProcessingSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'levels' | 'raw' | 'json' | 'visualizer'>('levels');
  const [editingSheetName, setEditingSheetName] = useState<string | null>(null);
  const [sheetNameInput, setSheetNameInput] = useState<string>('');

  // Load Dual Tank Manufacturing dataset by default
  useEffect(() => {
    loadPresetDataset(0);
  }, []);

  const loadPresetDataset = (index: number) => {
    const preset = SAMPLE_MULTI_SHEET_DATASETS[index] || SAMPLE_MULTI_SHEET_DATASETS[0];

    const loadedSheets: TankSheet[] = preset.sheets.map((s, idx) => {
      const mapping = detectColumns(s.headers);
      return {
        id: `sheet-${idx + 1}`,
        name: s.name,
        headers: s.headers,
        rawData: s.data,
        mapping,
      };
    });

    setFilename(preset.filename);
    setSheets(loadedSheets);
    setActiveSheetId(loadedSheets[0]?.id || '');
    setSettings({
      ...DEFAULT_SETTINGS,
      defaultConst1: preset.defaultConst1,
      defaultConst2: preset.defaultConst2,
    });
    setIsLoading(false);
  };

  const handleSheetsLoaded = (loadedSheets: TankSheet[], loadedFilename: string) => {
    setFilename(loadedFilename);
    setSheets(loadedSheets);
    if (loadedSheets.length > 0) {
      setActiveSheetId(loadedSheets[0].id);
    }
    setIsLoading(false);
  };

  const handleReset = () => {
    setFilename('');
    setSheets([]);
    setActiveSheetId('');
  };

  // Active sheet object
  const activeSheet = useMemo(() => {
    return sheets.find((s) => s.id === activeSheetId) || sheets[0] || null;
  }, [sheets, activeSheetId]);

  // Convert raw objects to structured RawTankRow for active sheet
  const activeParsedRows: RawTankRow[] = useMemo(() => {
    if (!activeSheet || activeSheet.rawData.length === 0 || !activeSheet.mapping.sensorCol) {
      return [];
    }
    return parseRawRows(activeSheet.rawData, activeSheet.mapping);
  }, [activeSheet]);

  // Calibration levels and single output for active sheet
  const { levels: activeLevels, jsonOutput: activeJsonOutput } = useMemo(() => {
    if (!activeParsedRows || activeParsedRows.length === 0) {
      return {
        levels: [],
        jsonOutput: {
          levels: [],
          default_const1: settings.defaultConst1,
          default_const2: settings.defaultConst2,
        },
      };
    }
    return generateCalibrationLevels(activeParsedRows, settings);
  }, [activeParsedRows, settings]);

  // Full combined JSON output based upon ALL sub-sheets data
  const combinedJsonOutput = useMemo(() => {
    return generateCombinedMultiTankJson(sheets, settings, jsonFormat, activeSheetId);
  }, [sheets, settings, jsonFormat, activeSheetId]);

  // Handlers for active sheet column mapping updates
  const handleActiveMappingChange = (newMapping: ColumnMapping) => {
    if (!activeSheet) return;
    setSheets((prev) =>
      prev.map((s) => (s.id === activeSheet.id ? { ...s, mapping: newMapping } : s))
    );
  };

  // Handlers for modifying raw data table rows inline for active sheet
  const handleUpdateRow = (
    rowIndex: number,
    field: 'litres' | 'sensorReading' | 'c1' | 'c2',
    value: number | null
  ) => {
    if (!activeSheet) return;
    const updatedRaw = [...activeSheet.rawData];
    if (rowIndex >= 0 && rowIndex < updatedRaw.length) {
      const colKey =
        field === 'litres'
          ? activeSheet.mapping.litresCol
          : field === 'sensorReading'
          ? activeSheet.mapping.sensorCol
          : field === 'c1'
          ? activeSheet.mapping.c1Col
          : activeSheet.mapping.c2Col;

      if (colKey) {
        updatedRaw[rowIndex] = {
          ...updatedRaw[rowIndex],
          [colKey]: value,
        };

        setSheets((prev) =>
          prev.map((s) => (s.id === activeSheet.id ? { ...s, rawData: updatedRaw } : s))
        );
      }
    }
  };

  const handleAddRow = () => {
    if (!activeSheet) return;
    const rawData = activeSheet.rawData;
    const mapping = activeSheet.mapping;
    const lastRow = rawData.length > 0 ? rawData[rawData.length - 1] : null;
    const lastLitres = lastRow ? Number(lastRow[mapping.litresCol]) || 0 : 0;
    const lastC1 = lastRow ? lastRow[mapping.c1Col] : settings.defaultConst1;
    const lastC2 = lastRow ? lastRow[mapping.c2Col] : settings.defaultConst2;

    const newRow: Record<string, any> = {
      [mapping.litresCol]: lastLitres + 10,
      [mapping.sensorCol]: '',
      [mapping.c1Col]: lastC1,
      [mapping.c2Col]: lastC2,
    };

    setSheets((prev) =>
      prev.map((s) => (s.id === activeSheet.id ? { ...s, rawData: [...s.rawData, newRow] } : s))
    );
  };

  const handleDeleteRow = (rowIndex: number) => {
    if (!activeSheet) return;
    const updatedRaw = activeSheet.rawData.filter((_, idx) => idx !== rowIndex);
    setSheets((prev) =>
      prev.map((s) => (s.id === activeSheet.id ? { ...s, rawData: updatedRaw } : s))
    );
  };

  // Add new tank sheet tab
  const handleAddSubSheet = () => {
    const nextIdx = sheets.length + 1;
    const sheetName = `Tank ${nextIdx}`;
    const headers = ['Litres', `Tank ${nextIdx}`, 'JSON CONT 1', 'JSON CONST 2', 'Final C1'];
    const newSheet: TankSheet = {
      id: `sheet-${Date.now()}`,
      name: sheetName,
      headers,
      rawData: [
        { Litres: 0, [`Tank ${nextIdx}`]: 100, 'JSON CONT 1': 30, 'JSON CONST 2': -1221, 'Final C1': 12.5 },
        { Litres: 10, [`Tank ${nextIdx}`]: 105, 'JSON CONT 1': 30, 'JSON CONST 2': -1221, 'Final C1': 12.5 },
      ],
      mapping: detectColumns(headers),
    };
    setSheets([...sheets, newSheet]);
    setActiveSheetId(newSheet.id);
  };

  // Delete sub-sheet tab
  const handleDeleteSheet = (sheetId: string) => {
    if (sheets.length <= 1) return;
    const updated = sheets.filter((s) => s.id !== sheetId);
    setSheets(updated);
    if (activeSheetId === sheetId) {
      setActiveSheetId(updated[0].id);
    }
  };

  // Handler for tank-wise CSV upload
  const handleTankCsvLoad = (
    name: string,
    rawData: any[],
    headers: string[],
    mapping: any,
    targetSheetId?: string
  ) => {
    if (targetSheetId) {
      // Replace existing sheet data
      setSheets((prev) =>
        prev.map((s) => (s.id === targetSheetId ? { ...s, rawData, headers, mapping } : s))
      );
    } else {
      // Add new sheet
      const newSheet: TankSheet = {
        id: `sheet-${Date.now()}`,
        name,
        headers,
        rawData,
        mapping,
      };
      setSheets((prev) => [...prev, newSheet]);
      setActiveSheetId(newSheet.id);
      if (!filename) {
        setFilename(`${name.replace(/\s+/g, '_')}_calibration.csv`);
      }
    }
  };

  // Rename sub-sheet tab
  const handleStartRenameSheet = (sheet: TankSheet) => {
    setEditingSheetName(sheet.id);
    setSheetNameInput(sheet.name);
  };

  const handleSaveRenameSheet = (sheetId: string) => {
    if (sheetNameInput.trim()) {
      setSheets((prev) =>
        prev.map((s) => (s.id === sheetId ? { ...s, name: sheetNameInput.trim() } : s))
      );
    }
    setEditingSheetName(null);
  };

  const handleExportJson = () => {
    const formatted = typeof combinedJsonOutput === 'string'
      ? combinedJsonOutput
      : stringifyTankJson(combinedJsonOutput);
    const blob = new Blob([formatted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename
      ? filename.replace(/\.[^/.]+$/, '') + '_multi_tank_calibration.json'
      : 'multi_tank_calibration.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <Header
        onReset={handleReset}
        onLoadSample={loadPresetDataset}
        hasData={sheets.length > 0}
        onExportJson={handleExportJson}
        sheetCount={sheets.length}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* File Upload & Active Dataset Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div className="lg:col-span-2 space-y-4">
            <FileUpload
              onSheetsLoaded={handleSheetsLoaded}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />

            {/* Tank-Wise CSV Uploaders */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Tank-Wise CSV Uploads (UTF-8)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sheets.map((sheet) => (
                  <TankCsvUploader
                    key={`uploader-${sheet.id}`}
                    sheet={sheet}
                    onLoad={(name, rawData, headers, mapping) =>
                      handleTankCsvLoad(name, rawData, headers, mapping, sheet.id)
                    }
                  />
                ))}
                <TankCsvUploader
                  isNew
                  onLoad={(name, rawData, headers, mapping) =>
                    handleTankCsvLoad(name, rawData, headers, mapping)
                  }
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4" />
                  Active Workbook
                </span>
                {filename && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 truncate max-w-[140px]">
                    {filename}
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 block font-sans">Sub-Sheets (Tanks)</span>
                  <span className="text-base font-bold text-slate-200">{sheets.length} Tanks</span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 block font-sans">Active Sheet Rows</span>
                  <span className="text-base font-bold text-cyan-400">{activeSheet?.rawData.length || 0}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Quick Multi-Sheet Presets:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {SAMPLE_MULTI_SHEET_DATASETS.map((preset, idx) => (
                  <button
                    key={preset.name}
                    onClick={() => loadPresetDataset(idx)}
                    className="px-2 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] text-slate-300 hover:text-cyan-300 transition text-center truncate"
                    title={preset.description}
                  >
                    {preset.name.split('(')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Sheets Tab Selector Bar */}
        {sheets.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-thin">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pr-2 border-r border-slate-800">
                <Layers className="w-4 h-4 text-cyan-400" /> Sub-Sheets:
              </span>

              {sheets.map((sheet) => {
                const isActive = sheet.id === activeSheetId;
                const isEditing = editingSheetName === sheet.id;

                return (
                  <div
                    key={sheet.id}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-cyan-950 border-cyan-500 text-cyan-200 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                    onClick={() => setActiveSheetId(sheet.id)}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={sheetNameInput}
                        onChange={(e) => setSheetNameInput(e.target.value)}
                        onBlur={() => handleSaveRenameSheet(sheet.id)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveRenameSheet(sheet.id)}
                        autoFocus
                        className="bg-slate-900 border border-cyan-500 text-cyan-200 text-xs px-1 rounded outline-none w-20"
                      />
                    ) : (
                      <>
                        <span>{sheet.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({sheet.rawData.length} rows)</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartRenameSheet(sheet);
                          }}
                          className="p-0.5 text-slate-500 hover:text-slate-300 rounded"
                          title="Rename sheet"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        {sheets.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSheet(sheet.id);
                            }}
                            className="p-0.5 text-slate-500 hover:text-red-400 rounded"
                            title="Delete sheet"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              <button
                onClick={handleAddSubSheet}
                className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-700 hover:border-cyan-500 rounded-lg text-xs font-medium text-slate-400 hover:text-cyan-300 transition flex items-center gap-1"
                title="Add new sub-sheet (e.g. Tank 3)"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Tank Sheet
              </button>
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span className="text-emerald-400 font-semibold">• C1 Priority:</span>
              <span className="font-mono text-slate-300">Using Final C1 (Over JSON CONT 1)</span>
            </div>
          </div>
        )}

        {/* Column Mapper & Settings */}
        {activeSheet && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ColumnMapper
              availableHeaders={activeSheet.headers}
              mapping={activeSheet.mapping}
              onMappingChange={handleActiveMappingChange}
              activeSheetName={activeSheet.name}
            />
            <SettingsPanel
              settings={settings}
              onSettingsChange={setSettings}
            />
          </div>
        )}

        {/* View Tabs Bar */}
        {activeSheet && (
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('levels')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'levels'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Levels & Combined JSON Output
              </button>

              <button
                onClick={() => setActiveTab('raw')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'raw'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                Raw Data Editor ({activeSheet.name})
              </button>

              <button
                onClick={() => setActiveTab('visualizer')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'visualizer'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Tank Diagram ({activeSheet.name})
              </button>

              <button
                onClick={() => setActiveTab('json')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'json'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <FileJson className="w-3.5 h-3.5" />
                Full Multi-Tank JSON Only
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Step boundary rule: <code className="text-cyan-300 font-mono">lower = prev_upper + {settings.stepOffset}</code></span>
            </div>
          </div>
        )}

        {/* Tab Content Display */}
        {activeSheet && (
          <div>
            {activeTab === 'levels' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <GroupedLevelsTable levels={activeLevels} stepOffset={settings.stepOffset} />
                <JsonViewer
                  jsonOutput={combinedJsonOutput}
                  filename={filename}
                  jsonFormat={jsonFormat}
                  setJsonFormat={setJsonFormat}
                  hasMultipleSheets={sheets.length > 1}
                  sheetCount={sheets.length}
                />
              </div>
            )}

            {activeTab === 'raw' && (
              <div className="space-y-4">
                <RawDataTable
                  rows={activeParsedRows}
                  mapping={activeSheet.mapping}
                  onUpdateRow={handleUpdateRow}
                  onAddRow={handleAddRow}
                  onDeleteRow={handleDeleteRow}
                />
              </div>
            )}

            {activeTab === 'visualizer' && (
              <div className="space-y-4">
                <TankVisualizer levels={activeLevels} />
              </div>
            )}

            {activeTab === 'json' && (
              <div className="max-w-4xl mx-auto">
                <JsonViewer
                  jsonOutput={combinedJsonOutput}
                  filename={filename}
                  jsonFormat={jsonFormat}
                  setJsonFormat={setJsonFormat}
                  hasMultipleSheets={sheets.length > 1}
                  sheetCount={sheets.length}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
