import React, { useState } from 'react';
import {
  BookMarked,
  Flame,
  FlaskConical,
  GraduationCap,
  Layers,
  Map as MapIcon,
  Menu,
  Moon,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, getRankForXp } from '../../data/achievements';
import { useGameStore, type NavTab } from '../../state/useGameStore';

interface NavItem {
  id: NavTab;
  label: string;
  sublabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'map', label: 'Campaign Map', sublabel: '12 Realms • A–Z', icon: MapIcon },
  { id: 'blitz', label: 'Speed Blitz', sublabel: 'Arcade Drills', icon: Zap },
  { id: 'flashcards', label: 'Flashcard Vault', sublabel: 'SM-2 Recall', icon: Layers },
  { id: 'exam', label: 'Exam Simulator', sublabel: 'Paper 2 Mocks', icon: GraduationCap },
  { id: 'codex', label: 'A–Z Codex', sublabel: 'Official Guide', icon: BookMarked },
  { id: 'lab', label: 'The Lab', sublabel: 'Sandbox IDE', icon: FlaskConical },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeTab,
    setActiveTab,
    activeQuestId,
    toggleTheme,
    toggleMute,
    totalStars,
    completedQuestCount,
    totalQuestCount,
  } = useGameStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);

  const rankInfo = getRankForXp(state.xp);

  const handleNav = (id: NavTab) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      {/* Mobile Header */}
      <header
        className="md:hidden flex items-center justify-between px-4 py-3 border-b sticky top-0 z-40"
        style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg border"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-display font-bold text-base tracking-tight">PseudoQuest 9618</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}>
            {state.xp} XP
          </span>
          <button onClick={toggleTheme} className="p-1.5 rounded-lg" aria-label="Toggle theme">
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-0 top-[53px] z-30 flex' : 'hidden'
        } md:flex md:sticky md:top-0 md:h-screen w-full md:w-[248px] shrink-0 flex-col border-r`}
        style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        {/* Brand */}
        <div className="hidden md:flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-mono-code font-bold text-base shadow-sm"
            style={{ backgroundColor: 'var(--accent)', color: state.theme === 'dark' ? '#08111e' : '#ffffff' }}
          >
            ←
          </div>
          <div>
            <div className="font-display font-bold text-[15px] leading-tight tracking-tight">PseudoQuest</div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Cambridge 9618 • 2027–29
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer"
                style={{
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                  border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                }}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold leading-tight">{item.label}</div>
                  <div className="text-[11px] opacity-75 truncate">{item.sublabel}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom Progress & Controls */}
        <div className="p-3 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Mastery
              </span>
              <span className="text-xs font-bold" style={{ color: 'var(--accent-text)' }}>
                {completedQuestCount}/{totalQuestCount}
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-3)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.round((completedQuestCount / Math.max(1, totalQuestCount)) * 100)}%`,
                  backgroundColor: 'var(--emerald)',
                }}
              />
            </div>
            <button
              onClick={() => setBadgesOpen(true)}
              className="mt-2.5 w-full flex items-center justify-between text-xs font-medium px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }}
            >
              <span className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
                Badges
              </span>
              <span className="font-bold">
                {state.achievements.length}/{ACHIEVEMENTS.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-lg border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
              title="Switch Studio Dark / Exam Paper Light theme"
            >
              {state.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" /> Exam Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" /> Studio Dark
                </>
              )}
            </button>
            <button
              onClick={toggleMute}
              className="p-2 rounded-lg border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                color: state.muted ? 'var(--text-muted)' : 'var(--accent-text)',
              }}
              aria-label={state.muted ? 'Unmute sounds' : 'Mute sounds'}
              title={state.muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {state.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Top HUD */}
        <header
          className="hidden md:flex items-center justify-between px-6 py-3 border-b sticky top-0 z-20"
          style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              <span className="text-sm font-semibold">{rankInfo.current.name}</span>
            </div>
            <div className="flex items-center gap-2 w-44">
              <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-3)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${rankInfo.progressPct}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
              <span className="text-xs font-mono-code font-semibold whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                {state.xp} XP
              </span>
            </div>
            {rankInfo.next && (
              <span className="text-[11px] hidden lg:inline" style={{ color: 'var(--text-muted)' }}>
                {rankInfo.next.minXp - state.xp} XP to {rankInfo.next.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {activeQuestId && (
              <span className="text-[11px] px-2.5 py-1 rounded-full font-semibold" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
                Quest Active
              </span>
            )}
            <div
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              title="Daily study streak"
            >
              <Flame className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
              <span>{state.streak}d streak</span>
            </div>
            <div
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              title="Total mastery stars earned"
            >
              <Star className="w-3.5 h-3.5 fill-current" style={{ color: 'var(--amber)' }} />
              <span>{totalStars}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Achievements Modal */}
      {badgesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setBadgesOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl border p-6 animate-pop-in"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-pop)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-xl">Achievements & Badges</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {state.achievements.length} of {ACHIEVEMENTS.length} unlocked
                </p>
              </div>
              <button
                onClick={() => setBadgesOpen(false)}
                className="p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = state.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className="p-3.5 rounded-xl border transition-opacity"
                    style={{
                      borderColor: unlocked ? 'var(--amber)' : 'var(--border-subtle)',
                      backgroundColor: unlocked ? 'var(--amber-soft)' : 'var(--bg-surface-2)',
                      opacity: unlocked ? 1 : 0.6,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm">{ach.title}</div>
                      <span className="text-[11px] font-bold shrink-0" style={{ color: unlocked ? 'var(--amber)' : 'var(--text-muted)' }}>
                        +{ach.xpBonus} XP
                      </span>
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {ach.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
