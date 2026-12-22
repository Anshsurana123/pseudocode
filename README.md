# PseudoQuest 9618

An interactive, game-like web app for mastering **Cambridge International AS & A Level Computer Science (9618) Pseudocode** from A to Z — built strictly against the **2027–2029 Official Pseudocode Guide** and Paper 2 Insert built-in functions.

## Features

- **Real Cambridge 9618 Engine** (`src/engine/`):
  - Step-recording interpreter supporting all 6 primitive types (`INTEGER`, `REAL`, `CHAR`, `STRING`, `BOOLEAN`, `DATE`), 1D/2D arrays with explicit bounds, enumerated types, pointers (`^`), records, sets (`DEFINE`), `DIV`/`MOD`, `&` concatenation, `IF`/`CASE OF`, `FOR...NEXT` (`STEP`), `REPEAT...UNTIL`, `WHILE...ENDWHILE`, `PROCEDURE`/`CALL`, `FUNCTION`/`RETURNS`/`RETURN`, sticky `BYREF`/`BYVAL`, recursion, text files (`READ`/`WRITE`/`APPEND`/`EOF`), random files (`SEEK`/`GETRECORD`/`PUTRECORD`), and OOP (`CLASS`, `PRIVATE`/`PUBLIC` encapsulation, `NEW`, `INHERITS`, `SUPER`).
  - **16-Rule Examiner Audit Linter** with Guide section citations and a live 0–100% compliance score.
  - **Automatic Paper 2 Trace Table Generator** (Exam Sparse & Full-State views).
- **12 Realms & 54 Playable Quests (AS Core → A-Level)**:
  - Interactive Lessons (live playgrounds + quick-checks), Parsons block ordering puzzles, Bug Hunter challenges, Trace Table dry-run labs, and Code Arena challenges (including a Grand Synthesis Final Boss).
- **5 Extra Practice & Reference Modes**:
  - **Speed Blitz** (60s Arcade & Zen drills with `x1`–`x5` combos)
  - **Flashcard Vault** (72 SM-2 spaced-repetition cards with keyboard shortcuts)
  - **Paper 2 Exam Simulator** (2 timed mini-mocks with automated `M1`/`A1` Mark Scheme breakdown)
  - **A–Z Codex** (searchable Guide index + Python ↔ 9618 translator table + one-click *Try in Lab*)
  - **The Lab** (unrestricted Sandbox IDE with 18 runnable templates, 1D/2D array visualizers, virtual file editor, and step debugger)
- **Progress & Themes**: Persistent `localStorage` XP, 6-tier rank ladder, daily streak, stars, 16 badges, **Studio Dark / Exam Paper Light** themes, and optional Web Audio sound effects.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Useful Scripts

```bash
npm run typecheck   # TypeScript strict check
npm test            # Run all 156 automated Vitest checks
npm run build       # Build static production bundle into dist/
```

## Deploy to Vercel

This project is 100% client-side with zero backend or environment variables required.

1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new).
2. Keep the auto-detected **Vite** preset (`Build Command: npm run build`, `Output Directory: dist`).
3. Click **Deploy**.
