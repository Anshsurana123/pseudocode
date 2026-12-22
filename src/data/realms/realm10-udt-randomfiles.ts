import type { Realm } from '../types';

export const realm10UdtRandomFiles: Realm = {
  id: 'realm-10',
  order: 10,
  title: 'Types, Pointers & Random Files',
  shortTitle: 'UDTs & Random Files',
  tagline: 'Define ENUM, ^POINTER, RECORD, SET, and SEEK/GETRECORD/PUTRECORD.',
  level: 'A-Level',
  accent: 'violet',
  guideSections: '§4.1–§4.2 & §9.2 (pp. 12–14, 26–27)',
  icon: 'Database',
  quests: [
    {
      id: 'r10-q1-lesson',
      realmId: 'realm-10',
      type: 'lesson',
      title: 'User-Defined Types & Random Access',
      subtitle: 'Enumerated, Pointer (^), Record, Set, SEEK, GETRECORD, PUTRECORD',
      xpReward: 75,
      level: 'A-Level',
      guideRef: 'Guide §4 & §9.2',
      estimatedMin: 5,
      cards: [
        {
          title: 'Non-Composite UDTs: Enumerated & Pointer',
          body: 'Enumerated types list allowed values in parentheses. Pointer types use `^<type>` to reference a memory location. Notice: declaring a pointer **variable** does NOT use `^`! Address-of is `^Var`, and dereference is `Ptr^`.',
          guideRef: 'Guide §4.1–§4.2, pp. 12 & 14',
          codeExample: `TYPE Season = (Spring, Summer, Autumn, Winter)\nTYPE TIntPointer = ^INTEGER\nDECLARE MyPointer : TIntPointer\nDECLARE ThisSeason : Season\nThisSeason ← Spring\nMyPointer ← ^ThisSeason\nOUTPUT MyPointer^ + 1   // Summer`,
        },
        {
          title: 'Composite UDTs: Record & Set',
          body: 'A **Record** groups mixed field types inside `TYPE ... ENDTYPE`, accessed with dot notation (`Pupil.LastName`). Copying a record (`Pupil2 ← Pupil1`) creates a **deep copy**. A **Set** uses `TYPE S = SET OF T` and `DEFINE Name (...) : S`.',
          guideRef: 'Guide §4.1, p. 13',
          codeExample: `TYPE StudentRecord\n   DECLARE LastName : STRING\n   DECLARE YearGroup : INTEGER\nENDTYPE\nTYPE LetterSet = SET OF CHAR\nDEFINE Vowels ('A','E','I','O','U') : LetterSet`,
        },
        {
          title: 'Random Access Files (§9.2)',
          body: 'Fixed-length record files open `FOR RANDOM`. Move the file pointer with `SEEK <file>, <address>`, read with `GETRECORD <file>, <recordVar>`, and write/overwrite with `PUTRECORD <file>, <recordVar>`.',
          guideRef: 'Guide §9.2, pp. 26–27',
          codeExample: `OPENFILE "StudentFile.Dat" FOR RANDOM\nSEEK "StudentFile.Dat", 2\nGETRECORD "StudentFile.Dat", Pupil\nCLOSEFILE "StudentFile.Dat"`,
        },
      ],
      playgroundCode: `TYPE Season = (Spring, Summer, Autumn, Winter)
TYPE TSeasonPtr = ^Season
TYPE LetterSet = SET OF CHAR
DEFINE Vowels ('A','E','I','O','U') : LetterSet

DECLARE Current : Season
DECLARE NextS : Season
DECLARE Ptr : TSeasonPtr

Current ← Spring
Ptr ← ^Current
NextS ← Ptr^ + 1
OUTPUT "Current: ", Current, ", Next: ", NextS
OUTPUT "Is 'E' a vowel? ", ('E' IN Vowels)`,
      quickCheck: [
        {
          id: 'r10-qc1',
          prompt: 'If `TYPE TIntPtr = ^INTEGER` is already defined, how do you declare a pointer variable `P`?',
          options: [
            'DECLARE P : ^TIntPtr',
            'DECLARE P : TIntPtr',
            'DECLARE ^P : TIntPtr',
            'TYPE P = ^TIntPtr',
          ],
          correctIndex: 1,
          explanation: 'Guide §4.1 (p. 12): "Declaration of a variable of pointer type does not require the ^ (caret) symbol to be used."',
        },
        {
          id: 'r10-qc2',
          prompt: 'Which three statements are used with a file opened `FOR RANDOM`?',
          options: [
            'READFILE, WRITEFILE, EOF',
            'SEEK, GETRECORD, PUTRECORD',
            'FIND, LOAD, SAVE',
            'MOVE, READ, WRITE',
          ],
          correctIndex: 1,
          explanation: 'Guide §9.2 (pp. 26–27) uses SEEK, GETRECORD, and PUTRECORD.',
        },
      ],
    },
    {
      id: 'r10-q2-parsons',
      realmId: 'realm-10',
      type: 'parsons',
      title: 'Record Copy & Promotion',
      subtitle: 'Build a StudentRecord, deep-copy it, and promote a Form array',
      xpReward: 90,
      level: 'A-Level',
      guideRef: 'Guide §4.1–§4.2, pp. 13–14',
      estimatedMin: 4,
      prompt: 'Assemble this record definition and deep-copy demonstration.',
      lines: [
        { id: 'u1', text: 'TYPE StudentRecord', expectedIndent: 0 },
        { id: 'u2', text: 'DECLARE LastName : STRING', expectedIndent: 1 },
        { id: 'u3', text: 'DECLARE YearGroup : INTEGER', expectedIndent: 1 },
        { id: 'u4', text: 'ENDTYPE', expectedIndent: 0 },
        { id: 'u5', text: 'DECLARE Pupil1 : StudentRecord', expectedIndent: 0 },
        { id: 'u6', text: 'DECLARE Pupil2 : StudentRecord', expectedIndent: 0 },
        { id: 'u7', text: 'Pupil1.LastName ← "Johnson"', expectedIndent: 0 },
        { id: 'u8', text: 'Pupil1.YearGroup ← 6', expectedIndent: 0 },
        { id: 'u9', text: 'Pupil2 ← Pupil1', expectedIndent: 0 },
        { id: 'u10', text: 'Pupil2.YearGroup ← Pupil2.YearGroup + 1', expectedIndent: 0 },
        { id: 'u11', text: 'OUTPUT Pupil1.YearGroup, ",", Pupil2.YearGroup', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'Outputs 6,7 (independent deep copy)', expectedOutputs: ['6,7'] },
      ],
      hints: [
        'Close TYPE StudentRecord with ENDTYPE before declaring Pupil1 and Pupil2.',
        'Pupil2 ← Pupil1 copies all fields so updating Pupil2 does not mutate Pupil1.',
      ],
    },
    {
      id: 'r10-q3-trace',
      realmId: 'realm-10',
      type: 'trace',
      title: 'Trace the Pointer & Enum Jump',
      subtitle: 'Follow ^ThisSeason and MyPointer^ + 1',
      xpReward: 95,
      level: 'A-Level',
      guideRef: 'Guide §4.2, p. 14',
      estimatedMin: 4,
      prompt: 'Trace `ThisSeason`, `NextSeason`, and `OUTPUT` across the pointer dereference.',
      code: `TYPE Season = (Spring, Summer, Autumn, Winter)
TYPE TSeasonPtr = ^Season
DECLARE ThisSeason : Season
DECLARE NextSeason : Season
DECLARE MyPointer : TSeasonPtr
ThisSeason ← Summer
MyPointer ← ^ThisSeason
NextSeason ← MyPointer^ + 1
ThisSeason ← Winter
OUTPUT NextSeason`,
      watchColumns: ['ThisSeason', 'NextSeason', 'OUTPUT'],
      mode: 'sparse',
      blankCells: [
        { row: 1, col: 'NextSeason' },
        { row: 2, col: 'ThisSeason' },
        { row: 3, col: 'OUTPUT' },
      ],
      hints: [
        'NextSeason is assigned Summer + 1 = Autumn BEFORE ThisSeason changes to Winter.',
        'Updating ThisSeason later does NOT retroactively change NextSeason.',
      ],
    },
    {
      id: 'r10-q4-bughunt',
      realmId: 'realm-10',
      type: 'bughunt',
      title: 'Wrong Shift Direction in Random File',
      subtitle: 'Fix loop direction when shifting records forward (Guide p. 27!)',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Guide §9.2, p. 27',
      estimatedMin: 5,
      prompt: 'To shift records 2..3 up to 3..4 without overwriting record 3 before reading it, you MUST loop **backwards** (`3 TO 2 STEP -1`). Fix line 10 and insert `NewPupil` at position 2!',
      buggyCode: `TYPE Student
   DECLARE LastName : STRING
ENDTYPE
DECLARE Pupil : Student
DECLARE NewPupil : Student
DECLARE Pos : INTEGER
NewPupil.LastName ← "Zara"
OPENFILE "School.Dat" FOR RANDOM
FOR Pos ← 2 TO 3
   SEEK "School.Dat", Pos
   GETRECORD "School.Dat", Pupil
   SEEK "School.Dat", Pos + 1
   PUTRECORD "School.Dat", Pupil
NEXT Pos
SEEK "School.Dat", 2
PUTRECORD "School.Dat", NewPupil
SEEK "School.Dat", 4
GETRECORD "School.Dat", Pupil
OUTPUT Pupil.LastName
CLOSEFILE "School.Dat"`,
      buggyLines: [9],
      fixedSolution: `TYPE Student
   DECLARE LastName : STRING
ENDTYPE
DECLARE Pupil : Student
DECLARE NewPupil : Student
DECLARE Pos : INTEGER
NewPupil.LastName ← "Zara"
OPENFILE "School.Dat" FOR RANDOM
FOR Pos ← 3 TO 2 STEP -1
   SEEK "School.Dat", Pos
   GETRECORD "School.Dat", Pupil
   SEEK "School.Dat", Pos + 1
   PUTRECORD "School.Dat", Pupil
NEXT Pos
SEEK "School.Dat", 2
PUTRECORD "School.Dat", NewPupil
SEEK "School.Dat", 4
GETRECORD "School.Dat", Pupil
OUTPUT Pupil.LastName
CLOSEFILE "School.Dat"`,
      bugExplanation: 'Looping forward `2 TO 3` overwrote record 3 with record 2 before reading record 3! Changing it to `FOR Pos ← 3 TO 2 STEP -1` preserves record 3 ("Khan") when moved to position 4.',
      initialFiles: [
        {
          name: 'School.Dat',
          kind: 'random',
          records: {
            1: { LastName: 'Ali' },
            2: { LastName: 'Chen' },
            3: { LastName: 'Khan' },
          },
        },
      ],
      testCases: [
        {
          id: 'tc1',
          label: 'Record 4 is Khan (not Chen!)',
          initialFiles: [
            {
              name: 'School.Dat',
              kind: 'random',
              records: {
                1: { LastName: 'Ali' },
                2: { LastName: 'Chen' },
                3: { LastName: 'Khan' },
              },
            },
          ],
          expectedOutputs: ['Khan'],
        },
      ],
      hints: [
        'Always shift records from the HIGH end down using STEP -1.',
        'Change line 9 to: FOR Pos ← 3 TO 2 STEP -1',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r10-q5-code',
      realmId: 'realm-10',
      type: 'code',
      title: 'Random File Record Lookup',
      subtitle: 'SEEK a record address and output its Name and Score',
      xpReward: 135,
      level: 'A-Level',
      guideRef: 'Guide §9.2',
      estimatedMin: 6,
      prompt: 'Define `TYPE PlayerRecord` with `Name : STRING` and `Score : INTEGER`. Read an integer `Addr`, open `"Players.Dat"` FOR RANDOM, `SEEK` to `Addr`, `GETRECORD` into a `PlayerRecord` variable, close the file, and output `Name, ":", Score`.',
      specBullets: [
        'Define TYPE PlayerRecord ... ENDTYPE',
        'Use OPENFILE "Players.Dat" FOR RANDOM, SEEK, GETRECORD, CLOSEFILE',
        'OUTPUT Rec.Name, ":", Rec.Score',
      ],
      starterCode: `TYPE PlayerRecord
   DECLARE Name : STRING
   DECLARE Score : INTEGER
ENDTYPE

DECLARE Addr : INTEGER
DECLARE Rec : PlayerRecord
INPUT Addr
// SEEK and GETRECORD from "Players.Dat" below
`,
      referenceSolution: `TYPE PlayerRecord
   DECLARE Name : STRING
   DECLARE Score : INTEGER
ENDTYPE

DECLARE Addr : INTEGER
DECLARE Rec : PlayerRecord
INPUT Addr
OPENFILE "Players.Dat" FOR RANDOM
SEEK "Players.Dat", Addr
GETRECORD "Players.Dat", Rec
CLOSEFILE "Players.Dat"
OUTPUT Rec.Name, ":", Rec.Score`,
      defaultInputs: ['2'],
      initialFiles: [
        {
          name: 'Players.Dat',
          kind: 'random',
          records: {
            1: { Name: 'Alex', Score: 120 },
            2: { Name: 'Priya', Score: 340 },
            3: { Name: 'Omar', Score: 290 },
          },
        },
      ],
      testCases: [
        {
          id: 'tc1',
          label: 'Addr 2 → Priya:340',
          inputs: ['2'],
          initialFiles: [
            {
              name: 'Players.Dat',
              kind: 'random',
              records: { 1: { Name: 'Alex', Score: 120 }, 2: { Name: 'Priya', Score: 340 }, 3: { Name: 'Omar', Score: 290 } },
            },
          ],
          expectedOutputs: ['Priya:340'],
          mustContainKeywords: ['TYPE', 'ENDTYPE', 'RANDOM', 'SEEK', 'GETRECORD', 'CLOSEFILE'],
        },
        {
          id: 'tc2',
          label: 'Addr 3 → Omar:290',
          inputs: ['3'],
          initialFiles: [
            {
              name: 'Players.Dat',
              kind: 'random',
              records: { 1: { Name: 'Alex', Score: 120 }, 2: { Name: 'Priya', Score: 340 }, 3: { Name: 'Omar', Score: 290 } },
            },
          ],
          expectedOutputs: ['Omar:290'],
          hidden: true,
        },
      ],
      hints: [
        'Open the file with: OPENFILE "Players.Dat" FOR RANDOM',
        'Move the pointer: SEEK "Players.Dat", Addr then GETRECORD "Players.Dat", Rec',
        'Close with CLOSEFILE "Players.Dat" and OUTPUT Rec.Name, ":", Rec.Score',
      ],
    },
  ],
};
