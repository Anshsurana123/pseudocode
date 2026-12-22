import type { Realm } from '../types';

export const realm06Arrays: Realm = {
  id: 'realm-06',
  order: 6,
  title: 'Array Archipelago',
  shortTitle: '1D & 2D Arrays',
  tagline: 'Conquer explicit bounds, nested 2D grid loops, full-array copy, and min/max.',
  level: 'AS Core',
  accent: 'emerald',
  guideSections: '§3.1–§3.2 (pp. 10–11)',
  icon: 'Grid3x3',
  quests: [
    {
      id: 'r6-q1-lesson',
      realmId: 'realm-06',
      type: 'lesson',
      title: '1D & 2D Arrays in 9618',
      subtitle: 'Explicit bounds, indexing, and why slice assignment is banned',
      xpReward: 65,
      level: 'AS Core',
      guideRef: 'Guide §3.1–§3.2',
      estimatedMin: 4,
      cards: [
        {
          title: 'Declaring 1D and 2D Arrays',
          body: 'Always state explicit lower and upper bounds inside square brackets with a colon (`[lower:upper]`). Generally Cambridge uses a lower bound of `1`. For 2D arrays, separate the two dimensions with a comma.',
          guideRef: 'Guide §3.1, p. 10',
          codeExample: `DECLARE StudentNames : ARRAY[1:30] OF STRING\nDECLARE Grid : ARRAY[1:3,1:3] OF CHAR`,
          trap: 'Writing `ARRAY[30] OF STRING` without a lower bound loses marks on Paper 2!',
        },
        {
          title: 'Whole-Array Copy vs Slice Assignment',
          body: 'You **MAY** copy an entire array of the same size & type in one statement (`SavedGame ← Grid`). You may **NOT** assign a range/slice like `StudentNames[1 TO 30] ← ""` — always use a `FOR` loop instead!',
          guideRef: 'Guide §3.2, p. 11',
          codeExample: `SavedGame ← Grid     // Allowed!\n// StudentNames[1 TO 30] ← ""   <-- FORBIDDEN!\nFOR Index ← 1 TO 30\n   StudentNames[Index] ← ""\nNEXT Index`,
        },
      ],
      playgroundCode: `DECLARE Scores : ARRAY[1:4] OF INTEGER
DECLARE I : INTEGER
DECLARE Highest : INTEGER

Scores[1] ← 62
Scores[2] ← 88
Scores[3] ← 75
Scores[4] ← 91

Highest ← Scores[1]
FOR I ← 2 TO 4
   IF Scores[I] > Highest THEN
      Highest ← Scores[I]
   ENDIF
NEXT I
OUTPUT "Highest score: ", Highest`,
      quickCheck: [
        {
          id: 'r6-qc1',
          prompt: 'Which 2D array declaration is valid in Cambridge 9618?',
          options: [
            'DECLARE G : ARRAY[3][3] OF INTEGER',
            'DECLARE G : ARRAY[1:3,1:3] OF INTEGER',
            'DECLARE G : INTEGER[1:3,1:3]',
            'DECLARE G : ARRAY[1 TO 3, 1 TO 3] OF INTEGER',
          ],
          correctIndex: 1,
          explanation: 'Guide §3.1 specifies: ARRAY[<lower1>:<upper1>,<lower2>:<upper2>] OF <data type>.',
        },
        {
          id: 'r6-qc2',
          prompt: 'What is the proper way to reset every element of `Names : ARRAY[1:10] OF STRING` to `""`?',
          options: [
            'Names[1 TO 10] ← ""',
            'Names ← ""',
            'A FOR loop assigning Names[I] ← ""',
            'CLEAR Names',
          ],
          correctIndex: 2,
          explanation: 'Guide §3.2 explicitly forbids slice assignment like Names[1 TO 10] ← "". Use a FOR loop!',
        },
      ],
    },
    {
      id: 'r6-q2-parsons',
      realmId: 'realm-06',
      type: 'parsons',
      title: 'Sum the 2D Grid Rows',
      subtitle: 'Nested FOR loops over rows & columns (Guide p. 20)',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §3.2 & §7.1',
      estimatedMin: 4,
      prompt: 'Arrange the lines to compute the grand total of a 2×2 array `Amount`.',
      lines: [
        { id: 'a1', text: 'DECLARE Amount : ARRAY[1:2,1:2] OF INTEGER', expectedIndent: 0 },
        { id: 'a2', text: 'DECLARE Row : INTEGER', expectedIndent: 0 },
        { id: 'a3', text: 'DECLARE Col : INTEGER', expectedIndent: 0 },
        { id: 'a4', text: 'DECLARE Total : INTEGER', expectedIndent: 0 },
        { id: 'a5', text: 'Amount[1,1] ← 3', expectedIndent: 0 },
        { id: 'a6', text: 'Amount[1,2] ← 4', expectedIndent: 0 },
        { id: 'a7', text: 'Amount[2,1] ← 5', expectedIndent: 0 },
        { id: 'a8', text: 'Amount[2,2] ← 6', expectedIndent: 0 },
        { id: 'a9', text: 'Total ← 0', expectedIndent: 0 },
        { id: 'a10', text: 'FOR Row ← 1 TO 2', expectedIndent: 0 },
        { id: 'a11', text: 'FOR Col ← 1 TO 2', expectedIndent: 1 },
        { id: 'a12', text: 'Total ← Total + Amount[Row, Col]', expectedIndent: 2 },
        { id: 'a13', text: 'NEXT Col', expectedIndent: 1 },
        { id: 'a14', text: 'NEXT Row', expectedIndent: 0 },
        { id: 'a15', text: 'OUTPUT Total', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'Grand total is 18', expectedOutputs: ['18'] },
      ],
      hints: [
        'Close the inner loop (NEXT Col) before closing the outer loop (NEXT Row).',
        'Total ← 0 must happen before the outer FOR Row loop starts.',
      ],
    },
    {
      id: 'r6-q3-trace',
      realmId: 'realm-06',
      type: 'trace',
      title: 'Trace the Max Finder',
      subtitle: 'Watch Index, Value, and Max evolve across an array',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Guide §3.2',
      estimatedMin: 4,
      prompt: 'Trace `I` and `Best` as this program scans a 4-element array.',
      code: `DECLARE Data : ARRAY[1:4] OF INTEGER
DECLARE I : INTEGER
DECLARE Best : INTEGER
Data[1] ← 14
Data[2] ← 29
Data[3] ← 18
Data[4] ← 42
Best ← Data[1]
FOR I ← 2 TO 4
   IF Data[I] > Best THEN
      Best ← Data[I]
   ENDIF
NEXT I
OUTPUT Best`,
      watchColumns: ['I', 'Best', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 0, col: 'Best' },
        { row: 2, col: 'Best' },
        { row: 5, col: 'Best' },
        { row: 6, col: 'OUTPUT' },
      ],
      hints: [
        'Best starts at Data[1] = 14.',
        'At I=2, Data[2]=29 > 14 so Best=29. At I=3, 18 is NOT > 29. At I=4, Best=42.',
      ],
    },
    {
      id: 'r6-q4-bughunt',
      realmId: 'realm-06',
      type: 'bughunt',
      title: 'Banned Slice Initialization',
      subtitle: 'Fix illegal array slice syntax from Guide §3.2',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Guide §3.2, p. 11',
      estimatedMin: 4,
      prompt: 'Fix the forbidden slice assignment `Nums[1 TO 3] ← 5` using a proper `FOR ... NEXT` loop, then output `Nums[2]`.',
      buggyCode: `DECLARE Nums : ARRAY[1:3] OF INTEGER
Nums[1 TO 3] ← 5
OUTPUT Nums[2]`,
      buggyLines: [2],
      fixedSolution: `DECLARE Nums : ARRAY[1:3] OF INTEGER
DECLARE I : INTEGER
FOR I ← 1 TO 3
   Nums[I] ← 5
NEXT I
OUTPUT Nums[2]`,
      bugExplanation: 'Replaced illegal slice assignment `Nums[1 TO 3] ← 5` with an explicit `FOR I ← 1 TO 3 ... NEXT I` loop (Guide §3.2, p. 11).',
      testCases: [
        { id: 'tc1', label: 'Outputs 5', expectedOutputs: ['5'] },
      ],
      hints: [
        'Declare a loop counter I : INTEGER.',
        'Loop FOR I ← 1 TO 3 and set Nums[I] ← 5.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r6-q5-code',
      realmId: 'realm-06',
      type: 'code',
      title: 'Above-Average Counter',
      subtitle: 'Store 5 inputs in a 1D array, compute average, count above average',
      xpReward: 120,
      level: 'AS Core',
      guideRef: 'Guide §3.1–§3.2',
      estimatedMin: 6,
      prompt: 'Read 5 integers into `Scores : ARRAY[1:5] OF INTEGER`. Calculate the exact `Average` (REAL) using `/ 5`, then count and output how many scores are strictly **greater than** `Average`.',
      specBullets: [
        'Declare Scores : ARRAY[1:5] OF INTEGER',
        'Use a FOR loop to read the 5 numbers and accumulate Total',
        'Compute Average ← Total / 5 (REAL)',
        'Loop again and count elements where Scores[I] > Average',
      ],
      starterCode: `DECLARE Scores : ARRAY[1:5] OF INTEGER
DECLARE I : INTEGER
DECLARE Total : INTEGER
DECLARE Count : INTEGER
DECLARE Average : REAL

Total ← 0
Count ← 0
// Read 5 scores into the array and count those > Average
`,
      referenceSolution: `DECLARE Scores : ARRAY[1:5] OF INTEGER
DECLARE I : INTEGER
DECLARE Total : INTEGER
DECLARE Count : INTEGER
DECLARE Average : REAL

Total ← 0
Count ← 0
FOR I ← 1 TO 5
   INPUT Scores[I]
   Total ← Total + Scores[I]
NEXT I
Average ← Total / 5
FOR I ← 1 TO 5
   IF Scores[I] > Average THEN
      Count ← Count + 1
   ENDIF
NEXT I
OUTPUT Count`,
      defaultInputs: ['10', '20', '30', '40', '50'],
      testCases: [
        { id: 'tc1', label: '10,20,30,40,50 (avg 30) → 2', inputs: ['10', '20', '30', '40', '50'], expectedOutputs: ['2'], mustContainKeywords: ['ARRAY', 'FOR', 'NEXT'] },
        { id: 'tc2', label: '5,5,5,5,10 (avg 6) → 1', inputs: ['5', '5', '5', '5', '10'], expectedOutputs: ['1'], hidden: true },
        { id: 'tc3', label: '10,10,10,10,10 → 0', inputs: ['10', '10', '10', '10', '10'], expectedOutputs: ['0'], hidden: true },
      ],
      hints: [
        'First FOR loop: INPUT Scores[I] and Total ← Total + Scores[I].',
        'Average ← Total / 5 produces a REAL value automatically in 9618.',
        'Second FOR loop: IF Scores[I] > Average THEN Count ← Count + 1.',
      ],
    },
  ],
};
