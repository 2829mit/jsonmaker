import {
  RawTankRow,
  ColumnMapping,
  CalibrationLevel,
  TankJsonOutput,
  ProcessingSettings,
  TankSheet,
} from '../types/tank';

export const DEFAULT_SETTINGS: ProcessingSettings = {
  stepOffset: 0.01,
  decimalPlaces: 2,
  defaultConst1: 12.5,
  defaultConst2: -1221,
  autoDetectColumns: true,
  sortByLitres: true,
};

/**
 * Auto-detect column header names from array of column headers.
 * CRITICAL: Prioritizes "Final C1" over "JSON CONT 1" or "JSON C1".
 */
export function detectColumns(headers: string[]): ColumnMapping {
  const normalized = headers.map((h) => ({
    original: h,
    clean: String(h).toLowerCase().replace(/\s+/g, ' ').trim(),
  }));

  let litresCol = '';
  let sensorCol = '';
  let c1Col = '';
  let c2Col = '';

  // 1. Detect Litres
  for (const item of normalized) {
    const c = item.clean;
    if (c.includes('litre') || c.includes('liter') || c === 'l' || c.includes('volume') || c.includes('lit')) {
      litresCol = item.original;
      break;
    }
  }

  // 2. Detect Sensor Reading (Tank 1 / Tank 2 / Sensor)
  for (const item of normalized) {
    const c = item.clean;
    if (
      c.includes('tank 1') ||
      c.includes('tank 2') ||
      c.includes('tank1') ||
      c.includes('tank2') ||
      c.includes('tank') ||
      c.includes('sensor') ||
      c.includes('reading') ||
      c.includes('value') ||
      c.includes('level')
    ) {
      sensorCol = item.original;
      break;
    }
  }

  // 3. Detect C1 Column - CRITICAL REQUIREMENT: Prioritize "Final C1" over "JSON CONT 1"
  for (const item of normalized) {
    const c = item.clean;
    if (c.includes('final') && c.includes('c1')) {
      c1Col = item.original;
      break;
    }
  }

  // If "Final C1" not found, check other C1 variations
  if (!c1Col) {
    for (const item of normalized) {
      const c = item.clean;
      if (
        c.includes('json cont 1') ||
        c.includes('json c1') ||
        c.includes('cont 1') ||
        c.includes('cont1') ||
        c.includes('c1') ||
        c.includes('const 1') ||
        c.includes('const1') ||
        c.includes('constant 1') ||
        c.includes('calibration_const1')
      ) {
        c1Col = item.original;
        break;
      }
    }
  }

  // 4. Detect C2 Column
  for (const item of normalized) {
    const c = item.clean;
    if (
      c.includes('json const 2') ||
      c.includes('json c2') ||
      c.includes('const 2') ||
      c.includes('const2') ||
      c.includes('c2') ||
      c.includes('constant 2') ||
      c.includes('calibration_const2')
    ) {
      c2Col = item.original;
      break;
    }
  }

  // Fallbacks if not auto-detected
  if (!litresCol && headers.length > 0) litresCol = headers[0];
  if (!sensorCol && headers.length > 1) sensorCol = headers[1];
  if (!c1Col && headers.length > 2) c1Col = headers[2];
  if (!c2Col && headers.length > 3) c2Col = headers[3];

  return { litresCol, sensorCol, c1Col, c2Col };
}

/**
 * Safely parse numeric values from string / number cells
 */
function parseNumeric(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const str = String(val).replace(/,/g, '').trim();
  if (str === '') return null;
  const num = Number(str);
  return isNaN(num) ? null : num;
}

/**
 * Round a number to target decimal places
 */
export function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

/**
 * Convert raw array objects into structured RawTankRow list
 */
export function parseRawRows(rawData: Record<string, any>[], mapping: ColumnMapping): RawTankRow[] {
  return rawData.map((row, index) => {
    const litres = parseNumeric(row[mapping.litresCol]);
    const sensorReading = parseNumeric(row[mapping.sensorCol]);
    const c1 = parseNumeric(row[mapping.c1Col]);
    const c2 = parseNumeric(row[mapping.c2Col]);

    return {
      id: `row-${index}`,
      originalIndex: index,
      litres,
      sensorReading,
      c1,
      c2,
      raw: row,
    };
  });
}

export interface IntervalItem {
  startReading: number;
  endReading: number;
  startLitres: number;
  endLitres: number;
  c1: number;
  c2: number;
  originalRowIndex: number;
}

