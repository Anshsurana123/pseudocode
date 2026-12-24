import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronLeft, Lightbulb, Play, Table2 } from 'lucide-react';
import { buildTraceTable, executePseudocode } from '../../engine';
import type { TraceQuest } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { VictoryModal } from '../Common/VictoryModal';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

interface TraceLabStageProps {
  quest: TraceQuest;
  onBack: () => void;
  onNextQuest?: () => void;
}

function cellKey(row: number, col: string): string {
  return `${row}::${col}`;
}

export const TraceLabStage: React.FC<TraceLabStageProps> = ({ quest, onBack, onNextQuest }) => {
  const { completeQuest, playSound } = useGameStore();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [replayLine, setReplayLine] = useState<number | null>(null);
  const [victory, setVictory] = useState<{ stars: 1 | 2 | 3; xp: number; badges: string[] } | null>(null);
  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  const groundTruth = useMemo(() => {
    const exec = executePseudocode(quest.code, {
      inputs: quest.inputs ?? [],
      initialFiles: quest.initialFiles,
      seed: 42,
    });
    const table = buildTraceTable(exec.steps, quest.watchColumns);
    const rows = quest.mode === 'full' ? table.fullRows : table.rows;
    return { exec, columns: table.columns, rows };
  }, [quest]);

  const blankSet = useMemo(() => {
    const s = new Set<string>();
    quest.blankCells.forEach((b) => s.add(cellKey(b.row, b.col)));
    return s;
  }, [quest.blankCells]);

  const normalize = (s: string) => s.trim().toLowerCase().replace(/^"|"$/g, '').replace(/^'|'$/g, '');

  const handleCheck = () => {
    setChecked(true);
    let allCorrect = true;
    for (const bc of quest.blankCells) {
      const expected = groundTruth.rows[bc.row]?.cells[bc.col] ?? '';
      const actual = inputs[cellKey(bc.row, bc.col)] ?? '';
      if (normalize(actual) !== normalize(expected)) {
        allCorrect = false;
      }
    }
    if (allCorrect) {
      playSound('victory');
      const stars: 1 | 2 | 3 = hintsShown === 0 ? 3 : 2;
      const res = completeQuest(quest.id, stars, 100, hintsShown, quest.xpReward);
      setVictory({ stars, xp: res.xpEarned, badges: res.newAchievements });
    } else {
      playSound('error');
    }
  };

  const handleAnimate = () => {
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
    const steps = groundTruth.exec.steps;
    let i = 0;
    const tick = () => {
      if (i >= steps.length) {
        setReplayLine(null);
        animTimerRef.current = null;
        return;
      }
      setReplayLine(steps[i].line);
      i++;
      animTimerRef.current = window.setTimeout(tick, 220);
    };
    tick();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
        >
          <ChevronLeft className="w-4 h-4" /> Campaign Map
        </button>
        <span className="text-[11px] font-mono-code px-2.5 py-1 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          {quest.guideRef} • +{quest.xpReward} XP
        </span>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--amber)' }}>
          <Table2 className="w-3.5 h-3.5" /> Paper 2 Trace Table Lab
        </div>
        <h1 className="font-display font-bold text-2xl mt-0.5">{quest.title}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          <InlineText text={quest.prompt} />
        </p>
        {quest.inputs && quest.inputs.length > 0 && (
          <div className="mt-2 text-xs font-mono-code" style={{ color: 'var(--text-muted)' }}>
            Input stream: {quest.inputs.map((x) => `"${x}"`).join(', ')}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Pseudocode to Dry-Run
            </span>
            <button
              onClick={handleAnimate}
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--accent-text)' }}
            >
              <Play className="w-3 h-3" /> Animate Execution
            </button>
          </div>
          <HighlightedCodeBlock code={quest.code} activeLine={replayLine} />
        </div>

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Fill in the {quest.blankCells.length} Highlighted Cells
          </div>
          <div className="overflow-auto rounded-2xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}>
            <table className="w-full text-xs font-mono-code border-collapse">
              <thead style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                <tr>
                  <th className="px-2 py-2 text-left border-b border-r text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                    L#
                  </th>
                  {groundTruth.columns.map((col) => (
                    <th key={col} className="px-2.5 py-2 text-left border-b border-r font-bold" style={{ borderColor: 'var(--border)' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groundTruth.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="px-2 py-1.5 border-b border-r text-[10.5px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                      {row.line}
                    </td>
                    {groundTruth.columns.map((col) => {
                      const k = cellKey(rIdx, col);
                      const isBlank = blankSet.has(k);
                      if (!isBlank) {
                        return (
                          <td key={col} className="px-2.5 py-1.5 border-b border-r" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                            {row.cells[col] || ''}
                          </td>
                        );
                      }
                      const expected = row.cells[col] ?? '';
                      const val = inputs[k] ?? '';
                      const ok = normalize(val) === normalize(expected);
                      return (
                        <td
                          key={col}
                          className="p-1 border-b border-r"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: checked
                              ? ok
                                ? 'var(--emerald-soft)'
                                : 'var(--rose-soft)'
                              : 'var(--accent-soft)',
                          }}
                        >
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              setInputs((prev) => ({ ...prev, [k]: e.target.value }));
                              setChecked(false);
                            }}
                            placeholder="?"
                            className="w-full min-w-[64px] px-2 py-1 rounded border font-mono-code text-xs outline-none"
                            style={{
                              backgroundColor: 'var(--bg-editor)',
                              borderColor: checked ? (ok ? 'var(--emerald)' : 'var(--rose)') : 'var(--accent)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCheck}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--emerald)', color: 'var(--on-emerald)' }}
            >
              <CheckCircle2 className="w-4 h-4" /> Check Trace Table
            </button>
            {hintsShown < quest.hints.length && (
              <button
                onClick={() => setHintsShown((h) => h + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--amber)' }}
              >
                <Lightbulb className="w-4 h-4" /> Hint
              </button>
            )}
          </div>

          {hintsShown > 0 && (
            <div className="p-3 rounded-xl border text-xs space-y-1" style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
              {quest.hints.slice(0, hintsShown).map((h, i) => (
                <div key={i}>
                  <strong>Hint {i + 1}:</strong> <InlineText text={h} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <VictoryModal
        open={Boolean(victory)}
        title="Trace Table Nailed!"
        stars={victory?.stars ?? 3}
        xpEarned={victory?.xp ?? 0}
        complianceScore={100}
        newAchievementIds={victory?.badges}
        onNext={onNextQuest}
        onClose={onBack}
      />
    </div>
  );
};
