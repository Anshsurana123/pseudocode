import type { Realm } from '../types';

export const realm08Textfiles: Realm = {
  id: 'realm-08',
  order: 8,
  title: 'Text File Vaults',
  shortTitle: 'Text Files',
  tagline: 'Open, read until NOT EOF(), write, append, and always close files.',
  level: 'AS Core',
  accent: 'amber',
  guideSections: '§9.1 (pp. 25–26)',
  icon: 'FileText',
  quests: [
    {
      id: 'r8-q1-lesson',
      realmId: 'realm-08',
      type: 'lesson',
      title: 'Sequential Text Files & EOF()',
      subtitle: 'OPENFILE, READ, WRITE, APPEND, READFILE, WRITEFILE, CLOSEFILE',
      xpReward: 65,
      level: 'AS Core',
      guideRef: 'Guide §9.1, pp. 25–26',
      estimatedMin: 4,
      cards: [
        {
          title: 'The Three Text File Modes',
          body: '`READ` reads lines from the start. `WRITE` creates a fresh file (**wipes existing content!**). `APPEND` adds new lines to the **end** of an existing file. Always quote string literal filenames: `"Scores.txt"`.',
          guideRef: 'Guide §9.1, p. 25',
          codeExample: `OPENFILE "FileA.txt" FOR READ\nOPENFILE "FileB.txt" FOR WRITE\nOPENFILE "Log.txt" FOR APPEND`,
          trap: 'Forgetting quotes around the filename (`OPENFILE Data.txt FOR READ`) is a super common Paper 2 mistake!',
        },
        {
          title: 'Reading Safely with WHILE NOT EOF(...)',
          body: '`EOF("file.txt")` returns `TRUE` when there are no more lines left to read (or if the file is empty). Always wrap `READFILE` inside `WHILE NOT EOF(...)`, and **always** call `CLOSEFILE` afterwards!',
          guideRef: 'Guide §9.1, p. 26',
          codeExample: `WHILE NOT EOF("FileA.txt")\n   READFILE "FileA.txt", LineOfText\n   OUTPUT LineOfText\nENDWHILE\nCLOSEFILE "FileA.txt"`,
        },
      ],
      playgroundCode: `DECLARE LineOfText : STRING
DECLARE Count : INTEGER
Count ← 0

OPENFILE "Notes.txt" FOR READ
WHILE NOT EOF("Notes.txt")
   READFILE "Notes.txt", LineOfText
   Count ← Count + 1
   OUTPUT Count, ": ", LineOfText
ENDWHILE
CLOSEFILE "Notes.txt"`,
      playgroundFiles: [
        {
          name: 'Notes.txt',
          kind: 'text',
          lines: ['Always DECLARE variables', 'Use ← for assignment', 'Always CLOSEFILE!'],
        },
      ],
      quickCheck: [
        {
          id: 'r8-qc1',
          prompt: 'Which mode adds new lines to the end of an existing text file WITHOUT deleting existing lines?',
          options: ['READ', 'WRITE', 'APPEND', 'RANDOM'],
          correctIndex: 2,
          explanation: 'WRITE overwrites the file; APPEND adds new data after existing data (Guide §9.1, p. 25).',
        },
        {
          id: 'r8-qc2',
          prompt: 'What does `EOF("Empty.txt")` return immediately after opening an empty file FOR READ?',
          options: ['FALSE', 'TRUE', 'NULL', '0'],
          correctIndex: 1,
          explanation: 'Guide §9.1: EOF returns TRUE if there are no more lines to read (or if an empty file was opened FOR READ).',
        },
      ],
    },
    {
      id: 'r8-q2-parsons',
      realmId: 'realm-08',
      type: 'parsons',
      title: 'Copy & Replace Blank Lines',
      subtitle: 'Reconstruct the official Guide p. 26 text file routine',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §9.1, p. 26',
      estimatedMin: 4,
      prompt: 'Order the lines to copy `FileA.txt` into `FileB.txt`, replacing any blank line with `"----"`.',
      lines: [
        { id: 'f1', text: 'DECLARE LineOfText : STRING', expectedIndent: 0 },
        { id: 'f2', text: 'OPENFILE "FileA.txt" FOR READ', expectedIndent: 0 },
        { id: 'f3', text: 'OPENFILE "FileB.txt" FOR WRITE', expectedIndent: 0 },
        { id: 'f4', text: 'WHILE NOT EOF("FileA.txt")', expectedIndent: 0 },
        { id: 'f5', text: 'READFILE "FileA.txt", LineOfText', expectedIndent: 1 },
        { id: 'f6', text: 'IF LineOfText = "" THEN', expectedIndent: 1 },
        { id: 'f7', text: 'WRITEFILE "FileB.txt", "----"', expectedIndent: 2 },
        { id: 'f8', text: 'ELSE', expectedIndent: 1 },
        { id: 'f9', text: 'WRITEFILE "FileB.txt", LineOfText', expectedIndent: 2 },
        { id: 'f10', text: 'ENDIF', expectedIndent: 1 },
        { id: 'f11', text: 'ENDWHILE', expectedIndent: 0 },
        { id: 'f12', text: 'CLOSEFILE "FileA.txt"', expectedIndent: 0 },
        { id: 'f13', text: 'CLOSEFILE "FileB.txt"', expectedIndent: 0 },
      ],
      initialFiles: [{ name: 'FileA.txt', kind: 'text', lines: ['Alpha', '', 'Beta'] }],
      testCases: [
        {
          id: 'tc1',
          label: 'Replaces blank line with ----',
          initialFiles: [{ name: 'FileA.txt', kind: 'text', lines: ['Alpha', '', 'Beta'] }],
          expectedFiles: { 'FileB.txt': ['Alpha', '----', 'Beta'] },
        },
      ],
      hints: [
        'OPENFILE both files before entering WHILE NOT EOF("FileA.txt").',
        'Don’t forget to CLOSEFILE both files after ENDWHILE!',
      ],
    },
    {
      id: 'r8-q3-bughunt',
      realmId: 'realm-08',
      type: 'bughunt',
      title: 'The Leaked File Handle',
      subtitle: 'Fix wrong mode & missing CLOSEFILE',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §9.1, p. 25',
      estimatedMin: 4,
      prompt: 'This logger is supposed to APPEND `"OK"` to `Log.txt` without erasing `"START"`, and then close the file cleanly!',
      buggyCode: `OPENFILE "Log.txt" FOR WRITE
WRITEFILE "Log.txt", "OK"`,
      buggyLines: [1, 2],
      fixedSolution: `OPENFILE "Log.txt" FOR APPEND
WRITEFILE "Log.txt", "OK"
CLOSEFILE "Log.txt"`,
      bugExplanation: 'Changed mode from `WRITE` (which wiped existing data!) to `APPEND`, and added `CLOSEFILE "Log.txt"`.',
      initialFiles: [{ name: 'Log.txt', kind: 'text', lines: ['START'] }],
      testCases: [
        {
          id: 'tc1',
          label: 'Preserves START and appends OK',
          initialFiles: [{ name: 'Log.txt', kind: 'text', lines: ['START'] }],
          expectedFiles: { 'Log.txt': ['START', 'OK'] },
        },
      ],
      hints: [
        'WRITE erases existing contents — use APPEND instead.',
        'Always finish with CLOSEFILE "Log.txt".',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r8-q4-code',
      realmId: 'realm-08',
      type: 'code',
      title: 'High-Score File Filter',
      subtitle: 'Read scores from a text file, copy >= 50 to Pass.txt, and output count',
      xpReward: 120,
      level: 'AS Core',
      guideRef: 'Guide §9.1, pp. 25–26',
      estimatedMin: 6,
      prompt: 'Open `"Raw.txt"` FOR READ and `"Pass.txt"` FOR WRITE. Each line in `"Raw.txt"` is an integer score string. Write every line whose numeric value (`STR_TO_NUM`) is `>= 50` into `"Pass.txt"`, close both files, and output how many passed.',
      specBullets: [
        'Use OPENFILE, WHILE NOT EOF("Raw.txt"), READFILE, WRITEFILE, CLOSEFILE',
        'Convert Line using STR_TO_NUM(Line) before comparing >= 50',
        'OUTPUT Count at the end',
      ],
      starterCode: `DECLARE Line : STRING
DECLARE Score : INTEGER
DECLARE Count : INTEGER

Count ← 0
OPENFILE "Raw.txt" FOR READ
OPENFILE "Pass.txt" FOR WRITE
// Filter scores >= 50 below
`,
      referenceSolution: `DECLARE Line : STRING
DECLARE Score : INTEGER
DECLARE Count : INTEGER

Count ← 0
OPENFILE "Raw.txt" FOR READ
OPENFILE "Pass.txt" FOR WRITE
WHILE NOT EOF("Raw.txt")
   READFILE "Raw.txt", Line
   Score ← STR_TO_NUM(Line)
   IF Score >= 50 THEN
      WRITEFILE "Pass.txt", Line
      Count ← Count + 1
   ENDIF
ENDWHILE
CLOSEFILE "Raw.txt"
CLOSEFILE "Pass.txt"
OUTPUT Count`,
      initialFiles: [{ name: 'Raw.txt', kind: 'text', lines: ['42', '75', '50', '19', '92'] }],
      testCases: [
        {
          id: 'tc1',
          label: 'Copies 75, 50, 92 and outputs 3',
          initialFiles: [{ name: 'Raw.txt', kind: 'text', lines: ['42', '75', '50', '19', '92'] }],
          expectedOutputs: ['3'],
          expectedFiles: { 'Pass.txt': ['75', '50', '92'] },
          mustContainKeywords: ['OPENFILE', 'EOF', 'READFILE', 'WRITEFILE', 'CLOSEFILE'],
        },
        {
          id: 'tc2',
          label: 'All fail → outputs 0',
          initialFiles: [{ name: 'Raw.txt', kind: 'text', lines: ['10', '20', '49'] }],
          expectedOutputs: ['0'],
          expectedFiles: { 'Pass.txt': [] },
          hidden: true,
        },
      ],
      hints: [
        'Use WHILE NOT EOF("Raw.txt") around READFILE "Raw.txt", Line.',
        'Score ← STR_TO_NUM(Line), then IF Score >= 50 THEN WRITEFILE "Pass.txt", Line.',
        'Close BOTH "Raw.txt" and "Pass.txt" before OUTPUT Count.',
      ],
    },
  ],
};
