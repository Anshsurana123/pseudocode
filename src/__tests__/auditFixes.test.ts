import { describe, expect, it } from 'vitest';
import {
  buildTraceTable,
  executePseudocode,
  gradeSolution,
  lintPseudocode,
  parsePseudocode,
} from '../engine';
import { generateBlitzQuestion } from '../data/blitzGenerator';

describe('Audit Regression Fixes', () => {
  it('evaluates user subroutine arguments exactly once (no O(2^depth) blowup)', () => {
    const code = `
DECLARE Calls : INTEGER
Calls ← 0
FUNCTION Inc(X : INTEGER) RETURNS INTEGER
   Calls ← Calls + 1
   RETURN X + 1
ENDFUNCTION
OUTPUT Inc(Inc(Inc(0)))
OUTPUT Calls
`;
    const r = executePseudocode(code);
    expect(r.ok).toBe(true);
    expect(r.outputs).toEqual(['3', '3']);
  });

  it('supports BYREF mutation of array elements, record fields, and class properties, and rejects CONSTANT', () => {
    const arrSwap = `
PROCEDURE Swap(BYREF X : INTEGER, Y : INTEGER)
   DECLARE T : INTEGER
   T ← X
   X ← Y
   Y ← T
ENDPROCEDURE
DECLARE A : ARRAY[1:2] OF INTEGER
A[1] ← 10
A[2] ← 20
CALL Swap(A[1], A[2])
OUTPUT A[1], ",", A[2]
`;
    const r1 = executePseudocode(arrSwap);
    expect(r1.ok).toBe(true);
    expect(r1.outputs).toEqual(['20,10']);

    const recByref = `
TYPE Rec
   DECLARE X : INTEGER
ENDTYPE
PROCEDURE Inc(BYREF V : INTEGER)
   V ← V + 1
ENDPROCEDURE
DECLARE R : Rec
R.X ← 5
CALL Inc(R.X)
OUTPUT R.X
`;
    const r2 = executePseudocode(recByref);
    expect(r2.ok).toBe(true);
    expect(r2.outputs).toEqual(['6']);

    const classByref = `
PROCEDURE Inc(BYREF V : INTEGER)
   V ← V + 1
ENDPROCEDURE
CLASS Box
   PRIVATE Val : INTEGER
   PUBLIC PROCEDURE NEW(N : INTEGER)
      Val ← N
   ENDPROCEDURE
   PUBLIC PROCEDURE Bump()
      CALL Inc(Val)
   ENDPROCEDURE
   PUBLIC FUNCTION GetVal() RETURNS INTEGER
      RETURN Val
   ENDFUNCTION
ENDCLASS
DECLARE B : Box
B ← NEW Box(7)
B.Bump()
OUTPUT B.GetVal()
`;
    const r3 = executePseudocode(classByref);
    expect(r3.ok).toBe(true);
    expect(r3.outputs).toEqual(['8']);

    const constByref = `
CONSTANT Limit = 5
PROCEDURE Inc(BYREF V : INTEGER)
   V ← V + 1
ENDPROCEDURE
CALL Inc(Limit)
`;
    const r4 = executePseudocode(constByref);
    expect(r4.ok).toBe(false);
    expect(r4.errors[0].message).toContain('CONSTANT');
  });

  it('enforces runtime types on records, class properties, pointers, arrays, and FUNCTION return values', () => {
    const recType = `
TYPE Student
   DECLARE Age : INTEGER
ENDTYPE
DECLARE S : Student
S.Age ← "not a number"
`;
    expect(executePseudocode(recType).ok).toBe(false);

    const classPropType = `
CLASS C
   PRIVATE Count : INTEGER
   PUBLIC PROCEDURE NEW()
      Count ← "not an int"
   ENDPROCEDURE
ENDCLASS
DECLARE Obj : C
Obj ← NEW C()
`;
    expect(executePseudocode(classPropType).ok).toBe(false);

    const ptrType = `
TYPE TIntPtr = ^INTEGER
DECLARE N : INTEGER
DECLARE P : TIntPtr
N ← 5
P ← ^N
P^ ← "corrupted"
`;
    expect(executePseudocode(ptrType).ok).toBe(false);

    const arrAssign = `
DECLARE A : ARRAY[1:3] OF INTEGER
A ← "oops"
`;
    expect(executePseudocode(arrAssign).ok).toBe(false);

    const arrCopyMismatch = `
DECLARE A : ARRAY[1:2] OF STRING
DECLARE B : ARRAY[1:5] OF INTEGER
B ← A
`;
    expect(executePseudocode(arrCopyMismatch).ok).toBe(false);

    const badReturn = `
FUNCTION GetNum() RETURNS INTEGER
   RETURN "wrong type"
ENDFUNCTION
OUTPUT GetNum()
`;
    expect(executePseudocode(badReturn).ok).toBe(false);

    const byvalLine = `
FUNCTION F(X : INTEGER) RETURNS INTEGER
   RETURN X
ENDFUNCTION
OUTPUT F("bad")
`;
    const rByval = executePseudocode(byvalLine);
    expect(rByval.ok).toBe(false);
    expect(rByval.errors[0].line).toBe(5);
  });

  it('allows returning an uninitialized class object (NULL) without false missing-RETURN error', () => {
    const code = `
CLASS Box
ENDCLASS
FUNCTION MakeEmpty() RETURNS Box
   DECLARE B : Box
   RETURN B
ENDFUNCTION
DECLARE X : Box
X ← MakeEmpty()
OUTPUT "done"
`;
    const r = executePseudocode(code);
    expect(r.ok).toBe(true);
    expect(r.outputs).toEqual(['done']);
  });

  it('guards against circular CLASS INHERITS, self-referential TYPE records, reversed and huge arrays', () => {
    const circClass = `
CLASS A INHERITS B
ENDCLASS
CLASS B INHERITS A
ENDCLASS
DECLARE X : A
X ← NEW A()
`;
    const rc = executePseudocode(circClass);
    expect(rc.ok).toBe(false);
    expect(rc.errors[0].message.toLowerCase()).toContain('circular');

    const circRec = `
TYPE Node
   DECLARE Link : Node
ENDTYPE
DECLARE N : Node
`;
    const rr = executePseudocode(circRec);
    expect(rr.ok).toBe(false);
    expect(rr.errors[0].message.toLowerCase()).toContain('circular');

    const revArr = `DECLARE A : ARRAY[10:1] OF INTEGER`;
    const rRev = executePseudocode(revArr);
    expect(rRev.ok).toBe(false);
    expect(rRev.errors[0].message.toLowerCase()).toContain('lower bound');

    const hugeArr = `DECLARE A : ARRAY[1:2000,1:2000] OF INTEGER`;
    const rHuge = executePseudocode(hugeArr);
    expect(rHuge.ok).toBe(false);
    expect(rHuge.errors[0].message.toLowerCase()).toContain('maximum');
  });

  it('supports unqualified intra-class method calls', () => {
    const code = `
CLASS Demo
   PRIVATE X : INTEGER
   PUBLIC PROCEDURE NEW(V : INTEGER)
      X ← V
   ENDPROCEDURE
   PUBLIC FUNCTION GetX() RETURNS INTEGER
      RETURN X
   ENDFUNCTION
   PUBLIC FUNCTION DoubleX() RETURNS INTEGER
      RETURN GetX() * 2
   ENDFUNCTION
ENDCLASS
DECLARE D : Demo
D ← NEW Demo(5)
OUTPUT D.DoubleX()
`;
    const r = executePseudocode(code);
    expect(r.ok).toBe(true);
    expect(r.outputs).toEqual(['10']);
    expect(lintPseudocode(code).complianceScore).toBe(100);
  });

  it('rejects FOR loop mutating CONSTANT or non-INTEGER counter/bounds', () => {
    const constFor = `
CONSTANT Limit = 5
FOR Limit ← 1 TO 3
   OUTPUT Limit
NEXT Limit
`;
    expect(executePseudocode(constFor).ok).toBe(false);
    expect(lintPseudocode(constFor).issues.some((i) => i.rule === 'constant-reassign')).toBe(true);

    const strFor = `
DECLARE I : STRING
FOR I ← "a" TO "z"
   OUTPUT I
NEXT I
`;
    expect(executePseudocode(strFor).ok).toBe(false);
    expect(lintPseudocode(strFor).issues.some((i) => i.rule === 'type-mismatch' && i.line === 3)).toBe(true);

    const badBounds = `
DECLARE J : INTEGER
FOR J ← "a" TO 5
   OUTPUT J
NEXT J
DECLARE K : INTEGER
FOR K ← 1 TO 5 STEP 0.5
   OUTPUT K
NEXT K
`;
    const lb = lintPseudocode(badBounds);
    expect(lb.issues.some((i) => i.rule === 'type-mismatch' && i.line === 3)).toBe(true);
    expect(lb.issues.some((i) => i.rule === 'type-mismatch' && i.line === 7)).toBe(true);
  });

  it('maintains Euclidean DIV/MOD identity for negative numbers', () => {
    const pairs: [number, number][] = [
      [-7, 3],
      [7, -3],
      [-7, -3],
      [-6, 3],
      [0, -5],
    ];
    for (const [a, b] of pairs) {
      const r = executePseudocode(`OUTPUT (${a} DIV ${b}), ",", (${a} MOD ${b}), ",", DIV(${a}, ${b}), ",", MOD(${a}, ${b})`);
      expect(r.ok).toBe(true);
      const [q1, m1, q2, m2] = r.outputs[0].split(',').map(Number);
      expect(q1).toBe(q2);
      expect(m1).toBe(m2);
      expect(q1 * b + m1).toBe(a);
      expect(m1).toBeGreaterThanOrEqual(0);
      expect(m1).toBeLessThan(Math.abs(b));
    }
  });

  it('rejects hex/Infinity in STR_TO_NUM & IS_NUM, validates SETDATE, and fixes DAYINDEX for years < 100', () => {
    const r1 = executePseudocode(`OUTPUT IS_NUM("0x10"), ",", IS_NUM("0b101"), ",", IS_NUM("Infinity"), ",", IS_NUM("-3.5e2")`);
    expect(r1.ok).toBe(true);
    expect(r1.outputs).toEqual(['FALSE,FALSE,FALSE,TRUE']);

    expect(executePseudocode(`OUTPUT STR_TO_NUM("0x10")`).ok).toBe(false);
    expect(executePseudocode(`OUTPUT STR_TO_NUM("Infinity")`).ok).toBe(false);
    expect(executePseudocode(`OUTPUT SETDATE(31, 2, 2025)`).ok).toBe(false);
    expect(executePseudocode(`OUTPUT SETDATE(35, 15, 2025)`).ok).toBe(false);

    const year50 = executePseudocode(`OUTPUT DAYINDEX(SETDATE(1, 1, 50))`);
    expect(year50.ok).toBe(true);
    const d = new Date(0);
    d.setFullYear(50, 0, 1);
    expect(Number(year50.outputs[0])).toBe(d.getDay() + 1);
  });

  it('does not lex invalid date like 10/20/2000 as DATE literal', () => {
    const r = executePseudocode(`OUTPUT 10/20/2000`);
    expect(r.ok).toBe(true);
    expect(Number(r.outputs[0])).toBeCloseTo(10 / 20 / 2000, 10);

    const validDate = executePseudocode(`OUTPUT YEAR(04/10/2003)`);
    expect(validDate.ok).toBe(true);
    expect(validDate.outputs).toEqual(['2003']);
  });

  it('catches trailing tokens after CALL and parses DEFINE inside CASE OF', () => {
    const p1 = parsePseudocode(`
PROCEDURE Foo()
   OUTPUT "Hi"
ENDPROCEDURE
CALL Foo() OUTPUT "Sneaky"
`);
    expect(p1.errors.length).toBeGreaterThan(0);

    const r2 = executePseudocode(`
TYPE LetterSet = SET OF CHAR
DECLARE X : INTEGER
X ← 1
CASE OF X
   1 :
      DEFINE S ('A') : LetterSet
      OUTPUT ('A' IN S)
ENDCASE
`);
    expect(r2.ok).toBe(true);
    expect(r2.outputs).toEqual(['TRUE']);
  });

  it('rejects cross-enum < comparison and supports enum subtraction with wraparound', () => {
    const cross = `
TYPE Color = (Red, Green)
TYPE Day = (Mon, Tue)
OUTPUT Red < Tue
`;
    expect(executePseudocode(cross).ok).toBe(false);

    const sub = `
TYPE Season = (Spring, Summer, Autumn, Winter)
DECLARE S : Season
S ← Spring
OUTPUT S - 1
`;
    const rSub = executePseudocode(sub);
    expect(rSub.ok).toBe(true);
    expect(rSub.outputs).toEqual(['Winter']);
  });

  it('throws on EOF() and CLOSEFILE when file is closed or in wrong mode', () => {
    const closedEof = `
OPENFILE "a.txt" FOR READ
CLOSEFILE "a.txt"
OUTPUT EOF("a.txt")
`;
    expect(
      executePseudocode(closedEof, { initialFiles: [{ name: 'a.txt', kind: 'text', lines: ['hi'] }] }).ok
    ).toBe(false);

    const doubleClose = `
OPENFILE "a.txt" FOR READ
CLOSEFILE "a.txt"
CLOSEFILE "a.txt"
`;
    expect(
      executePseudocode(doubleClose, { initialFiles: [{ name: 'a.txt', kind: 'text', lines: ['hi'] }] }).ok
    ).toBe(false);
  });

  it('records explicit 0 and empty-string assignments in TraceTable without dropping subsequent changes', () => {
    const code = `
DECLARE Total : INTEGER
DECLARE Name : STRING
Total ← 0
Name ← "Ali"
Name ← ""
Name ← "Ali"
OUTPUT Total
`;
    const r = executePseudocode(code);
    expect(r.ok).toBe(true);
    const t = buildTraceTable(r.steps, ['Total', 'Name', 'OUTPUT']);
    expect(t.rows[0].cells.Total).toBe('0');
    expect(t.rows[1].cells.Name).toBe('Ali');
    expect(t.rows[2].cells.Name).toBe('""');
    expect(t.rows[3].cells.Name).toBe('Ali');
    expect(t.rows[4].cells.OUTPUT).toBe('0');
  });

  it('fixes linter false positives and catches OOP/RETURN/file/builtin blind spots', () => {
    const crossProc = `
PROCEDURE CloseIt()
   CLOSEFILE "f.txt"
ENDPROCEDURE
PROCEDURE OpenIt()
   OPENFILE "f.txt" FOR WRITE
   WRITEFILE "f.txt", "hi"
ENDPROCEDURE
CALL OpenIt()
CALL CloseIt()
`;
    expect(lintPseudocode(crossProc).issues.some((i) => i.rule === 'unclosed-file')).toBe(false);

    const varFile = `
DECLARE FName : STRING
FName ← "test.txt"
OPENFILE FName FOR WRITE
WRITEFILE FName, "hi"
`;
    expect(lintPseudocode(varFile).issues.some((i) => i.rule === 'unclosed-file')).toBe(true);

    const smartQuote = `OUTPUT “print(123)”`;
    expect(lintPseudocode(smartQuote).issues.some((i) => i.rule === 'python-leak')).toBe(false);

    const oopGaps = `
CLASS Base
   PRIVATE Score : INTEGER
   PUBLIC FUNCTION Bad(BYREF X : INTEGER) RETURNS INTEGER
      RETURN X
   ENDFUNCTION
ENDCLASS
CLASS Child INHERITS Base
   PUBLIC PROCEDURE Break()
      Score ← "wrong"
      TypoVar ← 123
   ENDPROCEDURE
ENDCLASS
CALL GhostObj.DoThing()
`;
    const lOop = lintPseudocode(oopGaps);
    expect(lOop.issues.some((i) => i.rule === 'function-byref')).toBe(true);
    expect(lOop.issues.some((i) => i.rule === 'type-mismatch' && i.line === 10)).toBe(true);
    expect(lOop.issues.some((i) => i.rule === 'undeclared-variable' && i.message.includes('TypoVar'))).toBe(true);
    expect(lOop.issues.some((i) => i.rule === 'undeclared-variable' && i.message.includes('GhostObj'))).toBe(true);

    const retTop = lintPseudocode(`RETURN 5`);
    expect(retTop.issues.some((i) => i.rule === 'return-outside-function')).toBe(true);

    const retWrongType = lintPseudocode(`FUNCTION F() RETURNS INTEGER\n   RETURN "no"\nENDFUNCTION`);
    expect(retWrongType.issues.some((i) => i.rule === 'type-mismatch')).toBe(true);

    const badBuiltins = lintPseudocode(`OUTPUT DIV(1.5, 2)\nOUTPUT SETDATE("a", 1, 2025)\nOUTPUT EOF(123)`);
    expect(badBuiltins.issues.filter((i) => i.rule === 'type-mismatch').length).toBeGreaterThanOrEqual(3);

    const badArrayAssign = lintPseudocode(`DECLARE A : ARRAY[1:3] OF INTEGER\nA ← "oops"`);
    expect(badArrayAssign.issues.some((i) => i.rule === 'type-mismatch')).toBe(true);
  });

  it('does not leak hidden test case execution in gradeSolution when visible test exists', () => {
    const code = `DECLARE X : STRING
INPUT X
OUTPUT X`;
    const g = gradeSolution(code, [
      { id: 'v', label: 'Visible', inputs: ['VISIBLE_OUT'], expectedOutputs: ['VISIBLE_OUT'] },
      { id: 'h', label: 'Hidden', inputs: ['SECRET_OUT'], expectedOutputs: ['SECRET_OUT'], hidden: true },
    ]);
    expect(g.passed).toBe(true);
    expect(g.execution.outputs).toEqual(['VISIBLE_OUT']);
  });

  it('never generates empty string "" as a MID distractor in Speed Blitz', () => {
    for (let i = 0; i < 500; i++) {
      const q = generateBlitzQuestion('strings');
      expect(q.options).not.toContain('""');
      expect(new Set(q.options).size).toBe(4);
    }
  });
});
