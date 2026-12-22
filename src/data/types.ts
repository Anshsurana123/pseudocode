import type { TestCase, VirtualFileInit } from '../engine/types';

export type SyllabusLevel = 'AS Core' | 'A-Level';

export type QuestType = 'lesson' | 'parsons' | 'bughunt' | 'trace' | 'code';

export interface LessonCard {
  title: string;
  body: string;
  guideRef?: string;
  codeExample?: string;
  pythonCompare?: {
    python: string;
    cambridge: string;
    note?: string;
  };
  trap?: string;
}

export interface QuickCheckQuestion {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BaseQuest {
  id: string;
  realmId: string;
  type: QuestType;
  title: string;
  subtitle: string;
  xpReward: number;
  level: SyllabusLevel;
  guideRef: string;
  estimatedMin: number;
}

export interface LessonQuest extends BaseQuest {
  type: 'lesson';
  cards: LessonCard[];
  playgroundCode: string;
  playgroundInputs?: string[];
  playgroundFiles?: VirtualFileInit[];
  quickCheck: QuickCheckQuestion[];
}

export interface ParsonsLine {
  id: string;
  text: string;
  expectedIndent: number; // multiples of 3 spaces (0, 1, 2, ...)
  distractor?: boolean;
}

export interface ParsonsQuest extends BaseQuest {
  type: 'parsons';
  prompt: string;
  lines: ParsonsLine[]; // stored in canonical correct order; UI deterministically scrambles
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  testCases: TestCase[];
  hints: string[];
}

export interface BugHuntQuest extends BaseQuest {
  type: 'bughunt';
  prompt: string;
  buggyCode: string;
  buggyLines: number[]; // 1-based line numbers with planted bugs
  fixedSolution: string;
  bugExplanation: string;
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  testCases: TestCase[];
  hints: string[];
  requireCleanLint?: boolean;
}

export interface TraceQuest extends BaseQuest {
  type: 'trace';
  prompt: string;
  code: string;
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  watchColumns: string[];
  mode: 'sparse' | 'full';
  // Coordinates inside the generated trace table (0-based row index, column name)
  blankCells: { row: number; col: string }[];
  hints: string[];
}

export interface CodeQuest extends BaseQuest {
  type: 'code';
  isBoss?: boolean;
  prompt: string;
  starterCode: string;
  referenceSolution: string;
  testCases: TestCase[];
  hints: [string, string, string];
  initialFiles?: VirtualFileInit[];
  defaultInputs?: string[];
  specBullets: string[];
}

export type Quest = LessonQuest | ParsonsQuest | BugHuntQuest | TraceQuest | CodeQuest;

export interface Realm {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  tagline: string;
  level: SyllabusLevel;
  accent: 'sky' | 'emerald' | 'amber' | 'rose' | 'violet';
  guideSections: string;
  icon: string; // lucide icon name
  quests: Quest[];
}

// A-Z Codex
export type CodexCategory =
  | 'Keyword'
  | 'Operator'
  | 'Data Type'
  | 'Built-in Function'
  | 'File Handling'
  | 'OOP'
  | 'UDT & ADT';

export interface CodexEntry {
  id: string;
  term: string;
  category: CodexCategory;
  level: SyllabusLevel;
  guideRef: string;
  syntax: string;
  summary: string;
  trap?: string;
  pythonEquivalent?: string;
  exampleCode: string;
  exampleInputs?: string[];
  exampleFiles?: VirtualFileInit[];
}

// Flashcards
export type FlashcardCategory =
  | 'Keywords'
  | 'Operators'
  | 'Built-in Functions'
  | 'Examiner Traps'
  | 'Algorithms & ADTs'
  | 'Files & OOP';

export interface Flashcard {
  id: string;
  front: string;
  frontCode?: string;
  back: string;
  backCode?: string;
  category: FlashcardCategory;
  level: SyllabusLevel;
  guideRef: string;
}

// Sandbox Templates
export interface SandboxTemplate {
  id: string;
  title: string;
  category: string;
  level: SyllabusLevel;
  guideRef: string;
  description: string;
  code: string;
  inputs?: string[];
  files?: VirtualFileInit[];
}

// Exam Simulator
export interface MarkSchemePoint {
  code: string; // e.g. M1, A1
  description: string;
  check: 'test_pass' | 'lint_clean' | 'keyword' | 'trace_pass';
  keyword?: string;
  points: number;
}

export interface ExamTask {
  id: string;
  label: string; // e.g. "Question 1(a)"
  marks: number;
  type: 'code' | 'trace' | 'audit';
  prompt: string;
  code?: string;
  starterCode?: string;
  referenceSolution?: string;
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  watchColumns?: string[];
  blankCells?: { row: number; col: string }[];
  testCases?: TestCase[];
  markScheme: MarkSchemePoint[];
}

export interface ExamPaper {
  id: string;
  title: string;
  paperCode: string;
  durationMinutes: number;
  totalMarks: number;
  description: string;
  tasks: ExamTask[];
}

// Achievements & Ranks
export interface RankTier {
  level: number;
  name: string;
  minXp: number;
  badgeColor: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpBonus: number;
}
