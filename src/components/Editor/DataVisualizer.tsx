import React from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import type { CallFrameSnapshot, VarSnapshot } from '../../engine/types';

interface DataVisualizerProps {
  variables: VarSnapshot[];
  callStack: CallFrameSnapshot[];
}

export const DataVisualizer: React.FC<DataVisualizerProps> = ({ variables, callStack }) => {
  const scalars = variables.filter((v) => !v.isArray && !v.isRecord && !v.isObject);
  const arrays = variables.filter((v) => v.isArray && v.arrayData);
  const composites = variables.filter((v) => (v.isRecord || v.isObject) && v.recordFields);

  if (variables.length === 0) {
    return (
      <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Run or step through code to inspect variables, arrays, pointers, objects, and the call stack.
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3">
      {/* Call Stack */}
      {callStack.length > 1 && (
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <Layers className="w-3.5 h-3.5" /> Call Stack ({callStack.length} frames)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {callStack.map((frame, i) => (
              <span
                key={`${frame.name}-${i}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono-code border"
                style={{
                  backgroundColor: i === callStack.length - 1 ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                  borderColor: i === callStack.length - 1 ? 'var(--accent)' : 'var(--border-subtle)',
                  color: i === callStack.length - 1 ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {frame.name}
                {i < callStack.length - 1 && <ArrowRight className="w-3 h-3 opacity-60" />}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Scalar & Pointer Variables */}
      {scalars.length > 0 && (
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Variables
          </div>
          <div className="overflow-x-auto rounded-lg border" style={{ borderColor: 'var(--border-subtle)' }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                  <th className="text-left px-2.5 py-1.5 font-semibold">Identifier</th>
                  <th className="text-left px-2.5 py-1.5 font-semibold">Type</th>
                  <th className="text-left px-2.5 py-1.5 font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                {scalars.map((v) => (
                  <tr
                    key={`${v.scope}-${v.name}`}
                    className={`border-t ${v.changed ? 'animate-flash' : ''}`}
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="px-2.5 py-1.5 font-mono-code font-semibold">
                      {v.name}
                      {v.scope !== 'global' && (
                        <span className="ml-1 text-[10px] font-sans font-normal" style={{ color: 'var(--text-muted)' }}>
                          ({v.scope})
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 font-mono-code text-[11px]" style={{ color: 'var(--syn-type)' }}>
                      {v.type}
                    </td>
                    <td
                      className="px-2.5 py-1.5 font-mono-code font-semibold"
                      style={{ color: v.isPointer ? 'var(--violet)' : v.changed ? 'var(--amber)' : 'var(--text-primary)' }}
                    >
                      {v.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 1D & 2D Array Visualizer */}
      {arrays.map((arr) => {
        const dims = arr.arrayData!.dims;
        const vals = arr.arrayData!.values;
        if (dims.length === 1) {
          const d = dims[0];
          const entries: { idx: number; val: string; num: number | null }[] = [];
          let maxAbs = 1;
          for (let i = d.lower; i <= Math.min(d.upper, d.lower + 24); i++) {
            const raw = vals[String(i)] ?? '';
            const n = /^-?\d+(\.\d+)?$/.test(raw) ? parseFloat(raw) : null;
            if (n !== null && Math.abs(n) > maxAbs) maxAbs = Math.abs(n);
            entries.push({ idx: i, val: raw, num: n });
          }
          const isNumeric = entries.every((e) => e.num !== null) && entries.some((e) => (e.num ?? 0) !== 0);

          return (
            <div key={`${arr.scope}-${arr.name}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider font-mono-code" style={{ color: 'var(--accent-text)' }}>
                  {arr.name} <span style={{ color: 'var(--text-muted)' }}>({arr.type})</span>
                </span>
              </div>
              {isNumeric && (
                <div
                  className="flex items-end gap-1.5 h-24 p-2.5 rounded-lg border mb-2"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  {entries.map((e) => {
                    const pct = Math.max(8, Math.round((Math.abs(e.num ?? 0) / maxAbs) * 100));
                    return (
                      <div key={e.idx} className="flex-1 flex flex-col items-center justify-end h-full min-w-[20px]">
                        <span className="text-[10px] font-mono-code font-bold mb-0.5">{e.val}</span>
                        <div
                          className="w-full rounded-t-md transition-all duration-300"
                          style={{ height: `${pct}%`, backgroundColor: 'var(--accent)' }}
                        />
                        <span className="text-[9.5px] font-mono-code mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          [{e.idx}]
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex flex-wrap gap-1">
                {entries.map((e) => (
                  <div
                    key={e.idx}
                    className="px-2 py-1 rounded-md border text-center min-w-[44px]"
                    style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="text-[9.5px] font-mono-code" style={{ color: 'var(--text-muted)' }}>
                      [{e.idx}]
                    </div>
                    <div className="text-xs font-mono-code font-semibold truncate max-w-[90px]">{e.val || '""'}</div>
                  </div>
                ))}
                {d.upper - d.lower + 1 > 25 && (
                  <div
                    className="px-2 py-1 rounded-md border text-center flex items-center text-[10.5px] font-mono-code"
                    style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    +{d.upper - d.lower + 1 - 25} more
                  </div>
                )}
              </div>
            </div>
          );
        }

        // 3D+ Array flat preview
        if (dims.length > 2) {
          const entries = Object.entries(vals);
          const shown = entries.slice(0, 30);
          return (
            <div key={`${arr.scope}-${arr.name}`}>
              <div className="text-[11px] font-bold uppercase tracking-wider font-mono-code mb-1.5" style={{ color: 'var(--accent-text)' }}>
                {arr.name} <span style={{ color: 'var(--text-muted)' }}>({arr.type})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {shown.map(([k, v]) => (
                  <div
                    key={k}
                    className="px-2 py-1 rounded-md border text-center min-w-[52px]"
                    style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="text-[9.5px] font-mono-code" style={{ color: 'var(--text-muted)' }}>
                      [{k}]
                    </div>
                    <div className="text-xs font-mono-code font-semibold truncate max-w-[90px]">{v || '""'}</div>
                  </div>
                ))}
                {entries.length > 30 && (
                  <div
                    className="px-2 py-1 rounded-md border flex items-center text-[10.5px] font-mono-code"
                    style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    +{entries.length - 30} more
                  </div>
                )}
              </div>
            </div>
          );
        }

        // 2D Array Grid
        const rDim = dims[0];
        const cDim = dims[1];
        const rowIdxs: number[] = [];
        const colIdxs: number[] = [];
        for (let r = rDim.lower; r <= Math.min(rDim.upper, rDim.lower + 8); r++) rowIdxs.push(r);
        for (let c = cDim.lower; c <= Math.min(cDim.upper, cDim.lower + 8); c++) colIdxs.push(c);
        const truncRows = rDim.upper - rDim.lower + 1 > 9;
        const truncCols = cDim.upper - cDim.lower + 1 > 9;

        return (
          <div key={`${arr.scope}-${arr.name}`}>
            <div className="text-[11px] font-bold uppercase tracking-wider font-mono-code mb-1.5" style={{ color: 'var(--accent-text)' }}>
              {arr.name} <span style={{ color: 'var(--text-muted)' }}>({arr.type})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="text-xs border-collapse font-mono-code">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>r\c</th>
                    {colIdxs.map((c) => (
                      <th key={c} className="px-2.5 py-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {c}
                      </th>
                    ))}
                    {truncCols && (
                      <th className="px-2 py-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        …
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rowIdxs.map((r) => (
                    <tr key={r}>
                      <th className="px-2 py-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {r}
                      </th>
                      {colIdxs.map((c) => (
                        <td
                          key={c}
                          className="border px-2.5 py-1.5 text-center"
                          style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border)' }}
                        >
                          {vals[`${r},${c}`] || '·'}
                        </td>
                      ))}
                      {truncCols && (
                        <td className="px-2 py-1 text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          …
                        </td>
                      )}
                    </tr>
                  ))}
                  {truncRows && (
                    <tr>
                      <th className="px-2 py-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>…</th>
                      <td
                        colSpan={colIdxs.length + (truncCols ? 1 : 0)}
                        className="px-2 py-1 text-[10px] text-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Showing first {rowIdxs.length}×{colIdxs.length} of {rDim.upper - rDim.lower + 1}×{cDim.upper - cDim.lower + 1}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* Records & Objects */}
      {composites.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {composites.map((c) => (
            <div
              key={`${c.scope}-${c.name}`}
              className="p-2.5 rounded-lg border"
              style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono-code font-bold text-xs">{c.name}</span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet)' }}>
                  {c.isObject ? `CLASS ${c.objectClass}` : c.type}
                </span>
              </div>
              <div className="space-y-0.5">
                {Object.entries(c.recordFields!).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 text-[11px] font-mono-code">
                    <span style={{ color: 'var(--text-muted)' }}>.{k}</span>
                    <span className="font-semibold truncate">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
