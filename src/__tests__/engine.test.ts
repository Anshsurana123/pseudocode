import { describe, expect, it } from 'vitest';
import { buildTraceTable, executePseudocode, lintPseudocode } from '../engine';

describe('Cambridge 9618 Engine — Official 2027–2029 Guide Examples', () => {
  it('§1.5 & §8.3 SWAP procedure with comments and sticky BYREF (p. 6, p. 24)', () => {
    const code = `
// this procedure swaps
// values of X and Y
PROCEDURE SWAP(BYREF X : INTEGER, Y : INTEGER)
   DECLARE Temp : INTEGER
   Temp ← X // temporarily store X
   X ← Y
   Y ← Temp
ENDPROCEDURE

DECLARE A : INTEGER
DECLARE B : INTEGER
A ← 10
B ← 25
CALL SWAP(A, B)
OUTPUT A, ",", B
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['25,10']);
    expect(lintPseudocode(code).complianceScore).toBe(100);
  });

  it('§2.4–2.6 Variable declarations, constants, assignments (pp. 8–9)', () => {
    const code = `
CONSTANT HourlyRate = 6.50
CONSTANT DefaultText = "N/A"
DECLARE Counter : INTEGER
DECLARE NumberOfHours : INTEGER
DECLARE TotalToPay : REAL
DECLARE GameOver : BOOLEAN
Counter ← 0
Counter ← Counter + 1
NumberOfHours ← 4
TotalToPay ← NumberOfHours * HourlyRate
GameOver ← FALSE
OUTPUT Counter, " ", TotalToPay, " ", DefaultText, " ", GameOver
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['1 26.0 N/A FALSE']);
  });

  it('§3 1D/2D Arrays, whole-array deep copy, and slice rejection (pp. 10–11)', () => {
    const code = `
DECLARE StudentNames : ARRAY[1:3] OF STRING
DECLARE NoughtsAndCrosses : ARRAY[1:3,1:3] OF CHAR
DECLARE SavedGame : ARRAY[1:3,1:3] OF CHAR
DECLARE Index : INTEGER
FOR Index ← 1 TO 3
   StudentNames[Index] ← ""
NEXT Index
StudentNames[1] ← "Ali"
NoughtsAndCrosses[2,3] ← 'X'
SavedGame ← NoughtsAndCrosses
NoughtsAndCrosses[2,3] ← 'O'
OUTPUT StudentNames[1], " ", SavedGame[2,3], " ", NoughtsAndCrosses[2,3]
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['Ali X O']);

    const badSlice = `
DECLARE StudentNames : ARRAY[1:30] OF STRING
StudentNames[1 TO 30] ← ""
`;
    const badRes = executePseudocode(badSlice);
    expect(badRes.ok).toBe(false);
    expect(badRes.errors[0].guideRef).toContain('§3.2');
  });

  it('§4 User-defined types: Enum, Pointer, Record, Array of Records, Set (pp. 12–14)', () => {
    const code = `
TYPE Season = (Spring, Summer, Autumn, Winter)
TYPE TIntPointer = ^INTEGER
TYPE StudentRecord
   DECLARE LastName : STRING
   DECLARE FirstName : STRING
   DECLARE DateOfBirth : DATE
   DECLARE YearGroup : INTEGER
   DECLARE FormGroup : CHAR
ENDTYPE
TYPE LetterSet = SET OF CHAR
DEFINE Vowels ('A','E','I','O','U') : LetterSet

DECLARE Pupil1 : StudentRecord
DECLARE Pupil2 : StudentRecord
DECLARE Form : ARRAY[1:2] OF StudentRecord
DECLARE ThisSeason : Season
DECLARE NextSeason : Season
DECLARE MyPointer : TIntPointer
DECLARE Index : INTEGER

Pupil1.LastName ← "Johnson"
Pupil1.FirstName ← "Leroy"
Pupil1.DateOfBirth ← 02/01/2005
Pupil1.YearGroup ← 6
Pupil1.FormGroup ← 'A'
Pupil2 ← Pupil1
Pupil2.YearGroup ← 7
Form[1] ← Pupil1
Form[2] ← Pupil2
FOR Index ← 1 TO 2
   Form[Index].YearGroup ← Form[Index].YearGroup + 1
NEXT Index

ThisSeason ← Spring
MyPointer ← ^ThisSeason
NextSeason ← MyPointer^ + 1

OUTPUT Pupil1.LastName, " ", Form[1].YearGroup, " ", NextSeason, " ", ('E' IN Vowels), " ", ('B' IN Vowels)
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['Johnson 7 Summer TRUE FALSE']);
  });

  it('§5.2–5.4 Arithmetic (/, DIV, MOD), relational, logic operators (pp. 15–16)', () => {
    const code = `
DECLARE R : REAL
DECLARE Q : INTEGER
DECLARE M : INTEGER
R ← 10 / 4
Q ← 17 DIV 5
M ← 17 MOD 5
OUTPUT R, " ", Q, " ", M, " ", DIV(17, 5), " ", MOD(17, 5)
OUTPUT (5 <> 3) AND NOT (2 > 8)
OUTPUT "Result: " & NUM_TO_STR(Q)
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['2.5 3 2 3 2', 'TRUE', 'Result: 3']);

    // Integer / integer MUST produce REAL (e.g., 4 / 2 = 2.0)
    const divReal = executePseudocode('OUTPUT 4 / 2');
    expect(divReal.outputs).toEqual(['2.0']);
  });

  it('§5.5–5.6 Official Guide + Paper 2 Insert Built-in Functions (pp. 16–17)', () => {
    const code = `
OUTPUT RIGHT("ABCDEFGH", 3)
OUTPUT LEFT("ABCDEFGH", 3)
OUTPUT LENGTH("Happy Days")
OUTPUT MID("ABCDEFGH", 2, 3)
OUTPUT LCASE('W')
OUTPUT UCASE('h')
OUTPUT TO_UPPER("Error 803")
OUTPUT TO_LOWER("JIM 803")
OUTPUT "Summer" & " " & "Pudding"
OUTPUT INT(27.5415)
OUTPUT ASC('A')
OUTPUT CHR(65)
OUTPUT STR_TO_NUM("23.45") + 1.0
OUTPUT IS_NUM("42")
OUTPUT DAY(04/10/2003), "/", MONTH(04/10/2003), "/", YEAR(04/10/2003)
`;
    const res = executePseudocode(code, { seed: 7 });
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual([
      'FGH',
      'ABC',
      '10',
      'BCD',
      'w',
      'H',
      'ERROR 803',
      'jim 803',
      'Summer Pudding',
      '27',
      '65',
      'A',
      '24.45',
      'TRUE',
      '4/10/2003',
    ]);

    const randRes = executePseudocode('OUTPUT RAND(87)', { seed: 123 });
    expect(randRes.ok).toBe(true);
    const val = parseFloat(randRes.outputs[0]);
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThan(87);
  });

  it('§6.1 & §6.2 Nested IF and CASE OF with ranges & OTHERWISE (pp. 18–19)', () => {
    const code = `
DECLARE Score : INTEGER
INPUT Score
CASE OF Score
   80 TO 100 : OUTPUT "A"
   60 TO 79 : OUTPUT "B"
   40 TO 59 : OUTPUT "C"
   OTHERWISE : OUTPUT "U"
ENDCASE
`;
    expect(executePseudocode(code, { inputs: ['85'] }).outputs).toEqual(['A']);
    expect(executePseudocode(code, { inputs: ['60'] }).outputs).toEqual(['B']);
    expect(executePseudocode(code, { inputs: ['12'] }).outputs).toEqual(['U']);
  });

  it('§7 FOR (positive & negative STEP, zero-trip), REPEAT UNTIL, WHILE (pp. 20–21)', () => {
    const code = `
DECLARE I : INTEGER
DECLARE Out : STRING
Out ← ""
FOR I ← 5 TO 1 STEP -2
   Out ← Out & NUM_TO_STR(I)
NEXT I
OUTPUT Out
FOR I ← 10 TO 1
   OUTPUT "NEVER"
NEXT I
DECLARE Number : INTEGER
Number ← 25
WHILE Number > 9
   Number ← Number - 9
ENDWHILE
OUTPUT Number
DECLARE Attempts : INTEGER
Attempts ← 0
REPEAT
   Attempts ← Attempts + 1
UNTIL Attempts >= 1
OUTPUT Attempts
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['531', '7', '1']);
  });

  it('§8 Functions (early RETURN, recursion) & Procedures (p. 22–24)', () => {
    const code = `
FUNCTION Max(Number1 : INTEGER, Number2 : INTEGER) RETURNS INTEGER
   IF Number1 > Number2 THEN
      RETURN Number1
   ELSE
      RETURN Number2
   ENDIF
ENDFUNCTION

FUNCTION Factorial(N : INTEGER) RETURNS INTEGER
   IF N <= 1 THEN
      RETURN 1
   ELSE
      RETURN N * Factorial(N - 1)
   ENDIF
ENDFUNCTION

OUTPUT "Penalty Fine = ", Max(10, 8 * 2)
OUTPUT Factorial(5)
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['Penalty Fine = 16', '120']);
  });

  it('§9.1 Text file handling copy FileA.txt -> FileB.txt (p. 26)', () => {
    const code = `
DECLARE LineOfText : STRING
OPENFILE "FileA.txt" FOR READ
OPENFILE "FileB.txt" FOR WRITE
WHILE NOT EOF("FileA.txt")
   READFILE "FileA.txt", LineOfText
   IF LineOfText = "" THEN
      WRITEFILE "FileB.txt", "----"
   ELSE
      WRITEFILE "FileB.txt", LineOfText
   ENDIF
ENDWHILE
CLOSEFILE "FileA.txt"
CLOSEFILE "FileB.txt"
`;
    const res = executePseudocode(code, {
      initialFiles: [{ name: 'FileA.txt', kind: 'text', lines: ['Hello', '', 'World'] }],
    });
    expect(res.ok).toBe(true);
    expect(res.unclosedFiles).toEqual([]);
    const outFile = res.finalFiles.find((f) => f.name === 'FileB.txt');
    expect(outFile?.lines).toEqual(['Hello', '----', 'World']);
  });

  it('§9.2 Random file SEEK / GETRECORD / PUTRECORD shift (p. 27)', () => {
    const code = `
TYPE Student
   DECLARE LastName : STRING
   DECLARE YearGroup : INTEGER
ENDTYPE
DECLARE Pupil : Student
DECLARE NewPupil : Student
DECLARE Position : INTEGER
NewPupil.LastName ← "Johnson"
NewPupil.YearGroup ← 6
OPENFILE "StudentFile.Dat" FOR RANDOM
FOR Position ← 3 TO 2 STEP -1
   SEEK "StudentFile.Dat", Position
   GETRECORD "StudentFile.Dat", Pupil
   SEEK "StudentFile.Dat", Position + 1
   PUTRECORD "StudentFile.Dat", Pupil
NEXT Position
SEEK "StudentFile.Dat", 2
PUTRECORD "StudentFile.Dat", NewPupil
CLOSEFILE "StudentFile.Dat"
`;
    const res = executePseudocode(code, {
      initialFiles: [
        {
          name: 'StudentFile.Dat',
          kind: 'random',
          records: {
            1: { LastName: 'Ali', YearGroup: 5 },
            2: { LastName: 'Chen', YearGroup: 6 },
            3: { LastName: 'Khan', YearGroup: 7 },
          },
        },
      ],
    });
    expect(res.ok).toBe(true);
    const f = res.finalFiles.find((x) => x.name === 'StudentFile.Dat')!;
    expect(f.records[1].LastName).toBe('Ali');
    expect(f.records[2].LastName).toBe('Johnson');
    expect(f.records[3].LastName).toBe('Chen');
    expect(f.records[4].LastName).toBe('Khan');
  });

  it('§10 OOP CLASS, PRIVATE/PUBLIC encapsulation, INHERITS, SUPER.NEW (pp. 28–29)', () => {
    const code = `
CLASS Pet
   PRIVATE Name : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING)
      Name ← GivenName
   ENDPROCEDURE
   PUBLIC FUNCTION GetName() RETURNS STRING
      RETURN Name
   ENDFUNCTION
ENDCLASS

CLASS Cat INHERITS Pet
   PRIVATE Breed : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING, GivenBreed : STRING)
      SUPER.NEW(GivenName)
      Breed ← GivenBreed
   ENDPROCEDURE
   PUBLIC FUNCTION GetBreed() RETURNS STRING
      RETURN Breed
   ENDFUNCTION
