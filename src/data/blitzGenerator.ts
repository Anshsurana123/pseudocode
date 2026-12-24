export type BlitzCategory = 'all' | 'operators' | 'strings' | 'logic' | 'traps';

export interface BlitzQuestion {
  id: string;
  category: Exclude<BlitzCategory, 'all'>;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function shuffleWithCorrect(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((d) => d !== correct)]));
  let fallback = 1;
  while (unique.length < 4) {
    const candidate = String(fallback++);
    if (!unique.includes(candidate)) unique.push(candidate);
  }
  const sliced = unique.slice(0, 4);
  for (let i = sliced.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [sliced[i], sliced[j]] = [sliced[j], sliced[i]];
  }
  return { options: sliced, correctIndex: sliced.indexOf(correct) };
}

let qCounter = 1;

function makeOperatorQuestion(): BlitzQuestion {
  const mode = randInt(0, 2);
  if (mode === 0) {
    const b = randInt(3, 9);
    const a = randInt(10, 45);
    const ans = Math.trunc(a / b);
    const rem = a % b;
    const { options, correctIndex } = shuffleWithCorrect(String(ans), [
      String(rem),
      String(ans + 1),
      (a / b).toFixed(1),
      String(Math.max(0, ans - 1)),
    ]);
    return {
      id: `bq-${qCounter++}`,
      category: 'operators',
      prompt: 'What does this expression evaluate to?',
      code: `${a} DIV ${b}`,
      options,
      correctIndex,
      explanation: `DIV gives the integer quotient. ${a} ÷ ${b} = ${ans} remainder ${rem}, so ${a} DIV ${b} = ${ans}.`,
    };
  }
  if (mode === 1) {
    const b = randInt(3, 9);
    const a = randInt(10, 45);
    const ans = a % b;
    const q = Math.trunc(a / b);
    const { options, correctIndex } = shuffleWithCorrect(String(ans), [
      String(q),
      String(ans + 1),
      String(b - ans),
      String(Math.max(0, ans - 1)),
    ]);
    return {
      id: `bq-${qCounter++}`,
      category: 'operators',
      prompt: 'What is the remainder?',
      code: `${a} MOD ${b}`,
      options,
      correctIndex,
      explanation: `MOD returns the remainder after integer division. ${a} = ${q} × ${b} + ${ans}, so ${a} MOD ${b} = ${ans}.`,
    };
  }
  const b = pick([2, 4, 5]);
  const a = b * randInt(2, 8);
  const exact = `${a / b}.0 (REAL)`;
  const { options, correctIndex } = shuffleWithCorrect(exact, [
    `${a / b} (INTEGER)`,
    `${a / b}.5 (REAL)`,
    'Syntax Error',
  ]);
  return {
    id: `bq-${qCounter++}`,
    category: 'operators',
    prompt: 'What value AND data type does this produce?',
    code: `${a} / ${b}`,
    options,
    correctIndex,
    explanation: 'Per Guide §5.2 (p. 15), `/` ALWAYS returns a REAL value, even when operands divide evenly!',
  };
}

function makeStringQuestion(): BlitzQuestion {
  const words = ['CAMBRIDGE', 'PSEUDOCODE', 'ALGORITHM', 'COMPUTER', 'COMPILER', 'VARIABLE'];
  const word = pick(words);
  const mode = randInt(0, 3);

  if (mode === 0) {
    const n = randInt(2, 4);
    const ans = `"${word.slice(0, n)}"`;
    const { options, correctIndex } = shuffleWithCorrect(ans, [
      `"${word.slice(0, n - 1)}"`,
      `"${word.slice(-n)}"`,
      `"${word.slice(1, n + 1)}"`,
    ]);
    return {
      id: `bq-${qCounter++}`,
      category: 'strings',
      prompt: 'Evaluate this Paper 2 Insert call:',
      code: `LEFT("${word}", ${n})`,
      options,
      correctIndex,
      explanation: `LEFT takes the first ${n} characters from the left of "${word}" → ${ans}.`,
    };
  }
  if (mode === 1) {
    const n = randInt(2, 4);
    const ans = `"${word.slice(-n)}"`;
    const { options, correctIndex } = shuffleWithCorrect(ans, [
      `"${word.slice(0, n)}"`,
      `"${word.slice(-(n - 1))}"`,
      `"${word.slice(-n - 1, -1)}"`,
    ]);
    return {
      id: `bq-${qCounter++}`,
      category: 'strings',
      prompt: 'Evaluate this Guide §5.5 function:',
      code: `RIGHT("${word}", ${n})`,
      options,
      correctIndex,
      explanation: `RIGHT returns the rightmost ${n} characters of "${word}" → ${ans}.`,
    };
  }
  if (mode === 2) {
    const start = randInt(2, 4);
    const len = randInt(2, 3);
    const ans = `"${word.slice(start - 1, start - 1 + len)}"`;
    const shiftedLeft = Math.max(0, start - 2);
    const { options, correctIndex } = shuffleWithCorrect(ans, [
      `"${word.slice(start, start + len)}"`,
      `"${word.slice(shiftedLeft, shiftedLeft + len)}"`,
      `"${word.slice(start - 1, start - 1 + len - 1)}"`,
      `"${word.slice(start - 1, start - 1 + len + 1)}"`,
    ]);
    return {
      id: `bq-${qCounter++}`,
      category: 'strings',
      prompt: 'Remember 1-based indexing & length! Evaluate:',
      code: `MID("${word}", ${start}, ${len})`,
      options,
      correctIndex,
      explanation: `In 9618, MID starts at 1-based position ${start} and extracts ${len} characters → ${ans}.`,
    };
  }
  const ans = String(word.length);
  const { options, correctIndex } = shuffleWithCorrect(ans, [
    String(word.length - 1),
    String(word.length + 1),
    String(word.length + 2),
  ]);
  return {
    id: `bq-${qCounter++}`,
    category: 'strings',
    prompt: 'What integer is returned?',
    code: `LENGTH("${word}")`,
    options,
    correctIndex,
    explanation: `"${word}" contains ${word.length} characters.`,
  };
}

