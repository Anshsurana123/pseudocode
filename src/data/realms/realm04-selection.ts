import type { Realm } from '../types';

export const realm04Selection: Realm = {
  id: 'realm-04',
  order: 4,
  title: 'Crossroads of Selection',
  shortTitle: 'IF & CASE OF',
  tagline: 'Navigate branches with nested IF/THEN/ELSE/ENDIF and CASE OF ranges.',
  level: 'AS Core',
  accent: 'emerald',
  guideSections: '§6.1–§6.2 (pp. 18–19)',
  icon: 'GitFork',
  quests: [
    {
      id: 'r4-q1-lesson',
      realmId: 'realm-04',
      type: 'lesson',
      title: 'Branching with IF & CASE OF',
      subtitle: 'Nested IFs, ranges with TO, and OTHERWISE',
      xpReward: 60,
      level: 'AS Core',
      guideRef: 'Guide §6.1–§6.2',
      estimatedMin: 4,
      cards: [
        {
          title: 'IF ... THEN ... ELSE ... ENDIF',
          body: 'Every IF must end with `ENDIF`. There is NO `elif` keyword in Cambridge 9618 — use `ELSE` containing a nested `IF ... ENDIF`, or switch to `CASE OF`!',
          guideRef: 'Guide §6.1, p. 18',
          codeExample: `IF Score >= 50 THEN\n   OUTPUT "Pass"\nELSE\n   OUTPUT "Fail"\nENDIF`,
          trap: 'Forgetting a matching ENDIF on a nested IF is one of the top Paper 2 mark-losing mistakes!',
        },
        {
          title: 'CASE OF with Ranges & OTHERWISE',
          body: 'When testing one variable against multiple exact values or ranges (`value1 TO value2`), `CASE OF <id>` is cleaner than deep nested IFs. Branches are tested top-to-bottom and stop at the first match (no fall-through!). `OTHERWISE` MUST be last.',
          guideRef: 'Guide §6.2, p. 19',
          codeExample: `CASE OF Move\n   'W' : OUTPUT "Up"\n   'S' : OUTPUT "Down"\n   'A' : OUTPUT "Left"\n   'D' : OUTPUT "Right"\n   OTHERWISE : OUTPUT "Invalid"\nENDCASE`,
          trap: 'Write `CASE OF Score` (don’t forget `OF`!) and close with `ENDCASE`.',
        },
      ],
      playgroundCode: `DECLARE Mark : INTEGER
INPUT Mark
CASE OF Mark
   80 TO 100 : OUTPUT "Distinction (A)"
   60 TO 79 : OUTPUT "Merit (B)"
   40 TO 59 : OUTPUT "Pass (C)"
   0 TO 39 : OUTPUT "Ungraded (U)"
   OTHERWISE : OUTPUT "Invalid mark"
ENDCASE`,
      playgroundInputs: ['73'],
      quickCheck: [
        {
          id: 'r4-qc1',
          prompt: 'In a `CASE OF` statement, where must the `OTHERWISE` clause appear?',
          options: ['First', 'Anywhere', 'Last', 'After ENDCASE'],
          correctIndex: 2,
          explanation: 'Per Guide §6.2 (p. 19), if present, OTHERWISE must be the last clause.',
        },
        {
          id: 'r4-qc2',
          prompt: 'If a CASE branch matches, what happens to the remaining branches below it?',
          options: [
            'They are all tested too (fall-through)',
            'Only the next branch runs',
            'Control jumps straight past ENDCASE',
            'OTHERWISE always runs as well',
          ],
          correctIndex: 2,
          explanation: 'Cambridge CASE OF does NOT fall through — after executing the first matching branch, control passes straight to the line after ENDCASE.',
        },
      ],
    },
    {
      id: 'r4-q2-parsons',
      realmId: 'realm-04',
      type: 'parsons',
      title: 'The Champion’s Verdict',
      subtitle: 'Assemble a nested IF/THEN/ELSE/ENDIF cleanly',
      xpReward: 80,
      level: 'AS Core',
      guideRef: 'Guide §6.1, p. 18',
      estimatedMin: 4,
      prompt: 'Order and indent this nested IF block (inspired by Guide p. 18) to announce whether the challenger is champion and/or highest scorer.',
      lines: [
        { id: 's1', text: 'DECLARE Score : INTEGER', expectedIndent: 0 },
        { id: 's2', text: 'DECLARE Champion : INTEGER', expectedIndent: 0 },
        { id: 's3', text: 'DECLARE Highest : INTEGER', expectedIndent: 0 },
        { id: 's4', text: 'INPUT Score', expectedIndent: 0 },
        { id: 's5', text: 'Champion ← 70', expectedIndent: 0 },
        { id: 's6', text: 'Highest ← 90', expectedIndent: 0 },
        { id: 's7', text: 'IF Score > Champion THEN', expectedIndent: 0 },
        { id: 's8', text: 'IF Score > Highest THEN', expectedIndent: 1 },
        { id: 's9', text: 'OUTPUT "Champion & Record"', expectedIndent: 2 },
        { id: 's10', text: 'ELSE', expectedIndent: 1 },
        { id: 's11', text: 'OUTPUT "New Champion"', expectedIndent: 2 },
        { id: 's12', text: 'ENDIF', expectedIndent: 1 },
        { id: 's13', text: 'ELSE', expectedIndent: 0 },
        { id: 's14', text: 'OUTPUT "Still Defending"', expectedIndent: 1 },
        { id: 's15', text: 'ENDIF', expectedIndent: 0 },
      ],
      inputs: ['95'],
      testCases: [
        { id: 'tc1', label: '95 → Champion & Record', inputs: ['95'], expectedOutputs: ['Champion & Record'] },
        { id: 'tc2', label: '80 → New Champion', inputs: ['80'], expectedOutputs: ['New Champion'] },
        { id: 'tc3', label: '50 → Still Defending', inputs: ['50'], expectedOutputs: ['Still Defending'] },
      ],
      hints: [
        'Every IF requires its own matching ENDIF at the same indent level.',
        'The inner IF checks Score > Highest inside the outer THEN branch.',
      ],
    },
    {
      id: 'r4-q3-trace',
      realmId: 'realm-04',
      type: 'trace',
      title: 'Trace the Movement Controller',
      subtitle: 'Dry-run a CASE OF statement across coordinates',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §6.2, p. 19',
      estimatedMin: 4,
      prompt: 'Trace `Position` through the official Guide WASD CASE OF example when `Move` is `\'S\'`.',
      code: `DECLARE Move : CHAR
DECLARE Position : INTEGER
Position ← 20
INPUT Move
CASE OF Move
   'W' : Position ← Position - 10
   'S' : Position ← Position + 10
   'A' : Position ← Position - 1
   'D' : Position ← Position + 1
   OTHERWISE : Position ← 0
ENDCASE
OUTPUT Position`,
      inputs: ['S'],
      watchColumns: ['Move', 'Position', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 0, col: 'Position' },
        { row: 2, col: 'Position' },
        { row: 3, col: 'OUTPUT' },
      ],
      hints: [
        'Position starts at 20.',
        'Move is \'S\', so Position becomes 20 + 10 = 30.',
      ],
    },
    {
      id: 'r4-q4-code',
      realmId: 'realm-04',
      type: 'code',
      title: 'Grade Boundary Oracle',
      subtitle: 'Map numeric scores to grades with CASE OF ranges',
      xpReward: 110,
      level: 'AS Core',
      guideRef: 'Guide §6.2, p. 19',
      estimatedMin: 5,
      prompt: 'Read an INTEGER `Score` and use a `CASE OF` statement with ranges to output the grade: 80–100 → `A`, 70–79 → `B`, 60–69 → `C`, 50–59 → `D`, 0–49 → `F`, anything else → `INVALID`.',
      specBullets: [
        'Must use CASE OF, TO ranges, OTHERWISE, and ENDCASE',
        'Handle out-of-range marks (like -5 or 105) with OTHERWISE',
      ],
      starterCode: `DECLARE Score : INTEGER
INPUT Score
// Write your CASE OF Score statement below
`,
      referenceSolution: `DECLARE Score : INTEGER
INPUT Score
CASE OF Score
   80 TO 100 : OUTPUT "A"
   70 TO 79 : OUTPUT "B"
   60 TO 69 : OUTPUT "C"
   50 TO 59 : OUTPUT "D"
   0 TO 49 : OUTPUT "F"
   OTHERWISE : OUTPUT "INVALID"
ENDCASE`,
      defaultInputs: ['78'],
      testCases: [
        { id: 'tc1', label: '85 → A', inputs: ['85'], expectedOutputs: ['A'], mustContainKeywords: ['CASE', 'OF', 'OTHERWISE', 'ENDCASE'] },
        { id: 'tc2', label: '70 → B', inputs: ['70'], expectedOutputs: ['B'], hidden: true },
        { id: 'tc3', label: '64 → C', inputs: ['64'], expectedOutputs: ['C'], hidden: true },
        { id: 'tc4', label: '50 → D', inputs: ['50'], expectedOutputs: ['D'], hidden: true },
        { id: 'tc5', label: '32 → F', inputs: ['32'], expectedOutputs: ['F'], hidden: true },
        { id: 'tc6', label: '105 → INVALID', inputs: ['105'], expectedOutputs: ['INVALID'], hidden: true },
      ],
      hints: [
        'Write: CASE OF Score',
        'Each range branch follows: 80 TO 100 : OUTPUT "A"',
        'Put OTHERWISE : OUTPUT "INVALID" as the very last branch before ENDCASE.',
      ],
    },
  ],
};
