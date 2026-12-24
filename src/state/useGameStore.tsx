import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import { REALMS } from '../data/realms';
import type { VirtualFileInit } from '../engine/types';
import { sound } from './sound';

export type NavTab = 'map' | 'blitz' | 'flashcards' | 'exam' | 'codex' | 'lab';
export type LevelFilter = 'all' | 'AS Core' | 'A-Level';
export type ThemeMode = 'dark' | 'light';

export interface QuestProgress {
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestCompliance: number;
  hintsUsed: number;
  attempts: number;
  completedAt?: string;
}

export interface FlashcardProgress {
  interval: number; // days
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
}

export interface SandboxLaunchPayload {
  code: string;
  inputs?: string[];
  files?: VirtualFileInit[];
  title?: string;
}

export interface GameState {
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  theme: ThemeMode;
  muted: boolean;
  levelFilter: LevelFilter;
  autoConvertArrow: boolean;
  questProgress: Record<string, QuestProgress>;
  flashcardProgress: Record<string, FlashcardProgress>;
  totalFlashcardReviews: number;
  blitzHighScore: number;
  blitzBestCombo: number;
  examsCompleted: number;
  sandboxRuns: number;
  achievements: string[];
}

const STORAGE_KEY = 'pseudoquest-9618-save-v1';

export function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayStr(): string {
  return formatLocalDate(new Date());
}

function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatLocalDate(d);
}

const DEFAULT_STATE: GameState = {
  xp: 0,
  streak: 1,
  lastActiveDate: todayStr(),
  theme: 'dark',
  muted: false,
  levelFilter: 'all',
  autoConvertArrow: true,
  questProgress: {},
  flashcardProgress: {},
  totalFlashcardReviews: 0,
  blitzHighScore: 0,
  blitzBestCombo: 0,
  examsCompleted: 0,
  sandboxRuns: 0,
  achievements: [],
};

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;
    const merged: GameState = {
      ...DEFAULT_STATE,
      ...parsed,
      questProgress:
        parsed.questProgress && typeof parsed.questProgress === 'object' && !Array.isArray(parsed.questProgress)
          ? parsed.questProgress
          : {},
      flashcardProgress:
        parsed.flashcardProgress && typeof parsed.flashcardProgress === 'object' && !Array.isArray(parsed.flashcardProgress)
          ? parsed.flashcardProgress
          : {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? parsed.streak : 1,
      totalFlashcardReviews:
        typeof parsed.totalFlashcardReviews === 'number' && Number.isFinite(parsed.totalFlashcardReviews)
          ? parsed.totalFlashcardReviews
          : 0,
      blitzHighScore:
        typeof parsed.blitzHighScore === 'number' && Number.isFinite(parsed.blitzHighScore)
          ? parsed.blitzHighScore
          : 0,
      blitzBestCombo:
        typeof parsed.blitzBestCombo === 'number' && Number.isFinite(parsed.blitzBestCombo)
          ? parsed.blitzBestCombo
          : 0,
      examsCompleted:
        typeof parsed.examsCompleted === 'number' && Number.isFinite(parsed.examsCompleted)
          ? parsed.examsCompleted
          : 0,
      sandboxRuns:
        typeof parsed.sandboxRuns === 'number' && Number.isFinite(parsed.sandboxRuns)
          ? parsed.sandboxRuns
          : 0,
    };
    // Update daily streak
    const today = todayStr();
    if (merged.lastActiveDate !== today) {
      if (merged.lastActiveDate === yesterdayStr()) {
        merged.streak = (merged.streak || 0) + 1;
      } else {
        merged.streak = 1;
      }
      merged.lastActiveDate = today;
    }
    return merged;
  } catch {
    return DEFAULT_STATE;
  }
}

export interface CompleteQuestResult {
  xpEarned: number;
  newAchievements: string[];
}