function makeLogicQuestion(): BlitzQuestion {
  const x = randInt(1, 10);
  const y = randInt(1, 10);
  const mode = randInt(0, 2);
  if (mode === 0) {
    const val = x > 5 && y <= 6;
    const ans = val ? 'TRUE' : 'FALSE';
    const { options, correctIndex } = shuffleWithCorrect(ans, [val ? 'FALSE' : 'TRUE', 'NULL', 'Error']);
    return {
      id: `bq-${qCounter++}`,
      category: 'logic',
      prompt: 'Evaluate this BOOLEAN expression:',
      code: `(${x} > 5) AND (${y} <= 6)`,
      options,
      correctIndex,
      explanation: `(${x} > 5) is ${x > 5 ? 'TRUE' : 'FALSE'} and (${y} <= 6) is ${y <= 6 ? 'TRUE' : 'FALSE'}, so AND yields ${ans}.`,
    };
  }
  if (mode === 1) {
    const val = x !== y;
    const ans = val ? 'TRUE' : 'FALSE';
    const { options, correctIndex } = shuffleWithCorrect(ans, [val ? 'FALSE' : 'TRUE', '0', '1']);
    return {
      id: `bq-${qCounter++}`,
      category: 'logic',
      prompt: 'Remember `<>` means "not equal to". Result?',
      code: `${x} <> ${y}`,
      options,
      correctIndex,
      explanation: `${x} is ${x === y ? 'equal' : 'not equal'} to ${y}, so ${x} <> ${y} evaluates to ${ans}.`,
    };
  }
  const val = !(x < 5 || y > 7);
  const ans = val ? 'TRUE' : 'FALSE';
  const { options, correctIndex } = shuffleWithCorrect(ans, [val ? 'FALSE' : 'TRUE', 'Error', 'NULL']);
  return {
    id: `bq-${qCounter++}`,
    category: 'logic',
    prompt: 'Apply De Morgan / NOT carefully:',
    code: `NOT ((${x} < 5) OR (${y} > 7))`,
    options,
    correctIndex,
    explanation: `Inner OR is ${x < 5 || y > 7 ? 'TRUE' : 'FALSE'}, so NOT flips it to ${ans}.`,
  };
}

