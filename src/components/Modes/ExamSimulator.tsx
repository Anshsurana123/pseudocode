import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, GraduationCap, Pause, Play, XCircle } from 'lucide-react';
import { EXAM_PAPERS } from '../../data/examPapers';
import type { ExamPaper, ExamTask } from '../../data/types';
import { buildTraceTable, executePseudocode, gradeSolution, lintPseudocode } from '../../engine';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { PseudoEditor } from '../Editor/PseudoEditor';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

interface TaskEvaluation {
  earned: number;
  max: number;
  notes: { code: string; desc: string; passed: boolean; pts: number }[];
}

function normalizeTraceCell(s: string): string {
  return s.trim().toLowerCase().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripCommentsAndStrings(src: string): string {
  return src
    .replace(/\/\/[^\n]*/g, '')
    .replace(/"[^"]*"/g, '')
    .replace(/'[^']*'/g, '');
}

export const ExamSimulator: React.FC = () => {
  const { recordExamSubmit, playSound } = useGameStore();
  const [selectedPaper, setSelectedPaper] = useState<ExamPaper | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [codeAnswers, setCodeAnswers] = useState<Record<string, string>>({});
  const [traceAnswers, setTraceAnswers] = useState<Record<string, Record<string, string>>>({});
  const [results, setResults] = useState<Record<string, TaskEvaluation> | null>(null);

  const startPaper = (paper: ExamPaper) => {
    setSelectedPaper(paper);
    setSecondsLeft(paper.durationMinutes * 60);
    setPaused(false);
    setResults(null);
    const initialCodes: Record<string, string> = {};
    for (const t of paper.tasks) {
      if (t.starterCode) initialCodes[t.id] = t.starterCode;
    }
    setCodeAnswers(initialCodes);
    setTraceAnswers({});
    playSound('click');
  };

  const traceTables = useMemo(() => {
    const map: Record<string, ReturnType<typeof buildTraceTable>> = {};
    if (!selectedPaper) return map;
    for (const t of selectedPaper.tasks) {
      if (t.type === 'trace' && t.code && t.watchColumns) {
        const exec = executePseudocode(t.code, { inputs: t.inputs ?? [], initialFiles: t.initialFiles, seed: 42 });
        map[t.id] = buildTraceTable(exec.steps, t.watchColumns);
      }
    }
    return map;
  }, [selectedPaper]);

  const handleSubmitPaper = useCallback(() => {
    if (!selectedPaper) return;
    const evals: Record<string, TaskEvaluation> = {};
    let totalEarned = 0;

    for (const task of selectedPaper.tasks) {
      const notes: TaskEvaluation['notes'] = [];
      let taskEarned = 0;

      if (task.type === 'trace') {
        const table = traceTables[task.id];
        const answers = traceAnswers[task.id] ?? {};
        const blanks = task.blankCells ?? [];
        let okCount = 0;
        for (const bc of blanks) {
          const exp = normalizeTraceCell(table?.rows[bc.row]?.cells[bc.col] ?? '');
          const got = normalizeTraceCell(answers[`${bc.row}::${bc.col}`] ?? '');
          if (exp === got) okCount++;
        }
        const pts = blanks.length > 0 ? Math.round((okCount / blanks.length) * task.marks) : task.marks;
        taskEarned = pts;
        notes.push({
          code: 'M1+A1',
          desc: `${okCount}/${blanks.length} trace cells matched the official Mark Scheme.`,
          passed: okCount === blanks.length,
          pts,
        });
      } else {
        const src = codeAnswers[task.id] ?? '';
        const g = gradeSolution(src, task.testCases ?? [], 0, { seed: 42 });
        const lint = g.lint;
        const starterSrc = task.starterCode ?? '';
        const unchanged = starterSrc.trim() === src.trim();
        const starterStmtCount = lintPseudocode(starterSrc).statementCount;
        const strippedStarter = stripCommentsAndStrings(starterSrc);
        const strippedCode = stripCommentsAndStrings(src);

        for (const mp of task.markScheme) {
          let ok = false;
          if (mp.check === 'test_pass') ok = g.passed;
          else if (mp.check === 'lint_clean') {
            ok =
              !unchanged &&
              lint.statementCount > 0 &&
              g.execution.ok &&
              lint.errorCount === 0 &&
              lint.complianceScore >= 95;
          } else if (mp.check === 'keyword' && mp.keyword) {
            const esc = escapeRegex(mp.keyword);
            const sb = /^\w/.test(mp.keyword) ? '\\b' : '';
            const eb = /\w$/.test(mp.keyword) ? '\\b' : '';
            const re = new RegExp(`${sb}${esc}${eb}`, 'i');
            const starterHadKw = re.test(strippedStarter);
            ok =
              !unchanged &&
              lint.statementCount > 0 &&
              re.test(strippedCode) &&
              (!starterHadKw || lint.statementCount > starterStmtCount);
          }
          if (ok) taskEarned += mp.points;
          notes.push({ code: mp.code, desc: mp.description, passed: ok, pts: ok ? mp.points : 0 });
        }
      }

      evals[task.id] = { earned: taskEarned, max: task.marks, notes };
      totalEarned += taskEarned;
    }

    setResults(evals);
    recordExamSubmit(totalEarned * 10);
    playSound(totalEarned >= selectedPaper.totalMarks * 0.7 ? 'victory' : 'pass');
  }, [selectedPaper, traceTables, traceAnswers, codeAnswers, recordExamSubmit, playSound]);

  useEffect(() => {
    if (!selectedPaper || results || paused) return;
    if (secondsLeft <= 0) {
      handleSubmitPaper();
      return;
    }
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [selectedPaper, results, paused, secondsLeft, handleSubmitPaper]);

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (!selectedPaper) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--rose)' }}>
            <GraduationCap className="w-3.5 h-3.5" /> Timed Assessment Mode
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mt-0.5">Paper 2 Exam Simulator</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Sit timed mini-mock exams styled after Cambridge 9618 Paper 2 with automated Mark Scheme scoring (<code>M1</code>/<code>A1</code>).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXAM_PAPERS.map((paper) => (
            <div
              key={paper.id}
              className="rounded-2xl border p-6 flex flex-col justify-between space-y-4"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-code font-bold px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--rose-soft)', color: 'var(--rose)' }}>
                    {paper.paperCode}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {paper.durationMinutes} min • {paper.totalMarks} marks
                  </span>
                </div>
                <h2 className="font-display font-bold text-xl">{paper.title}</h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {paper.description}
                </p>
                <div className="pt-1 space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {paper.tasks.map((t) => (
                    <div key={t.id}>
                      • {t.label} ({t.marks} marks)
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => startPaper(paper)}
                className="w-full py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                Start Timed Mock
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const totalEarned = results ? Object.values(results).reduce((s, r) => s + r.earned, 0) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Exam Sticky Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border md:sticky md:top-[60px] z-10"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
      >
        <div>
          <div className="font-display font-bold text-base">{selectedPaper.title}</div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {selectedPaper.paperCode} • {selectedPaper.totalMarks} marks total
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!results && (
            <>
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono-code font-bold text-sm"
                style={{
                  borderColor: secondsLeft < 180 ? 'var(--rose)' : 'var(--border)',
                  color: secondsLeft < 180 ? 'var(--rose)' : 'var(--text-primary)',
                }}
              >
                <Clock className="w-4 h-4" /> {fmtTime(secondsLeft)}
              </div>
              <button
                onClick={() => setPaused(!paused)}
                className="p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border)' }}
                title={paused ? 'Resume' : 'Pause'}
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                onClick={handleSubmitPaper}
                className="px-4 py-2 rounded-xl font-bold text-xs cursor-pointer"
                style={{ backgroundColor: 'var(--emerald)', color: 'var(--on-emerald)' }}
              >
                Submit Paper
              </button>
            </>
          )}
          <button
            onClick={() => setSelectedPaper(null)}
            className="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            Exit
          </button>
        </div>
      </div>

      {/* Results Summary Banner */}
      {results && (
        <div
          className="rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in"
          style={{ backgroundColor: 'var(--emerald-soft)', borderColor: 'var(--emerald)' }}
        >
          <div className="flex items-center gap-3">
            <Award className="w-10 h-10 shrink-0" style={{ color: 'var(--emerald)' }} />
            <div>
              <h2 className="font-display font-bold text-xl">
                Score: {totalEarned} / {selectedPaper.totalMarks} marks (
                {Math.round((totalEarned / selectedPaper.totalMarks) * 100)}%)
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                +{totalEarned * 10} XP awarded! Review the Mark Scheme breakdown below.
              </p>
            </div>
          </div>
          <button
            onClick={() => startPaper(selectedPaper)}
            className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
          >
            Retake Mock
          </button>
        </div>
      )}

      {/* Tasks */}
      <div className="space-y-6">
        {selectedPaper.tasks.map((task: ExamTask) => {
          const ev = results?.[task.id];
          const table = traceTables[task.id];
          const blankSet = new Set((task.blankCells ?? []).map((b) => `${b.row}::${b.col}`));
          return (
            <div
              key={task.id}
              className="rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg">
                  <InlineText text={task.label} />
                </h3>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-surface-2)', color: ev ? 'var(--emerald)' : 'var(--text-muted)' }}>
                  {ev ? `${ev.earned}/${task.marks}` : `${task.marks}`} marks
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <InlineText text={task.prompt} />
              </p>

              {task.type === 'trace' && table ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <HighlightedCodeBlock code={task.code ?? ''} />
                  <div className="overflow-auto rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                    <table className="w-full text-xs font-mono-code border-collapse">
                      <thead style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                        <tr>
                          {table.columns.map((col) => (
                            <th key={col} className="px-2.5 py-1.5 text-left border-b border-r" style={{ borderColor: 'var(--border)' }}>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {table.columns.map((col) => {
                              const k = `${rIdx}::${col}`;
                              if (!blankSet.has(k)) {
                                return (
                                  <td key={col} className="px-2.5 py-1 border-b border-r" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                                    {row.cells[col] || ''}
                                  </td>
                                );
                              }
                              const val = traceAnswers[task.id]?.[k] ?? '';
                              const exp = row.cells[col] ?? '';
                              const ok = normalizeTraceCell(val) === normalizeTraceCell(exp);
                              return (
                                <td key={col} className="p-1 border-b border-r" style={{ borderColor: 'var(--border-subtle)', backgroundColor: results ? (ok ? 'var(--emerald-soft)' : 'var(--rose-soft)') : 'var(--accent-soft)' }}>
                                  <input
                                    disabled={Boolean(results)}
                                    value={val}
                                    onChange={(e) =>
                                      setTraceAnswers((prev) => ({
                                        ...prev,
                                        [task.id]: { ...(prev[task.id] ?? {}), [k]: e.target.value },
                                      }))
                                    }
                                    placeholder={results ? exp : '?'}
                                    className="w-full min-w-[56px] px-2 py-1 rounded border text-xs outline-none"
                                    style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                                  />
                                  {results && !ok && (
                                    <div className="text-[10px] mt-0.5" style={{ color: 'var(--emerald)' }}>Ans: {exp}</div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <PseudoEditor
                  value={codeAnswers[task.id] ?? ''}
                  onChange={(v) => setCodeAnswers((prev) => ({ ...prev, [task.id]: v }))}
                  readOnly={Boolean(results)}
                  minHeight={210}
                />
              )}

              {ev && (
                <div className="rounded-xl border p-3.5 space-y-1.5" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Mark Scheme Breakdown
                  </div>
                  {ev.notes.map((n, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      {n.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--emerald)' }} />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--rose)' }} />
                      )}
                      <span className="font-mono-code font-bold">{n.code}</span>
                      <span className="flex-1">{n.desc}</span>
                      <span className="font-bold">+{n.pts}</span>
                    </div>
                  ))}
                  {task.referenceSolution && (
                    <div className="pt-2">
                      <div className="text-[11px] font-bold uppercase mb-1" style={{ color: 'var(--emerald)' }}>
                        Model Answer
                      </div>
                      <HighlightedCodeBlock code={task.referenceSolution} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
