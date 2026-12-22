import React, { useState } from 'react';
import type { TraceTable } from '../../engine/types';

interface TraceTableViewProps {
  table: TraceTable;
  activeStepIndex?: number;
}

export const TraceTableView: React.FC<TraceTableViewProps> = ({ table, activeStepIndex }) => {
  const [sparse, setSparse] = useState(true);
  const rows = sparse ? table.rows : table.fullRows;

  if (table.columns.length === 0 || rows.length === 0) {
    return (
      <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Run your code to generate a live Cambridge Paper 2 Trace Table automatically.
      </div>
    );
  }

  return (
    <div className="p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Paper 2 Trace Table ({rows.length} rows)
        </span>
        <button
          onClick={() => setSparse(!sparse)}
          className="text-[11px] px-2 py-0.5 rounded-md border cursor-pointer font-medium"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            borderColor: 'var(--border)',
            color: 'var(--text-secondary)',
          }}
        >
          {sparse ? 'Exam Sparse View' : 'Full State View'}
        </button>
      </div>

      <div className="overflow-auto max-h-64 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
        <table className="w-full text-xs font-mono-code border-collapse">
          <thead className="sticky top-0" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
            <tr>
              <th className="px-2 py-1.5 text-left border-b border-r text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                Line
              </th>
              {table.columns.map((col) => (
                <th
                  key={col}
                  className="px-2.5 py-1.5 text-left border-b border-r font-bold whitespace-nowrap"
                  style={{
                    borderColor: 'var(--border)',
                    color: col === 'OUTPUT' ? 'var(--emerald)' : 'var(--text-primary)',
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, rIdx) => {
              const isCurrent = activeStepIndex !== undefined && r.stepIndex === activeStepIndex;
              return (
                <tr
                  key={`${r.stepIndex}-${rIdx}`}
                  style={{ backgroundColor: isCurrent ? 'var(--syn-active-line)' : 'transparent' }}
                >
                  <td
                    className="px-2 py-1 border-b border-r text-[10.5px]"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    {r.line}
                  </td>
                  {table.columns.map((col) => {
                    const changed = r.changedCols.includes(col);
                    return (
                      <td
                        key={col}
                        className="px-2.5 py-1 border-b border-r whitespace-nowrap"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: changed
                            ? col === 'OUTPUT'
                              ? 'var(--emerald)'
                              : 'var(--accent-text)'
                            : 'var(--text-muted)',
                          fontWeight: changed ? 700 : 400,
                        }}
                      >
                        {r.cells[col] || ''}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
