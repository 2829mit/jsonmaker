export interface RawTankRow {
  id: string;
  originalIndex: number;
  litres: number | null;
  sensorReading: number | null;
  c1: number | null;
  c2: number | null;
  raw: Record<string, any>;
}

export interface ColumnMapping {
  litresCol: string;
  sensorCol: string;
  c1Col: string;
  c2Col: string;
}

export interface TankSheet {
  id: string;
  name: string; // e.g. "Tank 1", "Tank 2"
  headers: string[];
  rawData: Record<string, any>[];
  mapping: ColumnMapping;
}

export interface CalibrationLevel {
  id?: string;
  lower: number;
  upper: number;
  calibration_const1: number;
  calibration_const2: number;
  startLitres?: number;
  endLitres?: number;
  rowCount?: number;
}

export interface TankJsonOutput {
  levels: Array<{
    lower: number;
    upper: number;
    calibration_const1: number;
    calibration_const2: number;
  }>;
  default_const1: number;
  default_const2: number;
}

export interface CombinedMultiTankJsonOutput {
  [key: string]: any;
}

export interface ProcessingSettings {
  stepOffset: number; // Offset added to previous upper value to get next lower (e.g. 0.01)
  decimalPlaces: number; // Rounding precision for readings
  defaultConst1: number; // Global default_const1
  defaultConst2: number; // Global default_const2
  autoDetectColumns: boolean;
  sortByLitres: boolean;
}

export interface PresetMultiSheetDataset {
  name: string;
  description: string;
  filename: string;
  defaultConst1: number;
  defaultConst2: number;
  sheets: Array<{
    name: string; // e.g. "Tank 1", "Tank 2"
    headers: string[];
    data: Array<Record<string, any>>;
  }>;
}

export type JsonOutputFormat = 'final' | 'keys' | 'array' | 'activeOnly';