ENDCLASS

DECLARE MyCat : Cat
MyCat ← NEW Cat("Kitty", "Shorthaired")
OUTPUT MyCat.GetName(), " - ", MyCat.GetBreed()
`;
    const res = executePseudocode(code);
    expect(res.ok).toBe(true);
    expect(res.outputs).toEqual(['Kitty - Shorthaired']);

    // Enforce PRIVATE encapsulation
    const illegalAccess = code + '\nOUTPUT MyCat.Name\n';
    const illegalRes = executePseudocode(illegalAccess);
    expect(illegalRes.ok).toBe(false);
    expect(illegalRes.errors[0].message).toContain('PRIVATE');
  });

  it('Trace table generator produces sparse Paper 2 rows accurately', () => {
    const code = `
DECLARE X : INTEGER
DECLARE Total : INTEGER
Total ← 0
FOR X ← 1 TO 3
   Total ← Total + X
NEXT X
OUTPUT Total
`;
    const res = executePseudocode(code);
    const table = buildTraceTable(res.steps, ['X', 'Total', 'OUTPUT']);
    expect(table.columns).toEqual(['X', 'Total', 'OUTPUT']);
    expect(table.rows.length).toBeGreaterThanOrEqual(4);
    const lastOut = table.rows.find((r) => r.cells.OUTPUT !== '');
    expect(lastOut?.cells.OUTPUT).toBe('6');
  });
});
