import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  StepBack,
  StepForward,
  Terminal,
} from 'lucide-react';
import { buildTraceTable } from '../../engine/traceTable';
import type { ExecutionResult, LintReport } from '../../engine/types';
import { DataVisualizer } from './DataVisualizer';
import { TraceTableView } from './TraceTableView';

type InspectorTab = 'console' | 'memory' | 'trace' | 'files' | 'audit';

interface ExecutionPanelProps {
  execution: ExecutionResult | null;
  lint: LintReport;
  stepIdx: number;
  setStepIdx: React.Dispatch<React.SetStateAction<number>>;
  onRun: () => void;
  onReset?: () => void;
  inputText: string;
  setInputText: (val: string) => void;
  showInputBox?: boolean;
  defaultTab?: InspectorTab;
}

export const ExecutionPanel: React.FC<ExecutionPanelProps> = ({
  execution,
  lint,
  stepIdx,
  setStepIdx,
  onRun,
  onReset,
  inputText,
  setInputText,
  showInputBox = true,
  defaultTab = 'console',
}) => {
  const [tab, setTab] = useState<InspectorTab>(defaultTab);
  const [playing, setPlaying] = useState(false);

  const steps = execution?.steps ?? [];
  const currentStep = steps.length > 0 ? steps[Math.min(stepIdx, steps.length - 1)] : null;
  const traceTable = useMemo(() => buildTraceTable(steps), [steps]);

  useEffect(() => {
    if (!playing || steps.length === 0) return;
    if (stepIdx >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, steps.length - 1));
    }, 360);
    return () => window.clearTimeout(timer);
  }, [playing, stepIdx, steps.length, setStepIdx]);

  const isEmptyAudit = lint.statementCount === 0 && lint.issues.length === 0;
  const hasRuntimeError = Boolean(execution && !execution.ok && execution.errors.length > 0);
  const displayScore = hasRuntimeError && lint.errorCount === 0
    ? Math.max(0, lint.complianceScore - execution!.errors.length * 15)
    : lint.complianceScore;
  const complianceColor = isEmptyAudit
    ? 'var(--text-muted)'
    : displayScore >= 95 && !hasRuntimeError
      ? 'var(--emerald)'
      : displayScore >= 75 && !hasRuntimeError
        ? 'var(--amber)'
        : 'var(--rose)';

  const tabs: { id: InspectorTab; label: string; badge?: string }[] = [
    { id: 'console', label: 'Console' },
    { id: 'memory', label: 'Memory' },
    { id: 'trace', label: 'Trace' },
    { id: 'files', label: 'Files', badge: (currentStep?.files.length ?? execution?.finalFiles.length ?? 0) > 0 ? String(currentStep?.files.length ?? execution?.finalFiles.length) : undefined },
    {
      id: 'audit',
      label: 'Examiner',
      badge: isEmptyAudit ? '—' : `${displayScore}%`,
    },
  ];

  const shownFiles = currentStep?.files ?? execution?.finalFiles ?? [];
  const shownOutputs = currentStep ? currentStep.outputs : execution?.outputs ?? [];

  return (
    <div className="flex flex-col rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
      {/* Debugger Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b"
        style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setPlaying(false);
              onRun();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--emerald)', color: 'var(--on-emerald)' }}
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Run
          </button>

          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx((p) => Math.max(0, p - 1));
            }}
            disabled={steps.length === 0 || stepIdx <= 0}
            className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
            title="Step Back"
          >
            <StepBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              setPlaying(false);
              if (steps.length === 0) onRun();
              else setStepIdx((p) => Math.min(steps.length - 1, p + 1));
            }}
            disabled={steps.length > 0 && stepIdx >= steps.length - 1}
            className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
            title="Step Forward"
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (steps.length === 0) {
                onRun();
                return;
              }
              if (stepIdx >= steps.length - 1) setStepIdx(0);
              setPlaying(!playing);
            }}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{
              borderColor: playing ? 'var(--accent)' : 'var(--border)',
              backgroundColor: playing ? 'var(--accent-soft)' : 'var(--bg-surface)',
              color: playing ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
            title={playing ? 'Pause auto-step' : 'Auto-step replay'}
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {onReset && (
            <button
              onClick={() => {
                setPlaying(false);
                onReset();
              }}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              title="Reset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono-code">
          {steps.length > 0 && (
            <span style={{ color: 'var(--text-muted)' }}>
              Step {stepIdx + 1}/{steps.length}
              {currentStep ? ` • L${currentStep.line}` : ''}
            </span>
          )}
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-sans font-bold"
            style={{ backgroundColor: 'var(--bg-surface)', color: complianceColor, border: '1px solid var(--border-subtle)' }}
          >
            <ShieldCheck className="w-3 h-3" /> {isEmptyAudit ? '—' : `${displayScore}%`}
          </span>
        </div>
      </div>

      {/* Inspector Tabs */}
      <div className="flex items-center border-b overflow-x-auto" style={{ borderColor: 'var(--border-subtle)' }}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap"
              style={{
                borderColor: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
            >
              {t.label}
              {t.badge && (
                <span
                  className="text-[10px] px-1.5 py-0.2 rounded-full font-mono-code"
                  style={{
                    backgroundColor:
                      t.id === 'audit'
                        ? isEmptyAudit
                          ? 'var(--bg-surface-3)'
                          : displayScore >= 95 && !hasRuntimeError
                            ? 'var(--emerald-soft)'
                            : displayScore >= 75 && !hasRuntimeError
                              ? 'var(--amber-soft)'
                              : 'var(--rose-soft)'
                        : 'var(--bg-surface-3)',
                    color: t.id === 'audit' ? complianceColor : 'var(--text-secondary)',
                  }}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="min-h-[175px] max-h-[340px] overflow-auto">
        {tab === 'console' && (
          <div className="p-3 space-y-3">
            {showInputBox && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                  Input Queue (one value per line)
                </label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={2}
                  placeholder="Enter values fed to INPUT statements..."
                  className="w-full rounded-lg border px-2.5 py-1.5 font-mono-code text-xs outline-none resize-y"
                  style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                />
              </div>
            )}

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                <Terminal className="w-3.5 h-3.5" /> Program Output
              </div>
              <div
                className="rounded-lg border p-2.5 font-mono-code text-xs min-h-[82px] space-y-0.5"
                style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}
              >
                {execution === null ? (
                  <span style={{ color: 'var(--text-muted)' }}>Click Run (or press Ctrl+Enter) to execute your pseudocode.</span>
                ) : (
                  <>
                    {shownOutputs.length === 0 && execution.ok && (
                      <span style={{ color: 'var(--text-muted)' }}>(No output produced)</span>
                    )}
                    {shownOutputs.map((line, idx) => (
                      <div key={idx} style={{ color: 'var(--emerald)' }}>
                        {line}
                      </div>
                    ))}
                    {execution.errors.map((err, idx) => (
                      <div key={`e-${idx}`} className="flex items-start gap-1.5 pt-1" style={{ color: 'var(--rose)' }}>
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          {err.line > 0 ? `Line ${err.line}: ` : ''}
                          {err.message}
                          {err.guideRef && <span className="ml-1 opacity-75">[{err.guideRef}]</span>}
                        </span>
                      </div>
                    ))}
                    {execution.unclosedFiles.length > 0 && (
                      <div className="pt-1 text-[11px]" style={{ color: 'var(--amber)' }}>
                        Warning: Unclosed file(s): {execution.unclosedFiles.join(', ')}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'memory' && (
          <DataVisualizer
            variables={currentStep?.variables ?? execution?.finalVariables ?? []}
            callStack={currentStep?.callStack ?? []}
          />
        )}

        {tab === 'trace' && (
          <TraceTableView table={traceTable} activeStepIndex={currentStep?.stepIndex} />
        )}

        {tab === 'files' && (
          <div className="p-3 space-y-2.5">
            {shownFiles.length === 0 ? (
              <div className="p-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No virtual files opened or created yet.
              </div>
            ) : (
              shownFiles.map((f) => (
                <div
                  key={f.name}
                  className="rounded-lg border p-2.5"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-mono-code text-xs font-bold">
                      <FileText className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />
                      {f.name}
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                      {f.kind.toUpperCase()} • {f.mode}
                    </span>
                  </div>
                  {f.kind === 'text' ? (
                    <div className="font-mono-code text-[11.5px] rounded border p-2 space-y-0.5" style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border-subtle)' }}>
                      {f.lines.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)' }}>(empty file)</span>
                      ) : (
                        f.lines.map((l, idx) => (
                          <div
                            key={idx}
                            className="flex gap-2"
                            style={{
                              color: f.mode === 'READ' && idx === f.readPointer ? 'var(--accent-text)' : 'var(--text-primary)',
                              fontWeight: f.mode === 'READ' && idx === f.readPointer ? 700 : 400,
                            }}
                          >
                            <span className="w-4 text-right select-none" style={{ color: 'var(--text-muted)' }}>{idx + 1}</span>
                            <span>{l === '' ? '∅' : l}</span>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="font-mono-code text-[11px] space-y-1">
                      {Object.keys(f.records).length === 0 ? (
                        <div className="p-2 text-center" style={{ color: 'var(--text-muted)' }}>
                          (no records)
                        </div>
                      ) : (
                        Object.entries(f.records).map(([addr, rec]) => (
                          <div
                            key={addr}
                            className="flex gap-2 px-2 py-1 rounded border"
                            style={{
                              backgroundColor: Number(addr) === f.seekPointer ? 'var(--accent-soft)' : 'var(--bg-editor)',
                              borderColor: Number(addr) === f.seekPointer ? 'var(--accent)' : 'var(--border-subtle)',
                            }}
                          >
                            <span className="font-bold">@{addr}</span>
                            <span>{JSON.stringify(rec)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'audit' && (
          <div className="p-3 space-y-2">
            {isEmptyAudit ? (
              <div className="flex items-center gap-2 p-3 rounded-lg border text-xs font-medium" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <Info className="w-4 h-4 shrink-0" />
                Write Cambridge 9618 pseudocode to run the Examiner Audit.
              </div>
            ) : lint.issues.length === 0 && !hasRuntimeError ? (
              <div className="flex items-center gap-2 p-3 rounded-lg border text-xs font-medium" style={{ backgroundColor: 'var(--emerald-soft)', borderColor: 'var(--emerald)', color: 'var(--emerald)' }}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                100% Cambridge 9618 Compliance! No examiner warnings found.
              </div>
            ) : (
              <>
                {hasRuntimeError &&
                  execution!.errors.map((err, idx) => (
                    <div
                      key={`rt-${idx}`}
                      className="flex items-start gap-2 p-2.5 rounded-lg border text-xs"
                      style={{ backgroundColor: 'var(--rose-soft)', borderColor: 'var(--border-subtle)' }}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--rose)' }} />
                      <div className="min-w-0">
                        <div className="font-semibold">
                          {err.line > 0 ? `Line ${err.line}: ` : ''}
                          {err.message}
                        </div>
                        {err.guideRef && (
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {err.guideRef}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                {lint.issues.map((iss) => (
                  <div
                    key={iss.id}
                    className="flex items-start gap-2 p-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor:
                        iss.severity === 'error'
                          ? 'var(--rose-soft)'
                          : iss.severity === 'warning'
                            ? 'var(--amber-soft)'
                            : 'var(--sky-soft)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {iss.severity === 'error' ? (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--rose)' }} />
                    ) : iss.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--amber)' }} />
                    ) : (
                      <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--sky)' }} />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold">
                        Line {iss.line}: {iss.message}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {iss.guideRef}
                        {iss.fixSuggestion ? ` — Fix: ${iss.fixSuggestion}` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
