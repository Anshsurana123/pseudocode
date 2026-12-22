import type { Realm } from '../types';

export const realm07Subroutines: Realm = {
  id: 'realm-07',
  order: 7,
  title: 'Modular Forge',
  shortTitle: 'Procedures & Functions',
  tagline: 'Master PROCEDURE/CALL, FUNCTION/RETURNS/RETURN, and sticky BYREF.',
  level: 'AS Core',
  accent: 'violet',
  guideSections: '§8.1–§8.3 (pp. 22–24)',
  icon: 'Boxes',
  quests: [
    {
      id: 'r7-q1-lesson',
      realmId: 'realm-07',
      type: 'lesson',
      title: 'Procedures vs Functions & BYREF',
      subtitle: 'When to use CALL, RETURNS, and the sticky BYREF rule',
      xpReward: 65,
      level: 'AS Core',
      guideRef: 'Guide §8.1–§8.3',
      estimatedMin: 5,
      cards: [
        {
          title: 'PROCEDURE & CALL',
          body: 'A `PROCEDURE` performs an action and does **NOT** return a value. Always invoke it with **`CALL MyProc(...)`** as a standalone statement.',
          guideRef: 'Guide §8.1, pp. 22–23',
          codeExample: `PROCEDURE Greet(Name : STRING)\n   OUTPUT "Hello, ", Name\nENDPROCEDURE\n\nCALL Greet("Ali")`,
        },
        {
          title: 'FUNCTION, RETURNS & RETURN',
          body: 'A `FUNCTION` **MUST** declare `RETURNS <type>` in its header and execute `RETURN <value>` (which exits immediately). Call a function inside an expression — **NEVER** with `CALL`!',
          guideRef: 'Guide §8.2, pp. 23–24',
          codeExample: `FUNCTION Max(A : INTEGER, B : INTEGER) RETURNS INTEGER\n   IF A > B THEN\n      RETURN A\n   ELSE\n      RETURN B\n   ENDIF\nENDFUNCTION\nOUTPUT Max(10, 24)`,
          trap: 'Writing `CALL Max(10, 24)` or omitting `RETURNS INTEGER` loses marks every exam session!',
        },
        {
          title: 'BYVAL vs Sticky BYREF',
          body: 'By default parameters are passed `BYVAL` (a copy). Prefix with `BYREF` to modify the caller’s variable directly! **Official §8.3 rule:** once `BYREF` (or `BYVAL`) appears, it applies to **all following parameters** until changed! And NEVER pass `BYREF` to a `FUNCTION`.',
          guideRef: 'Guide §8.3, p. 24',
          codeExample: `PROCEDURE SWAP(BYREF X : INTEGER, Y : INTEGER)\n   // BOTH X and Y are BYREF!\n   DECLARE Temp : INTEGER\n   Temp ← X\n   X ← Y\n   Y ← Temp\nENDPROCEDURE`,
        },
      ],
      playgroundCode: `PROCEDURE DoubleIt(BYREF Num : INTEGER)
   Num ← Num * 2
ENDPROCEDURE

FUNCTION Square(N : INTEGER) RETURNS INTEGER
   RETURN N * N
ENDFUNCTION

DECLARE Val : INTEGER
Val ← 5
CALL DoubleIt(Val)
OUTPUT "After BYREF DoubleIt: ", Val
OUTPUT "Square of Val: ", Square(Val)`,
      quickCheck: [
        {
          id: 'r7-qc1',
          prompt: 'In `PROCEDURE SWAP(BYREF X : INTEGER, Y : INTEGER)`, how is `Y` passed?',
          options: [
            'BYVAL (default)',
            'BYREF (sticky from X)',
            'As a global constant',
            'Syntax error — keyword must repeat',
          ],
          correctIndex: 1,
          explanation: 'Per Guide §8.3 (p. 24), BYREF/BYVAL need not be repeated — it carries forward to subsequent parameters.',
        },
        {
          id: 'r7-qc2',
          prompt: 'Which call is CORRECT for `FUNCTION Cube(N : INTEGER) RETURNS INTEGER`?',
          options: [
            'CALL Cube(3)',
            'Result ← Cube(3)',
            'Cube(3)',
            'RETURN Cube(3)',
          ],
          correctIndex: 1,
          explanation: 'Functions return a value and must ONLY be called as part of an expression, never with CALL.',
        },
      ],
    },
    {
      id: 'r7-q2-parsons',
      realmId: 'realm-07',
      type: 'parsons',
      title: 'Forge the Official SWAP',
      subtitle: 'Assemble Guide p. 24 SWAP procedure and test it',
      xpReward: 80,
      level: 'AS Core',
      guideRef: 'Guide §8.3, p. 24',
      estimatedMin: 4,
      prompt: 'Order the lines to define `SWAP(BYREF X, Y)` and swap `A = 3` and `B = 9`.',
      lines: [
        { id: 'sw1', text: 'PROCEDURE SWAP(BYREF X : INTEGER, Y : INTEGER)', expectedIndent: 0 },
        { id: 'sw2', text: 'DECLARE Temp : INTEGER', expectedIndent: 1 },
        { id: 'sw3', text: 'Temp ← X', expectedIndent: 1 },
        { id: 'sw4', text: 'X ← Y', expectedIndent: 1 },
        { id: 'sw5', text: 'Y ← Temp', expectedIndent: 1 },
        { id: 'sw6', text: 'ENDPROCEDURE', expectedIndent: 0 },
        { id: 'sw7', text: 'DECLARE A : INTEGER', expectedIndent: 0 },
        { id: 'sw8', text: 'DECLARE B : INTEGER', expectedIndent: 0 },
        { id: 'sw9', text: 'A ← 3', expectedIndent: 0 },
        { id: 'sw10', text: 'B ← 9', expectedIndent: 0 },
        { id: 'sw11', text: 'CALL SWAP(A, B)', expectedIndent: 0 },
        { id: 'sw12', text: 'OUTPUT A, ",", B', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'Outputs 9,3', expectedOutputs: ['9,3'] },
      ],
      hints: [
        'Save X in Temp BEFORE overwriting X with Y.',
        'Use CALL SWAP(A, B) to invoke the procedure.',
      ],
    },
    {
      id: 'r7-q3-trace',
      realmId: 'realm-07',
      type: 'trace',
      title: 'BYVAL vs BYREF Showdown',
      subtitle: 'Trace which variable actually mutates!',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Guide §8.3',
      estimatedMin: 4,
      prompt: 'Notice that `A` is passed `BYVAL` while `B` is passed `BYREF`. Fill in the final values of `A`, `B`, and `OUTPUT`.',
      code: `PROCEDURE Adjust(BYVAL X : INTEGER, BYREF Y : INTEGER)
   X ← X + 10
   Y ← Y + 10
ENDPROCEDURE

DECLARE A : INTEGER
DECLARE B : INTEGER
A ← 5
B ← 5
CALL Adjust(A, B)
OUTPUT A, ",", B`,
      watchColumns: ['A', 'B', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 2, col: 'B' },
        { row: 3, col: 'OUTPUT' },
      ],
      hints: [
        'A is passed BYVAL, so changing X inside Adjust does NOT change A.',
        'B is passed BYREF, so Y aliases B — changing Y changes B to 15!',
      ],
    },
    {
      id: 'r7-q4-bughunt',
      realmId: 'realm-07',
      type: 'bughunt',
      title: 'The Broken Function Call',
      subtitle: 'Fix CALL on a FUNCTION and BYREF parameter misuse',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Guide §8.2–§8.3',
      estimatedMin: 4,
      prompt: 'Fix the Cambridge rules broken in this `Triple` function and its call so it reads `Num`, calls `Triple(Num)`, and outputs `3 * Num` (e.g. `7` → `21`).',
      buggyCode: `FUNCTION Triple(BYREF N : INTEGER) RETURNS INTEGER
   RETURN N * 3
ENDFUNCTION

DECLARE Num : INTEGER
DECLARE Ans : INTEGER
INPUT Num
CALL Triple(Num)
Ans ← 21
OUTPUT Ans`,
      buggyLines: [1, 8, 9],
      fixedSolution: `FUNCTION Triple(BYVAL N : INTEGER) RETURNS INTEGER
   RETURN N * 3
ENDFUNCTION

DECLARE Num : INTEGER
DECLARE Ans : INTEGER
INPUT Num
Ans ← Triple(Num)
OUTPUT Ans`,
      bugExplanation: 'Changed `BYREF` to `BYVAL` on FUNCTION parameter (§8.3) and called `Triple(Num)` in an assignment expression instead of `CALL` (§8.2).',
      inputs: ['7'],
      testCases: [
        { id: 'tc1', label: '7 → 21', inputs: ['7'], expectedOutputs: ['21'] },
        { id: 'tc2', label: '4 → 12', inputs: ['4'], expectedOutputs: ['12'], hidden: true },
      ],
      hints: [
        'Functions should NEVER take BYREF parameters.',
        'Replace `CALL Triple(Num)` with `Ans ← Triple(Num)` and remove the hard-coded `Ans ← 21`.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r7-q5-code',
      realmId: 'realm-07',
      type: 'code',
      title: 'Celsius to Fahrenheit Function',
      subtitle: 'Write a typed FUNCTION and call it cleanly in OUTPUT',
      xpReward: 115,
      level: 'AS Core',
      guideRef: 'Guide §8.2',
      estimatedMin: 5,
      prompt: 'Define `FUNCTION ToFahrenheit(C : REAL) RETURNS REAL` that returns `C * 9 / 5 + 32`. In the main program, read a REAL `TempC` and output `ToFahrenheit(TempC)`.',
      specBullets: [
        'Use FUNCTION ToFahrenheit(C : REAL) RETURNS REAL',
        'Must use RETURN (never OUTPUT inside the function)',
        'Do NOT use CALL when invoking the function',
      ],
      starterCode: `// Define FUNCTION ToFahrenheit below

DECLARE TempC : REAL
INPUT TempC
// Output ToFahrenheit(TempC)
`,
      referenceSolution: `FUNCTION ToFahrenheit(C : REAL) RETURNS REAL
   RETURN (C * 9 / 5) + 32
ENDFUNCTION

DECLARE TempC : REAL
INPUT TempC
OUTPUT ToFahrenheit(TempC)`,
      defaultInputs: ['100.0'],
      testCases: [
        { id: 'tc1', label: '100.0°C → 212.0°F', inputs: ['100.0'], expectedOutputs: ['212.0'], mustContainKeywords: ['FUNCTION', 'RETURNS', 'RETURN', 'ENDFUNCTION'] },
        { id: 'tc2', label: '0.0°C → 32.0°F', inputs: ['0.0'], expectedOutputs: ['32.0'], hidden: true },
        { id: 'tc3', label: '25.0°C → 77.0°F', inputs: ['25.0'], expectedOutputs: ['77.0'], hidden: true },
      ],
      hints: [
        'Header: FUNCTION ToFahrenheit(C : REAL) RETURNS REAL',
        'Inside: RETURN (C * 9 / 5) + 32',
        'Main program: OUTPUT ToFahrenheit(TempC)',
      ],
    },
  ],
};