interface GameContextValue {
  state: GameState;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  activeQuestId: string | null;
  openQuest: (questId: string) => void;
  closeQuest: () => void;
  sandboxPayload: SandboxLaunchPayload | null;
  openInLab: (payload: SandboxLaunchPayload) => void;
  clearSandboxPayload: () => void;
  toggleTheme: () => void;
  toggleMute: () => void;
  setLevelFilter: (f: LevelFilter) => void;
  toggleAutoConvertArrow: () => void;
  completeQuest: (
    questId: string,
    stars: 1 | 2 | 3,
    complianceScore: number,
    hintsUsed: number,
    baseXp: number
  ) => CompleteQuestResult;
  recordBlitzScore: (score: number, maxCombo: number, xpGain: number) => string[];
  reviewFlashcard: (cardId: string, rating: 1 | 2 | 3 | 4) => string[];
  recordExamSubmit: (xpGain: number) => string[];
  recordSandboxRun: () => string[];
  totalStars: number;
  maxPossibleStars: number;
  completedQuestCount: number;
  totalQuestCount: number;
  resetProgress: () => void;
  playSound: (kind: 'click' | 'step' | 'pass' | 'error' | 'victory' | 'combo', arg?: number) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function checkAndUnlockAchievements(next: GameState): { updated: GameState; newlyUnlocked: string[]; bonusXp: number } {
  const newlyUnlocked: string[] = [];
  let bonusXp = 0;
  const has = (id: string) => next.achievements.includes(id);

  const unlock = (id: string) => {
    if (has(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    next.achievements = [...next.achievements, id];
    newlyUnlocked.push(id);
    bonusXp += def.xpBonus;
  };

  const completedIds = Object.entries(next.questProgress)
    .filter(([, p]) => p.completed)
    .map(([id]) => id);

  if (completedIds.length >= 1) unlock('first-quest');

  const hasThreeStarCode = Object.entries(next.questProgress).some(([id, p]) => {
    const q = REALMS.flatMap((r) => r.quests).find((x) => x.id === id);
    return q?.type === 'code' && p.stars === 3 && p.bestCompliance === 100;
  });
  if (hasThreeStarCode) unlock('clean-coder');

  const countByType = (t: string) =>
    completedIds.filter((id) => REALMS.flatMap((r) => r.quests).find((q) => q.id === id)?.type === t).length;

  if (countByType('bughunt') >= 3) unlock('bug-squash-3');
  if (countByType('trace') >= 3) unlock('trace-master-3');
  if (countByType('parsons') >= 3) unlock('parsons-3');

  const completedRealms = REALMS.filter((r) =>
    r.quests.every((q) => next.questProgress[q.id]?.completed)
  );
  if (completedRealms.length >= 4) unlock('as-core-half');

  const asRealms = REALMS.filter((r) => r.order <= 8);
  if (asRealms.every((r) => r.quests.every((q) => next.questProgress[q.id]?.completed))) {
    unlock('as-core-master');
  }
  if (completedRealms.some((r) => r.id === 'realm-09')) unlock('algorithm-ace');
  if (completedRealms.some((r) => r.id === 'realm-11')) unlock('adt-architect');
  if (next.questProgress['r12-q4-boss']?.completed) unlock('boss-slayer');

  if (next.blitzHighScore >= 10) unlock('blitz-10');
  if (next.blitzBestCombo >= 8) unlock('blitz-combo-5');
  if (next.totalFlashcardReviews >= 10) unlock('flashcard-10');
  if (next.examsCompleted >= 1) unlock('exam-taker');
  if (next.sandboxRuns >= 1) unlock('sandbox-explorer');

  const totalStars = Object.values(next.questProgress).reduce((sum, p) => sum + p.stars, 0);
  if (totalStars >= 30) unlock('star-collector-30');

  if (bonusXp > 0) next.xp += bonusXp;
  return { updated: next, newlyUnlocked, bonusXp };
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GameState>(loadState);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const updateState = useCallback((updater: (prev: GameState) => GameState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  const [activeTab, setActiveTabState] = useState<NavTab>('map');
  const [activeQuestId, setActiveQuestId] = useState<string | null>(null);
  const [sandboxPayload, setSandboxPayload] = useState<SandboxLaunchPayload | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const playSound = useCallback(
    (kind: 'click' | 'step' | 'pass' | 'error' | 'victory' | 'combo', arg = 1) => {
      switch (kind) {
        case 'click':
          sound.click(state.muted);
          break;
        case 'step':
          sound.step(state.muted);
          break;
        case 'pass':
          sound.pass(state.muted);
          break;
        case 'error':
          sound.error(state.muted);
          break;
        case 'victory':
          sound.victory(state.muted);
          break;
        case 'combo':
          sound.combo(state.muted, arg);
          break;
      }
    },
    [state.muted]
  );

  const setActiveTab = useCallback(
    (tab: NavTab) => {
      sound.click(state.muted);
      setActiveQuestId(null);
      setActiveTabState(tab);
    },
    [state.muted]
  );

  const openQuest = useCallback(
    (questId: string) => {
      sound.click(state.muted);
      setActiveQuestId(questId);
      setActiveTabState('map');
    },
    [state.muted]
  );

  const closeQuest = useCallback(() => {
    sound.click(state.muted);
    setActiveQuestId(null);
  }, [state.muted]);

  const openInLab = useCallback(
    (payload: SandboxLaunchPayload) => {
      sound.click(state.muted);
      setSandboxPayload(payload);
      setActiveQuestId(null);
      setActiveTabState('lab');
    },
    [state.muted]
  );

  const clearSandboxPayload = useCallback(() => setSandboxPayload(null), []);

  const toggleTheme = useCallback(() => {
    updateState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, [updateState]);

  const toggleMute = useCallback(() => {
    updateState((prev) => ({ ...prev, muted: !prev.muted }));
  }, [updateState]);

  const setLevelFilter = useCallback((f: LevelFilter) => {
    updateState((prev) => ({ ...prev, levelFilter: f }));
  }, [updateState]);

  const toggleAutoConvertArrow = useCallback(() => {
    updateState((prev) => ({ ...prev, autoConvertArrow: !prev.autoConvertArrow }));
  }, [updateState]);

  const completeQuest = useCallback(
    (
      questId: string,
      stars: 1 | 2 | 3,
      complianceScore: number,
      hintsUsed: number,
      baseXp: number
    ): CompleteQuestResult => {
      const prev = stateRef.current;
      const existing = prev.questProgress[questId];
      const firstTime = !existing?.completed;
      const starBonus = stars - (existing?.stars ?? 0) > 0 ? (stars - (existing?.stars ?? 0)) * 20 : 0;
      let xpEarned = firstTime ? baseXp + stars * 15 : starBonus > 0 ? starBonus : 15;

      const next: GameState = {
        ...prev,
        xp: prev.xp + xpEarned,
        lastActiveDate: todayStr(),
        questProgress: {
          ...prev.questProgress,
          [questId]: {
            completed: true,
            stars: Math.max(existing?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
            bestCompliance: Math.max(existing?.bestCompliance ?? 0, complianceScore),
            hintsUsed: firstTime ? hintsUsed : Math.min(existing?.hintsUsed ?? hintsUsed, hintsUsed),
            attempts: (existing?.attempts ?? 0) + 1,
            completedAt: todayStr(),
          },
        },
      };
      const ach = checkAndUnlockAchievements(next);
      xpEarned += ach.bonusXp;
      stateRef.current = ach.updated;
      setState(ach.updated);
      return { xpEarned, newAchievements: ach.newlyUnlocked };
    },
    []
  );

  const recordBlitzScore = useCallback((score: number, maxCombo: number, xpGain: number): string[] => {
    const prev = stateRef.current;
    const next: GameState = {
      ...prev,
      xp: prev.xp + xpGain,
      blitzHighScore: Math.max(prev.blitzHighScore, score),
      blitzBestCombo: Math.max(prev.blitzBestCombo, maxCombo),
    };
    const ach = checkAndUnlockAchievements(next);
    stateRef.current = ach.updated;
    setState(ach.updated);
    return ach.newlyUnlocked;
  }, []);

  const reviewFlashcard = useCallback((cardId: string, rating: 1 | 2 | 3 | 4): string[] => {
    const prev = stateRef.current;
    const cur = prev.flashcardProgress[cardId] ?? {
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewDate: todayStr(),
    };
    let interval = 1;
    let repetitions = cur.repetitions;
    let easeFactor = cur.easeFactor;

    if (rating === 1) {
      // Again
      repetitions = 0;
      interval = 0;
    } else if (rating === 2) {
      // Hard
      interval = cur.interval === 0 ? 1 : Math.max(1, Math.round(cur.interval * 1.2));
      easeFactor = Math.max(1.3, easeFactor - 0.15);
      repetitions += 1;
    } else if (rating === 3) {
      // Good
      if (repetitions === 0) interval = 1;
      else if (repetitions === 1) interval = 3;
      else interval = Math.round(cur.interval * easeFactor);
      repetitions += 1;
    } else {
      // Easy
      interval = cur.interval === 0 ? 4 : Math.round(cur.interval * easeFactor * 1.3);
      easeFactor = easeFactor + 0.15;
      repetitions += 1;
    }

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + interval);
    const nextReviewDate = formatLocalDate(nextDate);

    const next: GameState = {
      ...prev,
      xp: prev.xp + (rating >= 3 ? 8 : 4),
      totalFlashcardReviews: prev.totalFlashcardReviews + 1,
      flashcardProgress: {
        ...prev.flashcardProgress,
        [cardId]: { interval, easeFactor, repetitions, nextReviewDate },
      },
    };
    const ach = checkAndUnlockAchievements(next);
    stateRef.current = ach.updated;
    setState(ach.updated);
    return ach.newlyUnlocked;
  }, []);

  const recordExamSubmit = useCallback((xpGain: number): string[] => {
    const prev = stateRef.current;
    const next: GameState = {
      ...prev,
      xp: prev.xp + xpGain,
      examsCompleted: prev.examsCompleted + 1,
    };
    const ach = checkAndUnlockAchievements(next);
    stateRef.current = ach.updated;
    setState(ach.updated);
    return ach.newlyUnlocked;
  }, []);

  const recordSandboxRun = useCallback((): string[] => {
    const prev = stateRef.current;
    if (prev.sandboxRuns >= 1) return [];
    const next: GameState = { ...prev, sandboxRuns: prev.sandboxRuns + 1 };
    const ach = checkAndUnlockAchievements(next);
    stateRef.current = ach.updated;
    setState(ach.updated);
    return ach.newlyUnlocked;
  }, []);

  const resetProgress = useCallback(() => {
    const prev = stateRef.current;
    const next: GameState = { ...DEFAULT_STATE, theme: prev.theme, muted: prev.muted };
    stateRef.current = next;
    setState(next);
    setActiveQuestId(null);
  }, []);

  const totalQuestCount = REALMS.reduce((s, r) => s + r.quests.length, 0);
  const maxPossibleStars = totalQuestCount * 3;
  const totalStars = Object.values(state.questProgress).reduce((s, p) => s + p.stars, 0);
  const completedQuestCount = Object.values(state.questProgress).filter((p) => p.completed).length;

  return (
    <GameContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        activeQuestId,
        openQuest,
        closeQuest,
        sandboxPayload,
        openInLab,
        clearSandboxPayload,
        toggleTheme,
        toggleMute,
        setLevelFilter,
        toggleAutoConvertArrow,
        completeQuest,
        recordBlitzScore,
        reviewFlashcard,
        recordExamSubmit,
        recordSandboxRun,
        totalStars,
        maxPossibleStars,
        completedQuestCount,
        totalQuestCount,
        resetProgress,
        playSound,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGameStore(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameStore must be used inside GameProvider');
  return ctx;
}
