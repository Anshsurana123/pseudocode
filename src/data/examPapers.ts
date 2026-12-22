import type { ExamPaper } from './types';

export const EXAM_PAPERS: ExamPaper[] = [
  {
    id: 'mock-p2-alpha',
    title: 'Paper 2 Mini-Mock A: Core Logic & Files',
    paperCode: '9618/21 (Practice)',
    durationMinutes: 25,
    totalMarks: 22,
    description: 'Tests variable declarations, Examiner-grade syntax audit, Trace Table dry-run, and a classic Paper 2 string/file algorithm.',
    tasks: [
      {
        id: 'm1-q1',
        label: 'Question 1(a) — Syntax Audit & Repair',
        marks: 6,
        type: 'audit',
        prompt: 'The candidate pseudocode below contains several Cambridge 9618 syntax errors. Rewrite it cleanly so it declares all variables, reads a distance (REAL) and time (REAL), calculates speed = distance / time, and outputs "Fast" if speed > 10.0 else "Slow".',
        starterCode: `distance = 0
INPUT distance
INPUT time
speed = distance / time
IF speed > 10.0 THEN
   print("Fast")
ELSE
   print("Slow")
ENDIF`,
        referenceSolution: `DECLARE Distance : REAL
DECLARE Time : REAL
DECLARE Speed : REAL
INPUT Distance
INPUT Time
Speed ← Distance / Time
IF Speed > 10.0 THEN
   OUTPUT "Fast"
ELSE
   OUTPUT "Slow"
ENDIF`,
        inputs: ['50.0', '2.0'],
        testCases: [
          { id: 't1', label: '50 / 2 = 25 → Fast', inputs: ['50.0', '2.0'], expectedOutputs: ['Fast'] },
          { id: 't2', label: '10 / 2 = 5 → Slow', inputs: ['10.0', '2.0'], expectedOutputs: ['Slow'] },
        ],
        markScheme: [
          { code: 'M1', description: 'Explicit DECLARE statements for variables', check: 'keyword', keyword: 'DECLARE', points: 2 },
          { code: 'A1', description: 'Produces correct Fast/Slow outputs across test cases', check: 'test_pass', points: 2 },
          { code: 'A1', description: '100% Cambridge syntax compliance (←, OUTPUT, UPPERCASE)', check: 'lint_clean', points: 2 },
        ],
      },
      {
        id: 'm1-q2',
        label: 'Question 2 — Trace Table Dry-Run',
        marks: 6,
        type: 'trace',
        prompt: 'Complete the missing entries in this Paper 2 trace table for a loop using DIV and MOD.',
        code: `DECLARE Num : INTEGER
DECLARE Sum : INTEGER
DECLARE Digit : INTEGER
Num ← 348
Sum ← 0
WHILE Num > 0
   Digit ← Num MOD 10
   Sum ← Sum + Digit
   Num ← Num DIV 10
ENDWHILE
OUTPUT Sum`,
        watchColumns: ['Num', 'Digit', 'Sum', 'OUTPUT'],
        blankCells: [
          { row: 1, col: 'Digit' },
          { row: 3, col: 'Num' },
          { row: 4, col: 'Digit' },
          { row: 5, col: 'Sum' },
          { row: 8, col: 'Sum' },
          { row: 10, col: 'OUTPUT' },
        ],
        markScheme: [
          { code: 'M1+A1', description: 'All 6 missing trace cells accurately completed', check: 'trace_pass', points: 6 },
        ],
      },
      {
        id: 'm1-q3',
        label: 'Question 3 — Write Function `CountVowels`',
        marks: 10,
        type: 'code',
        prompt: 'Write `FUNCTION CountVowels(Word : STRING) RETURNS INTEGER` that loops through each character using `MID(Word, I, 1)` and `TO_UPPER(...)`, counting how many characters are `A`, `E`, `I`, `O`, or `U`. Read a word in main and output `CountVowels(Text)`.',
        starterCode: `FUNCTION CountVowels(Word : STRING) RETURNS INTEGER
   // Complete function
ENDFUNCTION

DECLARE Text : STRING
INPUT Text
OUTPUT CountVowels(Text)`,
        referenceSolution: `FUNCTION CountVowels(Word : STRING) RETURNS INTEGER
   DECLARE I : INTEGER
   DECLARE Count : INTEGER
   DECLARE Ch : STRING
   Count ← 0
   FOR I ← 1 TO LENGTH(Word)
      Ch ← TO_UPPER(MID(Word, I, 1))
      CASE OF Ch
         "A" : Count ← Count + 1
         "E" : Count ← Count + 1
         "I" : Count ← Count + 1
         "O" : Count ← Count + 1
         "U" : Count ← Count + 1
      ENDCASE
   NEXT I
   RETURN Count
ENDFUNCTION

DECLARE Text : STRING
INPUT Text
OUTPUT CountVowels(Text)`,
        inputs: ['Cambridge'],
        testCases: [
          { id: 't1', label: '"Cambridge" → 3', inputs: ['Cambridge'], expectedOutputs: ['3'] },
          { id: 't2', label: '"EDUCATION" → 5', inputs: ['EDUCATION'], expectedOutputs: ['5'] },
          { id: 't3', label: '"rhythm" → 0', inputs: ['rhythm'], expectedOutputs: ['0'] },
        ],
        markScheme: [
          { code: 'M1', description: 'Correct FUNCTION header with RETURNS INTEGER', check: 'keyword', keyword: 'RETURNS', points: 2 },
          { code: 'M1', description: 'Uses LENGTH and MID to iterate characters', check: 'keyword', keyword: 'MID', points: 2 },
          { code: 'A1', description: 'Passes all vowel-counting test cases', check: 'test_pass', points: 4 },
          { code: 'A1', description: 'Clean Cambridge 9618 syntax', check: 'lint_clean', points: 2 },
        ],
      },
    ],
  },
  {
    id: 'mock-p2-beta',
    title: 'Paper 2 Mini-Mock B: Arrays, Files & ADTs',
    paperCode: '9618/22 (Practice)',
    durationMinutes: 25,
    totalMarks: 22,
    description: 'Focuses on Bubble Sort tracing, sequential text file filtering, and BYREF procedure design.',
    tasks: [
      {
        id: 'm2-q1',
        label: 'Question 1 — File Filtering Program',
        marks: 10,
        type: 'code',
        prompt: 'Write pseudocode to read lines from `"Items.txt"` and write every line starting with `"VIP"` (using `LEFT(Line, 3) = "VIP"`) to `"Priority.txt"`. Close both files and output the count of VIP lines.',
        starterCode: `DECLARE Line : STRING
DECLARE VipCount : INTEGER
VipCount ← 0
// Open files, filter VIP lines, close files, output VipCount
`,
        referenceSolution: `DECLARE Line : STRING
DECLARE VipCount : INTEGER
VipCount ← 0
OPENFILE "Items.txt" FOR READ
OPENFILE "Priority.txt" FOR WRITE
WHILE NOT EOF("Items.txt")
   READFILE "Items.txt", Line
   IF LEFT(Line, 3) = "VIP" THEN
      WRITEFILE "Priority.txt", Line
      VipCount ← VipCount + 1
   ENDIF
ENDWHILE
CLOSEFILE "Items.txt"
CLOSEFILE "Priority.txt"
OUTPUT VipCount`,
        initialFiles: [
          { name: 'Items.txt', kind: 'text', lines: ['VIP-101', 'REG-202', 'VIP-303', 'REG-404'] },
        ],
        testCases: [
          {
            id: 't1',
            label: 'Copies VIP-101, VIP-303 and outputs 2',
            initialFiles: [{ name: 'Items.txt', kind: 'text', lines: ['VIP-101', 'REG-202', 'VIP-303', 'REG-404'] }],
            expectedOutputs: ['2'],
            expectedFiles: { 'Priority.txt': ['VIP-101', 'VIP-303'] },
          },
        ],
        markScheme: [
          { code: 'M1', description: 'Uses OPENFILE & EOF loop', check: 'keyword', keyword: 'EOF', points: 2 },
          { code: 'M1', description: 'Calls CLOSEFILE', check: 'keyword', keyword: 'CLOSEFILE', points: 2 },
          { code: 'A1', description: 'Outputs correct count and writes Priority.txt accurately', check: 'test_pass', points: 4 },
          { code: 'A1', description: 'Zero Cambridge syntax errors', check: 'lint_clean', points: 2 },
        ],
      },
      {
        id: 'm2-q2',
        label: 'Question 2 — Trace Bubble Sort Pass 1',
        marks: 6,
        type: 'trace',
        prompt: 'Complete the missing values for `J`, `A[1]`, `A[2]`, and `OUTPUT` during one pass of Bubble Sort.',
        code: `DECLARE A : ARRAY[1:3] OF INTEGER
DECLARE J : INTEGER
DECLARE Temp : INTEGER
A[1] ← 9
A[2] ← 4
A[3] ← 2
FOR J ← 1 TO 2
   IF A[J] > A[J + 1] THEN
      Temp ← A[J]
      A[J] ← A[J + 1]
      A[J + 1] ← Temp
   ENDIF
NEXT J
OUTPUT A[1], ",", A[2], ",", A[3]`,
        watchColumns: ['J', 'A[1]', 'A[2]', 'A[3]', 'OUTPUT'],
        blankCells: [
          { row: 4, col: 'A[1]' },
          { row: 5, col: 'A[2]' },
          { row: 8, col: 'A[3]' },
          { row: 9, col: 'OUTPUT' },
        ],
        markScheme: [
          { code: 'M1+A1', description: 'All trace table entries correct', check: 'trace_pass', points: 6 },
        ],
      },
      {
        id: 'm2-q3',
        label: 'Question 3 — Clamp Procedure (BYREF)',
        marks: 6,
        type: 'code',
        prompt: 'Write `PROCEDURE Clamp(BYREF Val : INTEGER, Low : INTEGER, High : INTEGER)` — note, put `BYVAL` before `Low` so only `Val` is BYREF! Clamp `Val` to stay within `[Low, High]`. Read `Val`, call `Clamp(Val, 0, 100)`, and output `Val`.',
        starterCode: `// Define PROCEDURE Clamp(BYREF Val : INTEGER, BYVAL Low : INTEGER, High : INTEGER)

DECLARE Score : INTEGER
INPUT Score
CALL Clamp(Score, 0, 100)
OUTPUT Score`,
        referenceSolution: `PROCEDURE Clamp(BYREF Val : INTEGER, BYVAL Low : INTEGER, High : INTEGER)
   IF Val < Low THEN
      Val ← Low
   ENDIF
   IF Val > High THEN
      Val ← High
   ENDIF
ENDPROCEDURE

DECLARE Score : INTEGER
INPUT Score
CALL Clamp(Score, 0, 100)
OUTPUT Score`,
        inputs: ['135'],
        testCases: [
          { id: 't1', label: '135 → 100', inputs: ['135'], expectedOutputs: ['100'] },
          { id: 't2', label: '-12 → 0', inputs: ['-12'], expectedOutputs: ['0'] },
          { id: 't3', label: '42 → 42', inputs: ['42'], expectedOutputs: ['42'] },
        ],
        markScheme: [
          { code: 'M1', description: 'Uses BYREF on Val', check: 'keyword', keyword: 'BYREF', points: 2 },
          { code: 'A1', description: 'Passes all boundary tests (low, high, inside)', check: 'test_pass', points: 2 },
          { code: 'A1', description: 'Clean Cambridge 9618 syntax', check: 'lint_clean', points: 2 },
        ],
      },
    ],
  },
];
