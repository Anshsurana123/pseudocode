import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Crown,
  Eye,
  Lightbulb,
  Lock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { executePseudocode, gradeSolution, lintPseudocode } from '../../engine';
import type { GradeResult } from '../../engine/types';
import type { CodeQuest } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { VictoryModal } from '../Common/VictoryModal';
import { ExecutionPanel } from '../Editor/ExecutionPanel';
import { PseudoEditor } from '../Editor/PseudoEditor';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

interface CodeArenaStageProps {
  quest: CodeQuest;
  onBack: () => void;
  onNextQuest?: () => void;
}

export const CodeArenaStage: React.FC<CodeArenaStageProps> = ({ quest, onBack, onNextQuest }) => {
  const { completeQuest, playSound } = useGameStore();
  const [code, setCode] = useState(quest.starterCode);
  const [inputText, setInputText] = useState((quest.defaultInputs ?? []).join('\n'));
  const [execution, setExecution] = useState<ReturnType<typeof executePseudocode> | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [viewedModelAnswer, setViewedModelAnswer] = useState(false);
  const [loadedModelAnswer, setLoadedModelAnswer] = useState(false);
  const [victory, setVictory] = useState<{ stars: 1 | 2 | 3; xp: number; badges: string[]; score: number } | null>(null);

  const lint = useMemo(() => lintPseudocode(code), [code]);
  const activeLine =
    execution && execution.steps.length > 0
      ? execution.steps[Math.min(stepIdx, execution.steps.length - 1)]?.line ?? null
      : null;

  const handleRun = () => {
    const inputs = inputText === '' ? [] : inputText.split('\n');
    const res = executePseudocode(code, { inputs, initialFiles: quest.initialFiles, seed: 42 });
    setExecution(res);
    setStepIdx(Math.max(0, res.steps.length - 1));
    playSound(res.ok ? 'step' : 'error');
  };

  const handleSubmit = () => {
    const effectiveHints = hintsShown + (viewedModelAnswer ? 1 : 0);
    const g = gradeSolution(code, quest.testCases, effectiveHints, { seed: 42 });
    setGrade(g);
    setExecution(g.execution);
    setStepIdx(Math.max(0, g.execution.steps.length - 1));

    if (g.passed) {
      playSound('victory');
      let finalStars: 1 | 2 | 3 = g.stars === 0 ? 1 : g.stars;
      if (loadedModelAnswer) finalStars = 1;
      else if (viewedModelAnswer && finalStars > 2) finalStars = 2;
      const res = completeQuest(quest.id, finalStars, g.lint.complianceScore, effectiveHints, quest.xpReward);
      setVictory({ stars: finalStars, xp: res.xpEarned, badges: res.newAchievements, score: g.lint.complianceScore });
    } else {
      playSound('error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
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

      {/* Spec Header */}
      <div
        className="rounded-2xl border p-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: quest.isBoss ? 'var(--rose)' : 'var(--border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: quest.isBoss ? 'var(--rose)' : 'var(--accent-text)' }}>
          {quest.isBoss && <Crown className="w-4 h-4" />}
          {quest.isBoss ? 'Grand Synthesis Final Boss' : 'Code Arena Challenge'}
        </div>
        <h1 className="font-display font-bold text-2xl mt-1">{quest.title}</h1>
        <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <InlineText text={quest.prompt} />
        </p>
        <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
          {quest.specBullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2" style={{ color: 'var(--text-secondary)' }}>
              <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: 'var(--accent)' }} />
              <InlineText text={b} />
            </li>
          ))}
        </ul>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 space-y-3">
          <PseudoEditor
            value={code}
            onChange={setCode}
            activeLine={activeLine}
            lintIssues={lint.issues}
            onRunShortcut={handleRun}
            minHeight={330}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <CheckCircle2 className="w-4 h-4" /> Submit &amp; Grade
            </button>
            <button
              onClick={() => setHintsShown((h) => Math.min(quest.hints.length, h + 1))}
              disabled={hintsShown >= quest.hints.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--amber)' }}
            >
              <Lightbulb className="w-4 h-4" /> Hint ({hintsShown}/{quest.hints.length})
            </button>
            <button
              onClick={() => {
                if (!showSolution) setViewedModelAnswer(true);
                setShowSolution(!showSolution);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
            >
              <Eye className="w-4 h-4" /> {showSolution ? 'Hide' : 'Model Answer'}
            </button>
            <button
              onClick={() => {
                setCode(quest.starterCode);
                setInputText((quest.defaultInputs ?? []).join('\n'));
                setExecution(null);
                setStepIdx(0);
                setGrade(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          {hintsShown > 0 && (
            <div className="p-3.5 rounded-xl border text-xs space-y-1.5" style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
              {quest.hints.slice(0, hintsShown).map((h, i) => (
                <div key={i}>
                  <strong>Hint {i + 1}:</strong> <InlineText text={h} />
                </div>
              ))}
            </div>
          )}

          {showSolution && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--emerald)' }}>
                  Official Model Answer
                </span>
                <button
                  onClick={() => {
                    setCode(quest.referenceSolution);
                    setViewedModelAnswer(true);
                    setLoadedModelAnswer(true);
                    setGrade(null);
                    playSound('click');
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer"
                  style={{ borderColor: 'var(--emerald)', color: 'var(--emerald)', backgroundColor: 'var(--emerald-soft)' }}
                >
                  Load into Editor
                </button>
              </div>
              <HighlightedCodeBlock code={quest.referenceSolution} />
            </div>
          )}
        </div>

        <div className="xl:col-span-5 space-y-4">
          <ExecutionPanel
            execution={execution}
            lint={lint}
            stepIdx={stepIdx}
            setStepIdx={setStepIdx}
            onRun={handleRun}
            inputText={inputText}
            setInputText={setInputText}
          />

          {/* Examiner Compliance Blocker */}
          {grade?.lintBlocked && (
            <div
              className="rounded-xl border p-3.5 text-xs space-y-1.5"
              style={{ backgroundColor: 'var(--rose-soft)', borderColor: 'var(--rose)' }}
            >
              <div className="font-bold" style={{ color: 'var(--rose)' }}>
                Examiner Compliance Blocked Passing ({grade.lint.errorCount} error(s))
              </div>
              {grade.lint.issues
                .filter((i) => i.severity === 'error')
                .slice(0, 4)
                .map((i) => (
                  <div key={i.id}>
                    <strong>Line {i.line}:</strong> {i.message}
                  </div>
                ))}
            </div>
          )}

          {/* Test Cases Checklist */}
          <div className="rounded-xl border p-3.5 space-y-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Test Cases
              </span>
              {grade && (
                <span className="text-xs font-bold" style={{ color: grade.passed ? 'var(--emerald)' : 'var(--rose)' }}>
                  {grade.passedCount}/{grade.totalCount} Passed
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {quest.testCases.map((tc, idx) => {
                const res = grade?.results[idx];
                return (
                  <div
                    key={tc.id}
                    className="p-2 rounded-lg border text-xs"
                    style={{
                      backgroundColor: res
                        ? res.passed
                          ? 'var(--emerald-soft)'
                          : 'var(--rose-soft)'
                        : 'var(--bg-surface-2)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {res ? (
                          res.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--emerald)' }} />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--rose)' }} />
                          )
                        ) : tc.hidden ? (
                          <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border inline-block shrink-0" style={{ borderColor: 'var(--border)' }} />
                        )}
                        {tc.hidden ? 'Hidden Edge Case' : tc.label}
                      </span>
                    </div>
                    {res && !res.passed && res.reason && (
                      <div className="text-[11px] mt-1" style={{ color: 'var(--rose)' }}>
                        {tc.hidden ? 'Failed hidden edge-case check. Re-read the specification and boundary cases.' : res.reason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <VictoryModal
        open={Boolean(victory)}
        title={quest.isBoss ? 'GRAND BOSS DEFEATED!' : 'Challenge Cleared!'}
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
