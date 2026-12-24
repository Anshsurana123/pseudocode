import React, { useEffect, useRef, useState } from 'react';
import { Flame, Play, RotateCcw, Timer, Trophy, Zap } from 'lucide-react';
import { generateBlitzQuestion, type BlitzCategory, type BlitzQuestion } from '../../data/blitzGenerator';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

const CATEGORIES: { id: BlitzCategory; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'operators', label: 'DIV / MOD /' },
  { id: 'strings', label: 'String Slicing' },
  { id: 'logic', label: 'Boolean Logic' },
  { id: 'traps', label: '9618 Traps' },
];

export const SpeedBlitz: React.FC = () => {
  const { state, recordBlitzScore, playSound } = useGameStore();
  const [category, setCategory] = useState<BlitzCategory>('all');
  const [mode, setMode] = useState<'arcade' | 'zen'>('arcade');
  const [phase, setPhase] = useState<'idle' | 'playing' | 'summary'>('idle');
  const [question, setQuestion] = useState<BlitzQuestion | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);

  const scoreRef = useRef(score);
  const correctRef = useRef(correct);
  const maxComboRef = useRef(maxCombo);
  scoreRef.current = score;
  correctRef.current = correct;
  maxComboRef.current = maxCombo;

  useEffect(() => {
    if (phase !== 'playing' || mode !== 'arcade') return;
    if (timeLeft <= 0) {
      setPhase('summary');
      const xpGain = Math.min(200, scoreRef.current * 3);
      recordBlitzScore(correctRef.current, maxComboRef.current, xpGain);
      playSound('victory');
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, mode, timeLeft, recordBlitzScore, playSound]);

  const startGame = () => {
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setAnswered(0);
    setCorrect(0);
    setTimeLeft(60);
    setPicked(null);
    setQuestion(generateBlitzQuestion(category));
    setPhase('playing');
    playSound('click');
  };

  const handleAnswer = (idx: number) => {
    if (picked !== null || !question) return;
    setPicked(idx);
    setAnswered((a) => a + 1);
    const isRight = idx === question.correctIndex;
    if (isRight) {
      const nextCombo = combo + 1;
      const mult = Math.min(5, Math.floor(nextCombo / 2) + 1);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrect((c) => c + 1);
      setScore((s) => s + 10 * mult);
      playSound('combo', mult);
    } else {
      setCombo(0);
      playSound('error');
    }
  };

  const nextQuestion = () => {
    setPicked(null);
    setQuestion(generateBlitzQuestion(category));
  };

  const finishZen = () => {
    setPhase('summary');
    recordBlitzScore(correct, maxCombo, Math.min(180, correct * 8));
    playSound('pass');
  };

  const multiplier = Math.min(5, Math.floor(combo / 2) + 1);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--amber)' }}>
            <Zap className="w-3.5 h-3.5" /> Procedural Arcade Drills
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mt-0.5">Speed Blitz</h1>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            <Trophy className="w-3.5 h-3.5 inline mr-1" style={{ color: 'var(--amber)' }} />
            Best: <strong>{state.blitzHighScore}</strong> correct
          </div>
          <div className="px-3 py-1.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            <Flame className="w-3.5 h-3.5 inline mr-1" style={{ color: 'var(--rose)' }} />
            Best Streak: <strong>{state.blitzBestCombo}</strong>
          </div>
        </div>
      </div>

      {phase === 'idle' && (
        <div
          className="rounded-2xl border p-6 space-y-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
        >
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Build instant exam reflexes on <code>DIV</code>/<code>MOD</code>, 1-based string slicing (<code>LEFT</code>/<code>MID</code>/<code>RIGHT</code>), Boolean logic, and Cambridge 9618 Examiner Traps. Every round is procedurally generated!
          </p>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Focus Category
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: category === c.id ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                    borderColor: category === c.id ? 'var(--accent)' : 'var(--border-subtle)',
                    color: category === c.id ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Game Mode
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => setMode('arcade')}
                className="p-4 rounded-xl border text-left cursor-pointer"
                style={{
                  backgroundColor: mode === 'arcade' ? 'var(--amber-soft)' : 'var(--bg-surface-2)',
                  borderColor: mode === 'arcade' ? 'var(--amber)' : 'var(--border-subtle)',
                }}
              >
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <Timer className="w-4 h-4" /> 60-Second Arcade
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Beat the clock and chain combos up to x5!
                </p>
              </button>
              <button
                onClick={() => setMode('zen')}
                className="p-4 rounded-xl border text-left cursor-pointer"
                style={{
                  backgroundColor: mode === 'zen' ? 'var(--emerald-soft)' : 'var(--bg-surface-2)',
                  borderColor: mode === 'zen' ? 'var(--emerald)' : 'var(--border-subtle)',
                }}
              >
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> Zen Endless Practice
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  No timer — calmly learn from every explanation.
                </p>
              </button>
            </div>
          </div>

          <button
            onClick={startGame}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Play className="w-4 h-4 fill-current" /> Launch Blitz
          </button>
        </div>
      )}

      {phase === 'playing' && question && (
        <div className="space-y-4">
          {/* HUD */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10.5px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                {mode === 'arcade' ? 'Time' : 'Answered'}
              </div>
              <div
                className="font-display font-bold text-xl"
                style={{ color: mode === 'arcade' && timeLeft <= 10 ? 'var(--rose)' : 'var(--text-primary)' }}
              >
                {mode === 'arcade' ? `${timeLeft}s` : answered}
              </div>
            </div>
            <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10.5px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Score</div>
              <div className="font-display font-bold text-xl" style={{ color: 'var(--emerald)' }}>{score}</div>
            </div>
            <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10.5px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Combo</div>
              <div className="font-display font-bold text-xl" style={{ color: 'var(--amber)' }}>
                {combo} <span className="text-xs">(x{multiplier})</span>
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-6 space-y-5 animate-pop-in"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
          >
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                {question.category}
              </div>
              <h2 className="font-display font-bold text-xl">
                <InlineText text={question.prompt} />
              </h2>
              {question.code && <HighlightedCodeBlock code={question.code} />}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {question.options.map((opt, idx) => {
                const isRight = idx === question.correctIndex;
                const isPicked = picked === idx;
                const showGreen = picked !== null && isRight;
                const showRed = picked !== null && isPicked && !isRight;
                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    disabled={picked !== null}
                    className="p-4 rounded-xl border text-left font-mono-code text-sm font-semibold transition-all cursor-pointer disabled:cursor-default"
                    style={{
                      backgroundColor: showGreen
                        ? 'var(--emerald-soft)'
                        : showRed
                          ? 'var(--rose-soft)'
                          : 'var(--bg-surface-2)',
                      borderColor: showGreen
                        ? 'var(--emerald)'
                        : showRed
                          ? 'var(--rose)'
                          : 'var(--border-subtle)',
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: picked === question.correctIndex ? 'var(--emerald)' : 'var(--rose)' }}>
                    {picked === question.correctIndex ? 'Nice! ' : 'Oops — '}
                  </strong>
                  <InlineText text={question.explanation} />
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {mode === 'zen' && (
                    <button
                      onClick={finishZen}
                      className="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                    >
                      Finish &amp; Save
                    </button>
                  )}
                  <button
                    onClick={nextQuestion}
                    className="px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div
          className="rounded-2xl border p-8 text-center space-y-5 animate-pop-in"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
        >
          <Trophy className="w-12 h-12 mx-auto" style={{ color: 'var(--amber)' }} />
          <h2 className="font-display font-bold text-2xl">Blitz Complete!</h2>
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Score</div>
              <div className="font-display font-bold text-2xl" style={{ color: 'var(--emerald)' }}>{score}</div>
            </div>
            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Accuracy</div>
              <div className="font-display font-bold text-2xl">
                {correct}/{answered}
              </div>
            </div>
            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Max Combo</div>
              <div className="font-display font-bold text-2xl" style={{ color: 'var(--amber)' }}>{maxCombo}</div>
            </div>
          </div>
          <div className="flex justify-center gap-3">
            <button
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
            <button
              onClick={() => setPhase('idle')}
              className="px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Change Topic
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
