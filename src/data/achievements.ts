import type { AchievementDef, RankTier } from './types';

export const RANK_TIERS: RankTier[] = [
  { level: 1, name: 'Novice Scripter', minXp: 0, badgeColor: 'sky' },
  { level: 2, name: 'Syntax Apprentice', minXp: 300, badgeColor: 'emerald' },
  { level: 3, name: 'Loop Tactician', minXp: 850, badgeColor: 'amber' },
  { level: 4, name: 'Array Architect', minXp: 1650, badgeColor: 'violet' },
  { level: 5, name: 'Paper 2 Sentinel', minXp: 2800, badgeColor: 'rose' },
  { level: 6, name: '9618 Grandmaster', minXp: 4200, badgeColor: 'amber' },
];

export function getRankForXp(xp: number): { current: RankTier; next: RankTier | null; progressPct: number } {
  let current = RANK_TIERS[0];
  let next: RankTier | null = null;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const span = next.minXp - current.minXp;
  const pct = Math.max(0, Math.min(100, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPct: pct };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-quest',
    title: 'First Arrow Drawn',
    description: 'Complete your very first quest in PseudoQuest 9618.',
    icon: 'Compass',
    xpBonus: 50,
  },
  {
    id: 'clean-coder',
    title: 'Examiner’s Favourite',
    description: 'Earn 3 stars on any coding quest with 100% Cambridge Compliance.',
    icon: 'ShieldCheck',
    xpBonus: 75,
  },
  {
    id: 'bug-squash-3',
    title: 'Bug Exterminator',
    description: 'Fix 3 Bug Hunter quests.',
    icon: 'Bug',
    xpBonus: 75,
  },
  {
    id: 'trace-master-3',
    title: 'Human CPU',
    description: 'Complete 3 Trace Table dry-runs accurately.',
    icon: 'Table2',
    xpBonus: 80,
  },
  {
    id: 'parsons-3',
    title: 'Block Mason',
    description: 'Assemble 3 Parsons ordering challenges.',
    icon: 'Puzzle',
    xpBonus: 60,
  },
  {
    id: 'as-core-half',
    title: 'AS Level Halfway',
    description: 'Complete 4 full Realms.',
    icon: 'Map',
    xpBonus: 120,
  },
  {
    id: 'as-core-master',
    title: 'AS Paper 2 Ready',
    description: 'Complete all 8 AS Core Realms (1–8).',
    icon: 'Award',
    xpBonus: 250,
  },
  {
    id: 'algorithm-ace',
    title: 'Algorithm Arena Champion',
    description: 'Clear every quest in Realm 9 (Searching & Sorting).',
    icon: 'TrendingUp',
    xpBonus: 150,
  },
  {
    id: 'adt-architect',
    title: 'Pointer & ADT Sage',
    description: 'Clear Realm 11 (Stack, Queue, Linked List, Tree & Recursion).',
    icon: 'GitBranch',
    xpBonus: 180,
  },
  {
    id: 'boss-slayer',
    title: 'OOP Summit Victor',
    description: 'Defeat the Grand Synthesis Final Boss in Realm 12.',
    icon: 'Crown',
    xpBonus: 300,
  },
  {
    id: 'blitz-10',
    title: 'Lightning Reflexes',
    description: 'Answer 10+ questions correctly in a Speed Blitz round.',
    icon: 'Zap',
    xpBonus: 80,
  },
  {
    id: 'blitz-combo-5',
    title: 'Unstoppable Streak',
    description: 'Reach a x5 combo multiplier in Speed Blitz.',
    icon: 'Flame',
    xpBonus: 90,
  },
  {
    id: 'flashcard-10',
    title: 'Active Recaller',
    description: 'Review 10 flashcards in the Flashcard Vault.',
    icon: 'Brain',
    xpBonus: 60,
  },
  {
    id: 'exam-taker',
    title: 'Mock Exam Veteran',
    description: 'Submit a timed Cambridge Paper 2 Mini-Mock Exam.',
    icon: 'GraduationCap',
    xpBonus: 150,
  },
  {
    id: 'sandbox-explorer',
    title: 'Lab Alchemist',
    description: 'Run your own experiment in The Lab.',
    icon: 'FlaskConical',
    xpBonus: 40,
  },
  {
    id: 'star-collector-30',
    title: 'Constellation',
    description: 'Collect 30 total stars across quests.',
    icon: 'Sparkles',
    xpBonus: 200,
  },
];
