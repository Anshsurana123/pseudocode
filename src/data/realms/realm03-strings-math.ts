import type { Realm } from '../types';

export const realm03StringsMath: Realm = {
  id: 'realm-03',
  order: 3,
  title: 'String & Numeric Alchemy',
  shortTitle: 'Strings & Functions',
  tagline: 'Slice strings (1-based!), concatenate with &, cast types, and wield INT/RAND/DATE.',
  level: 'AS Core',
  accent: 'violet',
  guideSections: '§5.5–§5.6 + Paper 2 Insert (pp. 16–17)',
  icon: 'Wand2',
  quests: [
    {
      id: 'r3-q1-lesson',
      realmId: 'realm-03',
      type: 'lesson',
      title: '1-Based Slicing & Official Built-ins',
      subtitle: 'LENGTH, LEFT, RIGHT, MID, LCASE, UCASE, &, INT, RAND, ASC, CHR, DAY',
      xpReward: 65,
      level: 'AS Core',
      guideRef: 'Guide §5.5–§5.6 & Insert',
      estimatedMin: 5,
      cards: [
        {
          title: 'Concatenation (&) & 1-Based Indexing',
          body: 'Join strings with the ampersand `&` — NEVER `+`. In Cambridge 9618, string character positions start at **1**, not 0! `MID(s, start, length)` takes the 1-based start position and the NUMBER of characters to extract (NOT an end index!).',
          guideRef: 'Guide §5.5, pp. 16–17',
          codeExample: `OUTPUT "Summer" & " " & "Pudding"\nOUTPUT LENGTH("Happy Days")     // 10\nOUTPUT RIGHT("ABCDEFGH", 3)     // "FGH"\nOUTPUT LEFT("ABCDEFGH", 3)      // "ABC"\nOUTPUT MID("ABCDEFGH", 2, 3)    // "BCD"`,
          pythonCompare: {
            python: `s = "ABCDEFGH"\ns[1:4]     # "BCD" (0-based, end-excl)\nlen(s)     # 8`,
            cambridge: `MID("ABCDEFGH", 2, 3)  // "BCD"\nLENGTH("ABCDEFGH")     // 8`,
            note: 'The 3rd parameter of MID is LENGTH (count of chars), NOT the end index!',
          },
        },
        {
          title: 'Character vs String Case & Type Casting',
          body: 'In the Guide, `LCASE` and `UCASE` take a single **CHAR**. In the Paper 2 Insert, `TO_LOWER` and `TO_UPPER` work on full STRINGs too. Use `NUM_TO_STR` before concatenating a number with `&`, and `STR_TO_NUM` to parse digits.',
          guideRef: 'Guide §5.5 & Paper 2 Insert',
          codeExample: `OUTPUT UCASE('h')                // 'H'\nOUTPUT TO_UPPER("Error 803")     // "ERROR 803"\nOUTPUT "Age: " & NUM_TO_STR(17)  // "Age: 17"\nOUTPUT ASC('A'), " ", CHR(65)    // 65 A`,
          trap: 'Joining a string and integer directly with `&` fails strict typing — convert the integer with `NUM_TO_STR()` first!',
        },
        {
          title: 'Numeric & Date Functions',
          body: '`INT(x)` truncates a REAL to its integer part (`INT(27.5415)` → `27`). `RAND(x)` returns a **REAL** in `[0, x)` (never reaching `x`). Date Insert helpers `DAY`, `MONTH`, `YEAR` extract integer components from `DATE` literals.',
          guideRef: 'Guide §5.6, p. 17 & Insert',
          codeExample: `OUTPUT INT(27.5415)          // 27\nOUTPUT INT(RAND(6)) + 1      // Random integer 1..6\nOUTPUT YEAR(04/10/2003)      // 2003`,
        },
      ],
      playgroundCode: `DECLARE Code : STRING
DECLARE Dept : STRING
DECLARE Num : INTEGER

Code ← "CS-2027-X"
Dept ← LEFT(Code, 2)
Num ← STR_TO_NUM(MID(Code, 4, 4))
OUTPUT "Dept: " & TO_LOWER(Dept)
OUTPUT "Year + 1: " & NUM_TO_STR(Num + 1)
OUTPUT "Last char: " & RIGHT(Code, 1)
OUTPUT "Length: " & NUM_TO_STR(LENGTH(Code))`,
      quickCheck: [
        {
          id: 'r3-qc1',
          prompt: 'What does `MID("CAMBRIDGE", 4, 3)` return?',
          options: ['"MBR"', '"BRI"', '"AMBR"', '"BR"'],
          correctIndex: 1,
          explanation: 'Position 1=C, 2=A, 3=M, 4=B. Take 3 characters starting at position 4 → "BRI".',
        },
        {
          id: 'r3-qc2',
          prompt: 'How do you generate a random INTEGER from 1 to 6 inclusive using RAND?',
          options: ['RAND(6)', 'INT(RAND(6))', 'INT(RAND(6)) + 1', 'INT(RAND(7))'],
          correctIndex: 2,
          explanation: 'RAND(6) gives a REAL in [0, 6). INT() truncates to 0..5. Adding 1 yields 1..6 inclusive!',
        },
      ],
    },
    {
      id: 'r3-q2-trace',
      realmId: 'realm-03',
      type: 'trace',
      title: 'Decode the Cipher Token',
      subtitle: 'Trace LEFT, MID, RIGHT, and LENGTH carefully',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §5.5',
      estimatedMin: 4,
      prompt: 'Trace each string transformation using 1-based indexing.',
      code: `DECLARE Raw : STRING
DECLARE PartA : STRING
DECLARE PartB : STRING
DECLARE Result : STRING
DECLARE Size : INTEGER
Raw ← "9618-ALPHA"
PartA ← LEFT(Raw, 4)
PartB ← MID(Raw, 6, 3)
Result ← PartB & "-" & PartA
Size ← LENGTH(Result)
OUTPUT Result`,
      watchColumns: ['PartA', 'PartB', 'Result', 'Size', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 0, col: 'PartA' },
        { row: 1, col: 'PartB' },
        { row: 2, col: 'Result' },
        { row: 3, col: 'Size' },
      ],
      hints: [
        'In "9618-ALPHA": 1=9, 2=6, 3=1, 4=8, 5=-, 6=A, 7=L, 8=P...',
        'MID("9618-ALPHA", 6, 3) starts at A and takes 3 characters → "ALP".',
      ],
    },
    {
      id: 'r3-q3-bughunt',
      realmId: 'realm-03',
      type: 'bughunt',
      title: 'The + Concatenation Curse',
      subtitle: 'Fix Python string calls and + concatenation',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §5.5, pp. 16–17',
      estimatedMin: 4,
      prompt: 'This tag builder uses `+` for strings and Python `len()`. Fix it to use Cambridge 9618 `&` and `LENGTH()`.',
      buggyCode: `DECLARE Word : STRING
DECLARE Tag : STRING
INPUT Word
Tag ← TO_UPPER(Word) + ":" + NUM_TO_STR(len(Word))
OUTPUT Tag`,
      buggyLines: [4],
      fixedSolution: `DECLARE Word : STRING
DECLARE Tag : STRING
INPUT Word
Tag ← TO_UPPER(Word) & ":" & NUM_TO_STR(LENGTH(Word))
OUTPUT Tag`,
      bugExplanation: 'Replaced `+` string concatenation with `&`, and Python `len()` with Cambridge `LENGTH()`.',
      inputs: ['hello'],
      testCases: [
        { id: 'tc1', label: 'hello → HELLO:5', inputs: ['hello'], expectedOutputs: ['HELLO:5'] },
        { id: 'tc2', label: 'code → CODE:4', inputs: ['code'], expectedOutputs: ['CODE:4'], hidden: true },
      ],
      hints: [
        'In 9618, string joining ALWAYS uses `&`, never `+`.',
        'Replace `len(Word)` with `LENGTH(Word)`.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r3-q4-code',
      realmId: 'realm-03',
      type: 'code',
      title: 'Username Alchemist',
      subtitle: 'Craft a standardized ID using LEFT, RIGHT, TO_LOWER, and &',
      xpReward: 110,
      level: 'AS Core',
      guideRef: 'Guide §5.5 & Insert',
      estimatedMin: 5,
      prompt: 'Read `FirstName` (STRING), `LastName` (STRING), and `YearJoined` (INTEGER). Build and output a lowercase username consisting of: first 2 letters of `FirstName` + last 3 letters of `LastName` + last 2 digits of `YearJoined` (e.g. `Maya`, `Bennett`, `2027` → `maett27`).',
      specBullets: [
        'Use LEFT(FirstName, 2) and RIGHT(LastName, 3)',
        'Convert YearJoined to string with NUM_TO_STR() and take RIGHT(..., 2)',
        'Lowercase the result with TO_LOWER()',
        'Join everything using &',
      ],
      starterCode: `DECLARE FirstName : STRING
DECLARE LastName : STRING
DECLARE YearJoined : INTEGER
DECLARE Username : STRING

INPUT FirstName
INPUT LastName
INPUT YearJoined
// Forge Username below
`,
      referenceSolution: `DECLARE FirstName : STRING
DECLARE LastName : STRING
DECLARE YearJoined : INTEGER
DECLARE Username : STRING

INPUT FirstName
INPUT LastName
INPUT YearJoined
Username ← TO_LOWER(LEFT(FirstName, 2) & RIGHT(LastName, 3)) & RIGHT(NUM_TO_STR(YearJoined), 2)
OUTPUT Username`,
      defaultInputs: ['Maya', 'Bennett', '2027'],
      testCases: [
        { id: 'tc1', label: 'Maya, Bennett, 2027 → maett27', inputs: ['Maya', 'Bennett', '2027'], expectedOutputs: ['maett27'], mustContainKeywords: ['LEFT', 'RIGHT', 'NUM_TO_STR'] },
        { id: 'tc2', label: 'Ali, Khan, 2029 → alhan29', inputs: ['Ali', 'Khan', '2029'], expectedOutputs: ['alhan29'], hidden: true },
        { id: 'tc3', label: 'Zara, Patel, 2026 → zatel26', inputs: ['Zara', 'Patel', '2026'], expectedOutputs: ['zatel26'], hidden: true },
      ],
      hints: [
        'Use NUM_TO_STR(YearJoined) so you can call RIGHT(..., 2) on it.',
        'Wrap the name slices inside TO_LOWER(...).',
        'Concatenate all three parts using `&` (never `+`).',
      ],
    },
  ],
};
