import type { ExecutionStep, TraceTable, TraceTableRow } from './types';

export function buildTraceTable(
  steps: ExecutionStep[],
  watchColumns?: string[]
): TraceTable {
  if (steps.length === 0) {
    return { columns: watchColumns ? [...watchColumns] : ['OUTPUT'], rows: [], fullRows: [] };
  }

  // Determine columns: either explicit watch list or auto-detected scalar/array vars + OUTPUT
  let columns: string[] = [];
  if (watchColumns && watchColumns.length > 0) {
    columns = [...watchColumns];
  } else {
    const varSet = new Set<string>();
    let hasOutput = false;
    for (const s of steps) {
      if (s.newOutput !== null) hasOutput = true;
      for (const v of s.variables) {
        if (!v.isArray && !v.isObject && v.scope === 'global') {
          varSet.add(v.name);
        }
      }
    }
    // Fallback: include local vars if no globals found
    if (varSet.size === 0) {
      for (const s of steps) {
        for (const v of s.variables) {
          if (!v.isArray && !v.isObject) varSet.add(v.name);
        }
      }
    }
    columns = Array.from(varSet).slice(0, 10);
    if (hasOutput) columns.push('OUTPUT');
  }

  const prevValues: Record<string, string> = {};
  const seenExplicit = new Set<string>();
  const sparseRows: TraceTableRow[] = [];
  const fullRows: TraceTableRow[] = [];

  for (const step of steps) {
    // Skip pure DECLARE / TYPE boilerplate rows in sparse Paper 2 exam trace tables
    const isDeclStep =
      step.statementLabel.startsWith('DECLARE ') ||
      step.statementLabel.startsWith('TYPE ');
    if (isDeclStep) {
      // Seed default values quietly so untouched variables don't clutter the first row
      for (const col of columns) {
        if (col === 'OUTPUT') continue;
        const arrMatch = col.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
        if (arrMatch) {
          const arrVar = step.variables.find((v) => v.name.toLowerCase() === arrMatch[1].toLowerCase() && v.isArray);
          const key = arrMatch[2].replace(/\s+/g, '');
          if (arrVar?.arrayData?.values[key] !== undefined && !(col in prevValues)) {
            prevValues[col] = arrVar.arrayData.values[key];
          }
        } else {
          const v = step.variables.find((item) => item.name.toLowerCase() === col.toLowerCase());
          if (v && !(col in prevValues)) {
            prevValues[col] = v.value;
          }
        }
      }
      continue;
    }

    const sparseCells: Record<string, string> = {};
    const fullCells: Record<string, string> = {};
    const changedCols: string[] = [];

    for (const col of columns) {
      if (col === 'OUTPUT') {
        const out = step.newOutput ?? '';
        if (out !== '') {
          sparseCells[col] = out;
          fullCells[col] = out;
          changedCols.push(col);
        } else {
          sparseCells[col] = '';
          fullCells[col] = '';
        }
        continue;
      }

      // Check for array element column notation like Arr[1] or Grid[2,3]
      const arrMatch = col.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
      let currentVal = '';
      if (arrMatch) {
        const arrName = arrMatch[1].toLowerCase();
        const key = arrMatch[2].replace(/\s+/g, '');
        const arrVar = step.variables.find((v) => v.name.toLowerCase() === arrName && v.isArray);
        if (arrVar?.arrayData) {
          currentVal = arrVar.arrayData.values[key] ?? '';
        }
      } else if (col.includes('.')) {
        // Record/object field notation: Pupil.Score
        const [objName, fieldName] = col.split('.');
        const owner = step.variables.find((v) => v.name.toLowerCase() === objName.toLowerCase());
        if (owner?.recordFields) {
          const matchedKey = Object.keys(owner.recordFields).find(
            (k) => k.toLowerCase() === fieldName.toLowerCase()
          );
          if (matchedKey) currentVal = owner.recordFields[matchedKey].replace(/^"|"$/g, '');
        }
      } else {
        const v = step.variables.find((item) => item.name.toLowerCase() === col.toLowerCase());
        if (v) currentVal = v.value;
      }

      const normCol = col.toLowerCase().replace(/\s+/g, '');
      const wasExplicitlyChanged = step.changedVars.some(
        (cv) => cv.toLowerCase().replace(/\s+/g, '') === normCol
      );

      fullCells[col] = currentVal;
      const valueChanged = prevValues[col] !== currentVal;
      const firstExplicitAssign = wasExplicitlyChanged && !seenExplicit.has(col);
      if ((currentVal !== '' && valueChanged) || (wasExplicitlyChanged && (valueChanged || firstExplicitAssign))) {
        sparseCells[col] = currentVal === '' ? '""' : currentVal;
        changedCols.push(col);
        prevValues[col] = currentVal;
        seenExplicit.add(col);
      } else {
        sparseCells[col] = '';
      }
    }

    if (changedCols.length > 0) {
      sparseRows.push({
        stepIndex: step.stepIndex,
        line: step.line,
        cells: sparseCells,
        changedCols,
      });
      fullRows.push({
        stepIndex: step.stepIndex,
        line: step.line,
        cells: fullCells,
        changedCols,
      });
    }
  }

  return { columns, rows: sparseRows, fullRows };
}