/**
 * Helper to extract default C1 and C2 constants from row headers or row 0 metadata text.
 * E.g., "JSON CONT 1=12.4" or "JSON CONT 1=12"
 */
export function extractDefaultConstants(
  rows: RawTankRow[],
  settings: ProcessingSettings
): { defaultConst1: number; defaultConst2: number } {
  let detectedC1: number | null = null;
  let detectedC2: number | null = null;

  for (const row of rows.slice(0, 10)) {
    if (row.raw) {
      for (const key of Object.keys(row.raw)) {
        const val = row.raw[key];
        const lowerKey = key.toLowerCase();

        // 1. Check if the header key itself contains '=value' (e.g. "JSON CONT 1=0.80", "JSON CONST 2=26", "JSON CONST 2=40")
        if (key.includes('=')) {
          if (
            detectedC1 === null &&
            (lowerKey.includes('cont 1') || lowerKey.includes('const 1') || lowerKey.includes('c1'))
          ) {
            const m = key.match(/=\s*(\d+(?:\.\d+)?)/);
            if (m) {
              const parsed = parseFloat(m[1]);
              if (!isNaN(parsed)) detectedC1 = parsed;
            }
          }

          if (
            detectedC2 === null &&
            (lowerKey.includes('const 2') || lowerKey.includes('c2'))
          ) {
            const m = key.match(/=\s*(-?\d+)/);
            if (m) {
              const parsed = parseInt(m[1], 10);
              if (!isNaN(parsed) && parsed !== 2) {
                detectedC2 = parsed;
              }
            }
          }
        }

        if (val !== null && val !== undefined) {
          const strVal = String(val).trim();
          if (!strVal) continue;

          const lowerStr = strVal.toLowerCase();

          // 2. Check if the cell content has '=value' (e.g. "JSON CONT 1=0.80", "=0.80", "JSON CONST 2=26", "=26")
          if (strVal.includes('=')) {
            if (
              detectedC1 === null &&
              (lowerKey.includes('cont 1') ||
                lowerKey.includes('const 1') ||
                lowerKey.includes('c1') ||
                lowerStr.includes('cont 1') ||
                lowerStr.includes('const 1') ||
                lowerStr.includes('c1'))
            ) {
              const match1 = strVal.match(/=\s*(\d+(?:\.\d+)?)/);
              if (match1) {
                const parsed = parseFloat(match1[1]);
                if (!isNaN(parsed)) detectedC1 = parsed;
              }
            }

            if (
              detectedC2 === null &&
              (lowerKey.includes('const 2') ||
                lowerKey.includes('c2') ||
                lowerStr.includes('const 2') ||
                lowerStr.includes('c2'))
            ) {
              const match2 = strVal.match(/=\s*(-?\d+)/);
              if (match2) {
                const parsed = parseInt(match2[1], 10);
                if (!isNaN(parsed) && parsed !== 2) {
                  detectedC2 = parsed;
                }
              }
            }
          } else {
            // 3. Standalone numeric cell value under a recognized constant column
            if (
              detectedC1 === null &&
              (lowerKey.includes('cont 1') ||
                lowerKey.includes('const 1') ||
                lowerKey.includes('c1') ||
                lowerKey.includes('default c1'))
            ) {
              // Ignore if strVal is just the label text "JSON CONT 1"
              if (!/^(json\s*)?c(ont|onst)\s*1$/i.test(strVal) && /^-?\d+(?:\.\d+)?$/.test(strVal)) {
                const parsed = parseFloat(strVal);
                if (!isNaN(parsed) && parsed !== 1) {
                  detectedC1 = parsed;
                }
              }
            }

            if (
              detectedC2 === null &&
              (lowerKey.includes('const 2') ||
                lowerKey.includes('c2') ||
                lowerKey.includes('default c2'))
            ) {
              // Ignore if strVal is just the label text "JSON CONST 2" or "CONST 2"
              if (!/^(json\s*)?const\s*2$/i.test(strVal) && /^-?\d+$/.test(strVal)) {
                const parsed = parseInt(strVal, 10);
                if (!isNaN(parsed) && parsed !== 2) {
                  detectedC2 = parsed;
                }
              }
            }
          }
        }
      }
    }
  }

  return {
    defaultConst1: detectedC1 !== null ? roundTo(detectedC1, 2) : settings.defaultConst1,
    defaultConst2: detectedC2 !== null ? Math.round(detectedC2) : settings.defaultConst2,
  };
}

