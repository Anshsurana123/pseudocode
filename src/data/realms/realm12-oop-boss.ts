import type { Realm } from '../types';

export const realm12OopBoss: Realm = {
  id: 'realm-12',
  order: 12,
  title: 'OOP Summit & Final Boss',
  shortTitle: 'OOP & Boss',
  tagline: 'Master CLASS, PRIVATE/PUBLIC, NEW, INHERITS, SUPER, and the Final Boss.',
  level: 'A-Level',
  accent: 'rose',
  guideSections: '§10.1–§10.2 (pp. 28–29)',
  icon: 'Crown',
  quests: [
    {
      id: 'r12-q1-lesson',
      realmId: 'realm-12',
      type: 'lesson',
      title: 'Classes, Encapsulation & Inheritance',
      subtitle: 'Official Guide §10 syntax: CLASS, PRIVATE, PUBLIC, NEW, INHERITS, SUPER',
      xpReward: 80,
      level: 'A-Level',
      guideRef: 'Guide §10.1–§10.2, pp. 28–29',
      estimatedMin: 5,
      cards: [
        {
          title: 'Encapsulation: PRIVATE & PUBLIC',
          body: 'Properties and methods are assumed `PUBLIC` unless specified. Mark attributes `PRIVATE` to protect them (encapsulation!), and expose `PUBLIC` Getter/Setter methods.',
          guideRef: 'Guide §10.1, p. 28',
          codeExample: `CLASS Pet\n   PRIVATE Name : STRING\n   PUBLIC PROCEDURE NEW(GivenName : STRING)\n      Name ← GivenName\n   ENDPROCEDURE\n   PUBLIC FUNCTION GetName() RETURNS STRING\n      RETURN Name\n   ENDFUNCTION\nENDCLASS`,
        },
        {
          title: 'Constructors (NEW) & Inheritance (INHERITS / SUPER)',
          body: 'Constructors are ALWAYS named `NEW`. Subclasses declare `CLASS Cat INHERITS Pet` and invoke the parent constructor with `SUPER.NEW(...)`. Instantiate objects with `MyCat ← NEW Cat("Kitty", "Shorthaired")`.',
          guideRef: 'Guide §10.2, pp. 28–29',
          codeExample: `CLASS Cat INHERITS Pet\n   PRIVATE Breed : STRING\n   PUBLIC PROCEDURE NEW(GivenName : STRING, GivenBreed : STRING)\n      SUPER.NEW(GivenName)\n      Breed ← GivenBreed\n   ENDPROCEDURE\nENDCLASS`,
        },
      ],
      playgroundCode: `CLASS Pet
   PRIVATE Name : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING)
      Name ← GivenName
   ENDPROCEDURE
   PUBLIC FUNCTION GetName() RETURNS STRING
      RETURN Name
   ENDFUNCTION
ENDCLASS

CLASS Cat INHERITS Pet
   PRIVATE Breed : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING, GivenBreed : STRING)
      SUPER.NEW(GivenName)
      Breed ← GivenBreed
   ENDPROCEDURE
   PUBLIC FUNCTION GetBreed() RETURNS STRING
      RETURN Breed
   ENDFUNCTION
ENDCLASS

DECLARE MyCat : Cat
MyCat ← NEW Cat("Kitty", "Shorthaired")
OUTPUT MyCat.GetName(), " (", MyCat.GetBreed(), ")"`,
      quickCheck: [
        {
          id: 'r12-qc1',
          prompt: 'How do you call the parent class constructor from inside a subclass constructor in 9618?',
          options: [
            'super().__init__(Name)',
            'SUPER.NEW(Name)',
            'PARENT.CREATE(Name)',
            'CALL BASE(Name)',
          ],
          correctIndex: 1,
          explanation: 'Per Guide §10.2 (p. 28), superclass methods/constructors are called using `SUPER.NEW(...)`.',
        },
        {
          id: 'r12-qc2',
          prompt: 'What keyword defines a subclass inheriting from `Pet`?',
          options: ['EXTENDS', 'SUBCLASS', 'INHERITS', 'DERIVES'],
          correctIndex: 2,
          explanation: 'Guide §10.2 uses: `CLASS Cat INHERITS Pet`.',
        },
      ],
    },
    {
      id: 'r12-q2-parsons',
      realmId: 'realm-12',
      type: 'parsons',
      title: 'Assemble the Pet & Cat Hierarchy',
      subtitle: 'Reconstruct the official Guide pp. 28–29 OOP example',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Guide §10.2, pp. 28–29',
      estimatedMin: 5,
      prompt: 'Order and indent the classes and instantiation to output `Kitty:Shorthaired`.',
      lines: [
        { id: 'o1', text: 'CLASS Pet', expectedIndent: 0 },
        { id: 'o2', text: 'PRIVATE Name : STRING', expectedIndent: 1 },
        { id: 'o3', text: 'PUBLIC PROCEDURE NEW(GivenName : STRING)', expectedIndent: 1 },
        { id: 'o4', text: 'Name ← GivenName', expectedIndent: 2 },
        { id: 'o5', text: 'ENDPROCEDURE', expectedIndent: 1 },
        { id: 'o6', text: 'PUBLIC FUNCTION GetName() RETURNS STRING', expectedIndent: 1 },
        { id: 'o7', text: 'RETURN Name', expectedIndent: 2 },
        { id: 'o8', text: 'ENDFUNCTION', expectedIndent: 1 },
        { id: 'o9', text: 'ENDCLASS', expectedIndent: 0 },
        { id: 'o10', text: 'CLASS Cat INHERITS Pet', expectedIndent: 0 },
        { id: 'o11', text: 'PRIVATE Breed : STRING', expectedIndent: 1 },
        { id: 'o12', text: 'PUBLIC PROCEDURE NEW(N : STRING, B : STRING)', expectedIndent: 1 },
        { id: 'o13', text: 'SUPER.NEW(N)', expectedIndent: 2 },
        { id: 'o14', text: 'Breed ← B', expectedIndent: 2 },
        { id: 'o15', text: 'ENDPROCEDURE', expectedIndent: 1 },
        { id: 'o16', text: 'PUBLIC FUNCTION GetBreed() RETURNS STRING', expectedIndent: 1 },
        { id: 'o17', text: 'RETURN Breed', expectedIndent: 2 },
        { id: 'o18', text: 'ENDFUNCTION', expectedIndent: 1 },
        { id: 'o19', text: 'ENDCLASS', expectedIndent: 0 },
        { id: 'o20', text: 'DECLARE MyCat : Cat', expectedIndent: 0 },
        { id: 'o21', text: 'MyCat ← NEW Cat("Kitty", "Shorthaired")', expectedIndent: 0 },
        { id: 'o22', text: 'OUTPUT MyCat.GetName(), ":", MyCat.GetBreed()', expectedIndent: 0 },
      ],
      testCases: [
        { id: 'tc1', label: 'Outputs Kitty:Shorthaired', expectedOutputs: ['Kitty:Shorthaired'] },
      ],
      hints: [
        'Define base class Pet completely before subclass Cat INHERITS Pet.',
        'Call SUPER.NEW(N) inside Cat’s constructor.',
      ],
    },
    {
      id: 'r12-q3-bughunt',
      realmId: 'realm-12',
      type: 'bughunt',
      title: 'Breach of Encapsulation',
      subtitle: 'Fix illegal direct access to a PRIVATE property',
      xpReward: 100,
      level: 'A-Level',
      guideRef: 'Guide §10.1, p. 28',
      estimatedMin: 4,
      prompt: 'The main program tries to read `Player.Attempts` directly even though `Attempts` is `PRIVATE`! Use the public getter `GetAttempts()` instead.',
      buggyCode: `CLASS Player
   PRIVATE Attempts : INTEGER
   PUBLIC PROCEDURE NEW(A : INTEGER)
      Attempts ← A
   ENDPROCEDURE
   PUBLIC FUNCTION GetAttempts() RETURNS INTEGER
      RETURN Attempts
   ENDFUNCTION
ENDCLASS

DECLARE P : Player
P ← NEW Player(3)
OUTPUT P.Attempts`,
      buggyLines: [13],
      fixedSolution: `CLASS Player
   PRIVATE Attempts : INTEGER
   PUBLIC PROCEDURE NEW(A : INTEGER)
      Attempts ← A
   ENDPROCEDURE
   PUBLIC FUNCTION GetAttempts() RETURNS INTEGER
      RETURN Attempts
   ENDFUNCTION
ENDCLASS

DECLARE P : Player
P ← NEW Player(3)
OUTPUT P.GetAttempts()`,
      bugExplanation: 'Replaced illegal direct access `P.Attempts` with the public getter method `P.GetAttempts()` to respect encapsulation (Guide §10.1).',
      testCases: [
        { id: 'tc1', label: 'Outputs 3 safely via getter', expectedOutputs: ['3'] },
      ],
      hints: [
        'PRIVATE properties cannot be read directly from outside the class.',
        'Call P.GetAttempts() instead of P.Attempts.',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r12-q4-boss',
      realmId: 'realm-12',
      type: 'code',
      isBoss: true,
      title: 'GRAND BOSS: The 9618 Academy Registry',
      subtitle: 'Synthesize OOP, Inheritance, Arrays, Loops & File Output!',
      xpReward: 250,
      level: 'A-Level',
      guideRef: 'Guide §1–§10 Grand Synthesis',
      estimatedMin: 10,
      prompt: 'Prove your A–Z mastery! Create `CLASS Person` (PRIVATE `Name : STRING`, constructor `NEW`, `GetName()`), and `CLASS Scholar INHERITS Person` (PRIVATE `Mark : INTEGER`, constructor calling `SUPER.NEW`, `GetMark()`, `GetGrade()` returning `"DISTINCTION"` if `>= 80` else `"PASS"` if `>= 50` else `"FAIL"`). Read 2 scholars (`Name`, `Mark`), store in an array, write each `"Name:GRADE"` to `"Results.txt"`, close the file, and output the count of Distinctions!',
      specBullets: [
        'CLASS Person + CLASS Scholar INHERITS Person using SUPER.NEW',
        'Store 2 Scholar objects in ARRAY[1:2] OF Scholar',
        'Write each "Name:GRADE" line to "Results.txt" and CLOSEFILE',
        'Output total number of DISTINCTION scholars',
      ],
      starterCode: `CLASS Person
   PRIVATE Name : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING)
      Name ← GivenName
   ENDPROCEDURE
   PUBLIC FUNCTION GetName() RETURNS STRING
      RETURN Name
   ENDFUNCTION
ENDCLASS

CLASS Scholar INHERITS Person
   // Add PRIVATE Mark : INTEGER, NEW, GetMark(), GetGrade()
ENDCLASS

DECLARE Cohort : ARRAY[1:2] OF Scholar
DECLARE I : INTEGER
DECLARE SName : STRING
DECLARE SMark : INTEGER
DECLARE DistCount : INTEGER
// Complete the main program below
`,
      referenceSolution: `CLASS Person
   PRIVATE Name : STRING
   PUBLIC PROCEDURE NEW(GivenName : STRING)
      Name ← GivenName
   ENDPROCEDURE
   PUBLIC FUNCTION GetName() RETURNS STRING
      RETURN Name
   ENDFUNCTION
ENDCLASS

CLASS Scholar INHERITS Person
   PRIVATE Mark : INTEGER
   PUBLIC PROCEDURE NEW(GivenName : STRING, GivenMark : INTEGER)
      SUPER.NEW(GivenName)
      Mark ← GivenMark
   ENDPROCEDURE
   PUBLIC FUNCTION GetMark() RETURNS INTEGER
      RETURN Mark
   ENDFUNCTION
   PUBLIC FUNCTION GetGrade() RETURNS STRING
      IF Mark >= 80 THEN
         RETURN "DISTINCTION"
      ELSE
         IF Mark >= 50 THEN
            RETURN "PASS"
         ELSE
            RETURN "FAIL"
         ENDIF
      ENDIF
   ENDFUNCTION
ENDCLASS

DECLARE Cohort : ARRAY[1:2] OF Scholar
DECLARE I : INTEGER
DECLARE SName : STRING
DECLARE SMark : INTEGER
DECLARE DistCount : INTEGER

DistCount ← 0
OPENFILE "Results.txt" FOR WRITE
FOR I ← 1 TO 2
   INPUT SName
   INPUT SMark
   Cohort[I] ← NEW Scholar(SName, SMark)
   WRITEFILE "Results.txt", Cohort[I].GetName() & ":" & Cohort[I].GetGrade()
   IF Cohort[I].GetGrade() = "DISTINCTION" THEN
      DistCount ← DistCount + 1
   ENDIF
NEXT I
CLOSEFILE "Results.txt"
OUTPUT DistCount`,
      defaultInputs: ['Maya', '92', 'Ali', '64'],
      testCases: [
        {
          id: 'tc1',
          label: 'Maya(92), Ali(64) → 1 Distinction & Results.txt written',
          inputs: ['Maya', '92', 'Ali', '64'],
          expectedOutputs: ['1'],
          expectedFiles: { 'Results.txt': ['Maya:DISTINCTION', 'Ali:PASS'] },
          mustContainKeywords: ['CLASS', 'INHERITS', 'SUPER', 'OPENFILE', 'WRITEFILE', 'CLOSEFILE'],
        },
        {
          id: 'tc2',
          label: 'Zara(80), Ben(35) → 1 Distinction & FAIL',
          inputs: ['Zara', '80', 'Ben', '35'],
          expectedOutputs: ['1'],
          expectedFiles: { 'Results.txt': ['Zara:DISTINCTION', 'Ben:FAIL'] },
          hidden: true,
        },
      ],
      hints: [
        'In Scholar’s constructor: call SUPER.NEW(GivenName) first, then Mark ← GivenMark.',
        'In GetGrade(), check >= 80 for "DISTINCTION", >= 50 for "PASS", else "FAIL".',
        'Write Cohort[I].GetName() & ":" & Cohort[I].GetGrade() to "Results.txt" inside the loop, then CLOSEFILE before OUTPUT DistCount.',
      ],
    },
  ],
};
