import type { Token } from './types';

// Official Cambridge International AS & A Level 9618 Keywords (Guide p. 30 + Paper 2/3/4)
export const KEYWORDS = new Set<string>([
  'AND',
  'APPEND',
  'ARRAY',
  'BOOLEAN',
  'BYREF',
  'BYVAL',
  'CALL',
  'CASE',
  'CHAR',
  'CLASS',
  'CLOSEFILE',
  'CONSTANT',
  'DATE',
  'DECLARE',
  'DEFINE',
  'DIV',
  'DO', // tolerated in parser with §7.3 warning
  'ELSE',
  'ENDCASE',
  'ENDCLASS',
  'ENDFOR', // tolerated in parser with §7.1 error
  'ENDFUNCTION',
  'ENDIF',
  'ENDPROCEDURE',
  'ENDTYPE',
  'ENDWHILE',
  'EOF',
  'FALSE',
  'FOR',
  'FUNCTION',
  'GETRECORD',
  'IF',
  'IN',
  'INHERITS',
  'INPUT',
  'INTEGER',
  'MOD',
  'NEW',
  'NEXT',
  'NOT',
  'OF',
  'OPENFILE',
  'OR',
  'OTHERWISE',
  'OUTPUT',
  'PRIVATE',
  'PROCEDURE',
  'PUBLIC',
  'PUTRECORD',
  'RANDOM',
  'READ',
  'READFILE',
  'REAL',
  'REPEAT',
  'RETURN',
  'RETURNS',
  'SEEK',
  'SET',
  'STEP',
  'STRING',
  'SUPER',
  'THEN',
  'TO',
  'TRUE',
  'TYPE',
  'UNTIL',
  'WHILE',
  'WRITE',
  'WRITEFILE',
]);

// Built-in functions (not reserved keywords in declaration, highlighted distinctly)
export const BUILTIN_FUNCTIONS = new Set<string>([
  // Official Guide §5.5, §5.6, §9.1
  'RIGHT',
  'LENGTH',
  'MID',
  'LCASE',
  'UCASE',
  'INT',
  'RAND',
  'EOF',
  // Official Paper 2 Insert
  'LEFT',
  'TO_UPPER',
  'TO_LOWER',
  'NUM_TO_STR',
  'STR_TO_NUM',
  'ASC',
  'CHR',
  'IS_NUM',
  'DAY',
  'MONTH',
  'YEAR',
  'DAYINDEX',
  'SETDATE',
  'TODAY',
  // Function-form DIV/MOD allowed in guide notes
  'DIV',
  'MOD',
]);

export const DATA_TYPE_KEYWORDS = new Set<string>([
  'INTEGER',
  'REAL',
  'CHAR',
  'STRING',
  'BOOLEAN',
  'DATE',
  'ARRAY',
]);