/**
 * Core Algorithm:
 * Converts raw tank rows into calibration levels grouping continuous identical C1/C2 values,
 * applying the stepOffset to transition lower bound from previous upper bound.
 */
export function generateCalibrationLevels(
  rows: RawTankRow[],
  settings: ProcessingSettings
): { levels: CalibrationLevel[]; jsonOutput: TankJsonOutput } {
  let validRows = rows.filter(
    (r) => r.sensorReading !== null && r.litres !== null
  ) as Array<RawTankRow & { sensorReading: number; litres: number }>;

  if (settings.sortByLitres) {
    validRows = validRows.sort((a, b) => a.litres - b.litres);
  }

  const { defaultConst1: extractedDefaultC1, defaultConst2: extractedDefaultC2 } =
    extractDefaultConstants(rows, settings);

  if (validRows.length === 0) {
    return {
      levels: [],
      jsonOutput: {
        levels: [],
        default_const1: extractedDefaultC1,
        default_const2: extractedDefaultC2,
      },
    };
  }

  // User requirement: If the last row has c2 === 2 (e.g. from an end-of-sheet marker / Tank 2 indicator),
  // it should not be 2; it should take the second last c2 value.
  if (
    validRows.length >= 2 &&
    validRows[validRows.length - 1].c2 === 2 &&
    validRows[validRows.length - 2].c2 !== 2 &&
    validRows[validRows.length - 2].c2 !== null
  ) {
    validRows[validRows.length - 1] = {
      ...validRows[validRows.length - 1],
      c2: validRows[validRows.length - 2].c2,
    };
  }

  const intervals: IntervalItem[] = [];

  if (validRows.length === 1) {
    const rawC1 = validRows[0].c1 ?? extractedDefaultC1;
    const rawC2 = validRows[0].c2 ?? extractedDefaultC2;
    intervals.push({
      startReading: validRows[0].sensorReading,
      endReading: validRows[0].sensorReading,
      startLitres: validRows[0].litres,
      endLitres: validRows[0].litres,
      c1: roundTo(rawC1, 2),
      c2: Math.round(rawC2),
      originalRowIndex: validRows[0].originalIndex,
    });
  } else {
    for (let i = 1; i < validRows.length; i++) {
      const prevRow = validRows[i - 1];
      const currRow = validRows[i];

      const rawC1 = currRow.c1 ?? prevRow.c1 ?? extractedDefaultC1;
      const rawC2 = currRow.c2 ?? prevRow.c2 ?? extractedDefaultC2;

      // Crucial: round C1 to 2 decimal places and C2 to integer BEFORE grouping
      intervals.push({
        startReading: prevRow.sensorReading,
        endReading: currRow.sensorReading,
        startLitres: prevRow.litres,
        endLitres: currRow.litres,
        c1: roundTo(rawC1, 2),
        c2: Math.round(rawC2),
        originalRowIndex: currRow.originalIndex,
      });
    }
  }

  const groupedIntervals: Array<{
    startReading: number;
    endReading: number;
    startLitres: number;
    endLitres: number;
    c1: number;
    c2: number;
    count: number;
  }> = [];

  for (const interval of intervals) {
    if (groupedIntervals.length === 0) {
      groupedIntervals.push({
        startReading: interval.startReading,
        endReading: interval.endReading,
        startLitres: interval.startLitres,
        endLitres: interval.endLitres,
        c1: interval.c1,
        c2: interval.c2,
        count: 1,
      });
    } else {
      const lastGroup = groupedIntervals[groupedIntervals.length - 1];
      // Compare rounded C1 and C2 values exactly
      if (
        Math.abs(lastGroup.c1 - interval.c1) < 0.001 &&
        Math.abs(lastGroup.c2 - interval.c2) < 0.5
      ) {
        lastGroup.endReading = interval.endReading;
        lastGroup.endLitres = interval.endLitres;
        lastGroup.count += 1;
      } else {
        groupedIntervals.push({
          startReading: interval.startReading,
          endReading: interval.endReading,
          startLitres: interval.startLitres,
          endLitres: interval.endLitres,
          c1: interval.c1,
          c2: interval.c2,
          count: 1,
        });
      }
    }
  }

  const levels: CalibrationLevel[] = [];
  let previousUpper: number | null = null;

  for (let idx = 0; idx < groupedIntervals.length; idx++) {
    const group = groupedIntervals[idx];

    let lowerVal: number;
    if (previousUpper === null) {
      lowerVal = roundTo(group.startReading, settings.decimalPlaces);
    } else {
      lowerVal = roundTo(previousUpper + settings.stepOffset, settings.decimalPlaces);
    }

    const upperVal = roundTo(group.endReading, settings.decimalPlaces);
    previousUpper = upperVal;

    levels.push({
      id: `level-${idx + 1}`,
      lower: lowerVal,
      upper: upperVal,
      calibration_const1: group.c1,
      calibration_const2: group.c2,
      startLitres: group.startLitres,
      endLitres: group.endLitres,
      rowCount: group.count,
    });
  }

  // Determine final default constants:
  // User rule: "WHen one json ends , the last value of default constant 2 should not be 2.
  // it should take the second last default const 2."
  let finalDefaultC2 = extractedDefaultC2;

  const rowC2s = validRows
    .map((r) => r.c2)
    .filter((v): v is number => v !== null && v !== undefined && !isNaN(v));
  const levelC2s = levels.map((l) => l.calibration_const2);

  if (finalDefaultC2 === 2 || (rowC2s.length > 0 && rowC2s[rowC2s.length - 1] === 2)) {
    if (rowC2s.length >= 2) {
      finalDefaultC2 = Math.round(rowC2s[rowC2s.length - 2]);
    } else if (levelC2s.length >= 2) {
      finalDefaultC2 = levelC2s[levelC2s.length - 2];
    } else if (levelC2s.length === 1) {
      finalDefaultC2 = levelC2s[0];
    }
  }

  // If finalDefaultC2 is still matching initial default or is 2, pick the valid calibration constant 2 from levels
  if ((finalDefaultC2 === settings.defaultConst2 || finalDefaultC2 === 2) && levelC2s.length > 0) {
    if (levelC2s.length >= 2 && levelC2s[levelC2s.length - 1] === 2) {
      finalDefaultC2 = levelC2s[levelC2s.length - 2];
    } else {
      const nonTwo = levelC2s.slice().reverse().find((c) => c !== 2);
      finalDefaultC2 = nonTwo !== undefined ? nonTwo : levelC2s[levelC2s.length - 1];
    }
  }

  // Fallback: search any non-2 value in rowC2s
  if (finalDefaultC2 === 2) {
    const nonTwo = rowC2s.slice().reverse().find((c) => c !== 2);
    if (nonTwo !== undefined) {
      finalDefaultC2 = Math.round(nonTwo);
    }
  }

  // For default_const1: if not explicitly detected in row 0, detect predominant constant from levels
  let finalDefaultC1 = extractedDefaultC1;
  if (finalDefaultC1 === settings.defaultConst1 && levels.length > 0) {
    const spans = new Map<number, number>();
    levels.forEach((l) => {
      const span = Math.max(0.01, l.upper - l.lower);
      spans.set(l.calibration_const1, (spans.get(l.calibration_const1) || 0) + span);
    });
    let bestC1 = levels[0].calibration_const1;
    let maxSpan = -1;
    spans.forEach((span, c1Val) => {
      if (span > maxSpan) {
        maxSpan = span;
        bestC1 = c1Val;
      }
    });
    finalDefaultC1 = bestC1;
  }

  const jsonOutput: TankJsonOutput = {
    levels: levels.map((l) => ({
      lower: l.lower,
      upper: l.upper,
      calibration_const1: l.calibration_const1,
      calibration_const2: l.calibration_const2,
    })),
    default_const1: finalDefaultC1,
    default_const2: finalDefaultC2,
  };

  return { levels, jsonOutput };
}

