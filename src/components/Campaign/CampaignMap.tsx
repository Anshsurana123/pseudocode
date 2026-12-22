import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Bug,
  Calculator,
  CheckCircle2,
  Code2,
  Crown,
  Database,
  FileText,
  GitBranch,
  GitFork,
  Grid3x3,
  Puzzle,
  Repeat,
  Star,
  Table2,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { REALMS } from '../../data/realms';
import type { QuestType } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';

const REALM_ICONS: Record<string, React.FC<{ className?: string }>> = {
  BookOpen,
  Calculator,
  Wand2,
  GitFork,
  Repeat,
  Grid3x3,
  Boxes,
  FileText,
  TrendingUp,
  Database,
  GitBranch,
  Crown,
};

const QUEST_META: Record<QuestType, { label: string; icon: React.FC<{ className?: string }> }> = {
  lesson: { label: 'Lesson', icon: BookOpen },
  parsons: { label: 'Order', icon: Puzzle },
  bughunt: { label: 'Bug Hunt', icon: Bug },
  trace: { label: 'Trace', icon: Table2 },
  code: { label: 'Code', icon: Code2 },
};

const ACCENT_VAR: Record<string, { fg: string; bg: string }> = {
  sky: { fg: 'var(--sky)', bg: 'var(--sky-soft)' },
  emerald: { fg: 'var(--emerald)', bg: 'var(--emerald-soft)' },
  amber: { fg: 'var(--amber)', bg: 'var(--amber-soft)' },
  rose: { fg: 'var(--rose)', bg: 'var(--rose-soft)' },
  violet: { fg: 'var(--violet)', bg: 'var(--violet-soft)' },
};

export const CampaignMap: React.FC = () => {
  const {
    state,
    openQuest,
    setLevelFilter,
    completedQuestCount,
    totalQuestCount,
    totalStars,
    maxPossibleStars,
  } = useGameStore();

  const visibleRealms = REALMS.filter((r) =>
    state.levelFilter === 'all' ? true : r.level === state.levelFilter
  );

  // Recommend first incomplete quest across the curriculum
  const nextQuest = REALMS.flatMap((r) => r.quests.map((q) => ({ q, r }))).find(
    ({ q }) => !state.questProgress[q.id]?.completed
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Hero Banner */}
      <div
        className="rounded-2xl border p-6 sm:p-7 relative overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
              Cambridge 9618 • 2027–2029 Official Guide
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              Master Pseudocode from A to Z
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Journey through 12 interactive realms — from basic variables &amp; <code>DIV</code>/<code>MOD</code> to
              random access files, ADTs, recursion, and OOP inheritance. Every quest runs on a real Cambridge 9618
              engine with live step debugging, trace tables, and an Examiner Compliance Audit.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs">
              <div className="px-3.5 py-2 rounded-xl border text-center" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
                <div className="font-display font-bold text-lg leading-tight">{completedQuestCount}/{totalQuestCount}</div>
                <div style={{ color: 'var(--text-muted)' }}>Quests</div>
              </div>
              <div className="px-3.5 py-2 rounded-xl border text-center" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}>
                <div className="font-display font-bold text-lg leading-tight" style={{ color: 'var(--amber)' }}>
                  {totalStars}/{maxPossibleStars}
                </div>
                <div style={{ color: 'var(--text-muted)' }}>Stars</div>
              </div>
            </div>

            {nextQuest && (
              <button
                onClick={() => openQuest(nextQuest.q.id)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {completedQuestCount === 0 ? 'Start Quest 1' : 'Continue Quest'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          {(['all', 'AS Core', 'A-Level'] as const).map((lvl) => {
            const active = state.levelFilter === lvl;
            return (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {lvl === 'all' ? 'All 12 Realms (A–Z)' : lvl}
              </button>
            );
          })}
        </div>

        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          All realms are unlocked — follow A→Z or jump straight to your next exam topic.
        </span>
      </div>

      {/* Realm Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleRealms.map((realm) => {
          const Icon = REALM_ICONS[realm.icon] ?? BookOpen;
          const colors = ACCENT_VAR[realm.accent] ?? ACCENT_VAR.sky;
          const doneInRealm = realm.quests.filter((q) => state.questProgress[q.id]?.completed).length;
          const starsInRealm = realm.quests.reduce((s, q) => s + (state.questProgress[q.id]?.stars ?? 0), 0);
          const pct = Math.round((doneInRealm / realm.quests.length) * 100);

          return (
            <div
              key={realm.id}
              className="rounded-2xl border p-5 flex flex-col justify-between transition-all"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: doneInRealm === realm.quests.length ? 'var(--emerald)' : 'var(--border)', boxShadow: 'var(--shadow-card)' }}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: colors.bg, color: colors.fg }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono-code font-bold" style={{ color: 'var(--text-muted)' }}>
                          REALM {String(realm.order).padStart(2, '0')}
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: realm.level === 'AS Core' ? 'var(--emerald-soft)' : 'var(--violet-soft)',
                            color: realm.level === 'AS Core' ? 'var(--emerald)' : 'var(--violet)',
                          }}
                        >
                          {realm.level}
                        </span>
                      </div>
                      <h2 className="font-display font-bold text-lg leading-tight mt-0.5">{realm.title}</h2>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: 'var(--amber)' }}>
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {starsInRealm}/{realm.quests.length * 3}
                    </div>
                    <div className="text-[10.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {doneInRealm}/{realm.quests.length} done
                    </div>
                  </div>
                </div>

                <p className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {realm.tagline}
                </p>
                <div className="text-[10.5px] mt-1 font-mono-code" style={{ color: 'var(--text-muted)' }}>
                  {realm.guideSections}
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-3)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: colors.fg }}
                  />
                </div>
              </div>

              {/* Quest Chips */}
              <div className="mt-4 space-y-1.5">
                {realm.quests.map((q) => {
                  const prog = state.questProgress[q.id];
                  const meta = QUEST_META[q.type];
                  const QIcon = meta.icon;
                  const isBoss = q.type === 'code' && q.isBoss;
                  return (
                    <button
                      key={q.id}
                      onClick={() => openQuest(q.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer hover:translate-x-0.5"
                      style={{
                        backgroundColor: prog?.completed
                          ? 'var(--emerald-soft)'
                          : isBoss
                            ? 'var(--rose-soft)'
                            : 'var(--bg-surface-2)',
                        borderColor: prog?.completed
                          ? 'var(--emerald)'
                          : isBoss
                            ? 'var(--rose)'
                            : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {prog?.completed ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--emerald)' }} />
                        ) : (
                          <QIcon className="w-4 h-4 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{q.title}</div>
                          <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                            {meta.label} • +{q.xpReward} XP • ~{q.estimatedMin}m
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className="w-3 h-3"
                            style={{
                              color: n <= (prog?.stars ?? 0) ? 'var(--amber)' : 'var(--border)',
                              fill: n <= (prog?.stars ?? 0) ? 'var(--amber)' : 'transparent',
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
