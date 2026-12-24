export * from './types';
export { tokenize, KEYWORDS, BUILTIN_FUNCTIONS, DATA_TYPE_KEYWORDS } from './lexer';
export { parsePseudocode } from './parser';
export { executePseudocode, type RunOptions } from './interpreter';
export { lintPseudocode } from './linter';
export { buildTraceTable } from './traceTable';
export { computeStructuralIndents } from './parsons';
export { formatValue, formatValueForInspector, createSeededRandom } from './builtins';

import { executePseudocode } from './interpreter';
import { lintPseudocode } from './linter';
import type { GradeResult, TestCase, TestCaseResult } from './types';

function normalizeOut(s: string): string {
  return s.replace(/\r/g, '').trim().replace(/\s+/g, ' ');
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function gradeSolution(
  source: string,
  testCases: TestCase[],
  hintsUsed = 0,
  options: { seed?: number; minComplianceForTwoStars?: number } = {}
): GradeResult {
  const lint = lintPseudocode(source);
  const results: TestCaseResult[] = [];
  let lastExec = testCases.length === 0 ? executePseudocode(source, { seed: options.seed ?? 42 }) : null;
  let visibleExec: typeof lastExec = null;

  for (const tc of testCases) {
    const exec = executePseudocode(source, {
      inputs: tc.inputs ?? [],
      initialFiles: tc.initialFiles,
      seed: options.seed ?? 42,
    });
    lastExec = exec;
    if (!tc.hidden && visibleExec === null) {
      visibleExec = exec;
    }

    if (!exec.ok) {
      results.push({
        id: tc.id,
        label: tc.label,
        passed: false,
        actualOutput: exec.outputs,
        expectedOutput: tc.expectedOutputs,
        reason: exec.errors[0]?.message ?? 'Execution error.',
        hidden: tc.hidden,
      });
      continue;
    }

    let passed = true;
    const reasons: string[] = [];

    // Keyword requirements (e.g. must use CASE OF, REPEAT, FOR, etc.)
    if (tc.mustContainKeywords && tc.mustContainKeywords.length > 0) {
      const stripped = source
        .replace(/\/\/[^\n]*/g, '')
        .replace(/"[^"]*"/g, '')
        .replace(/'[^']*'/g, '');
      for (const kw of tc.mustContainKeywords) {
        const escaped = escapeRegex(kw);
        const startBoundary = /^\w/.test(kw) ? '\\b' : '';
        const endBoundary = /\w$/.test(kw) ? '\\b' : '';
        const re = new RegExp(`${startBoundary}${escaped}${endBoundary}`, 'i');
        if (!re.test(stripped)) {
          passed = false;
          reasons.push(`Solution must use '${kw}'.`);
        }
      }
    }

    // Output checks
    if (tc.expectedOutputs) {
      const mode = tc.outputMatchMode ?? 'trimmed';
      if (mode === 'exact') {
        if (
          exec.outputs.length !== tc.expectedOutputs.length ||
          exec.outputs.some((o, idx) => o !== tc.expectedOutputs![idx])
        ) {
          passed = false;
          reasons.push(`Expected exact output [${tc.expectedOutputs.join(' | ')}], got [${exec.outputs.join(' | ')}].`);
        }
      } else if (mode === 'contains') {
        const joined = normalizeOut(exec.outputs.join('\n')).toLowerCase();
        for (const exp of tc.expectedOutputs) {
          if (!joined.includes(normalizeOut(exp).toLowerCase())) {
            passed = false;
            reasons.push(`Output should include "${exp}".`);
          }
        }
      } else {
        // trimmed / lines
        const normActual = exec.outputs.map(normalizeOut).filter((s) => s.length > 0);
        const normExpected = tc.expectedOutputs.map(normalizeOut).filter((s) => s.length > 0);
        if (
          normActual.length !== normExpected.length ||
          normActual.some((o, idx) => o.toLowerCase() !== normExpected[idx].toLowerCase())
        ) {
          passed = false;
          reasons.push(
            `Expected [${tc.expectedOutputs.join(' | ')}], got [${exec.outputs.join(' | ') || '(no output)'}].`
          );
        }
      }
    }

    if (tc.regexPattern) {
      const re = new RegExp(tc.regexPattern, 'i');
      if (!re.test(exec.outputs.join('\n'))) {
        passed = false;
        reasons.push('Output did not match expected format.');
      }
    }

    // Variable checks
    if (tc.expectedVars) {
      for (const [varName, expectedVal] of Object.entries(tc.expectedVars)) {
        const found = exec.finalVariables.find((v) => v.name.toLowerCase() === varName.toLowerCase());
        if (!found) {
          passed = false;
          reasons.push(`Variable '${varName}' was not found.`);
        } else if (normalizeOut(found.value).toLowerCase() !== normalizeOut(expectedVal).toLowerCase()) {
          passed = false;
          reasons.push(`Expected ${varName} = ${expectedVal}, got ${found.value}.`);
        }
      }
    }

    // Virtual file checks
    if (tc.expectedFiles) {
      for (const [fileName, expLines] of Object.entries(tc.expectedFiles)) {
        const found = exec.finalFiles.find((f) => f.name.toLowerCase() === fileName.toLowerCase());
        if (!found) {
          passed = false;
          reasons.push(`File "${fileName}" was not created.`);
        } else {
          const actualLines = found.lines.map(normalizeOut);
          const expectedNorm = expLines.map(normalizeOut);
          if (
            actualLines.length !== expectedNorm.length ||
            actualLines.some((l, idx) => l !== expectedNorm[idx])
          ) {
            passed = false;
            reasons.push(`File "${fileName}" contents mismatch. Got [${found.lines.join(' / ')}].`);
          }
        }
      }
    }

    results.push({
      id: tc.id,
      label: tc.label,
      passed,
      actualOutput: exec.outputs,
      expectedOutput: tc.expectedOutputs,
      reason: reasons.length > 0 ? reasons.join(' ') : undefined,
      hidden: tc.hidden,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  const testsAllPassed = passedCount === results.length && results.length > 0;
  const lintBlocked = lint.errorCount > 0 || lint.statementCount === 0;
  const allPassed = testsAllPassed && !lintBlocked;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (allPassed) {
    if (hintsUsed === 0 && lint.complianceScore >= 95) stars = 3;
    else if (lint.complianceScore >= (options.minComplianceForTwoStars ?? 80)) stars = 2;
    else stars = 1;
  }

  const chosenExec = visibleExec ?? lastExec ?? executePseudocode(source, { seed: options.seed ?? 42 });

  return {
    passed: allPassed,
    passedCount,
    totalCount: results.length,
    results,
    lint,
    execution: chosenExec,
    stars,
    lintBlocked: testsAllPassed && lintBlocked,
  };
}
