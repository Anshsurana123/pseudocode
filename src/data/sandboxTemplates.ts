import type { SandboxTemplate } from './types';

export const SANDBOX_TEMPLATES: SandboxTemplate[] = [
  {
    id: 'tpl-hello',
    title: 'Variables, Constants & I/O',
    category: 'Basics',
    level: 'AS Core',
    guideRef: 'Guide §2.4–§2.6, pp. 8–9',
    description: 'Clean declarations, CONSTANT literal, ← assignment, and formatted OUTPUT.',
    code: `CONSTANT HourlyRate = 6.50
DECLARE Hours : INTEGER
DECLARE TotalToPay : REAL
DECLARE Name : STRING

INPUT Name
INPUT Hours
TotalToPay ← Hours * HourlyRate
OUTPUT Name, " earned ", TotalToPay`,
    inputs: ['Maya', '8'],
  },
  {
    id: 'tpl-strings',
    title: 'String & Numeric Functions',
    category: 'Strings & Math',
    level: 'AS Core',
    guideRef: 'Guide §5.5–§5.6 + Insert',
    description: 'LEFT, RIGHT, MID, LENGTH, TO_UPPER, NUM_TO_STR, INT, RAND, ASC, CHR, DAY/MONTH/YEAR.',
    code: `DECLARE Text : STRING
Text ← "ABCDEFGH"
OUTPUT "LEFT 3: ", LEFT(Text, 3)
OUTPUT "RIGHT 3: ", RIGHT(Text, 3)
OUTPUT "MID(2,3): ", MID(Text, 2, 3)
OUTPUT "LENGTH: ", LENGTH("Happy Days")
OUTPUT "TO_UPPER: ", TO_UPPER("Error 803")
OUTPUT "INT(27.54): ", INT(27.5415)
OUTPUT "Dice roll (1..6): ", INT(RAND(6)) + 1
OUTPUT "ASC('A') = ", ASC('A'), ", CHR(65) = ", CHR(65)
OUTPUT "Date: ", DAY(04/10/2003), "/", MONTH(04/10/2003), "/", YEAR(04/10/2003)`,
  },
  {
    id: 'tpl-case',
    title: 'CASE OF Movement & Ranges',
    category: 'Selection',
    level: 'AS Core',
    guideRef: 'Guide §6.2, p. 19',
    description: 'Official WASD controller + score range grading.',
    code: `DECLARE Move : CHAR
DECLARE Position : INTEGER
Position ← 50
INPUT Move
CASE OF Move
   'W' : Position ← Position - 10
   'S' : Position ← Position + 10
   'A' : Position ← Position - 1
   'D' : Position ← Position + 1
   OTHERWISE : OUTPUT "Invalid key!"
ENDCASE
OUTPUT "New position: ", Position`,
    inputs: ['W'],
  },
  {
    id: 'tpl-nested-for',
    title: '2D Array & Nested FOR Loops',
    category: 'Arrays & Loops',
    level: 'AS Core',
    guideRef: 'Guide §3 & §7.1, p. 20',
    description: 'Compute row totals and grand total across a 2×3 matrix.',
    code: `DECLARE Amount : ARRAY[1:2,1:3] OF INTEGER
DECLARE Row : INTEGER
DECLARE Col : INTEGER
DECLARE RowTotal : INTEGER
DECLARE GrandTotal : INTEGER

Amount[1,1] ← 4
Amount[1,2] ← 7
Amount[1,3] ← 2
Amount[2,1] ← 9
Amount[2,2] ← 1
Amount[2,3] ← 5

GrandTotal ← 0
FOR Row ← 1 TO 2
   RowTotal ← 0
   FOR Col ← 1 TO 3
      RowTotal ← RowTotal + Amount[Row, Col]
   NEXT Col
   OUTPUT "Row ", Row, " total = ", RowTotal
   GrandTotal ← GrandTotal + RowTotal
NEXT Row
OUTPUT "Grand total = ", GrandTotal`,
  },
  {
    id: 'tpl-swap',
    title: 'SWAP Procedure (Sticky BYREF)',
    category: 'Subroutines',
    level: 'AS Core',
    guideRef: 'Guide §8.3, p. 24',
    description: 'Official Guide SWAP demonstrating sticky BYREF.',
    code: `// BYREF carries across both X and Y!
PROCEDURE SWAP(BYREF X : INTEGER, Y : INTEGER)
   DECLARE Temp : INTEGER
   Temp ← X
   X ← Y
   Y ← Temp
ENDPROCEDURE

DECLARE A : INTEGER
DECLARE B : INTEGER
A ← 10
B ← 99
OUTPUT "Before: ", A, ", ", B
CALL SWAP(A, B)
OUTPUT "After:  ", A, ", ", B`,
  },
  {
    id: 'tpl-textfile',
    title: 'Text File Copy & Replace',
    category: 'File Handling',
    level: 'AS Core',
    guideRef: 'Guide §9.1, p. 26',
    description: 'Official Guide FileA.txt → FileB.txt routine replacing blank lines with dashes.',
    code: `DECLARE LineOfText : STRING
OPENFILE "FileA.txt" FOR READ
OPENFILE "FileB.txt" FOR WRITE
WHILE NOT EOF("FileA.txt")
   READFILE "FileA.txt", LineOfText
   IF LineOfText = "" THEN
      WRITEFILE "FileB.txt", "----------------------------"
   ELSE
      WRITEFILE "FileB.txt", LineOfText
   ENDIF
ENDWHILE
CLOSEFILE "FileA.txt"
CLOSEFILE "FileB.txt"
OUTPUT "Copy complete! Inspect FileB.txt in Files tab."`,
    files: [
      {
        name: 'FileA.txt',
        kind: 'text',
        lines: ['Cambridge 9618', '', 'Pseudocode Guide 2027-2029', '', 'End of note'],
      },
    ],
  },
  {
    id: 'tpl-randomfile',
    title: 'Random File Record Shift',
    category: 'File Handling',
    level: 'A-Level',
    guideRef: 'Guide §9.2, p. 27',
    description: 'Insert a new Student record at slot 2 by shifting slots 2..3 backwards.',
    code: `TYPE Student
   DECLARE LastName : STRING
   DECLARE YearGroup : INTEGER
ENDTYPE

DECLARE Pupil : Student
DECLARE NewPupil : Student
DECLARE Pos : INTEGER

NewPupil.LastName ← "Johnson"
NewPupil.YearGroup ← 6

OPENFILE "StudentFile.Dat" FOR RANDOM
FOR Pos ← 3 TO 2 STEP -1
   SEEK "StudentFile.Dat", Pos
   GETRECORD "StudentFile.Dat", Pupil
   SEEK "StudentFile.Dat", Pos + 1
   PUTRECORD "StudentFile.Dat", Pupil
NEXT Pos
SEEK "StudentFile.Dat", 2
PUTRECORD "StudentFile.Dat", NewPupil
CLOSEFILE "StudentFile.Dat"
OUTPUT "Inserted Johnson at slot 2! Check Files tab."`,
    files: [
      {
        name: 'StudentFile.Dat',
        kind: 'random',
        records: {
          1: { LastName: 'Ali', YearGroup: 5 },
          2: { LastName: 'Chen', YearGroup: 6 },
          3: { LastName: 'Khan', YearGroup: 7 },
        },
      },
    ],
  },
  {
    id: 'tpl-udt',
    title: 'Enum, Pointer, Record & Set',
    category: 'UDTs',
    level: 'A-Level',
    guideRef: 'Guide §4.1–§4.2, pp. 12–14',
    description: 'Demonstrates all 4 Cambridge User-Defined Data Types in one program.',
    code: `TYPE Season = (Spring, Summer, Autumn, Winter)
TYPE TSeasonPtr = ^Season
TYPE LetterSet = SET OF CHAR
DEFINE Vowels ('A','E','I','O','U') : LetterSet

TYPE StudentRecord
   DECLARE LastName : STRING
   DECLARE YearGroup : INTEGER
ENDTYPE

DECLARE ThisSeason : Season
DECLARE NextSeason : Season
DECLARE MyPointer : TSeasonPtr
DECLARE Pupil : StudentRecord

ThisSeason ← Spring
MyPointer ← ^ThisSeason
NextSeason ← MyPointer^ + 1

Pupil.LastName ← "Johnson"
Pupil.YearGroup ← 6

OUTPUT "Season jump: ", ThisSeason, " -> ", NextSeason
OUTPUT "Record: ", Pupil.LastName, " (Year ", Pupil.YearGroup, ")"
OUTPUT "Is 'E' a vowel? ", ('E' IN Vowels)`,
  },
  {
    id: 'tpl-linear',
    title: 'Linear Search',
    category: 'Algorithms',
    level: 'AS Core',
    guideRef: 'Syllabus §9.2',
    description: 'Scan an unsorted array for a target value with early exit.',
    code: `DECLARE Items : ARRAY[1:6] OF INTEGER
DECLARE Target : INTEGER
DECLARE I : INTEGER
DECLARE FoundAt : INTEGER

Items[1] ← 18
Items[2] ← 42
Items[3] ← 7
Items[4] ← 91
Items[5] ← 25
Items[6] ← 13

INPUT Target
FoundAt ← -1
I ← 1
WHILE (I <= 6) AND (FoundAt = -1)
   IF Items[I] = Target THEN
      FoundAt ← I
   ELSE
      I ← I + 1
   ENDIF
ENDWHILE
OUTPUT "Found at index: ", FoundAt`,
    inputs: ['91'],
  },
  {
    id: 'tpl-bubble',
    title: 'Bubble Sort (Early Exit)',
    category: 'Algorithms',
    level: 'AS Core',
    guideRef: 'Syllabus §9.2',
    description: 'Classic Cambridge Bubble Sort — step through with the Array Bar Visualizer!',
    code: `DECLARE A : ARRAY[1:6] OF INTEGER
DECLARE Top : INTEGER
DECLARE J : INTEGER
DECLARE Temp : INTEGER
DECLARE NoSwaps : BOOLEAN

A[1] ← 55
A[2] ← 12
A[3] ← 87
A[4] ← 34
A[5] ← 9
A[6] ← 46

Top ← 6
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

OUTPUT A[1], ", ", A[2], ", ", A[3], ", ", A[4], ", ", A[5], ", ", A[6]`,
  },
  {
    id: 'tpl-binary',
    title: 'Binary Search',
    category: 'Algorithms',
    level: 'A-Level',
    guideRef: 'Syllabus §19.1',
    description: 'Divide-and-conquer search on a sorted 8-element array.',
    code: `DECLARE A : ARRAY[1:8] OF INTEGER
DECLARE Low : INTEGER
DECLARE High : INTEGER
DECLARE Mid : INTEGER
DECLARE Found : INTEGER
DECLARE Target : INTEGER

A[1] ← 5
A[2] ← 12
A[3] ← 19
A[4] ← 27
A[5] ← 34
A[6] ← 48
A[7] ← 63
A[8] ← 90

INPUT Target
Low ← 1
High ← 8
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
OUTPUT "Index: ", Found`,
    inputs: ['48'],
  },
  {
    id: 'tpl-insertion',
    title: 'Insertion Sort',
    category: 'Algorithms',
    level: 'A-Level',
    guideRef: 'Syllabus §19.1',
    description: 'Shift larger sorted items right to insert each new element.',
    code: `DECLARE A : ARRAY[1:6] OF INTEGER
DECLARE I : INTEGER
DECLARE J : INTEGER
DECLARE Current : INTEGER
DECLARE Placed : BOOLEAN

A[1] ← 38
A[2] ← 14
A[3] ← 52
A[4] ← 7
A[5] ← 29
A[6] ← 19

FOR I ← 2 TO 6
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

OUTPUT A[1], ", ", A[2], ", ", A[3], ", ", A[4], ", ", A[5], ", ", A[6]`,
  },
  {
    id: 'tpl-stack',
    title: 'Stack ADT (LIFO)',
    category: 'ADTs',
    level: 'AS Core',
    guideRef: 'Syllabus §12.3',
    description: 'Array-based Stack with overflow & underflow guards.',
    code: `CONSTANT MaxStack = 4
DECLARE Stack : ARRAY[1:4] OF STRING
DECLARE TopPtr : INTEGER
TopPtr ← 0

PROCEDURE Push(Item : STRING)
   IF TopPtr = MaxStack THEN
      OUTPUT "Stack Overflow!"
   ELSE
      TopPtr ← TopPtr + 1
      Stack[TopPtr] ← Item
      OUTPUT "Pushed: ", Item
   ENDIF
ENDPROCEDURE

PROCEDURE Pop()
   IF TopPtr = 0 THEN
      OUTPUT "Stack Underflow!"
   ELSE
      OUTPUT "Popped: ", Stack[TopPtr]
      TopPtr ← TopPtr - 1
   ENDIF
ENDPROCEDURE

CALL Push("Red")
CALL Push("Green")
CALL Push("Blue")
CALL Pop()
CALL Pop()`,
  },
  {
    id: 'tpl-queue',
    title: 'Circular Queue ADT (FIFO)',
    category: 'ADTs',
    level: 'AS Core',
    guideRef: 'Syllabus §12.3',
    description: 'Ring-buffer queue wrapping Head & Tail using MOD.',
    code: `CONSTANT MaxQ = 3
DECLARE Q : ARRAY[1:3] OF STRING
DECLARE Head : INTEGER
DECLARE Tail : INTEGER
DECLARE Count : INTEGER
Head ← 1
Tail ← 0
Count ← 0

PROCEDURE Enqueue(Item : STRING)
   IF Count = MaxQ THEN
      OUTPUT "Queue Full!"
   ELSE
      Tail ← (Tail MOD MaxQ) + 1
      Q[Tail] ← Item
      Count ← Count + 1
      OUTPUT "Enqueued ", Item, " at slot ", Tail
   ENDIF
ENDPROCEDURE

PROCEDURE Dequeue()
   IF Count = 0 THEN
      OUTPUT "Queue Empty!"
   ELSE
      OUTPUT "Dequeued ", Q[Head], " from slot ", Head
      Head ← (Head MOD MaxQ) + 1
      Count ← Count - 1
   ENDIF
ENDPROCEDURE

CALL Enqueue("A")
CALL Enqueue("B")
CALL Dequeue()
CALL Enqueue("C")
CALL Enqueue("D")`,
  },
  {
    id: 'tpl-linkedlist',
    title: 'Linked List ADT (Record Array)',
    category: 'ADTs',
    level: 'A-Level',
    guideRef: 'Syllabus §12.3 / §19.1',
    description: 'Traverse a static-array linked list using StartPointer & Pointer links.',
    code: `TYPE Node
   DECLARE Data : STRING
   DECLARE Ptr : INTEGER
ENDTYPE

DECLARE List : ARRAY[1:4] OF Node
DECLARE StartPtr : INTEGER
DECLARE Current : INTEGER

List[1].Data ← "Paris"
List[1].Ptr ← 3
List[2].Data ← "Tokyo"
List[2].Ptr ← 0
List[3].Data ← "Cairo"
List[3].Ptr ← 2
StartPtr ← 1

Current ← StartPtr
WHILE Current <> 0
   OUTPUT "Node[", Current, "] = ", List[Current].Data
   Current ← List[Current].Ptr
ENDWHILE`,
  },
  {
    id: 'tpl-bst',
    title: 'Binary Search Tree Traversal',
    category: 'ADTs',
    level: 'A-Level',
    guideRef: 'Syllabus §19.1',
    description: 'Recursive in-order traversal of a static-array Binary Search Tree.',
    code: `TYPE TreeNode
   DECLARE Data : INTEGER
   DECLARE LeftPtr : INTEGER
   DECLARE RightPtr : INTEGER
ENDTYPE

DECLARE Tree : ARRAY[1:5] OF TreeNode
Tree[1].Data ← 50
Tree[1].LeftPtr ← 2
Tree[1].RightPtr ← 3
Tree[2].Data ← 25
Tree[2].LeftPtr ← 4
Tree[2].RightPtr ← 5
Tree[3].Data ← 75
Tree[3].LeftPtr ← 0
Tree[3].RightPtr ← 0
Tree[4].Data ← 10
Tree[4].LeftPtr ← 0
Tree[4].RightPtr ← 0
Tree[5].Data ← 35
Tree[5].LeftPtr ← 0
Tree[5].RightPtr ← 0

PROCEDURE InOrder(NodeIdx : INTEGER)
   IF NodeIdx <> 0 THEN
      CALL InOrder(Tree[NodeIdx].LeftPtr)
      OUTPUT Tree[NodeIdx].Data
      CALL InOrder(Tree[NodeIdx].RightPtr)
   ENDIF
ENDPROCEDURE

CALL InOrder(1)`,
  },
  {
    id: 'tpl-recursion',
    title: 'Recursive Factorial & Fibonacci',
    category: 'Recursion',
    level: 'A-Level',
    guideRef: 'Syllabus §20.2',
    description: 'Watch stack frames push & unwind in the Call Stack inspector!',
    code: `FUNCTION Factorial(N : INTEGER) RETURNS INTEGER
   IF N <= 1 THEN
      RETURN 1
   ELSE
      RETURN N * Factorial(N - 1)
   ENDIF
ENDFUNCTION

FUNCTION Fib(N : INTEGER) RETURNS INTEGER
   IF N <= 1 THEN
      RETURN N
   ELSE
      RETURN Fib(N - 1) + Fib(N - 2)
   ENDIF
ENDFUNCTION

OUTPUT "5! = ", Factorial(5)
OUTPUT "Fib(7) = ", Fib(7)`,
  },
  {
    id: 'tpl-oop',
    title: 'OOP Classes & Inheritance',
    category: 'OOP',
    level: 'A-Level',
    guideRef: 'Guide §10.1–§10.2, pp. 28–29',
    description: 'Official Guide Pet & Cat classes with encapsulation and SUPER.NEW.',
    code: `CLASS Pet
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
OUTPUT MyCat.GetName(), " - ", MyCat.GetBreed()`,
  },
];