const TRAP_BANK: Omit<BlitzQuestion, 'id' | 'category'>[] = [
  {
    prompt: 'Which line is VALID Cambridge 9618 pseudocode?',
    options: ['CONSTANT Tax = Rate * 2', 'CONSTANT Tax = 0.15', 'CONSTANT Tax ← .15', 'CONSTANT Tax : 0.15'],
    correctIndex: 1,
    explanation: 'Guide §2.5: CONSTANT uses `=` and a literal value only (with leading zero `0.15`).',
  },
  {
    prompt: 'Which closes a `FOR` loop officially?',
    options: ['ENDFOR', 'END FOR', 'NEXT I', 'LOOP'],
    correctIndex: 2,
    explanation: 'Guide §7.1 (p. 20) strictly terminates FOR loops with `NEXT <identifier>`.',
  },
  {
    prompt: 'Spot the valid way to clear an array of 10 strings:',
    options: ['Names[1 TO 10] ← ""', 'Names ← ""', 'FOR I ← 1 TO 10 : Names[I] ← ""', 'A FOR ... NEXT loop setting Names[I] ← ""'],
    correctIndex: 3,
    explanation: 'Guide §3.2 forbids slice assignments like `Names[1 TO 10] ← ""`. Use a FOR loop.',
  },
  {
    prompt: 'Which function call is INVALID in 9618?',
    options: ['Ans ← Max(3, 5)', 'OUTPUT Max(3, 5)', 'CALL Max(3, 5)', 'IF Max(3, 5) > 2 THEN'],
    correctIndex: 2,
    explanation: 'Guide §8.2: Never use `CALL` when invoking a FUNCTION!',
  },
  {
    prompt: 'How do you concatenate two strings in 9618?',
    options: ['"Hi " + Name', '"Hi " & Name', '"Hi " . Name', 'CONCAT("Hi ", Name)'],
    correctIndex: 1,
    explanation: 'Guide §5.5 (p. 17): String concatenation strictly uses `&`.',
  },
  {
    prompt: 'What is wrong with `FUNCTION F(BYREF X : INTEGER) RETURNS INTEGER`?',
    options: ['Missing CALL', 'BYREF should not be used with a FUNCTION', 'INTEGER cannot be returned', 'Needs ENDPROCEDURE'],
    correctIndex: 1,
    explanation: 'Guide §8.3 (p. 24): Parameters should not be passed by reference to a function.',
  },
  {
    prompt: 'Which line correctly opens a text file for adding lines at the end?',
    options: ['OPENFILE Log.txt FOR WRITE', 'OPENFILE "Log.txt" FOR APPEND', 'OPEN "Log.txt" FOR ADD', 'OPENFILE "Log.txt" FOR WRITE'],
    correctIndex: 1,
    explanation: 'Quote the filename and use `APPEND` (WRITE erases existing contents!).',
  },
  {
    prompt: 'How do you call the parent constructor inside a subclass?',
    options: ['super.__init__()', 'PARENT.NEW()', 'SUPER.NEW()', 'CALL SUPER()'],
    correctIndex: 2,
    explanation: 'Guide §10.2 (p. 28) calls superclass methods/constructors with `SUPER.NEW(...)`.',
  },
  {
    prompt: 'In `PROCEDURE Swap(BYREF A : INTEGER, B : INTEGER)`, how is `B` passed?',
    options: ['BYVAL', 'BYREF (sticky)', 'Global', 'Error'],
    correctIndex: 1,
    explanation: 'Guide §8.3: BYREF carries forward to subsequent parameters until changed.',
  },
  {
    prompt: 'Which REAL literal violates Guide §2.2?',
    options: ['0.5', '-4.0', '.75', '3.14'],
    correctIndex: 2,
    explanation: 'Guide §2.2 requires at least one digit on BOTH sides of the decimal point (`0.75`, not `.75`).',
  },
  {
    prompt: 'Which line correctly writes a WHILE loop?',
    options: ['WHILE X < 5 DO', 'WHILE X < 5 THEN', 'WHILE X < 5', 'WHILE (X < 5) BEGIN'],
    correctIndex: 2,
    explanation: 'Guide §7.3 omits `DO` and `THEN` — just `WHILE <condition>` ... `ENDWHILE`.',
  },
  {
    prompt: 'How do you declare a pointer variable `P` if `TYPE TIntPtr = ^INTEGER`?',
    options: ['DECLARE P : ^TIntPtr', 'DECLARE P : TIntPtr', 'DECLARE ^P : INTEGER', 'SET P : TIntPtr'],
    correctIndex: 1,
    explanation: 'Guide §4.1 (p. 12): No `^` caret is needed when declaring the pointer variable itself.',
  },
];

function makeTrapQuestion(): BlitzQuestion {
  const item = pick(TRAP_BANK);
  const correctText = item.options[item.correctIndex];
  const others = item.options.filter((_, i) => i !== item.correctIndex);
  const { options, correctIndex } = shuffleWithCorrect(correctText, others);
  return {
    id: `bq-${qCounter++}`,
    category: 'traps',
    prompt: item.prompt,
    options,
    correctIndex,
    explanation: item.explanation,
  };
}

export function generateBlitzQuestion(category: BlitzCategory = 'all'): BlitzQuestion {
  const chosen: Exclude<BlitzCategory, 'all'> =
    category === 'all' ? pick(['operators', 'strings', 'logic', 'traps']) : category;
  switch (chosen) {
    case 'operators':
      return makeOperatorQuestion();
    case 'strings':
      return makeStringQuestion();
    case 'logic':
      return makeLogicQuestion();
    case 'traps':
      return makeTrapQuestion();
  }
}