export interface LexResult {
  tokens: Token[];
  errors: { line: number; col: number; message: string }[];
  lineComments: Map<number, string>;
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isAlpha(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
}

function isIdentStart(ch: string): boolean {
  return isAlpha(ch) || ch === '_';
}

function isIdentPart(ch: string): boolean {
  return isAlpha(ch) || isDigit(ch) || ch === '_';
}

export function tokenize(source: string): LexResult {
  const tokens: Token[] = [];
  const errors: { line: number; col: number; message: string }[] = [];
  const lineComments = new Map<number, string>();

  // Normalize CRLF -> LF, replace curly quotes / en-dash / em-dash from PDF pastes
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineNum = lineIdx + 1;
    const text = lines[lineIdx];
    let i = 0;

    while (i < text.length) {
      const ch = text[i];

      // Whitespace
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }

      // Comment //
      if (ch === '/' && text[i + 1] === '/') {
        lineComments.set(lineNum, text.slice(i + 2).trim());
        break;
      }

      // Unicode left arrow ←
      if (ch === '←') {
        tokens.push({ type: 'ASSIGN', value: '←', raw: '←', line: lineNum, col: i + 1 });
        i++;
        continue;
      }

      // En-dash / minus normalization (Guide PDF sometimes uses – or −)
      if (ch === '–' || ch === '−') {
        tokens.push({ type: 'OP', value: '-', raw: ch, line: lineNum, col: i + 1 });
        i++;
        continue;
      }

      // Two-char operators
      const two = text.slice(i, i + 2);
      if (two === '<-') {
        tokens.push({ type: 'ASSIGN', value: '←', raw: '<-', line: lineNum, col: i + 1 });
        i += 2;
        continue;
      }
      if (two === '<=' || two === '>=' || two === '<>' || two === '==' || two === '!=') {
        const normalized = two === '==' ? '=' : two === '!=' ? '<>' : two;
        tokens.push({ type: 'OP', value: normalized, raw: two, line: lineNum, col: i + 1 });
        i += 2;
        continue;
      }

      // Single-char operators & punctuation
      if ('+-*/=<>&^'.includes(ch)) {
        tokens.push({ type: 'OP', value: ch, raw: ch, line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === ':') {
        tokens.push({ type: 'COLON', value: ':', raw: ':', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: 'COMMA', value: ',', raw: ',', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === '.') {
        if (isDigit(text[i + 1] ?? '')) {
          const startCol = i + 1;
          let num = '.';
          i++;
          while (i < text.length && isDigit(text[i])) {
            num += text[i];
            i++;
          }
          tokens.push({ type: 'REAL', value: num, raw: num, line: lineNum, col: startCol });
          continue;
        }
        tokens.push({ type: 'DOT', value: '.', raw: '.', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === '(') {
        tokens.push({ type: 'LPAREN', value: '(', raw: '(', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: 'RPAREN', value: ')', raw: ')', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === '[') {
        tokens.push({ type: 'LBRACKET', value: '[', raw: '[', line: lineNum, col: i + 1 });
        i++;
        continue;
      }
      if (ch === ']') {
        tokens.push({ type: 'RBRACKET', value: ']', raw: ']', line: lineNum, col: i + 1 });
        i++;
        continue;
      }

      // String literal "..." (or smart quotes “...”)
      if (ch === '"' || ch === '“') {
        const startCol = i + 1;
        const closeQuote = ch === '“' ? '”' : '"';
        i++;
        let str = '';
        let closed = false;
        while (i < text.length) {
          const c = text[i];
          if (c === closeQuote || c === '"') {
            closed = true;
            i++;
            break;
          }
          str += c;
          i++;
        }
        if (!closed) {
          errors.push({ line: lineNum, col: startCol, message: 'Unterminated string literal.' });
        }
        tokens.push({ type: 'STRING', value: str, raw: `"${str}"`, line: lineNum, col: startCol });
        continue;
      }

      // Char literal 'x' (or single smart quotes ‘x’ / ꞌxꞌ)
      if (ch === "'" || ch === '‘' || ch === 'ꞌ') {
        const startCol = i + 1;
        i++;
        let content = '';
        let closed = false;
        while (i < text.length) {
          const c = text[i];
          if (c === "'" || c === '’' || c === 'ꞌ') {
            closed = true;
            i++;
            break;
          }
          content += c;
          i++;
        }
        if (!closed) {
          errors.push({ line: lineNum, col: startCol, message: 'Unterminated character literal.' });
        }
        if (content.length === 1) {
          tokens.push({ type: 'CHAR', value: content, raw: `'${content}'`, line: lineNum, col: startCol });
        } else {
          // Allow single-quoted multi-char gracefully as string while linter warns
          tokens.push({ type: 'STRING', value: content, raw: `'${content}'`, line: lineNum, col: startCol });
        }
        continue;
      }

      // Date literal dd/mm/yyyy or number literal (INT / REAL)
      if (isDigit(ch)) {
        const startCol = i + 1;
        // Lookahead for dd/mm/yyyy date literal (only valid calendar day/month ranges)
        const dateMatch = text.slice(i).match(/^(\d{2})\/(\d{2})\/(\d{4})(?![\w])/);
        if (dateMatch) {
          const dd = parseInt(dateMatch[1], 10);
          const mm = parseInt(dateMatch[2], 10);
          if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
            const rawDate = dateMatch[0];
            tokens.push({ type: 'DATE', value: rawDate, raw: rawDate, line: lineNum, col: startCol });
            i += rawDate.length;
            continue;
          }
        }

        let num = '';
        while (i < text.length && isDigit(text[i])) {
          num += text[i];
          i++;
        }
        if (text[i] === '.' && isDigit(text[i + 1] ?? '')) {
          num += '.';
          i++;
          while (i < text.length && isDigit(text[i])) {
            num += text[i];
            i++;
          }
          tokens.push({ type: 'REAL', value: num, raw: num, line: lineNum, col: startCol });
        } else if (text[i] === '.' && text[i + 1] !== '.') {
          // Trailing decimal like 5. — malformed real literal
          num += '.';
          i++;
          tokens.push({ type: 'REAL', value: num, raw: num, line: lineNum, col: startCol });
        } else {
          tokens.push({ type: 'INT', value: num, raw: num, line: lineNum, col: startCol });
        }
        continue;
      }

      // Identifiers & Keywords
      if (isIdentStart(ch)) {
        const startCol = i + 1;
        let word = '';
        while (i < text.length && isIdentPart(text[i])) {
          word += text[i];
          i++;
        }
        const upper = word.toUpperCase();
        if (KEYWORDS.has(upper)) {
          tokens.push({
            type: 'KEYWORD',
            value: upper,
            raw: word,
            line: lineNum,
            col: startCol,
            isUpper: word === upper,
          });
        } else {
          tokens.push({
            type: 'IDENT',
            value: word,
            raw: word,
            line: lineNum,
            col: startCol,
          });
        }
        continue;
      }

      // Unexpected character
      errors.push({
        line: lineNum,
        col: i + 1,
        message: `Unexpected character '${ch}'.`,
      });
      i++;
    }

    // Add NEWLINE token if line produced any tokens
    if (tokens.length > 0 && tokens[tokens.length - 1].type !== 'NEWLINE') {
      tokens.push({ type: 'NEWLINE', value: '\n', raw: '\n', line: lineNum, col: text.length + 1 });
    }
  }

  tokens.push({ type: 'EOF', value: '', raw: '', line: lines.length + 1, col: 1 });
  return { tokens, errors, lineComments };
}
