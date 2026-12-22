import type { Realm } from '../types';

export const realm02Operators: Realm = {
  id: 'realm-02',
  order: 2,
  title: 'Operator Foundry',
  shortTitle: 'Operators & Logic',
  tagline: 'Wield /, DIV, MOD, precedence, relational symbols, and AND/OR/NOT.',
  level: 'AS Core',
  accent: 'amber',
  guideSections: '§5.2–§5.4 (pp. 15–16)',
  icon: 'Calculator',
  quests: [
    {
      id: 'r2-q1-lesson',
      realmId: 'realm-02',
      type: 'lesson',
      title: 'Three Divisions & Boolean Truth',
      subtitle: 'Master /, DIV, MOD, <>, AND, OR, NOT',
      xpReward: 60,
      level: 'AS Core',
      guideRef: 'Guide §5.2–§5.4',
      estimatedMin: 4,
      cards: [
        {
          title: 'Arithmetic: / vs DIV vs MOD',
          body: 'Cambridge has THREE division operators: `/` always returns a REAL value (even for `4 / 2` → `2.0`). `DIV` returns the integer quotient (whole part). `MOD` returns the integer remainder. Both `DIV` and `MOD` also work as functions: `DIV(17, 5)` and `MOD(17, 5)`.',
          guideRef: 'Guide §5.2, p. 15',
          codeExample: `OUTPUT 17 / 5     // 3.4 (REAL)\nOUTPUT 17 DIV 5   // 3   (INTEGER)\nOUTPUT 17 MOD 5   // 2   (INTEGER)`,
          pythonCompare: {
            python: `17 // 5   # floor division\n17 % 5    # modulo`,
            cambridge: `17 DIV 5\n17 MOD 5`,
            note: 'Never write // or % in Cambridge pseudocode — // starts a comment!',
          },
          trap: 'In 9618, // is a COMMENT, not integer division! Using 17 // 5 silently comments out the rest of your line!',
        },
        {
          title: 'Relational Operators (Always Return BOOLEAN)',
          body: 'Compare values using `>`, `<`, `>=`, `<=`, `=` (equal to), and `<>` (not equal to). Every relational expression evaluates to TRUE or FALSE.',
          guideRef: 'Guide §5.3, p. 16',
          codeExample: `DECLARE Valid : BOOLEAN\nValid ← (Score >= 0) AND (Score <= 100)`,
          trap: 'Never use == or !=. Cambridge strictly uses = and <>.',
        },
        {
          title: 'Logic Operators: AND, OR, NOT',
          body: 'The ONLY logic operators in 9618 are AND, OR, and NOT. Both operands and results are always BOOLEAN. Use parentheses to make complex conditions unmistakable.',
          guideRef: 'Guide §5.4, p. 16',
          codeExample: `DECLARE CanEnter : BOOLEAN\nCanEnter ← (Age >= 13) AND NOT Banned`,
        },
      ],
      playgroundCode: `DECLARE TotalMinutes : INTEGER
DECLARE Hours : INTEGER
DECLARE Mins : INTEGER

INPUT TotalMinutes
Hours ← TotalMinutes DIV 60
Mins ← TotalMinutes MOD 60
OUTPUT Hours, "h ", Mins, "m"
OUTPUT "Exact hours: ", TotalMinutes / 60`,
      playgroundInputs: ['135'],
      quickCheck: [
        {
          id: 'r2-qc1',
          prompt: 'What is the value and type of `10 / 2` in Cambridge 9618 pseudocode?',
          options: [
            '5 (INTEGER)',
            '5.0 (REAL)',
            '2 (INTEGER)',
            'Runtime error',
          ],
          correctIndex: 1,
          explanation: 'Per Guide §5.2 (p. 15), the result of `/` is always REAL, even when both operands are integers.',
        },
        {
          id: 'r2-qc2',
          prompt: 'Evaluate: `(17 DIV 5) + (17 MOD 5)`',
          options: ['3', '5', '6', '5.4'],
          correctIndex: 1,
          explanation: '17 DIV 5 = 3 and 17 MOD 5 = 2, so 3 + 2 = 5.',
        },
      ],
    },
    {
      id: 'r2-q2-trace',
      realmId: 'realm-02',
      type: 'trace',
      title: 'Dry-Run the Coin Splitter',
      subtitle: 'Trace DIV and MOD values step by step',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §5.2',
      estimatedMin: 4,
      prompt: 'Fill in the missing cells in this Paper 2 trace table for splitting 94 coins into bags of 12.',
      code: `DECLARE Coins : INTEGER
DECLARE Bags : INTEGER
DECLARE LeftOver : INTEGER
DECLARE Exact : REAL
Coins ← 94
Bags ← Coins DIV 12
LeftOver ← Coins MOD 12
Exact ← Coins / 2
OUTPUT Bags, " rem ", LeftOver`,
      watchColumns: ['Coins', 'Bags', 'LeftOver', 'Exact', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 1, col: 'Bags' },
        { row: 2, col: 'LeftOver' },
        { row: 3, col: 'Exact' },
        { row: 4, col: 'OUTPUT' },
      ],
      hints: [
        '12 × 7 = 84, which is the largest multiple of 12 ≤ 94.',
        '94 − 84 = 10 left over. 94 / 2 = 47.0 (REAL!).',
      ],
    },
    {
      id: 'r2-q3-bughunt',
      realmId: 'realm-02',
      type: 'bughunt',
      title: 'Broken Access Gate',
      subtitle: 'Fix invalid equality, inequality, and integer division symbols',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §5.2–§5.4',
      estimatedMin: 4,
      prompt: 'Fix the three operator bugs so the program checks whether a number is EVEN and NOT equal to 0.',
      buggyCode: `DECLARE Num : INTEGER
DECLARE IsValid : BOOLEAN
INPUT Num
IsValid ← (Num % 2 == 0) AND (Num != 0)
OUTPUT IsValid`,
      buggyLines: [4],
      fixedSolution: `DECLARE Num : INTEGER
DECLARE IsValid : BOOLEAN
INPUT Num
IsValid ← (Num MOD 2 = 0) AND (Num <> 0)
OUTPUT IsValid`,
      bugExplanation: 'Replaced `%` with `MOD`, `==` with `=`, and `!=` with `<>` to comply with Guide §5.2–§5.3.',
      inputs: ['8'],
      testCases: [
        { id: 'tc1', label: '8 → TRUE', inputs: ['8'], expectedOutputs: ['TRUE'] },
        { id: 'tc2', label: '0 → FALSE', inputs: ['0'], expectedOutputs: ['FALSE'], hidden: true },
        { id: 'tc3', label: '7 → FALSE', inputs: ['7'], expectedOutputs: ['FALSE'], hidden: true },
      ],
      hints: [
        'Cambridge uses MOD instead of % for remainder.',
        'Replace == with = and != with <>.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r2-q4-code',
      realmId: 'realm-02',
      type: 'code',
      title: 'Seconds to Clock Converter',
      subtitle: 'Convert total seconds into H:M:S using DIV & MOD',
      xpReward: 105,
      level: 'AS Core',
      guideRef: 'Guide §5.2',
      estimatedMin: 5,
      prompt: 'Read an INTEGER `TotalSeconds` and output hours, minutes, and remaining seconds separated by colons (e.g. `1:2:5` for 3725 seconds).',
      specBullets: [
        'Hours ← TotalSeconds DIV 3600',
        'Use MOD 3600 then DIV 60 and MOD 60 for minutes & seconds',
        'Output in format: Hours, ":", Minutes, ":", Seconds',
      ],
      starterCode: `DECLARE TotalSeconds : INTEGER
DECLARE Hours : INTEGER
DECLARE Minutes : INTEGER
DECLARE Seconds : INTEGER
DECLARE Remainder : INTEGER

INPUT TotalSeconds
// Your DIV and MOD logic here
`,
      referenceSolution: `DECLARE TotalSeconds : INTEGER
DECLARE Hours : INTEGER
DECLARE Minutes : INTEGER
DECLARE Seconds : INTEGER
DECLARE Remainder : INTEGER

INPUT TotalSeconds
Hours ← TotalSeconds DIV 3600
Remainder ← TotalSeconds MOD 3600
Minutes ← Remainder DIV 60
Seconds ← Remainder MOD 60
OUTPUT Hours, ":", Minutes, ":", Seconds`,
      defaultInputs: ['3725'],
      testCases: [
        { id: 'tc1', label: '3725s → 1:2:5', inputs: ['3725'], expectedOutputs: ['1:2:5'], mustContainKeywords: ['DIV', 'MOD'] },
        { id: 'tc2', label: '7384s → 2:3:4', inputs: ['7384'], expectedOutputs: ['2:3:4'], hidden: true },
        { id: 'tc3', label: '59s → 0:0:59', inputs: ['59'], expectedOutputs: ['0:0:59'], hidden: true },
      ],
      hints: [
        'Find Hours with TotalSeconds DIV 3600.',
        'Store the leftover seconds: Remainder ← TotalSeconds MOD 3600.',
        'Then Minutes ← Remainder DIV 60 and Seconds ← Remainder MOD 60.',
      ],
    },
  ],
};
