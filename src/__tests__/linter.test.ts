import { describe, expect, it } from 'vitest';
import { lintPseudocode } from '../engine';

describe('Cambridge 9618 Examiner Linter — All 16 Rules', () => {
  it('flags lowercase keywords (§1.3)', () => {
    const r = lintPseudocode('declare X : INTEGER\nX ← 5');
    expect(r.issues.some((i) => i.rule === 'keyword-case')).toBe(true);
  });

  it('flags ASCII arrow <- (§2.6)', () => {
    const r = lintPseudocode('DECLARE X : INTEGER\nX <- 5');
    expect(r.issues.some((i) => i.rule === 'assignment-arrow')).toBe(true);
  });

  it('flags undeclared variable (§2.4)', () => {
    const r = lintPseudocode('Score ← 10');
    expect(r.issues.some((i) => i.rule === 'undeclared-variable')).toBe(true);
  });

  it('flags non-literal CONSTANT (§2.5)', () => {
    const r = lintPseudocode('DECLARE A : INTEGER\nA ← 5\nCONSTANT B = A + 1');
    expect(r.issues.some((i) => i.rule === 'non-literal-constant')).toBe(true);
  });

  it('flags malformed REAL literal (§2.2)', () => {
    const r = lintPseudocode('DECLARE X : REAL\nX ← .5');
    expect(r.issues.some((i) => i.rule === 'real-literal-format')).toBe(true);
  });

  it('flags string concat with + instead of & (§5.5)', () => {
    const r = lintPseudocode('OUTPUT "Hello " + "World"');
    expect(r.issues.some((i) => i.rule === 'string-concat-operator')).toBe(true);
  });

  it('flags ENDFOR instead of NEXT (§7.1)', () => {
    const r = lintPseudocode('DECLARE I : INTEGER\nFOR I ← 1 TO 3\n   OUTPUT I\nENDFOR');
    expect(r.issues.some((i) => i.rule === 'for-next')).toBe(true);
  });

  it('flags WHILE ... DO (§7.3)', () => {
    const r = lintPseudocode('DECLARE X : INTEGER\nX ← 0\nWHILE X < 2 DO\n   X ← X + 1\nENDWHILE');
    expect(r.issues.some((i) => i.rule === 'while-no-do')).toBe(true);
  });

  it('flags CALL on a FUNCTION (§8.2)', () => {
    const r = lintPseudocode('FUNCTION F() RETURNS INTEGER\n   RETURN 1\nENDFUNCTION\nCALL F()');
    expect(r.issues.some((i) => i.rule === 'call-on-function')).toBe(true);
  });

  it('flags missing CALL on a PROCEDURE (§8.1)', () => {
    const r = lintPseudocode('PROCEDURE P()\n   OUTPUT "Hi"\nENDPROCEDURE\nP()');
    expect(r.issues.some((i) => i.rule === 'missing-call-keyword')).toBe(true);
  });

  it('flags BYREF on a FUNCTION (§8.3)', () => {
    const r = lintPseudocode('FUNCTION F(BYREF X : INTEGER) RETURNS INTEGER\n   RETURN X\nENDFUNCTION');
    expect(r.issues.some((i) => i.rule === 'function-byref')).toBe(true);
  });

  it('flags FUNCTION missing RETURN (§8.2)', () => {
    const r = lintPseudocode('FUNCTION F() RETURNS INTEGER\n   OUTPUT 1\nENDFUNCTION');
    expect(r.issues.some((i) => i.rule === 'missing-return')).toBe(true);
  });

  it('flags array slice assignment (§3.2)', () => {
    const r = lintPseudocode('DECLARE A : ARRAY[1:5] OF STRING\nA[1 TO 5] ← ""');
    expect(r.issues.some((i) => i.rule === 'array-slice-assign')).toBe(true);
  });

  it('flags unclosed file (§9.1)', () => {
    const r = lintPseudocode('OPENFILE "log.txt" FOR WRITE\nWRITEFILE "log.txt", "hi"');
    expect(r.issues.some((i) => i.rule === 'unclosed-file')).toBe(true);
  });

  it('flags Python leaks: print, len, ==, !=, elif, def', () => {
    const r = lintPseudocode('print("hi")\nIF X == 1 THEN\n   OUTPUT len("a")\nENDIF');
    expect(r.issues.filter((i) => i.rule === 'python-leak').length).toBeGreaterThanOrEqual(2);
    expect(r.issues.some((i) => i.rule === 'equality-operator')).toBe(true);
  });

  it('gives 100/100 to compliant Cambridge 9618 code', () => {
    const code = `
CONSTANT PassMark = 50
DECLARE Score : INTEGER
INPUT Score
IF Score >= PassMark THEN
   OUTPUT "Pass"
ELSE
   OUTPUT "Fail"
ENDIF
`;
    const r = lintPseudocode(code);
    expect(r.complianceScore).toBe(100);
    expect(r.issues.length).toBe(0);
  });
});
