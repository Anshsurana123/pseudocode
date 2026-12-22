import React from 'react';
import { ArrowRight, RotateCcw, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievements';

interface VictoryModalProps {
  open: boolean;
  title: string;
  stars: 1 | 2 | 3;
  xpEarned: number;
  complianceScore?: number;
  newAchievementIds?: string[];
  onNext?: () => void;
  onRetry?: () => void;
  onClose: () => void;
  nextLabel?: string;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  open,
  title,
  stars,
  xpEarned,
  complianceScore,
  newAchievementIds = [],
  onNext,
  onRetry,
  onClose,
  nextLabel = 'Next Quest',
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div
        className="w-full max-w-md rounded-2xl border p-6 text-center animate-pop-in"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-pop)' }}
      >
        <div className="flex justify-center gap-2 mb-3">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className="w-9 h-9 transition-transform"
              style={{
                color: n <= stars ? 'var(--amber)' : 'var(--border)',
                fill: n <= stars ? 'var(--amber)' : 'transparent',
                transform: n === 2 ? 'translateY(-6px) scale(1.1)' : 'none',
              }}
            />
          ))}
        </div>

        <h2 className="font-display font-bold text-2xl">{title}</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {stars === 3
            ? 'Flawless Cambridge 9618 mastery!'
            : stars === 2
              ? 'Great work! Check Examiner Audit hints for 3 stars.'
              : 'Quest cleared! Try reducing warnings or hints for more stars.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              XP Earned
            </div>
            <div className="font-display font-bold text-xl mt-0.5" style={{ color: 'var(--emerald)' }}>
              +{xpEarned}
            </div>
          </div>
          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              9618 Compliance
            </div>
            <div
              className="font-display font-bold text-xl mt-0.5"
              style={{
                color:
                  complianceScore === undefined
                    ? 'var(--accent-text)'
                    : complianceScore >= 95
                      ? 'var(--emerald)'
                      : 'var(--amber)',
              }}
            >
              {complianceScore !== undefined ? `${complianceScore}%` : '100%'}
            </div>
          </div>
        </div>

        {newAchievementIds.length > 0 && (
          <div className="mt-4 p-3 rounded-xl border text-left" style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
            <div className="flex items-center gap-1.5 text-xs font-bold mb-1" style={{ color: 'var(--amber)' }}>
              <Trophy className="w-3.5 h-3.5" />
              Badge Unlocked!
            </div>
            {newAchievementIds.map((id) => {
              const a = ACHIEVEMENTS.find((x) => x.id === id);
              if (!a) return null;
              return (
                <div key={id} className="text-xs font-medium">
                  {a.title} <span style={{ color: 'var(--text-muted)' }}>(+{a.xpBonus} XP)</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center gap-2">
          {onRetry && (
            <button
              onClick={onRetry}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          )}
          {onNext && (
            <button
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Map
            </button>
          )}
          <button
            onClick={onNext ?? onClose}
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            {onNext ? nextLabel : 'Back to Map'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