/**
 * Custom JSON stringifier that preserves 2 decimal places for lower, upper,
 * calibration_const1, default_const1, and d fields (e.g., 98.00, 19.20, 13.80 instead of trimming trailing zeros).
 */
export function stringifyTankJson(data: any): string {
  const rawJson = JSON.stringify(data, null, 2);
  if (!rawJson) return '';

  return rawJson.replace(
    /"(lower|upper|calibration_const1|default_const1|d)":\s*(-?\d+(?:\.\d+)?)/g,
    (match, key, val) => {
      const num = parseFloat(val);
      if (isNaN(num)) return match;
      return `"${key}": ${num.toFixed(2)}`;
    }
  );
}

/**
 * Formats the final output string exactly as specified:
 * 
 * ******************TANK-1************************
 *  {
 *     "levels": [
 *       {
 *         "lower": 88.59,
 *         "upper": 88.59,
 *         "calibration_const1": 13.60,
 *         "calibration_const2": -1195
 *       },
 *       ...
 *     ],
 *     "default_const1": 13.80,
 *     "default_const2": -1195
 *   }
 * ***************TANK-2************************
 * {
 *     "levels": [
 *       {
 *         "lower": 92.70,
 *         "upper": 92.72,
 *         "calibration_const1": 12.94,
 *         "calibration_const2": -1190
 *       },
 *       ...
 *     ],
 *     "default_const1": 13.20,
 *     "default_const2": -1190
 *   }
 * ***************************
 * {
 *       "a": 0,
 *       "b": 0,
 *       "c": 0,
 *       "d": 13.80,
 *       "e": -1195
 * },
 * {
 *       "a": 0,
 *       "b": 0,
 *       "c": 0,
 *       "d": 13.20,
 *       "e": -1190
 * }
 */
