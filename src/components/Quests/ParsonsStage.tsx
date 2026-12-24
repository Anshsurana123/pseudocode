import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { computeStructuralIndents, gradeSolution } from '../../engine';
import type { ParsonsLine, ParsonsQuest } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { VictoryModal } from '../Common/VictoryModal';
import { highlightLine } from '../Editor/highlightPseudo';

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface PlacedLine extends ParsonsLine {
  indent: number;
}

interface ParsonsStageProps {
  quest: ParsonsQuest;
  onBack: () => void;
  onNextQuest?: () => void;
}

export const ParsonsStage: React.FC<ParsonsStageProps> = ({ quest, onBack, onNextQuest }) => {
  const { completeQuest, playSound } = useGameStore();
  const initialLines = useMemo<PlacedLine[]>(
    () =>
      deterministicShuffle(quest.lines, quest.id).map((l) => ({
        ...l,
        indent: 0,
      })),
    [quest.id, quest.lines]
  );

  const [lines, setLines] = useState<PlacedLine[]>(initialLines);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [autoIndented, setAutoIndented] = useState(false);
  const [wrongIndentIds, setWrongIndentIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string; output?: string[] } | null>(null);
  const [victory, setVictory] = useState<{ stars: 1 | 2 | 3; xp: number; badges: string[]; score: number } | null>(null);

  const assembled = lines.map((l) => '   '.repeat(l.indent) + l.text).join('\n');

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= lines.length) return;
    const copy = [...lines];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setLines(copy);
    setWrongIndentIds([]);
    setFeedback(null);
    playSound('click');
  };

  const adjustIndent = (idx: number, delta: -1 | 1) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, indent: Math.max(0, Math.min(4, l.indent + delta)) } : l))
    );
    setWrongIndentIds([]);
    setFeedback(null);
    playSound('click');
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const copy = [...lines];
    const [moved] = copy.splice(dragIdx, 1);
    copy.splice(targetIdx, 0, moved);
    setLines(copy);
    setDragIdx(null);
    setWrongIndentIds([]);
    setFeedback(null);
    playSound('click');
  };

  const handleCheck = () => {
    const totalHints = hintsShown + (autoIndented ? 1 : 0);
    const g = gradeSolution(assembled, quest.testCases, totalHints, { seed: 42 });

    if (!g.passed) {
      setWrongIndentIds([]);
      playSound('error');
      const firstErr =
        g.lintBlocked
          ? `Examiner Audit blocked passing (${g.lint.errorCount} error(s)): Line ${g.lint.issues.find((i) => i.severity === 'error')?.line ?? '?'} — ${g.lint.issues.find((i) => i.severity === 'error')?.message ?? ''}`
          : g.execution.errors[0]?.message ?? g.results.find((r) => !r.passed)?.reason ?? 'Order or logic does not pass tests yet.';
      setFeedback({ ok: false, msg: firstErr, output: g.execution.outputs });
      return;
    }

    const nonIndentWarnings = g.lint.issues.filter(
      (i) => i.severity === 'warning' && i.rule !== 'indentation-style'
    );
    if (nonIndentWarnings.length > 0) {
      setWrongIndentIds([]);
      playSound('error');
      const firstWarn = nonIndentWarnings[0];
      setFeedback({
        ok: false,
        msg: `Output ran, but statement order violates Cambridge rules: Line ${firstWarn.line} — ${firstWarn.message}`,
        output: g.execution.outputs,
      });
      return;
    }

    const expectedIndents = computeStructuralIndents(lines.map((l) => l.text));
    const badIndents = lines.filter((l, idx) => l.indent !== expectedIndents[idx]);
    if (badIndents.length > 0) {
      const badNums = lines
        .map((l, idx) => (l.indent !== expectedIndents[idx] ? idx + 1 : null))
        .filter((n): n is number => n !== null);
      setWrongIndentIds(badIndents.map((l) => l.id));
      playSound('error');
      setFeedback({
        ok: false,
        msg: `Order is right, but fix indentation (3 spaces per block, Guide §1.2) on line(s): ${badNums.join(', ')}.`,
        output: g.execution.outputs,
      });
      return;
    }

    if (g.lint.warningCount > 0) {
      setWrongIndentIds([]);
      playSound('error');
      const firstWarn = g.lint.issues.find((i) => i.severity === 'warning');
      setFeedback({
        ok: false,
        msg: `Output ran, but statement order violates Cambridge rules: Line ${firstWarn?.line ?? '?'} — ${firstWarn?.message ?? 'check declaration and block ordering.'}`,
        output: g.execution.outputs,
      });
      return;
    }

    setWrongIndentIds([]);
    playSound('victory');
    const stars: 1 | 2 | 3 = totalHints === 0 && g.lint.complianceScore >= 95 ? 3 : 2;
    const res = completeQuest(quest.id, stars, g.lint.complianceScore, totalHints, quest.xpReward);
    setVictory({ stars, xp: res.xpEarned, badges: res.newAchievements, score: g.lint.complianceScore });
    setFeedback({ ok: true, msg: 'All tests, Cambridge rules, and indentation passed!', output: g.execution.outputs });
  };

  const handleAutoIndentHint = () => {
    setLines((prev) => {
      const expectedIndents = computeStructuralIndents(prev.map((l) => l.text));
      return prev.map((l, idx) => ({ ...l, indent: expectedIndents[idx] }));
    });
    setWrongIndentIds([]);
    setFeedback(null);
    setAutoIndented(true);
    playSound('click');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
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
        <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--violet)' }}>
          Parsons Code Puzzle
        </div>
        <h1 className="font-display font-bold text-2xl mt-0.5">{quest.title}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          <InlineText text={quest.prompt} />
        </p>
      </div>

      <div className="rounded-2xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between text-[11px] mb-2" style={{ color: 'var(--text-muted)' }}>
          <span>Drag rows (or use ↑/↓) to reorder • Use ←/→ to indent (3 spaces)</span>
          <button
            onClick={() => {
              setLines(initialLines);
              setWrongIndentIds([]);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1 cursor-pointer hover:underline"
          >
            <RotateCcw className="w-3 h-3" /> Reshuffle
          </button>
        </div>

        <div className="space-y-1.5">
          {lines.map((line, idx) => (
            <div
              key={line.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="flex items-center gap-2 rounded-xl border px-2.5 py-2 cursor-grab active:cursor-grabbing transition-all"
              style={{
                backgroundColor:
                  dragIdx === idx
                    ? 'var(--accent-soft)'
                    : wrongIndentIds.includes(line.id)
                      ? 'var(--rose-soft)'
                      : 'var(--bg-editor)',
                borderColor:
                  dragIdx === idx
                    ? 'var(--accent)'
                    : wrongIndentIds.includes(line.id)
                      ? 'var(--rose)'
                      : 'var(--border-subtle)',
              }}
            >
              <span className="w-5 text-[11px] font-mono-code text-right shrink-0 select-none" style={{ color: 'var(--text-muted)' }}>
                {idx + 1}
              </span>
              <div className="flex-1 min-w-0 font-mono-code text-[12.5px] whitespace-pre overflow-x-auto" style={{ paddingLeft: line.indent * 20 }}>
                {highlightLine(line.text, `pr-${line.id}`)}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => adjustIndent(idx, -1)}
                  className="p-1 rounded border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Outdent"
                >
                  <ArrowLeft className="w-3 h-3" />
                </button>
                <button
                  onClick={() => adjustIndent(idx, 1)}
                  className="p-1 rounded border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Indent"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded border cursor-pointer disabled:opacity-30"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  onClick={() => move(idx, 1)}
                  disabled={idx === lines.length - 1}
                  className="p-1 rounded border cursor-pointer disabled:opacity-30"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Move down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className="p-3.5 rounded-xl border text-xs"
          style={{
            backgroundColor: feedback.ok ? 'var(--emerald-soft)' : 'var(--rose-soft)',
            borderColor: feedback.ok ? 'var(--emerald)' : 'var(--rose)',
          }}
        >
          <div className="font-bold" style={{ color: feedback.ok ? 'var(--emerald)' : 'var(--rose)' }}>
            {feedback.ok ? 'Test Passed!' : 'Not quite yet'}
          </div>
          <div className="mt-0.5">{feedback.msg}</div>
        </div>
      )}

      {hintsShown > 0 && (
        <div className="p-3 rounded-xl border text-xs space-y-1" style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
          {quest.hints.slice(0, hintsShown).map((h, i) => (
            <div key={i}>
              <span className="font-bold">Hint {i + 1}:</span> <InlineText text={h} />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          onClick={handleCheck}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
          style={{ backgroundColor: 'var(--emerald)', color: 'var(--on-emerald)' }}
        >
          <CheckCircle2 className="w-4 h-4" /> Test &amp; Submit Order
        </button>

        {hintsShown < quest.hints.length && (
          <button
            onClick={() => setHintsShown((h) => h + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--amber)' }}
          >
            <Lightbulb className="w-4 h-4" /> Show Hint
          </button>
        )}

        <button
          onClick={handleAutoIndentHint}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
        >
          Auto-Indent (Hint)
        </button>
      </div>

      <VictoryModal
        open={Boolean(victory)}
        title="Block Puzzle Solved!"
        stars={victory?.stars ?? 3}
        xpEarned={victory?.xp ?? 0}
        complianceScore={victory?.score}
        newAchievementIds={victory?.badges}
        onNext={onNextQuest}
        onClose={onBack}
      />
    </div>
  );
};
