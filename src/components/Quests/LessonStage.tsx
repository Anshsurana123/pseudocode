import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, Sparkles } from 'lucide-react';
import { executePseudocode, lintPseudocode } from '../../engine';
import type { LessonQuest } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { VictoryModal } from '../Common/VictoryModal';
import { ExecutionPanel } from '../Editor/ExecutionPanel';
import { PseudoEditor } from '../Editor/PseudoEditor';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

interface LessonStageProps {
  quest: LessonQuest;
  onBack: () => void;
  onNextQuest?: () => void;
}

export const LessonStage: React.FC<LessonStageProps> = ({ quest, onBack, onNextQuest }) => {
  const { completeQuest, playSound } = useGameStore();
  const [code, setCode] = useState(quest.playgroundCode);
  const [inputText, setInputText] = useState((quest.playgroundInputs ?? []).join('\n'));
  const [execution, setExecution] = useState<ReturnType<typeof executePseudocode> | null>(null);
  const [stepIdx, setStepIdx] = useState(0);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const [victory, setVictory] = useState<{ stars: 1 | 2 | 3; xp: number; badges: string[] } | null>(null);

  const lint = useMemo(() => lintPseudocode(code), [code]);
  const activeLine =
    execution && execution.steps.length > 0
      ? execution.steps[Math.min(stepIdx, execution.steps.length - 1)]?.line ?? null
      : null;

  const handleRun = () => {
    const inputs = inputText === '' ? [] : inputText.split('\n');
    const res = executePseudocode(code, { inputs, initialFiles: quest.playgroundFiles, seed: 42 });
    setExecution(res);
    setStepIdx(Math.max(0, res.steps.length - 1));
    playSound(res.ok ? 'step' : 'error');
  };

  const handleSubmitCheck = () => {
    setChecked(true);
    const allRight = quest.quickCheck.every((q) => answers[q.id] === q.correctIndex);
    if (allRight) {
      playSound('victory');
      const res = completeQuest(quest.id, 3, 100, 0, quest.xpReward);
      setVictory({ stars: 3, xp: res.xpEarned, badges: res.newAchievements });
    } else {
      playSound('error');
    }
  };

  const allAnswered = quest.quickCheck.every((q) => answers[q.id] !== undefined);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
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
        <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
          Interactive Lesson
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl mt-1">{quest.title}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{quest.subtitle}</p>
      </div>

      {/* Concept Cards */}
      <div className="space-y-4">
        {quest.cards.map((card, i) => (
          <div
            key={i}
            className="rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display font-bold text-lg">{card.title}</h2>
              {card.guideRef && (
                <span className="text-[10.5px] font-mono-code shrink-0 px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                  {card.guideRef}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <InlineText text={card.body} />
            </p>

            {card.codeExample && <HighlightedCodeBlock code={card.codeExample} />}

            {card.pythonCompare && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Python (Do NOT write in Paper 2)
                  </div>
                  <pre className="p-3 rounded-xl border font-mono-code text-xs overflow-x-auto" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
                    {card.pythonCompare.python}
                  </pre>
                </div>
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--emerald)' }}>
                    Cambridge 9618 Pseudocode
                  </div>
                  <HighlightedCodeBlock code={card.pythonCompare.cambridge} />
                </div>
              </div>
            )}

            {card.trap && (
              <div
                className="flex items-start gap-2.5 p-3 rounded-xl border text-xs"
                style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--amber)' }} />
                <div>
                  <span className="font-bold">Examiner Trap: </span>
                  <InlineText text={card.trap} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Live Playground */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
          <h2 className="font-display font-bold text-lg">Try It Live!</h2>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Edit the code below and click Run.</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PseudoEditor
            value={code}
            onChange={setCode}
            activeLine={activeLine}
            lintIssues={lint.issues}
            onRunShortcut={handleRun}
            minHeight={210}
          />
          <ExecutionPanel
            execution={execution}
            lint={lint}
            stepIdx={stepIdx}
            setStepIdx={setStepIdx}
            onRun={handleRun}
            onReset={() => {
              setCode(quest.playgroundCode);
              setInputText((quest.playgroundInputs ?? []).join('\n'));
              setExecution(null);
              setStepIdx(0);
            }}
            inputText={inputText}
            setInputText={setInputText}
          />
        </div>
      </div>

      {/* Quick Check Quiz */}
      <div
        className="rounded-2xl border p-5 space-y-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        <div>
          <h2 className="font-display font-bold text-lg">Quick Check (Complete Lesson)</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Answer both questions correctly to earn your 3 stars and unlock XP.
          </p>
        </div>

        {quest.quickCheck.map((q, qIdx) => {
          const picked = answers[q.id];
          const isCorrect = picked === q.correctIndex;
          return (
            <div key={q.id} className="space-y-2.5">
              <div className="text-sm font-semibold">
                {qIdx + 1}. <InlineText text={q.prompt} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const selected = picked === optIdx;
                  const showGood = checked && optIdx === q.correctIndex;
                  const showBad = checked && selected && !isCorrect;
                  return (
                    <button
                      key={optIdx}
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        setChecked(false);
                        playSound('click');
                      }}
                      className="p-3 rounded-xl border text-left text-xs font-mono-code transition-all cursor-pointer"
                      style={{
                        backgroundColor: showGood
                          ? 'var(--emerald-soft)'
                          : showBad
                            ? 'var(--rose-soft)'
                            : selected
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface-2)',
                        borderColor: showGood
                          ? 'var(--emerald)'
                          : showBad
                            ? 'var(--rose)'
                            : selected
                              ? 'var(--accent)'
                              : 'var(--border-subtle)',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {checked && (
                <div className="text-xs p-2.5 rounded-lg" style={{ backgroundColor: isCorrect ? 'var(--emerald-soft)' : 'var(--rose-soft)', color: isCorrect ? 'var(--emerald)' : 'var(--rose)' }}>
                  {isCorrect ? 'Correct! ' : 'Not quite. '}
                  <span style={{ color: 'var(--text-primary)' }}>
                    <InlineText text={q.explanation} />
                  </span>
                </div>
              )}
            </div>
          );
        })}

        <button
          onClick={handleSubmitCheck}
          disabled={!allAnswered}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-40"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          <CheckCircle2 className="w-4 h-4" />
          Check Answers &amp; Complete
        </button>
      </div>

      <VictoryModal
        open={Boolean(victory)}
        title="Lesson Mastered!"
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