export function formatFinalTankCalibrationOutput(
  sheets: TankSheet[],
  settings: ProcessingSettings,
  activeSheetId?: string
): string {
  if (sheets.length === 0) return '';

  const tankBlocks: string[] = [];
  const summaryBlocks: string[] = [];

  sheets.forEach((sheet, idx) => {
    const rawParsed = parseRawRows(sheet.rawData, sheet.mapping);
    const { jsonOutput } = generateCalibrationLevels(rawParsed, settings);

    // Delineation header: e.g. ******************TANK-1************************
    // or ***************TANK-2************************
    const rawName = (sheet.name || `Tank ${idx + 1}`).trim();
    const cleanName = rawName.toUpperCase().replace(/\s+/g, '-');
    const headerPrefix = idx === 1 ? '***************' : '******************';
    const banner = `${headerPrefix}${cleanName}************************`;

    const jsonStr = stringifyTankJson(jsonOutput);

    tankBlocks.push(`${banner}\n${jsonStr}`);

    const dVal = typeof jsonOutput.default_const1 === 'number'
      ? jsonOutput.default_const1.toFixed(2)
      : '0.00';
    const eVal = typeof jsonOutput.default_const2 === 'number'
      ? Math.round(jsonOutput.default_const2)
      : 0;

    const summaryObjStr = `{\n      "a": 0,\n      "b": 0,\n      "c": 0,\n      "d": ${dVal},\n      "e": ${eVal}\n}`;
    summaryBlocks.push(summaryObjStr);
  });

  const allTanksText = tankBlocks.join('\n');
  const separator = '***************************';
  const summariesText = summaryBlocks.join(',\n');

  return `${allTanksText}\n${separator}\n${summariesText}`;
}

/**
 * Generates a unified JSON object or string containing levels for all tank sheets.
 * Format can be 'final' (banner delineated + summary records), 'keys', 'array', or 'activeOnly'.
 */
export function generateCombinedMultiTankJson(
  sheets: TankSheet[],
  settings: ProcessingSettings,
  formatStyle: 'final' | 'keys' | 'array' | 'activeOnly' = 'final',
  activeSheetId?: string
): any {
  if (sheets.length === 0) return {};

  if (formatStyle === 'final') {
    return formatFinalTankCalibrationOutput(sheets, settings, activeSheetId);
  }

  if (formatStyle === 'activeOnly') {
    const targetSheet = sheets.find((s) => s.id === activeSheetId) || sheets[0];
    const parsed = parseRawRows(targetSheet.rawData, targetSheet.mapping);
    return generateCalibrationLevels(parsed, settings).jsonOutput;
  }

  if (formatStyle === 'array') {
    return {
      tanks: sheets.map((sheet) => {
        const parsed = parseRawRows(sheet.rawData, sheet.mapping);
        const { jsonOutput } = generateCalibrationLevels(parsed, settings);
        return {
          tank_name: sheet.name,
          tank_id: sheet.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
          ...jsonOutput,
        };
      }),
    };
  }

  // 'keys' format e.g. { "tank1": { levels: ... }, "tank2": { levels: ... } }
  const combined: Record<string, any> = {};

  sheets.forEach((sheet, idx) => {
    // Clean key name e.g. "Tank 1" -> "tank1"
    let key = sheet.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!key.startsWith('tank')) {
      key = `tank${key}`;
    }
    if (!key) key = `tank${idx + 1}`;

    const parsed = parseRawRows(sheet.rawData, sheet.mapping);
    const { jsonOutput } = generateCalibrationLevels(parsed, settings);

    combined[key] = jsonOutput;
  });

  return combined;
}
