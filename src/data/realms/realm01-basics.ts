import type { Realm } from '../types';

export const realm01Basics: Realm = {
  id: 'realm-01',
  order: 1,
  title: 'The Syntax Citadel',
  shortTitle: 'Basics & Types',
  tagline: 'Master declarations, constants, strict literals, ← assignment, and I/O.',
  level: 'AS Core',
  accent: 'sky',
  guideSections: '§1–§2, §5.1 (pp. 5–9, 15)',
  icon: 'BookOpen',
  quests: [
    {
      id: 'r1-q1-lesson',
      realmId: 'realm-01',
      type: 'lesson',
      title: 'Laws of Cambridge Pseudocode',
      subtitle: 'Keywords, identifiers, 6 data types, literals, and ←',
      xpReward: 60,
      level: 'AS Core',
      guideRef: 'Guide §1.1–§2.6',
      estimatedMin: 4,
      cards: [
        {
          title: 'Case & Formatting Rules',
          body: 'Cambridge pseudocode is monospaced, indented by 3 spaces per block, writes KEYWORDS in UPPERCASE, identifiers in mixedCase (e.g. NumberOfPlayers), and uses // for comments.',
          guideRef: 'Guide §1.1–§1.5, pp. 5–6',
          codeExample: `// Official formatting example\nDECLARE NumberOfPlayers : INTEGER\nNumberOfPlayers ← 4\nOUTPUT "Players: ", NumberOfPlayers`,
          trap: 'Identifiers are case-insensitive in Cambridge papers — never use Countdown and CountDown as two different variables!',
        },
        {
          title: 'The 6 Basic Data Types & Strict Literals',
          body: 'Every value belongs to one of six primitive types: INTEGER (whole number), REAL (must have a digit on BOTH sides of the decimal point, e.g. 0.5, -4.0), CHAR (single quotes \'A\'), STRING (double quotes "Hi", ""), BOOLEAN (TRUE / FALSE), and DATE (dd/mm/yyyy).',
          guideRef: 'Guide §2.1–§2.2, p. 7',
          codeExample: `DECLARE Age : INTEGER\nDECLARE Price : REAL\nDECLARE Grade : CHAR\nDECLARE Name : STRING\nDECLARE Passed : BOOLEAN\nDECLARE Dob : DATE`,
          trap: 'Writing .5 or 5. instead of 0.5 or 5.0 breaks the official REAL literal rule. Single quotes are ONLY for single CHARs!',
        },
        {
          title: 'DECLARE, CONSTANT & Assignment (←)',
          body: 'Explicitly DECLARE variables with a colon (:). Use CONSTANT with = and a LITERAL ONLY (never a variable or expression). Assign values with the left arrow ←.',
          guideRef: 'Guide §2.4–§2.6, pp. 8–9',
          pythonCompare: {
            python: `PI = 3.14\ncount = 0\nprint("Count:", count)`,
            cambridge: `CONSTANT Pi = 3.14\nDECLARE Count : INTEGER\nCount ← 0\nOUTPUT "Count: ", Count`,
            note: 'In 9618, = checks equality; ← assigns a value!',
          },
          trap: 'Writing CONSTANT DoublePi = Pi * 2 is forbidden in Guide §2.5 — constants may ONLY hold literal values.',
        },
      ],
      playgroundCode: `// Try changing the hours or hourly rate and click Run!
CONSTANT HourlyRate = 6.50
DECLARE HoursWorked : INTEGER
DECLARE TotalToPay : REAL

INPUT HoursWorked
TotalToPay ← HoursWorked * HourlyRate
OUTPUT "Total pay: ", TotalToPay`,
      playgroundInputs: ['8'],
      quickCheck: [
        {
          id: 'r1-qc1',
          prompt: 'Which CONSTANT declaration follows Cambridge Guide §2.5 strictly?',
          options: [
            'CONSTANT Tax ← 0.15',
            'CONSTANT Tax = 0.15',
            'CONSTANT DoubleTax = Tax * 2',
            'CONSTANT Tax : REAL = .15',
          ],
          correctIndex: 1,
          explanation: 'CONSTANT uses = (not ←), takes a literal value only (never an expression), and REAL literals must have digits on both sides (0.15).',
        },
        {
          id: 'r1-qc2',
          prompt: 'Which pair shows a valid CHAR literal and a valid STRING literal?',
          options: [
            '"A" and \'Hello\'',
            '\'A\' and "Hello"',
            '\'AB\' and "Hello"',
            'A and Hello',
          ],
          correctIndex: 1,
          explanation: 'Per Guide §2.2, CHAR literals use single quotes (\'A\') and STRING literals use double quotes ("Hello").',
        },
      ],
    },
    {
      id: 'r1-q2-parsons',
      realmId: 'realm-01',
      type: 'parsons',
      title: 'Assemble the Wage Slip',
      subtitle: 'Order constants, declarations, input, calculation, and output',
      xpReward: 75,
      level: 'AS Core',
      guideRef: 'Guide §2.4–§2.6, §5.1',
      estimatedMin: 3,
      prompt: 'Arrange the lines in proper Cambridge 9618 order to read hours worked, multiply by HourlyRate (6.50), and output the total pay.',
      lines: [
        { id: 'p1', text: 'CONSTANT HourlyRate = 6.50', expectedIndent: 0 },
        { id: 'p2', text: 'DECLARE HoursWorked : INTEGER', expectedIndent: 0 },
        { id: 'p3', text: 'DECLARE TotalPay : REAL', expectedIndent: 0 },
        { id: 'p4', text: 'INPUT HoursWorked', expectedIndent: 0 },
        { id: 'p5', text: 'TotalPay ← HoursWorked * HourlyRate', expectedIndent: 0 },
        { id: 'p6', text: 'OUTPUT TotalPay', expectedIndent: 0 },
      ],
      inputs: ['4'],
      testCases: [
        { id: 'tc1', label: '4 hours × 6.50 = 26.0', inputs: ['4'], expectedOutputs: ['26.0'] },
      ],
      hints: [
        'Constants and DECLARE statements come at the very top before any executable statements.',
        'INPUT HoursWorked must happen before you calculate TotalPay.',
      ],
    },
    {
      id: 'r1-q3-bughunt',
      realmId: 'realm-01',
      type: 'bughunt',
      title: 'Python Smuggler at the Gate',
      subtitle: 'Spot & fix 3 classic Paper 2 syntax violations',
      xpReward: 85,
      level: 'AS Core',
      guideRef: 'Guide §1.3, §2.2, §2.6',
      estimatedMin: 4,
      prompt: 'A student accidentally wrote Python-style code! Fix all Cambridge 9618 syntax errors so it reads a name, calculates 10% tax on 50.0, and outputs the result cleanly.',
      buggyCode: `declare Name : STRING
CONSTANT TaxRate = .10
DECLARE Amount : REAL
INPUT Name
Amount = 50.0 * TaxRate
print(Name, " ", Amount)`,
      buggyLines: [1, 2, 5, 6],
      fixedSolution: `DECLARE Name : STRING
CONSTANT TaxRate = 0.10
DECLARE Amount : REAL
INPUT Name
Amount ← 50.0 * TaxRate
OUTPUT Name, " ", Amount`,
      bugExplanation: 'Fixed lowercase keyword `declare` → `DECLARE`, malformed REAL `.10` → `0.10`, assignment `=` → `←`, and Python `print(...)` → `OUTPUT`.',
      inputs: ['Maya'],
      testCases: [
        { id: 'tc1', label: 'Maya → Maya 5.0', inputs: ['Maya'], expectedOutputs: ['Maya 5.0'] },
        { id: 'tc2', label: 'Ali → Ali 5.0', inputs: ['Ali'], expectedOutputs: ['Ali 5.0'], hidden: true },
      ],
      hints: [
        'Check line 1 (keyword case) and line 2 (digits on both sides of decimal point).',
        'Check line 5 (assignment operator) and line 6 (Cambridge output keyword).',
      ],
      requireCleanLint: true,
    },
    {
      id: 'r1-q4-code',
      realmId: 'realm-01',
      type: 'code',
      title: 'Gatekeeper Receipt',
      subtitle: 'Read item price & quantity, apply VAT constant, output total',
      xpReward: 100,
      level: 'AS Core',
      guideRef: 'Guide §2.4–§2.6, §5.1',
      estimatedMin: 5,
      prompt: 'Write a clean Cambridge 9618 program that defines CONSTANT VatRate = 0.20, reads a REAL item price and an INTEGER quantity, computes Subtotal = Price * Qty and FinalTotal = Subtotal * (1.0 + VatRate), and outputs FinalTotal.',
      specBullets: [
        'Use CONSTANT VatRate = 0.20',
        'Explicitly DECLARE Price (REAL), Qty (INTEGER), Subtotal (REAL), FinalTotal (REAL)',
        'Use INPUT for Price then Qty',
        'OUTPUT only FinalTotal',
      ],
      starterCode: `// Gatekeeper Receipt
CONSTANT VatRate = 0.20
// Declare your variables below
`,
      referenceSolution: `CONSTANT VatRate = 0.20
DECLARE Price : REAL
DECLARE Qty : INTEGER
DECLARE Subtotal : REAL
DECLARE FinalTotal : REAL

INPUT Price
INPUT Qty
Subtotal ← Price * Qty
FinalTotal ← Subtotal * (1.0 + VatRate)
OUTPUT FinalTotal`,
      defaultInputs: ['10.0', '5'],
      testCases: [
        { id: 'tc1', label: '10.0 × 5 with 20% VAT → 60.0', inputs: ['10.0', '5'], expectedOutputs: ['60.0'], mustContainKeywords: ['CONSTANT', 'DECLARE', 'INPUT', 'OUTPUT'] },
        { id: 'tc2', label: '25.0 × 2 with 20% VAT → 60.0', inputs: ['25.0', '2'], expectedOutputs: ['60.0'], hidden: true },
        { id: 'tc3', label: '5.5 × 4 with 20% VAT → 26.4', inputs: ['5.5', '4'], expectedOutputs: ['26.4'], hidden: true },
      ],
      hints: [
        'Start with four DECLARE lines using : REAL and : INTEGER.',
        'Compute Subtotal ← Price * Qty, then FinalTotal ← Subtotal * (1.0 + VatRate).',
        'Make sure you use ← for assignment (never =) and end with OUTPUT FinalTotal.',
      ],
    },
  ],
};
