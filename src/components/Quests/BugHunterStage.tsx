import React, { useMemo, useState } from 'react';
import { Bug, CheckCircle2, ChevronLeft, Lightbulb, RotateCcw } from 'lucide-react';
import { executePseudocode, gradeSolution, lintPseudocode } from '../../engine';
import type { BugHuntQuest } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { VictoryModal } from '../Common/VictoryModal';
import { ExecutionPanel } from '../Editor/ExecutionPanel';
import { PseudoEditor } from '../Editor/PseudoEditor';

interface BugHunterStageProps {
  quest: BugHuntQuest;
  onBack: () => void;
  onNextQuest?: () => void;
}

export const BugHunterStage: React.FC<BugHunterStageProps> = ({ quest, onBack, onNextQuest }) => {
  const { completeQuest, playSound } = useGameStore();
  const [code, setCode] = useState(quest.buggyCode);
  const [inputText, setInputText] = useState((quest.inputs ?? []).join('\n'));
  const [execution, setExecution] = useState<ReturnType<typeof executePseudocode> | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; msg: string } | null>(null);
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

  const handleVerify = () => {
    const g = gradeSolution(code, quest.testCases, hintsShown, { seed: 42 });
    setExecution(g.execution);
    setStepIdx(Math.max(0, g.execution.steps.length - 1));

    const cleanEnough = !quest.requireCleanLint || (g.lint.errorCount === 0 && g.lint.warningCount === 0);
    if (g.passed && cleanEnough) {
      playSound('victory');
      const stars: 1 | 2 | 3 = hintsShown === 0 && g.lint.complianceScore >= 95 ? 3 : 2;
      const res = completeQuest(quest.id, stars, g.lint.complianceScore, hintsShown, quest.xpReward);
      setVictory({ stars, xp: res.xpEarned, badges: res.newAchievements, score: g.lint.complianceScore });
      setStatusMsg({ ok: true, msg: quest.bugExplanation });
    } else {
      playSound('error');
      const firstErrIssue = g.lint.issues.find((i) => i.severity === 'error');
      const reason = g.lintBlocked
        ? `Examiner Compliance blocked passing (${g.lint.errorCount} error(s)) — Line ${firstErrIssue?.line ?? '?'}: ${firstErrIssue?.message ?? 'check the Examiner tab!'}`
        : !g.passed
          ? g.results.find((r) => !r.passed)?.reason ?? 'Output still fails tests.'
          : `Tests pass, but Examiner Audit found ${g.lint.issues.length} syntax issue(s) — check the Examiner tab!`;
      setStatusMsg({ ok: false, msg: reason });
    }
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

      <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--rose)' }}>
          <Bug className="w-3.5 h-3.5" /> Bug Hunter Challenge
        </div>
        <h1 className="font-display font-bold text-2xl mt-0.5">{quest.title}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          <InlineText text={quest.prompt} />
        </p>
        <div className="mt-2 text-xs font-mono-code" style={{ color: 'var(--amber)' }}>
          Examiner flagged {quest.buggyLines.length} suspicious line(s) — fix them directly in the editor!
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <PseudoEditor
            value={code}
            onChange={setCode}
            activeLine={activeLine}
            lintIssues={lint.issues}
            onRunShortcut={handleVerify}
            minHeight={260}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleVerify}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--emerald)', color: 'var(--on-emerald)' }}
            >
              <CheckCircle2 className="w-4 h-4" /> Audit &amp; Verify Fix
            </button>
            {hintsShown < quest.hints.length && (
              <button
                onClick={() => setHintsShown((h) => h + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)', color: 'var(--amber)' }}
              >
                <Lightbulb className="w-4 h-4" /> Hint ({hintsShown}/{quest.hints.length})
              </button>
            )}
            <button
              onClick={() => {
                setCode(quest.buggyCode);
                setInputText((quest.inputs ?? []).join('\n'));
                setExecution(null);
                setStepIdx(0);
                setStatusMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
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
          {statusMsg && (
            <div
              className="p-3 rounded-xl border text-xs"
              style={{
                backgroundColor: statusMsg.ok ? 'var(--emerald-soft)' : 'var(--rose-soft)',
                borderColor: statusMsg.ok ? 'var(--emerald)' : 'var(--rose)',
              }}
            >
              <InlineText text={statusMsg.msg} />
            </div>
          )}
        </div>

        <ExecutionPanel
          execution={execution}
          lint={lint}
          stepIdx={stepIdx}
          setStepIdx={setStepIdx}
          onRun={handleRun}
          inputText={inputText}
          setInputText={setInputText}
          defaultTab="audit"
        />
      </div>

      <VictoryModal
        open={Boolean(victory)}
        title="Bugs Squashed!"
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
