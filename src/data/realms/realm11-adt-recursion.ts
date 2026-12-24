import type { Realm } from '../types';

export const realm11AdtRecursion: Realm = {
  id: 'realm-11',
  order: 11,
  title: 'ADT Citadel & Recursion',
  shortTitle: 'ADTs & Recursion',
  tagline: 'Implement Stack, Circular Queue, Linked List, Binary Tree, and Recursion.',
  level: 'A-Level',
  accent: 'sky',
  guideSections: '§4 Intro & Syllabus §12 / §19–§20',
  icon: 'GitBranch',
  quests: [
    {
      id: 'r11-q1-lesson',
      realmId: 'realm-11',
      type: 'lesson',
      title: 'Stacks, Queues, Linked Lists, Trees & Recursion',
      subtitle: 'Static array implementations with pointers + base cases',
      xpReward: 80,
      level: 'A-Level',
      guideRef: 'Guide §4 & Syllabus §12, §19–§20',
      estimatedMin: 6,
      cards: [
        {
          title: 'Stack (LIFO) & Circular Queue (FIFO)',
          body: 'A **Stack** uses `TopPointer`: `Push` checks overflow (`TopPointer = MaxSize`) then increments & writes; `Pop` checks underflow (`TopPointer = 0`) then reads & decrements. A **Circular Queue** wraps pointers with `MOD` (e.g. `Tail ← (Tail MOD Max) + 1`) and tracks `ItemCount`!',
          codeExample: `// Push onto Stack\nIF TopPointer = MaxSize THEN\n   OUTPUT "Stack full"\nELSE\n   TopPointer ← TopPointer + 1\n   Stack[TopPointer] ← NewItem\nENDIF`,
        },
        {
          title: 'Linked List & Binary Tree via Record Arrays',
          body: 'Cambridge implements Linked Lists and Binary Trees using **arrays of records** (or parallel arrays) plus integer index pointers: `StartPointer` and `FreePointer` for Linked Lists; `RootPointer`, `LeftPointer`, and `RightPointer` for Binary Trees. A null link is usually `0` or `-1`.',
          codeExample: `TYPE TreeNode\n   DECLARE Data : INTEGER\n   DECLARE LeftPtr : INTEGER\n   DECLARE RightPtr : INTEGER\nENDTYPE`,
        },
        {
          title: 'Recursion: Base Case + General Case',
          body: 'Every recursive function MUST have a **base case** (stopping condition without a recursive call) and a **general case** that moves strictly closer to the base case, otherwise you get a stack overflow!',
          codeExample: `FUNCTION Factorial(N : INTEGER) RETURNS INTEGER\n   IF N <= 1 THEN\n      RETURN 1\n   ELSE\n      RETURN N * Factorial(N - 1)\n   ENDIF\nENDFUNCTION`,
        },
      ],
      playgroundCode: `// Live Recursive Factorial — watch the Call Stack tab!
FUNCTION Factorial(N : INTEGER) RETURNS INTEGER
   IF N <= 1 THEN
      RETURN 1
   ELSE
      RETURN N * Factorial(N - 1)
   ENDIF
ENDFUNCTION

OUTPUT "5! = ", Factorial(5)`,
      quickCheck: [
        {
          id: 'r11-qc1',
          prompt: 'Which two elements are MANDATORY in every recursive function?',
          options: [
            'A FOR loop and a global array',
            'A Base Case and a General (Recursive) Case',
            'A BYREF parameter and a Class',
            'Two RETURN statements inside a CASE OF',
          ],
          correctIndex: 1,
          explanation: 'Without a Base Case, recursion never stops and causes Stack Overflow. The General Case reduces the problem toward the Base Case.',
        },
        {
          id: 'r11-qc2',
          prompt: 'Why does a Circular Queue use `MOD` when advancing `HeadPointer` or `TailPointer`?',
          options: [
            'To sort the queue automatically',
            'To wrap the pointer back to the start of the array',
            'To check if the queue contains strings',
            'To double the array size dynamically',
          ],
          correctIndex: 1,
          explanation: 'MOD arithmetic reuses freed slots at the beginning of the fixed-size array.',
        },
      ],
    },
    {
      id: 'r11-q2-parsons',
      realmId: 'realm-11',
      type: 'parsons',
      title: 'Build the Stack Push',
      subtitle: 'Handle overflow safely on a 1-based stack',
      xpReward: 95,
      level: 'A-Level',
      guideRef: 'Syllabus §12.3',
      estimatedMin: 4,
      prompt: 'Assemble this Stack Push procedure with overflow check, push 42 and 99, then output the top item (`99`).',
      lines: [
        { id: 'st1', text: 'DECLARE Stack : ARRAY[1:3] OF INTEGER', expectedIndent: 0 },
        { id: 'st2', text: 'DECLARE Top : INTEGER', expectedIndent: 0 },
        { id: 'st3', text: 'PROCEDURE Push(Item : INTEGER)', expectedIndent: 0 },
        { id: 'st4', text: 'IF Top = 3 THEN', expectedIndent: 1 },
        { id: 'st5', text: 'OUTPUT "OVERFLOW"', expectedIndent: 2 },
        { id: 'st6', text: 'ELSE', expectedIndent: 1 },
        { id: 'st7', text: 'Top ← Top + 1', expectedIndent: 2 },
        { id: 'st8', text: 'Stack[Top] ← Item', expectedIndent: 2 },
        { id: 'st9', text: 'ENDIF', expectedIndent: 1 },
        { id: 'st10', text: 'ENDPROCEDURE', expectedIndent: 0 },
        { id: 'st11', text: 'Top ← 0', expectedIndent: 0 },
        { id: 'st12', text: 'CALL Push(42)', expectedIndent: 0 },
        { id: 'st13', text: 'CALL Push(99)', expectedIndent: 0 },
        { id: 'st14', text: 'OUTPUT Stack[Top]', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'LIFO top is 99', expectedOutputs: ['99'] },
      ],
      hints: [
        'Increment Top BEFORE storing Stack[Top] ← Item (since Top starts at 0).',
        'Check Top = 3 for overflow BEFORE incrementing.',
      ],
    },
    {
      id: 'r11-q3-trace',
      realmId: 'realm-11',
      type: 'trace',
      title: 'Trace a Circular Queue',
      subtitle: 'Watch Head, Tail, and ItemCount wrap with MOD',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Syllabus §12.3',
      estimatedMin: 5,
      prompt: 'Trace `Head`, `Tail`, and `Count` across enqueues and dequeues on a circular queue of capacity 3.',
      code: `DECLARE Q : ARRAY[1:3] OF STRING
DECLARE Head : INTEGER
DECLARE Tail : INTEGER
DECLARE Count : INTEGER

Head ← 1
Tail ← 0
Count ← 0

Tail ← (Tail MOD 3) + 1
Q[Tail] ← "A"
Count ← Count + 1

Tail ← (Tail MOD 3) + 1
Q[Tail] ← "B"
Count ← Count + 1

OUTPUT Q[Head]
Head ← (Head MOD 3) + 1
Count ← Count - 1

Tail ← (Tail MOD 3) + 1
Q[Tail] ← "C"
Count ← Count + 1

Tail ← (Tail MOD 3) + 1
Q[Tail] ← "D"
Count ← Count + 1
OUTPUT Q[Tail]`,
      watchColumns: ['Head', 'Tail', 'Count', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 3, col: 'Tail' },
        { row: 7, col: 'OUTPUT' },
        { row: 8, col: 'Head' },
        { row: 12, col: 'Tail' },
        { row: 14, col: 'OUTPUT' },
      ],
      hints: [
        'Tail wraps: 0→1 ("A"), 1→2 ("B"), 2→3 ("C"), (3 MOD 3)+1 = 1 ("D")!',
        'Dequeuing "A" moves Head from 1 → 2, freeing slot 1 for "D"!',
      ],
    },
    {
      id: 'r11-q4-bughunt',
      realmId: 'realm-11',
      type: 'bughunt',
      title: 'Infinite Recursion Trap',
      subtitle: 'Fix the missing Base Case before Stack Overflow strikes',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Syllabus §20.2',
      estimatedMin: 4,
      prompt: 'This `SumDown(N)` function recurses forever and causes a Stack Overflow! Add a proper base case (`IF N <= 0 THEN RETURN 0`) so `SumDown(4)` outputs `10`.',
      buggyCode: `FUNCTION SumDown(N : INTEGER) RETURNS INTEGER
   RETURN N + SumDown(N - 1)
ENDFUNCTION

OUTPUT SumDown(4)`,
      buggyLines: [2],
      fixedSolution: `FUNCTION SumDown(N : INTEGER) RETURNS INTEGER
   IF N <= 0 THEN
      RETURN 0
   ELSE
      RETURN N + SumDown(N - 1)
   ENDIF
ENDFUNCTION

OUTPUT SumDown(4)`,
      bugExplanation: 'Added the base case `IF N <= 0 THEN RETURN 0` so recursion stops cleanly instead of overflowing the call stack.',
      testCases: [
        { id: 'tc1', label: 'SumDown(4) = 10', expectedOutputs: ['10'] },
      ],
      hints: [
        'What should SumDown(0) return?',
        'Wrap the recursive call in ELSE ... ENDIF after IF N <= 0 THEN RETURN 0.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r11-q5-code',
      realmId: 'realm-11',
      type: 'code',
      title: 'Recursive Fibonacci Challenge',
      subtitle: 'Compute the Nth Fibonacci number using recursion',
      xpReward: 145,
      level: 'A-Level',
      guideRef: 'Syllabus §20.2',
      estimatedMin: 6,
      prompt: 'Define a recursive `FUNCTION Fib(N : INTEGER) RETURNS INTEGER` where `Fib(0) = 0`, `Fib(1) = 1`, and `Fib(N) = Fib(N - 1) + Fib(N - 2)`. Read `N` and output `Fib(N)`.',
      specBullets: [
        'Must be recursive (calls Fib inside Fib)',
        'Handle base cases N = 0 (returns 0) and N = 1 (returns 1)',
        'OUTPUT Fib(N) for input N',
      ],
      starterCode: `FUNCTION Fib(N : INTEGER) RETURNS INTEGER
   // Base cases & recursive case
ENDFUNCTION

DECLARE N : INTEGER
INPUT N
OUTPUT Fib(N)`,
      referenceSolution: `FUNCTION Fib(N : INTEGER) RETURNS INTEGER
   IF N = 0 THEN
      RETURN 0
   ELSE
      IF N = 1 THEN
         RETURN 1
      ELSE
         RETURN Fib(N - 1) + Fib(N - 2)
      ENDIF
   ENDIF
ENDFUNCTION

DECLARE N : INTEGER
INPUT N
OUTPUT Fib(N)`,
      defaultInputs: ['7'],
      testCases: [
        { id: 'tc1', label: 'Fib(7) = 13', inputs: ['7'], expectedOutputs: ['13'], mustContainKeywords: ['FUNCTION', 'RETURNS', 'RETURN'] },
        { id: 'tc2', label: 'Fib(0) = 0', inputs: ['0'], expectedOutputs: ['0'], hidden: true },
        { id: 'tc3', label: 'Fib(1) = 1', inputs: ['1'], expectedOutputs: ['1'], hidden: true },
        { id: 'tc4', label: 'Fib(6) = 8', inputs: ['6'], expectedOutputs: ['8'], hidden: true },
      ],
      hints: [
        'Check IF N = 0 THEN RETURN 0.',
        'Inside ELSE, nest a second IF N = 1 THEN RETURN 1 ... ENDIF.',
        'General case: RETURN Fib(N - 1) + Fib(N - 2).',
      ],
    },
  ],
};
