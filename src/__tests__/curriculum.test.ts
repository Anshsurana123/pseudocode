import { describe, expect, it } from 'vitest';
import { buildTraceTable, computeStructuralIndents, executePseudocode, gradeSolution, lintPseudocode, parsePseudocode } from '../engine';
import { ALL_QUESTS, REALMS } from '../data/realms';
import { SANDBOX_TEMPLATES } from '../data/sandboxTemplates';
import { CODEX_ENTRIES } from '../data/codex';
import { EXAM_PAPERS } from '../data/examPapers';

describe('Full Curriculum Automated Audit', () => {
  it('has 12 complete realms with 50+ quests', () => {
    expect(REALMS.length).toBe(12);
    expect(ALL_QUESTS.length).toBeGreaterThanOrEqual(50);
  });

  for (const realm of REALMS) {
    describe(`Realm ${realm.order}: ${realm.title}`, () => {
      for (const quest of realm.quests) {
        if (quest.type === 'code') {
          it(`[Code] ${quest.id} referenceSolution passes 100% tests & >=95% lint`, () => {
            const g = gradeSolution(quest.referenceSolution, quest.testCases, 0, { seed: 42 });
            if (!g.passed) {
              console.error(quest.id, 'FAIL:', g.results, g.execution.errors);
            }
            expect(g.passed).toBe(true);
            if (g.lint.complianceScore < 95) {
              console.error(quest.id, 'LINT:', g.lint.issues);
            }
            expect(g.lint.complianceScore).toBeGreaterThanOrEqual(95);
          });
        }

        if (quest.type === 'parsons') {
          it(`[Parsons] ${quest.id} canonical order passes all tests`, () => {
            const nonDistractors = quest.lines.filter((l) => !l.distractor);
            const assembled = nonDistractors
              .map((l) => '   '.repeat(l.expectedIndent) + l.text)
              .join('\n');
            const g = gradeSolution(assembled, quest.testCases, 0, { seed: 42 });
            if (!g.passed) {
              console.error(quest.id, 'PARSONS FAIL:', g.results, g.execution.errors);
            }
            expect(g.passed).toBe(true);
            if (g.lint.errorCount > 0 || g.lint.warningCount > 0) {
              console.error(quest.id, 'PARSONS LINT:', g.lint.issues);
            }
            expect(g.lint.errorCount).toBe(0);
            expect(g.lint.warningCount).toBe(0);
            expect(computeStructuralIndents(nonDistractors.map((l) => l.text))).toEqual(
              nonDistractors.map((l) => l.expectedIndent)
            );
          });
        }

        if (quest.type === 'bughunt') {
          it(`[BugHunt] ${quest.id} buggy code fails/lints and fixedSolution passes 100%`, () => {
            const bugG = gradeSolution(quest.buggyCode, quest.testCases, 0, { seed: 42 });
            const hasBugSignal = !bugG.passed || bugG.lint.issues.length > 0;
            expect(hasBugSignal).toBe(true);

            const fixG = gradeSolution(quest.fixedSolution, quest.testCases, 0, { seed: 42 });
            if (!fixG.passed) {
              console.error(quest.id, 'BUGFIX FAIL:', fixG.results, fixG.execution.errors);
            }
            expect(fixG.passed).toBe(true);
            expect(fixG.lint.complianceScore).toBeGreaterThanOrEqual(95);
            if (quest.requireCleanLint) {
              expect(fixG.lint.errorCount).toBe(0);
              expect(fixG.lint.warningCount).toBe(0);
            }
          });
        }

        if (quest.type === 'trace') {
          it(`[Trace] ${quest.id} builds valid table & all blankCells are in bounds`, () => {
            const exec = executePseudocode(quest.code, {
              inputs: quest.inputs ?? [],
              initialFiles: quest.initialFiles,
              seed: 42,
            });
            expect(exec.ok).toBe(true);
            const table = buildTraceTable(exec.steps, quest.watchColumns);
            const rows = quest.mode === 'full' ? table.fullRows : table.rows;
            expect(rows.length).toBeGreaterThan(0);
            for (const bc of quest.blankCells) {
              if (bc.row < 0 || bc.row >= rows.length || !rows[bc.row].cells[bc.col]) {
                console.error(
                  `Trace ${quest.id} invalid blankCell:`,
                  bc,
                  'rows count:',
                  rows.length,
                  'sample rows:',
                  rows.map((r, idx) => ({ idx, line: r.line, cells: r.cells }))
                );
              }
              expect(bc.row).toBeGreaterThanOrEqual(0);
              expect(bc.row).toBeLessThan(rows.length);
              expect(quest.watchColumns).toContain(bc.col);
              expect(rows[bc.row].cells[bc.col]).not.toBe('');
            }
          });
        }

        if (quest.type === 'lesson') {
          it(`[Lesson] ${quest.id} playground runs cleanly`, () => {
            const exec = executePseudocode(quest.playgroundCode, {
              inputs: quest.playgroundInputs ?? [],
              initialFiles: quest.playgroundFiles,
              seed: 42,
            });
            if (!exec.ok) console.error(quest.id, exec.errors);
            expect(exec.ok).toBe(true);
          });
        }
      }
    });
  }

  describe('Sandbox Templates', () => {
    for (const tpl of SANDBOX_TEMPLATES) {
      it(`Template "${tpl.title}" runs with zero errors`, () => {
        const exec = executePseudocode(tpl.code, {
          inputs: tpl.inputs ?? [],
          initialFiles: tpl.files,
          seed: 42,
        });
        if (!exec.ok) console.error(tpl.id, exec.errors);
        expect(exec.ok).toBe(true);
      });
    }
  });

  describe('A-Z Codex Examples', () => {
    for (const entry of CODEX_ENTRIES) {
      it(`Codex "${entry.term}" parses & runs cleanly`, () => {
        const p = parsePseudocode(entry.exampleCode);
        if (p.errors.length > 0) console.error(entry.id, p.errors);
        expect(p.errors).toEqual([]);
        const exec = executePseudocode(entry.exampleCode, {
          inputs: entry.exampleInputs ?? [],
          initialFiles: entry.exampleFiles,
          seed: 42,
        });
        if (!exec.ok) console.error(entry.id, exec.errors);
        expect(exec.ok).toBe(true);
      });
    }
  });

  describe('Mock Exam Papers', () => {
    for (const paper of EXAM_PAPERS) {
      for (const task of paper.tasks) {
        if ((task.type === 'code' || task.type === 'audit') && task.referenceSolution && task.testCases) {
          it(`Exam ${paper.id}/${task.id} referenceSolution passes 100%`, () => {
            const g = gradeSolution(task.referenceSolution!, task.testCases!, 0, { seed: 42 });
            if (!g.passed) console.error(task.id, g.results, g.execution.errors);
            expect(g.passed).toBe(true);
            expect(lintPseudocode(task.referenceSolution!).complianceScore).toBeGreaterThanOrEqual(95);
          });
        }
        if (task.type === 'trace' && task.code && task.watchColumns && task.blankCells) {
          it(`Exam ${paper.id}/${task.id} trace blanks are valid & non-empty`, () => {
            const exec = executePseudocode(task.code!, {
              inputs: task.inputs ?? [],
              initialFiles: task.initialFiles,
              seed: 42,
            });
            expect(exec.ok).toBe(true);
            const table = buildTraceTable(exec.steps, task.watchColumns);
            for (const bc of task.blankCells!) {
              if (!table.rows[bc.row] || !table.rows[bc.row].cells[bc.col]) {
                console.error(
                  `Exam trace ${task.id} invalid:`,
                  bc,
                  table.rows.map((r, idx) => ({ idx, cells: r.cells }))
                );
              }
              expect(bc.row).toBeLessThan(table.rows.length);
              expect(table.rows[bc.row].cells[bc.col]).not.toBe('');
            }
          });
        }
      }
    }
  });
});
