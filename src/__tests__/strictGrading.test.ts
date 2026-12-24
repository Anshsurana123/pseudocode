import { describe, expect, it } from 'vitest';
import { computeStructuralIndents, executePseudocode, gradeSolution, lintPseudocode } from '../engine';

describe('Strict Cambridge 9618 Grading & False-Positive Prevention', () => {
  it('flags exact user screenshot repro: OUT(Name, " ", Amount)', () => {
    const code = `DECLARE Name : STRING
CONSTANT TaxRate = 0.10
DECLARE Amount : REAL
INPUT Name
Amount ← 50.0 * TaxRate
OUT(Name, " ", Amount)`;
    const lint = lintPseudocode(code);
    expect(lint.errorCount).toBeGreaterThanOrEqual(1);
    expect(lint.complianceScore).toBeLessThan(100);
    expect(lint.issues.some((i) => i.rule === 'undefined-subroutine' && i.message.includes('OUT'))).toBe(true);

    const g = gradeSolution(code, [{ id: 'tc1', label: 'Maya 5.0', inputs: ['Maya'], expectedOutputs: ['Maya 5.0'] }]);
    expect(g.passed).toBe(false);
    expect(g.stars).toBe(0);
  });

  it('flags misspelled/unknown calls: PRINT, SHOW, LEN, SUBSTR, FOO', () => {
    expect(lintPseudocode('PRINT("hi")').errorCount).toBeGreaterThan(0);
    expect(lintPseudocode('SHOW("hi")').issues.some((i) => i.rule === 'undefined-subroutine')).toBe(true);
    expect(lintPseudocode('OUTPUT LEN("abc")').errorCount).toBeGreaterThan(0);
    expect(lintPseudocode('OUTPUT SUBSTR("abc", 1, 2)').issues.some((i) => i.rule === 'undefined-subroutine')).toBe(true);
    expect(lintPseudocode('FOO(1)').issues.some((i) => i.rule === 'undefined-subroutine')).toBe(true);
  });

  it('flags standalone built-in or user FUNCTION call used as a statement', () => {
    const builtin = lintPseudocode('LENGTH("abc")');
    expect(builtin.issues.some((i) => i.rule === 'function-as-statement')).toBe(true);

    const userFn = lintPseudocode(`FUNCTION Double(N : INTEGER) RETURNS INTEGER
   RETURN N * 2
ENDFUNCTION
Double(5)`);
    expect(userFn.issues.some((i) => i.rule === 'function-as-statement')).toBe(true);
  });

  it('flags wrong argument counts for built-in and user functions', () => {
    const b = lintPseudocode('OUTPUT MID("ABC", 1)');
    expect(b.issues.some((i) => i.rule === 'wrong-arg-count')).toBe(true);

    const u = lintPseudocode(`FUNCTION Add(A : INTEGER, B : INTEGER) RETURNS INTEGER
   RETURN A + B
ENDFUNCTION
OUTPUT Add(1)`);
    expect(u.issues.some((i) => i.rule === 'wrong-arg-count')).toBe(true);
  });

  it('flags unknown data types like INT, STR, FLOAT, BOOL', () => {
    expect(lintPseudocode('DECLARE X : INT').issues.some((i) => i.rule === 'unknown-type' && i.message.includes('INTEGER'))).toBe(true);
    expect(lintPseudocode('DECLARE S : STR').issues.some((i) => i.rule === 'unknown-type' && i.message.includes('STRING'))).toBe(true);
    expect(lintPseudocode('DECLARE F : FLOAT').issues.some((i) => i.rule === 'unknown-type' && i.message.includes('REAL'))).toBe(true);
    expect(lintPseudocode('DECLARE B : BOOL').issues.some((i) => i.rule === 'unknown-type' && i.message.includes('BOOLEAN'))).toBe(true);
  });

  it('blocks gradeSolution on ==, !=, ENDFOR, non-literal CONSTANT, and BYREF on FUNCTION', () => {
    const eqCode = `DECLARE X : INTEGER
INPUT X
IF X == 5 THEN
   OUTPUT "OK"
ENDIF`;
    const eqG = gradeSolution(eqCode, [{ id: 't', label: '5 -> OK', inputs: ['5'], expectedOutputs: ['OK'] }]);
    expect(eqG.passed).toBe(false);
    expect(eqG.lintBlocked).toBe(true);

    const neqCode = `DECLARE X : INTEGER
INPUT X
IF X != 5 THEN
   OUTPUT "OK"
ENDIF`;
    const neqG = gradeSolution(neqCode, [{ id: 't', label: '3 -> OK', inputs: ['3'], expectedOutputs: ['OK'] }]);
    expect(neqG.passed).toBe(false);
    expect(neqG.lintBlocked).toBe(true);

    const endForCode = `DECLARE I : INTEGER
DECLARE S : INTEGER
S ← 0
FOR I ← 1 TO 3
   S ← S + I
ENDFOR
OUTPUT S`;
    const efG = gradeSolution(endForCode, [{ id: 't', label: '6', expectedOutputs: ['6'] }]);
    expect(efG.passed).toBe(false);
    expect(efG.lintBlocked).toBe(true);

    const constCode = `DECLARE A : INTEGER
A ← 5
CONSTANT B = A + 1
OUTPUT B`;
    const cG = gradeSolution(constCode, [{ id: 't', label: '6', expectedOutputs: ['6'] }]);
    expect(cG.passed).toBe(false);
    expect(cG.lintBlocked).toBe(true);

    const byrefFn = `FUNCTION F(BYREF X : INTEGER) RETURNS INTEGER
   RETURN X
ENDFUNCTION
DECLARE Num : INTEGER
Num ← 3
OUTPUT F(Num)`;
    const bfG = gradeSolution(byrefFn, [{ id: 't', label: '3', expectedOutputs: ['3'] }]);
    expect(bfG.passed).toBe(false);
    expect(bfG.lintBlocked).toBe(true);
  });

  it('flags CONSTANT reassignment in linter and interpreter', () => {
    const code = `CONSTANT Pi = 3.14
Pi ← 4.0
OUTPUT Pi`;
    expect(lintPseudocode(code).issues.some((i) => i.rule === 'constant-reassign')).toBe(true);
    expect(executePseudocode(code).ok).toBe(false);
  });

  it('enforces strict runtime types on assignment and INPUT', () => {
    const badAssign = `DECLARE Age : INTEGER
Age ← "twenty"`;
    const r1 = executePseudocode(badAssign);
    expect(r1.ok).toBe(false);
    expect(r1.errors[0].kind).toBe('type');

    const badInput = `DECLARE N : INTEGER
INPUT N`;
    const r2 = executePseudocode(badInput, { inputs: ['hello'] });
    expect(r2.ok).toBe(false);
    expect(r2.errors[0].kind).toBe('type');

    const badRealToInt = `DECLARE N : INTEGER
N ← 3.5`;
    expect(executePseudocode(badRealToInt).ok).toBe(false);
  });

  it('upgrades unclosed file to error and blocks passing', () => {
    const code = `OPENFILE "Log.txt" FOR WRITE
WRITEFILE "Log.txt", "Hi"
OUTPUT "done"`;
    const lint = lintPseudocode(code);
    expect(lint.issues.some((i) => i.rule === 'unclosed-file' && i.severity === 'error')).toBe(true);
    const g = gradeSolution(code, [{ id: 't', label: 'done', expectedOutputs: ['done'] }]);
    expect(g.passed).toBe(false);
    expect(g.lintBlocked).toBe(true);
  });

  it('warns on unindented blocks (Guide §1.2) and ELSE IF style (Guide §6.1)', () => {
    const unindented = `DECLARE I : INTEGER
FOR I ← 1 TO 3
OUTPUT I
NEXT I`;
    expect(lintPseudocode(unindented).issues.some((i) => i.rule === 'indentation-style')).toBe(true);

    const elseIf = `DECLARE X : INTEGER
X ← 5
IF X > 10 THEN
   OUTPUT "Big"
ELSE IF X > 0 THEN
   OUTPUT "Pos"
ENDIF`;
    expect(lintPseudocode(elseIf).issues.some((i) => i.rule === 'else-if-style')).toBe(true);
  });

  it('treats empty or comment-only source as 0 statements and fails grading', () => {
    const emptyLint = lintPseudocode('// just a comment\n');
    expect(emptyLint.statementCount).toBe(0);
    expect(emptyLint.complianceScore).toBe(0);
    const g = gradeSolution('// just a comment', [{ id: 't', label: 'any', expectedOutputs: [] }]);
    expect(g.passed).toBe(false);
  });

  it('blocks hardcoded cheat in r7-q4-bughunt', () => {
    const cheat = `FUNCTION Triple(BYVAL N : INTEGER) RETURNS INTEGER
   RETURN N * 3
ENDFUNCTION
DECLARE Num : INTEGER
DECLARE Ans : INTEGER
INPUT Num
Ans ← 21
OUTPUT Ans`;
    const g = gradeSolution(cheat, [
      { id: 'tc1', label: '7 -> 21', inputs: ['7'], expectedOutputs: ['21'] },
      { id: 'tc2', label: '4 -> 12', inputs: ['4'], expectedOutputs: ['12'] },
    ]);
    expect(g.passed).toBe(false);
  });

  it('statically flags exact user screenshot repro: OUTPUT Name & Amount (STRING & REAL)', () => {
    const code = `DECLARE Name : STRING
CONSTANT TaxRate = 0.10
DECLARE Amount : REAL
INPUT Name
Amount ← 50.0 * TaxRate
OUTPUT Name & Amount`;
    const lint = lintPseudocode(code);
    expect(lint.errorCount).toBeGreaterThanOrEqual(1);
    expect(lint.complianceScore).toBeLessThan(100);
    expect(lint.issues.some((i) => i.rule === 'type-mismatch' && i.message.includes('STRING & REAL'))).toBe(true);
  });

  it('statically flags STRING + STRING, bad assignments, REAL DIV INTEGER, non-bool IF/NOT, bad built-in types', () => {
    const concatPlus = `DECLARE Name : STRING
DECLARE Surname : STRING
Name ← "A"
Surname ← "B"
OUTPUT Name + Surname`;
    expect(lintPseudocode(concatPlus).issues.some((i) => i.rule === 'string-concat-operator')).toBe(true);

    const badAssign = `DECLARE Age : INTEGER
Age ← "twenty"
Age ← 3.5`;
    expect(lintPseudocode(badAssign).issues.filter((i) => i.rule === 'type-mismatch').length).toBeGreaterThanOrEqual(1);

    const badDiv = `DECLARE X : REAL
X ← 5.0
OUTPUT X DIV 2`;
    expect(lintPseudocode(badDiv).issues.some((i) => i.rule === 'type-mismatch')).toBe(true);

    const badCond = `DECLARE Amount : REAL
Amount ← 5.0
IF Amount THEN
   OUTPUT Amount
ENDIF
OUTPUT NOT Amount`;
    expect(lintPseudocode(badCond).issues.filter((i) => i.rule === 'type-mismatch').length).toBeGreaterThanOrEqual(2);

    const badBuiltin = `DECLARE Amount : REAL
DECLARE Name : STRING
Amount ← 5.0
Name ← "Maya"
OUTPUT LENGTH(Amount)
OUTPUT LCASE(Name)`;
    expect(lintPseudocode(badBuiltin).issues.filter((i) => i.rule === 'type-mismatch').length).toBeGreaterThanOrEqual(2);
  });

  it('handles nested IF/ELSE inside THEN branch with 0 warnings for both valid orderings', () => {
    const championOuter = `DECLARE Score : INTEGER
DECLARE Champion : INTEGER
DECLARE Highest : INTEGER
INPUT Score
Champion ← 70
Highest ← 90
IF Score > Champion THEN
   IF Score > Highest THEN
      OUTPUT "Champion & Record"
   ELSE
      OUTPUT "New Champion"
   ENDIF
ELSE
   OUTPUT "Still Defending"
ENDIF`;
    const r1 = lintPseudocode(championOuter);
    expect(r1.errorCount).toBe(0);
    expect(r1.warningCount).toBe(0);
    expect(r1.complianceScore).toBe(100);

    const highestOuter = `DECLARE Score : INTEGER
DECLARE Champion : INTEGER
DECLARE Highest : INTEGER
INPUT Score
Champion ← 70
Highest ← 90
IF Score > Highest THEN
   OUTPUT "Champion & Record"
ELSE
   IF Score > Champion THEN
      OUTPUT "New Champion"
   ELSE
      OUTPUT "Still Defending"
   ENDIF
ENDIF`;
    const r2 = lintPseudocode(highestOuter);
    expect(r2.errorCount).toBe(0);
    expect(r2.warningCount).toBe(0);
    expect(r2.complianceScore).toBe(100);
  });

  it('still flags unindented statements inside inner or outer ELSE on the exact line', () => {
    const badInner = `DECLARE X : INTEGER
X ← 5
IF X > 0 THEN
   IF X > 10 THEN
      OUTPUT "A"
   ELSE
   OUTPUT "B"
   ENDIF
ELSE
   OUTPUT "C"
ENDIF`;
    const rInner = lintPseudocode(badInner);
    expect(rInner.issues.some((i) => i.rule === 'indentation-style' && i.line === 7)).toBe(true);

    const badOuter = `DECLARE X : INTEGER
X ← 5
IF X > 0 THEN
   IF X > 10 THEN
      OUTPUT "A"
   ELSE
      OUTPUT "B"
   ENDIF
ELSE
OUTPUT "C"
ENDIF`;
    const rOuter = lintPseudocode(badOuter);
    expect(rOuter.issues.some((i) => i.rule === 'indentation-style' && i.line === 10)).toBe(true);
  });

  it('does not warn on local CONSTANT inside PROCEDURE or FUNCTION', () => {
    const code = `FUNCTION WithTax(Price : REAL) RETURNS REAL
   CONSTANT Tax = 0.15
   RETURN Price * (1.0 + Tax)
ENDFUNCTION
PROCEDURE ShowPi()
   CONSTANT Pi = 3.14
   OUTPUT Pi
ENDPROCEDURE
CALL ShowPi()
OUTPUT WithTax(100.0)`;
    const r = lintPseudocode(code);
    expect(r.errorCount).toBe(0);
    expect(r.warningCount).toBe(0);
    expect(r.complianceScore).toBe(100);
  });

  it('still flags == after a string literal containing //', () => {
    const code = `DECLARE Url : STRING
Url ← "https://example.com"
IF Url == "https://a.com" THEN
   OUTPUT Url
ENDIF`;
    const r = lintPseudocode(code);
    expect(r.issues.some((i) => i.rule === 'equality-operator' && i.line === 3)).toBe(true);
  });

  it('computeStructuralIndents handles duplicate ELSE/ENDIF, alternative nested IF, and nested FOR', () => {
    const altIf = [
      'DECLARE Score : INTEGER',
      'IF Score > Highest THEN',
      'OUTPUT "Champion & Record"',
      'ELSE',
      'IF Score > Champion THEN',
      'OUTPUT "New Champion"',
      'ELSE',
      'OUTPUT "Still Defending"',
      'ENDIF',
      'ENDIF',
    ];
    expect(computeStructuralIndents(altIf)).toEqual([0, 0, 1, 0, 1, 2, 1, 2, 1, 0]);

    const nestedIf = [
      'IF Score > Champion THEN',
      'IF Score > Highest THEN',
      'OUTPUT "Champion & Record"',
      'ELSE',
      'OUTPUT "New Champion"',
      'ENDIF',
      'ELSE',
      'OUTPUT "Still Defending"',
      'ENDIF',
    ];
    expect(computeStructuralIndents(nestedIf)).toEqual([0, 1, 2, 1, 2, 1, 0, 1, 0]);

    const nestedFor = [
      'FOR R ← 1 TO 2',
      'FOR C ← 1 TO 2',
      'OUTPUT R, C',
      'NEXT C',
      'NEXT R',
    ];
    expect(computeStructuralIndents(nestedFor)).toEqual([0, 1, 2, 1, 0]);

    const caseOf = [
      'CASE OF X',
      '1 : OUTPUT "One"',
      'OTHERWISE : OUTPUT "Other"',
      'ENDCASE',
    ];
    expect(computeStructuralIndents(caseOf)).toEqual([0, 1, 1, 0]);
  });
});
