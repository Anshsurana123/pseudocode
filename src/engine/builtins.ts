import type { PseudoValue } from './types';

export interface BuiltinContext {
  random: () => number;
  eof: (fileName: string) => boolean;
}

export function formatValue(val: PseudoValue): string {
  switch (val.kind) {
    case 'integer':
      return String(Math.trunc(val.value));
    case 'real': {
      // Avoid floating point noise like 0.30000000000000004
      const rounded = Number(val.value.toPrecision(12));
      return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded);
    }
    case 'char':
      return val.value;
    case 'string':
      return val.value;
    case 'boolean':
      return val.value ? 'TRUE' : 'FALSE';
    case 'date': {
      const dd = String(val.value.day).padStart(2, '0');
      const mm = String(val.value.month).padStart(2, '0');
      const yyyy = String(val.value.year).padStart(4, '0');
      return `${dd}/${mm}/${yyyy}`;
    }
    case 'enum':
      return val.member;
    case 'pointer':
      return val.address === null ? 'NULL' : `^${val.label ?? `#${val.address}`}`;
    case 'set':
      return `{${val.elements.map(formatValueForInspector).join(', ')}}`;
    case 'record': {
      const parts: string[] = [];
      val.fields.forEach((v, k) => parts.push(`${k}: ${formatValueForInspector(v)}`));
      return `{${parts.join(', ')}}`;
    }
    case 'array': {
      const items: string[] = [];
      val.data.forEach((v) => items.push(formatValueForInspector(v)));
      return `[${items.slice(0, 8).join(', ')}${items.length > 8 ? ', …' : ''}]`;
    }
    case 'object':
      return `<${val.className} #${val.id}>`;
    case 'null':
      return 'NULL';
  }
}

export function formatValueForInspector(val: PseudoValue): string {
  if (val.kind === 'string') return `"${val.value}"`;
  if (val.kind === 'char') return `'${val.value}'`;
  return formatValue(val);
}

export function asString(val: PseudoValue, fnName: string): string {
  if (val.kind === 'string' || val.kind === 'char') return val.value;
  throw new Error(`${fnName} expects a STRING or CHAR argument, got ${val.kind.toUpperCase()}.`);
}

export function asNumber(val: PseudoValue, fnName: string): number {
  if (val.kind === 'integer' || val.kind === 'real') return val.value;
  throw new Error(`${fnName} expects a numeric argument, got ${val.kind.toUpperCase()}.`);
}

export function asInteger(val: PseudoValue, fnName: string): number {
  if (val.kind === 'integer') return val.value;
  if (val.kind === 'real' && Number.isInteger(val.value)) return val.value;
  throw new Error(`${fnName} expects an INTEGER argument, got ${val.kind.toUpperCase()}.`);
}

const STRICT_NUM_RE = /^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/;

