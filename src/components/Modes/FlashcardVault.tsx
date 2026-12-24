import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, RotateCw } from 'lucide-react';
import { FLASHCARDS } from '../../data/flashcards';
import type { FlashcardCategory } from '../../data/types';
import { todayStr, useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';

type FilterTab = 'Due Now' | 'All' | FlashcardCategory;

const FILTER_TABS: FilterTab[] = [
  'Due Now',
  'All',
  'Keywords',
  'Operators',
  'Built-in Functions',
  'Examiner Traps',
  'Algorithms & ADTs',
  'Files & OOP',
];

function previewIntervalLabel(
  progress: { interval: number; easeFactor: number; repetitions: number } | undefined,
  rating: 1 | 2 | 3 | 4
): string {
  const interval = progress?.interval ?? 0;
  const easeFactor = progress?.easeFactor ?? 2.5;
  const repetitions = progress?.repetitions ?? 0;
  if (rating === 1) return 'Today';
  if (rating === 2) {
    const d = interval === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    return `${d}d`;
  }
  if (rating === 3) {
    const d = repetitions === 0 ? 1 : repetitions === 1 ? 3 : Math.round(interval * easeFactor);
    return `${d}d`;
  }
  const d = interval === 0 ? 4 : Math.round(interval * easeFactor * 1.3);
  return `${d}d`;
}

export const FlashcardVault: React.FC = () => {
  const { state, reviewFlashcard, playSound } = useGameStore();
  const [filter, setFilter] = useState<FilterTab>('Due Now');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const today = todayStr();

  const dueCards = useMemo(
    () =>
      FLASHCARDS.filter((c) => {
        const p = state.flashcardProgress[c.id];
        return !p || p.nextReviewDate <= today;
      }),
    [state.flashcardProgress, today]
  );

  const deck = useMemo(() => {
    if (filter === 'Due Now') {
      return dueCards.length > 0 ? dueCards : FLASHCARDS;
    }
    if (filter === 'All') return FLASHCARDS;
    return FLASHCARDS.filter((c) => c.category === filter);
  }, [filter, dueCards]);

  const card = deck[index % Math.max(1, deck.length)];
  const masteredCount = FLASHCARDS.filter((c) => (state.flashcardProgress[c.id]?.interval ?? 0) >= 3).length;

  const handleRate = useCallback(
    (rating: 1 | 2 | 3 | 4) => {
      if (!card) return;
      reviewFlashcard(card.id, rating);
      playSound(rating >= 3 ? 'pass' : 'click');
      setFlipped(false);
      if (filter === 'Due Now' && dueCards.length > 1 && rating >= 2) {
        setIndex((i) => i % (dueCards.length - 1));
      } else {
        setIndex((i) => (i + 1) % deck.length);
      }
    },
    [card, reviewFlashcard, playSound, filter, dueCards.length, deck.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        handleRate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flipped, handleRate]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--violet)' }}>
            <Layers className="w-3.5 h-3.5" /> SM-2 Spaced Repetition
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mt-0.5">Flashcard Vault</h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            Mastered: <strong style={{ color: 'var(--emerald)' }}>{masteredCount}/{FLASHCARDS.length}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            Reviews: <strong>{state.totalFlashcardReviews}</strong>
          </span>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_TABS.map((t) => (
          <button
            key={t}
            onClick={() => {
              setFilter(t);
              setIndex(0);
              setFlipped(false);
            }}
            className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: filter === t ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: filter === t ? 'var(--accent)' : 'var(--border-subtle)',
              color: filter === t ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* 3D Flip Card */}
      {card && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>
              Card {(index % deck.length) + 1} of {deck.length} • {card.category} ({card.level})
            </span>
            <span className="font-mono-code">Guide {card.guideRef}</span>
          </div>

          <div
            className="perspective-1200 cursor-pointer"
            onClick={() => {
              setFlipped(!flipped);
              playSound('click');
            }}
          >
            <div
              className={`grid relative w-full min-h-[260px] transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div
                className="col-start-1 row-start-1 backface-hidden rounded-2xl border p-8 flex flex-col items-center justify-center text-center space-y-3"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
              >
                <span className="text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
                  Question
                </span>
                <h2 className="font-display font-bold text-xl sm:text-2xl max-w-xl leading-snug">
                  <InlineText text={card.front} />
                </h2>
                <div className="text-xs inline-flex items-center gap-1 pt-2" style={{ color: 'var(--text-muted)' }}>
                  <RotateCw className="w-3.5 h-3.5" /> Click card or press Space to reveal
                </div>
              </div>

              {/* Back */}
              <div
                className="col-start-1 row-start-1 backface-hidden rotate-y-180 rounded-2xl border p-8 flex flex-col items-center justify-center text-center space-y-3"
                style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--accent)', boxShadow: 'var(--shadow-card)' }}
              >
                <span className="text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--emerald-soft)', color: 'var(--emerald)' }}>
                  Answer
                </span>
                <p className="text-base sm:text-lg font-medium max-w-xl leading-relaxed">
                  <InlineText text={card.back} />
                </p>
                {card.backCode && (
                  <pre
                    className="mt-1 px-4 py-2.5 rounded-xl border font-mono-code text-xs text-left max-w-full overflow-x-auto"
                    style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)' }}
                  >
                    {card.backCode}
                  </pre>
                )}
              </div>
            </div>
          </div>

          {/* Rating Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { rating: 1 as const, label: 'Again', sub: previewIntervalLabel(state.flashcardProgress[card.id], 1), color: 'var(--rose)', bg: 'var(--rose-soft)' },
              { rating: 2 as const, label: 'Hard', sub: previewIntervalLabel(state.flashcardProgress[card.id], 2), color: 'var(--amber)', bg: 'var(--amber-soft)' },
              { rating: 3 as const, label: 'Good', sub: previewIntervalLabel(state.flashcardProgress[card.id], 3), color: 'var(--sky)', bg: 'var(--sky-soft)' },
              { rating: 4 as const, label: 'Easy', sub: previewIntervalLabel(state.flashcardProgress[card.id], 4), color: 'var(--emerald)', bg: 'var(--emerald-soft)' },
            ].map((btn) => (
              <button
                key={btn.rating}
                onClick={() => handleRate(btn.rating)}
                disabled={!flipped}
                className="p-3 rounded-xl border text-center cursor-pointer transition-opacity disabled:opacity-35"
                style={{ backgroundColor: btn.bg, borderColor: btn.color, color: btn.color }}
              >
                <div className="font-bold text-sm">
                  [{btn.rating}] {btn.label}
                </div>
                <div className="text-[10.5px] opacity-85">{btn.sub}</div>
              </button>
            ))}
          </div>
          <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Shortcuts: <code>Space</code> to flip • <code>1</code>–<code>4</code> to rate recall
          </p>
        </div>
      )}
    </div>
  );
};
