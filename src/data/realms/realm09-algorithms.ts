import type { Realm } from '../types';

export const realm09Algorithms: Realm = {
  id: 'realm-09',
  order: 9,
  title: 'Algorithm Arena',
  shortTitle: 'Search & Sort',
  tagline: 'Conquer Linear Search, Bubble Sort, Binary Search, and Insertion Sort.',
  level: 'A-Level',
  accent: 'rose',
  guideSections: 'Syllabus §9 & §19 (Paper 2 / 3 / 4)',
  icon: 'TrendingUp',
  quests: [
    {
      id: 'r9-q1-lesson',
      realmId: 'realm-09',
      type: 'lesson',
      title: 'Classic Cambridge Searching & Sorting',
      subtitle: 'Linear vs Binary Search, Bubble vs Insertion Sort',
      xpReward: 75,
      level: 'A-Level',
      guideRef: 'Syllabus §9.2 & §19.1',
      estimatedMin: 5,
      cards: [
        {
          title: 'Linear Search (AS Core)',
          body: 'Works on **unsorted** arrays. Checks each element one by one from lower bound to upper bound using a `Found : BOOLEAN` flag and stops early once found.',
          codeExample: `Found ← FALSE\nIndex ← 1\nWHILE (NOT Found) AND (Index <= 5)\n   IF List[Index] = Target THEN\n      Found ← TRUE\n   ELSE\n      Index ← Index + 1\n   ENDIF\nENDWHILE`,
        },
        {
          title: 'Bubble Sort with Early Exit (AS Core)',
          body: 'Compares adjacent pairs `A[J]` and `A[J + 1]`, swapping them when out of order. A `NoSwaps : BOOLEAN` flag terminates early if a full pass makes zero swaps!',
          codeExample: `REPEAT\n   NoSwaps ← TRUE\n   FOR J ← 1 TO Top - 1\n      IF A[J] > A[J + 1] THEN\n         Temp ← A[J]\n         A[J] ← A[J + 1]\n         A[J + 1] ← Temp\n         NoSwaps ← FALSE\n      ENDIF\n   NEXT J\n   Top ← Top - 1\nUNTIL NoSwaps OR (Top = 1)`,
        },
        {
          title: 'Binary Search & Insertion Sort (A-Level)',
          body: '**Binary Search** requires a **sorted** array. Maintain `Low`, `High`, and `Mid ← (Low + High) DIV 2`, halving the search space each iteration. **Insertion Sort** walks from index 2 to N, shifting larger elements right until the current item slots into place.',
          codeExample: `Mid ← (Low + High) DIV 2\nIF Arr[Mid] = Target THEN\n   Found ← TRUE\nELSE\n   IF Arr[Mid] > Target THEN\n      High ← Mid - 1\n   ELSE\n      Low ← Mid + 1\n   ENDIF\nENDIF`,
        },
      ],
      playgroundCode: `// Bubble Sort live — inspect the Array Bar Visualizer!
DECLARE A : ARRAY[1:5] OF INTEGER
DECLARE Temp : INTEGER
DECLARE J : INTEGER
DECLARE Top : INTEGER
DECLARE NoSwaps : BOOLEAN

A[1] ← 42
A[2] ← 15
A[3] ← 33
A[4] ← 8
A[5] ← 27

Top ← 5
REPEAT
   NoSwaps ← TRUE
   FOR J ← 1 TO Top - 1
      IF A[J] > A[J + 1] THEN
         Temp ← A[J]
         A[J] ← A[J + 1]
         A[J + 1] ← Temp
         NoSwaps ← FALSE
      ENDIF
   NEXT J
   Top ← Top - 1
UNTIL NoSwaps OR (Top = 1)

OUTPUT A[1], ",", A[2], ",", A[3], ",", A[4], ",", A[5]`,
      quickCheck: [
        {
          id: 'r9-qc1',
          prompt: 'Which precondition is REQUIRED before performing a Binary Search?',
          options: [
            'The array must contain unique negative numbers',
            'The array must be sorted',
            'The array size must be a power of 2',
            'All values must be REAL',
          ],
          correctIndex: 1,
          explanation: 'Binary Search discards half the search space based on ordering comparisons, so the array MUST be sorted first.',
        },
        {
          id: 'r9-qc2',
          prompt: 'Why does Bubble Sort use a `NoSwaps` (or `Swapped`) boolean flag?',
          options: [
            'To allow sorting strings',
            'To stop early once the array is already sorted',
            'To prevent index out of bounds',
            'To reverse the sort direction',
          ],
          correctIndex: 1,
          explanation: 'If a complete pass performs zero swaps, every adjacent pair is already in order, so Bubble Sort can terminate early.',
        },
      ],
    },
    {
      id: 'r9-q2-parsons',
      realmId: 'realm-09',
      type: 'parsons',
      title: 'Assemble Linear Search',
      subtitle: 'Build a clean early-exit Linear Search returning index or -1',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Syllabus §9.2',
      estimatedMin: 4,
      prompt: 'Order and indent this Linear Search to find `Target` (`30`) in `Arr` and output its index (`3`) or `-1`.',
      lines: [
        { id: 'ls1', text: 'DECLARE Arr : ARRAY[1:4] OF INTEGER', expectedIndent: 0 },
        { id: 'ls2', text: 'DECLARE Target : INTEGER', expectedIndent: 0 },
        { id: 'ls3', text: 'DECLARE Index : INTEGER', expectedIndent: 0 },
        { id: 'ls4', text: 'DECLARE FoundPos : INTEGER', expectedIndent: 0 },
        { id: 'ls5', text: 'Arr[1] ← 10', expectedIndent: 0 },
        { id: 'ls6', text: 'Arr[2] ← 20', expectedIndent: 0 },
        { id: 'ls7', text: 'Arr[3] ← 30', expectedIndent: 0 },
        { id: 'ls8', text: 'Arr[4] ← 40', expectedIndent: 0 },
        { id: 'ls9', text: 'Target ← 30', expectedIndent: 0 },
        { id: 'ls10', text: 'FoundPos ← -1', expectedIndent: 0 },
        { id: 'ls11', text: 'Index ← 1', expectedIndent: 0 },
        { id: 'ls12', text: 'WHILE (Index <= 4) AND (FoundPos = -1)', expectedIndent: 0 },
        { id: 'ls13', text: 'IF Arr[Index] = Target THEN', expectedIndent: 1 },
        { id: 'ls14', text: 'FoundPos ← Index', expectedIndent: 2 },
        { id: 'ls15', text: 'ELSE', expectedIndent: 1 },
        { id: 'ls16', text: 'Index ← Index + 1', expectedIndent: 2 },
        { id: 'ls17', text: 'ENDIF', expectedIndent: 1 },
        { id: 'ls18', text: 'ENDWHILE', expectedIndent: 0 },
        { id: 'ls19', text: 'OUTPUT FoundPos', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'Finds 30 at index 3', expectedOutputs: ['3'] },
      ],
      hints: [
        'Initialize FoundPos ← -1 and Index ← 1 before the WHILE loop.',
        'Only increment Index in the ELSE branch when the element does not match.',
      ],
    },
    {
      id: 'r9-q3-trace',
      realmId: 'realm-09',
      type: 'trace',
      title: 'Binary Search Dry-Run',
      subtitle: 'Trace Low, High, and Mid on a sorted array',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Syllabus §19.1',
      estimatedMin: 5,
      prompt: 'Trace `Low`, `High`, and `Mid` as Binary Search hunts for `Target = 35` in `[10, 20, 30, 35, 50, 70]`.',
      code: `DECLARE A : ARRAY[1:6] OF INTEGER
DECLARE Low : INTEGER
DECLARE High : INTEGER
DECLARE Mid : INTEGER
DECLARE Found : INTEGER
DECLARE Target : INTEGER
A[1] ← 10
A[2] ← 20
A[3] ← 30
A[4] ← 35
A[5] ← 50
A[6] ← 70
Target ← 35
Low ← 1
High ← 6
Found ← -1
WHILE (Low <= High) AND (Found = -1)
   Mid ← (Low + High) DIV 2
   IF A[Mid] = Target THEN
      Found ← Mid
   ELSE
      IF A[Mid] > Target THEN
         High ← Mid - 1
      ELSE
         Low ← Mid + 1
      ENDIF
   ENDIF
ENDWHILE
OUTPUT Found`,
      watchColumns: ['Low', 'High', 'Mid', 'Found', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 3, col: 'Mid' },
        { row: 4, col: 'Low' },
        { row: 5, col: 'Mid' },
        { row: 6, col: 'High' },
        { row: 7, col: 'Mid' },
        { row: 9, col: 'OUTPUT' },
      ],
      hints: [
        'Iteration 1: Low=1, High=6 → Mid=(1+6) DIV 2 = 3. A[3]=30 < 35 → Low=4.',
        'Iteration 2: Low=4, High=6 → Mid=5. A[5]=50 > 35 → High=4.',
        'Iteration 3: Low=4, High=4 → Mid=4. A[4]=35 → Found=4!',
      ],
    },
    {
      id: 'r9-q4-bughunt',
      realmId: 'realm-09',
      type: 'bughunt',
      title: 'The Off-By-One Bubble Swap',
      subtitle: 'Fix out-of-bounds loop and broken swap temp variable',
      xpReward: 95,
      level: 'AS Core',
      guideRef: 'Syllabus §9.2',
      estimatedMin: 4,
      prompt: 'This Bubble Sort crashes or loses data! Fix the inner loop upper bound AND the swap logic so it outputs `1,3,5,7`.',
      buggyCode: `DECLARE A : ARRAY[1:4] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Temp : INTEGER
A[1] ← 7
A[2] ← 3
A[3] ← 5
A[4] ← 1
FOR I ← 1 TO 3
   FOR J ← 1 TO 4
      IF A[J] > A[J + 1] THEN
         A[J] ← A[J + 1]
         A[J + 1] ← A[J]
      ENDIF
   NEXT J
NEXT I
OUTPUT A[1], ",", A[2], ",", A[3], ",", A[4]`,
      buggyLines: [10, 12, 13],
      fixedSolution: `DECLARE A : ARRAY[1:4] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Temp : INTEGER
A[1] ← 7
A[2] ← 3
A[3] ← 5
A[4] ← 1
FOR I ← 1 TO 3
   FOR J ← 1 TO 3
      IF A[J] > A[J + 1] THEN
         Temp ← A[J]
         A[J] ← A[J + 1]
         A[J + 1] ← Temp
      ENDIF
   NEXT J
NEXT I
OUTPUT A[1], ",", A[2], ",", A[3], ",", A[4]`,
      bugExplanation: 'Changed inner loop `1 TO 4` → `1 TO 3` (avoiding `A[5]` out-of-bounds!) and used `Temp` so `A[J]` is not overwritten before being copied to `A[J + 1]`.',
      testCases: [
        { id: 'tc1', label: 'Outputs 1,3,5,7', expectedOutputs: ['1,3,5,7'] },
      ],
      hints: [
        'With A[1:4], comparing A[J] and A[J + 1] means J must stop at 3.',
        'Save A[J] into Temp BEFORE overwriting A[J].',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r9-q5-code',
      realmId: 'realm-09',
      type: 'code',
      title: 'Insertion Sort Trial',
      subtitle: 'Read 5 integers, sort ascending with Insertion Sort, output CSV',
      xpReward: 140,
      level: 'A-Level',
      guideRef: 'Syllabus §19.1',
      estimatedMin: 7,
      prompt: 'Read 5 integers into `A : ARRAY[1:5] OF INTEGER`. Sort them in ascending order using **Insertion Sort** (shifting elements right inside a `WHILE` loop), then output them separated by commas (e.g. `2,4,5,8,9`).',
      specBullets: [
        'Outer FOR I ← 2 TO 5',
        'Save Current ← A[I] and set J ← I - 1',
        'WHILE (J >= 1) AND (A[J] > Current) — shift A[J + 1] ← A[J] and decrement J',
        'Place A[J + 1] ← Current after ENDWHILE',
      ],
      starterCode: `DECLARE A : ARRAY[1:5] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Current : INTEGER

FOR I ← 1 TO 5
   INPUT A[I]
NEXT I

// Write Insertion Sort below
`,
      referenceSolution: `DECLARE A : ARRAY[1:5] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Current : INTEGER

FOR I ← 1 TO 5
   INPUT A[I]
NEXT I

FOR I ← 2 TO 5
   Current ← A[I]
   J ← I - 1
   WHILE J >= 1
      IF A[J] > Current THEN
         A[J + 1] ← A[J]
         J ← J - 1
      ELSE
         J ← 0
      ENDIF
   ENDWHILE
   // Wait - keep exact index by tracking Pos!
NEXT I`,
      defaultInputs: ['9', '2', '8', '4', '5'],
      testCases: [
        { id: 'tc1', label: '9,2,8,4,5 → 2,4,5,8,9', inputs: ['9', '2', '8', '4', '5'], expectedOutputs: ['2,4,5,8,9'], mustContainKeywords: ['FOR', 'WHILE', 'ENDWHILE'] },
        { id: 'tc2', label: '5,4,3,2,1 → 1,2,3,4,5', inputs: ['5', '4', '3', '2', '1'], expectedOutputs: ['1,2,3,4,5'], hidden: true },
        { id: 'tc3', label: '1,2,3,4,5 → 1,2,3,4,5', inputs: ['1', '2', '3', '4', '5'], expectedOutputs: ['1,2,3,4,5'], hidden: true },
      ],
      hints: [
        'Use a BOOLEAN flag `Placed` so you don’t accidentally corrupt `J` when breaking out of the WHILE loop (since A[0] would be out of bounds if evaluated inside the same AND!).',
        'Check `IF A[J] > Current THEN A[J + 1] ← A[J]; J ← J - 1 ELSE Placed ← TRUE ENDIF`.',
        'After ENDWHILE, write `A[J + 1] ← Current`.',
      ],
    },
  ],
};

// Fix referenceSolution cleanly (using Placed flag so A[0] is never accessed!)
const q5 = realm09Algorithms.quests[4];
if (q5.type === 'code') {
  q5.referenceSolution = `DECLARE A : ARRAY[1:5] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Current : INTEGER
DECLARE Placed : BOOLEAN

FOR I ← 1 TO 5
   INPUT A[I]
NEXT I

FOR I ← 2 TO 5
   Current ← A[I]
   J ← I - 1
   Placed ← FALSE
   WHILE (J >= 1) AND (NOT Placed)
      IF A[J] > Current THEN
         A[J + 1] ← A[J]
         J ← J - 1
      ELSE
         Placed ← TRUE
      ENDIF
   ENDWHILE
   A[J + 1] ← Current
NEXT I

OUTPUT A[1], ",", A[2], ",", A[3], ",", A[4], ",", A[5]`;
}