export function callBuiltin(
  upperName: string,
  args: PseudoValue[],
  ctx: BuiltinContext
): PseudoValue | null {
  const expectCount = (n: number) => {
    if (args.length !== n) {
      throw new Error(`${upperName} expects ${n} argument(s), got ${args.length}.`);
    }
  };

  switch (upperName) {
    // --- Official Guide §5.5 String Functions ---
    case 'LENGTH': {
      expectCount(1);
      const s = asString(args[0], 'LENGTH');
      return { kind: 'integer', value: s.length };
    }
    case 'RIGHT': {
      expectCount(2);
      const s = asString(args[0], 'RIGHT');
      const x = asInteger(args[1], 'RIGHT');
      if (x < 0) throw new Error('RIGHT count cannot be negative.');
      if (x === 0) return { kind: 'string', value: '' };
      return { kind: 'string', value: s.slice(Math.max(0, s.length - x)) };
    }
    case 'LEFT': {
      expectCount(2);
      const s = asString(args[0], 'LEFT');
      const x = asInteger(args[1], 'LEFT');
      if (x < 0) throw new Error('LEFT count cannot be negative.');
      return { kind: 'string', value: s.slice(0, x) };
    }
    case 'MID': {
      expectCount(3);
      const s = asString(args[0], 'MID');
      const start = asInteger(args[1], 'MID');
      const len = asInteger(args[2], 'MID');
      if (start < 1) throw new Error(`MID start position is 1-based; got ${start}.`);
      if (len < 0) throw new Error('MID length cannot be negative.');
      return { kind: 'string', value: s.slice(start - 1, start - 1 + len) };
    }
    case 'LCASE': {
      expectCount(1);
      const ch = asString(args[0], 'LCASE');
      if (ch.length !== 1) {
        throw new Error('LCASE expects a single CHAR (use TO_LOWER for multi-character strings).');
      }
      return { kind: 'char', value: ch.toLowerCase() };
    }
    case 'UCASE': {
      expectCount(1);
      const ch = asString(args[0], 'UCASE');
      if (ch.length !== 1) {
        throw new Error('UCASE expects a single CHAR (use TO_UPPER for multi-character strings).');
      }
      return { kind: 'char', value: ch.toUpperCase() };
    }

    // --- Official Paper 2 Insert String/Char Functions ---
    case 'TO_UPPER': {
      expectCount(1);
      const s = asString(args[0], 'TO_UPPER');
      if (args[0].kind === 'char') return { kind: 'char', value: s.toUpperCase() };
      return { kind: 'string', value: s.toUpperCase() };
    }
    case 'TO_LOWER': {
      expectCount(1);
      const s = asString(args[0], 'TO_LOWER');
      if (args[0].kind === 'char') return { kind: 'char', value: s.toLowerCase() };
      return { kind: 'string', value: s.toLowerCase() };
    }
    case 'NUM_TO_STR': {
      expectCount(1);
      const v = args[0];
      if (v.kind === 'integer') return { kind: 'string', value: String(Math.trunc(v.value)) };
      if (v.kind === 'real') return { kind: 'string', value: formatValue(v) };
      throw new Error(`NUM_TO_STR expects INTEGER or REAL, got ${v.kind.toUpperCase()}.`);
    }
    case 'STR_TO_NUM': {
      expectCount(1);
      const s = asString(args[0], 'STR_TO_NUM').trim();
      if (!STRICT_NUM_RE.test(s)) {
        throw new Error(`STR_TO_NUM cannot convert "${s}" to a number.`);
      }
      if (s.includes('.') || s.toLowerCase().includes('e')) {
        return { kind: 'real', value: Number(s) };
      }
      return { kind: 'integer', value: parseInt(s, 10) };
    }
    case 'IS_NUM': {
      expectCount(1);
      const s = asString(args[0], 'IS_NUM').trim();
      return { kind: 'boolean', value: STRICT_NUM_RE.test(s) };
    }
    case 'ASC': {
      expectCount(1);
      const ch = asString(args[0], 'ASC');
      if (ch.length !== 1) throw new Error('ASC expects a single CHAR.');
      return { kind: 'integer', value: ch.charCodeAt(0) };
    }
    case 'CHR': {
      expectCount(1);
      const code = asInteger(args[0], 'CHR');
      return { kind: 'char', value: String.fromCharCode(code) };
    }

    // --- Official Guide §5.6 Numeric Functions ---
    case 'INT': {
      expectCount(1);
      const n = asNumber(args[0], 'INT');
      return { kind: 'integer', value: Math.trunc(n) };
    }
    case 'RAND': {
      expectCount(1);
      const x = asInteger(args[0], 'RAND');
      if (x <= 0) throw new Error('RAND expects a positive integer upper bound.');
      return { kind: 'real', value: ctx.random() * x };
    }
    case 'DIV': {
      expectCount(2);
      const a = asInteger(args[0], 'DIV');
      const b = asInteger(args[1], 'DIV');
      if (b === 0) throw new Error('Division by zero in DIV.');
      const r = ((a % b) + Math.abs(b)) % Math.abs(b);
      const q = Math.trunc((a - r) / b);
      return { kind: 'integer', value: q === 0 ? 0 : q };
    }
    case 'MOD': {
      expectCount(2);
      const a = asInteger(args[0], 'MOD');
      const b = asInteger(args[1], 'MOD');
      if (b === 0) throw new Error('Division by zero in MOD.');
      const r = ((a % b) + Math.abs(b)) % Math.abs(b);
      return { kind: 'integer', value: r === 0 ? 0 : r };
    }

    // --- Official Paper 2 Insert Date Functions ---
    case 'DAY': {
      expectCount(1);
      if (args[0].kind !== 'date') throw new Error('DAY expects a DATE argument.');
      return { kind: 'integer', value: args[0].value.day };
    }
    case 'MONTH': {
      expectCount(1);
      if (args[0].kind !== 'date') throw new Error('MONTH expects a DATE argument.');
      return { kind: 'integer', value: args[0].value.month };
    }
    case 'YEAR': {
      expectCount(1);
      if (args[0].kind !== 'date') throw new Error('YEAR expects a DATE argument.');
      return { kind: 'integer', value: args[0].value.year };
    }
    case 'DAYINDEX': {
      expectCount(1);
      if (args[0].kind !== 'date') throw new Error('DAYINDEX expects a DATE argument.');
      const d = new Date(0);
      d.setFullYear(args[0].value.year, args[0].value.month - 1, args[0].value.day);
      // Cambridge convention: Sunday = 1 .. Saturday = 7
      return { kind: 'integer', value: d.getDay() + 1 };
    }
    case 'SETDATE': {
      expectCount(3);
      const day = asInteger(args[0], 'SETDATE');
      const month = asInteger(args[1], 'SETDATE');
      const year = asInteger(args[2], 'SETDATE');
      if (month < 1 || month > 12 || day < 1 || day > 31) {
        throw new Error(`Invalid date: ${day}/${month}/${year}.`);
      }
      const d = new Date(0);
      d.setFullYear(year, month - 1, day);
      if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
        throw new Error(`Invalid calendar date: ${day}/${month}/${year}.`);
      }
      return { kind: 'date', value: { day, month, year } };
    }
    case 'TODAY': {
      expectCount(0);
      const now = new Date();
      return {
        kind: 'date',
        value: { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() },
      };
    }

    // --- Official Guide §9.1 File Function ---
    case 'EOF': {
      expectCount(1);
      const fileName = asString(args[0], 'EOF');
      return { kind: 'boolean', value: ctx.eof(fileName) };
    }

    default:
      return null;
  }
}

// Seeded deterministic PRNG (Mulberry32) for tests & reproducible replays
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
