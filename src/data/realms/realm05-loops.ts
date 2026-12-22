import type { Realm } from '../types';

export const realm05Loops: Realm = {
  id: 'realm-05',
  order: 5,
  title: 'The Loop Labyrinth',
  shortTitle: 'Loops (FOR/WHILE/REPEAT)',
  tagline: 'Conquer FOR...NEXT, STEP, REPEAT...UNTIL, and WHILE...ENDWHILE.',
  level: 'AS Core',
  accent: 'sky',
  guideSections: '§7.1–§7.3 (pp. 20–21)',
  icon: 'Repeat',
  quests: [
    {
      id: 'r5-q1-lesson',
      realmId: 'realm-05',
      type: 'lesson',
      title: 'The Three Loops of Cambridge',
      subtitle: 'Count-controlled, post-condition, and pre-condition',
      xpReward: 65,
      level: 'AS Core',
      guideRef: 'Guide §7.1–§7.3',
      estimatedMin: 5,
      cards: [
        {
          title: 'Count-Controlled: FOR ... TO ... [STEP] ... NEXT',
          body: 'Runs from `value1` to `value2` **inclusive**. If `value1 > value2` (with positive step), it runs 0 times. Use `STEP` for custom increments or countdowns (`STEP -1`). Close with **`NEXT <id>`** — NEVER `ENDFOR`!',
          guideRef: 'Guide §7.1, p. 20',
          codeExample: `DECLARE I : INTEGER\nFOR I ← 10 TO 2 STEP -2\n   OUTPUT I\nNEXT I`,
          trap: 'Examiners explicitly deduct marks for writing `ENDFOR` or forgetting `NEXT I`!',
        },
        {
          title: 'Post-Condition: REPEAT ... UNTIL',
          body: 'Executes the loop body **at least once**. Tests `<condition>` at the bottom and **STOPS when TRUE** (the opposite of WHILE!). Ideal for password prompts and menu validation.',
          guideRef: 'Guide §7.2, pp. 20–21',
          codeExample: `REPEAT\n   INPUT Password\nUNTIL Password = "Secret"`,
        },
        {
          title: 'Pre-Condition: WHILE ... ENDWHILE',
          body: 'Tests `<condition>` **before** entering the loop. Loops **while TRUE** and may run 0 times. Do NOT write `DO` after the condition!',
          guideRef: 'Guide §7.3, p. 21',
          codeExample: `WHILE Number > 9\n   Number ← Number - 9\nENDWHILE`,
          trap: 'Writing `WHILE x < 5 DO` borrows Pascal/VB style — Guide §7.3 omits `DO`.',
        },
      ],
      playgroundCode: `DECLARE Number : INTEGER
DECLARE I : INTEGER
DECLARE Total : INTEGER

Total ← 0
FOR I ← 1 TO 5
   Total ← Total + I
NEXT I
OUTPUT "Sum 1..5 = ", Total

Number ← 25
WHILE Number > 9
   Number ← Number - 9
ENDWHILE
OUTPUT "Remainder after subtracting 9s: ", Number`,
      quickCheck: [
        {
          id: 'r5-qc1',
          prompt: 'Which loop is GUARANTEED to execute its body at least once?',
          options: ['FOR', 'WHILE', 'REPEAT ... UNTIL', 'All three'],
          correctIndex: 2,
          explanation: 'REPEAT ... UNTIL tests its condition AFTER executing the body (post-condition loop).',
        },
        {
          id: 'r5-qc2',
          prompt: 'When does a `REPEAT ... UNTIL <condition>` loop terminate?',
          options: [
            'When <condition> is FALSE',
            'When <condition> is TRUE',
            'After exactly 10 iterations',
            'When NEXT is reached',
          ],
          correctIndex: 1,
          explanation: 'Per Guide §7.2 (p. 21), REPEAT loops stop when the UNTIL condition evaluates to TRUE.',
        },
      ],
    },
    {
      id: 'r5-q2-parsons',
      realmId: 'realm-05',
      type: 'parsons',
      title: 'Password Sentinel Lock',
      subtitle: 'Build a REPEAT...UNTIL validation loop',
      xpReward: 75,
      level: 'AS Core',
      guideRef: 'Guide §7.2, p. 21',
      estimatedMin: 3,
      prompt: 'Assemble this password checker that loops until the user enters `"Secret"` and then outputs `"Granted"`.',
      lines: [
        { id: 'l1', text: 'DECLARE Password : STRING', expectedIndent: 0 },
        { id: 'l2', text: 'REPEAT', expectedIndent: 0 },
        { id: 'l3', text: 'INPUT Password', expectedIndent: 1 },
        { id: 'l4', text: 'UNTIL Password = "Secret"', expectedIndent: 0 },
        { id: 'l5', text: 'OUTPUT "Granted"', expectedIndent: 0 },
      ],
      inputs: ['wrong', 'nope', 'Secret'],
      testCases: [
        { id: 'tc1', label: 'Rejects wrong attempts then prints Granted', inputs: ['wrong', 'nope', 'Secret'], expectedOutputs: ['Granted'] },
      ],
      hints: [
        'REPEAT ... UNTIL wraps INPUT Password.',
        'OUTPUT "Granted" runs only after the loop finishes.',
      ],
    },
    {
      id: 'r5-q3-trace',
      realmId: 'realm-05',
      type: 'trace',
      title: 'Trace the Subtracting WHILE Loop',
      subtitle: 'Dry-run Guide §7.3 example by hand',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §7.3, p. 21',
      estimatedMin: 4,
      prompt: 'Complete the missing values in the trace table for the official Guide `WHILE Number > 9` loop starting at `Number ← 30`.',
      code: `DECLARE Number : INTEGER
DECLARE Steps : INTEGER
Number ← 30
Steps ← 0
WHILE Number > 9
   Number ← Number - 9
   Steps ← Steps + 1
ENDWHILE
OUTPUT Number`,
      watchColumns: ['Number', 'Steps', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 1, col: 'Number' },
        { row: 3, col: 'Number' },
        { row: 5, col: 'Number' },
        { row: 6, col: 'Steps' },
      ],
      hints: [
        'Number decreases: 30 → 21 → 12 → 3.',
        'Once Number is 3, `3 > 9` is FALSE so the loop ends after 3 steps.',
      ],
    },
    {
      id: 'r5-q4-bughunt',
      realmId: 'realm-05',
      type: 'bughunt',
      title: 'Escape the ENDFOR Trap',
      subtitle: 'Fix ENDFOR, WHILE DO, and uninitialized Total',
      xpReward: 90,
      level: 'AS Core',
      guideRef: 'Guide §7.1 & §7.3',
      estimatedMin: 4,
      prompt: 'This loop sums even numbers from 2 to 6 (expected output `12`), but it breaks three Cambridge rules. Fix them all!',
      buggyCode: `DECLARE I : INTEGER
DECLARE Total : INTEGER
Total ← 0
FOR I ← 2 TO 6 STEP 2
   Total ← Total + I
ENDFOR
WHILE Total > 100 DO
   Total ← Total - 1
ENDWHILE
OUTPUT Total`,
      buggyLines: [6, 7],
      fixedSolution: `DECLARE I : INTEGER
DECLARE Total : INTEGER
Total ← 0
FOR I ← 2 TO 6 STEP 2
   Total ← Total + I
NEXT I
WHILE Total > 100
   Total ← Total - 1
ENDWHILE
OUTPUT Total`,
      bugExplanation: 'Replaced `ENDFOR` with `NEXT I` (Guide §7.1) and removed `DO` after `WHILE Total > 100` (Guide §7.3).',
      testCases: [
        { id: 'tc1', label: 'Outputs 12', expectedOutputs: ['12'] },
      ],
      hints: [
        'FOR loops in Cambridge end with NEXT <identifier>, not ENDFOR.',
        'Remove the word DO from the WHILE line.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r5-q5-code',
      realmId: 'realm-05',
      type: 'code',
      title: 'Sentinel Running Total',
      subtitle: 'Sum positive numbers until -1 is entered',
      xpReward: 115,
      level: 'AS Core',
      guideRef: 'Guide §7.2–§7.3',
      estimatedMin: 5,
      prompt: 'Repeatedly read INTEGER values until the sentinel value `-1` is entered. Output the sum of all numbers entered **excluding** `-1`. (If `-1` is the first input, output `0`.)',
      specBullets: [
        'Initialize Total ← 0 BEFORE the loop',
        'Do NOT add the sentinel -1 into Total',
        'Works when -1 is entered immediately (outputs 0)',
      ],
      starterCode: `DECLARE Num : INTEGER
DECLARE Total : INTEGER

Total ← 0
INPUT Num
// Use a WHILE loop until Num = -1
`,
      referenceSolution: `DECLARE Num : INTEGER
DECLARE Total : INTEGER

Total ← 0
INPUT Num
WHILE Num <> -1
   Total ← Total + Num
   INPUT Num
ENDWHILE
OUTPUT Total`,
      defaultInputs: ['10', '25', '5', '-1'],
      testCases: [
        { id: 'tc1', label: '10, 25, 5, -1 → 40', inputs: ['10', '25', '5', '-1'], expectedOutputs: ['40'] },
        { id: 'tc2', label: '-1 immediately → 0', inputs: ['-1'], expectedOutputs: ['0'], hidden: true },
        { id: 'tc3', label: '7, 3, -1 → 10', inputs: ['7', '3', '-1'], expectedOutputs: ['10'], hidden: true },
      ],
      hints: [
        'A pre-condition WHILE Num <> -1 handles the case where -1 is entered first!',
        'Inside the loop: add Num to Total, THEN read the next Num.',
        'After ENDWHILE, output Total.',
      ],
    },
  ],
};
