import { BUILTIN_FUNCTIONS } from './lexer';
import { parsePseudocode } from './parser';
import type { Expr, LintIssue, LintReport, Stmt, TypeSpec } from './types';

function makeIssue(
  rule: string,
  severity: LintIssue['severity'],
  line: number,
  message: string,
  guideRef: string,
  fixSuggestion?: string
): LintIssue {
  return {
    id: `${rule}:${line}:${message.slice(0, 16)}`,
    rule,
    severity,
    line,
    message,
    guideRef,
    fixSuggestion,
  };
}

function isLiteralExpr(expr: Expr): boolean {
  if (expr.kind === 'literal') return true;
  if (expr.kind === 'unary' && (expr.op === '-' || expr.op === '+') && expr.operand.kind === 'literal') {
    return true;
  }
  return false;
}

const BUILTIN_ARITY: Record<string, number> = {
  LENGTH: 1,
  RIGHT: 2,
  LEFT: 2,
  MID: 3,
  LCASE: 1,
  UCASE: 1,
  TO_UPPER: 1,
  TO_LOWER: 1,
  NUM_TO_STR: 1,
  STR_TO_NUM: 1,
  IS_NUM: 1,
  ASC: 1,
  CHR: 1,
  INT: 1,
  RAND: 1,
  DIV: 2,
  MOD: 2,
  DAY: 1,
  MONTH: 1,
  YEAR: 1,
  DAYINDEX: 1,
  SETDATE: 3,
  TODAY: 0,
  EOF: 1,
};

const CALL_TYPO_HINTS: Record<string, { message: string; guideRef: string; fix: string }> = {
  OUT: {
    message: "Unknown statement/function 'OUT(...)'. Cambridge 9618 uses OUTPUT without parentheses.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace OUT(a, b) with OUTPUT a, b',
  },
  PRINT: {
    message: "Unknown function 'PRINT(...)'. Use OUTPUT without parentheses in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace PRINT(a, b) with OUTPUT a, b',
  },
  DISPLAY: {
    message: "Unknown function 'DISPLAY(...)'. Use OUTPUT without parentheses in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace DISPLAY(a, b) with OUTPUT a, b',
  },
  ECHO: {
    message: "Unknown function 'ECHO(...)'. Use OUTPUT without parentheses in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace ECHO(x) with OUTPUT x',
  },
  SHOW: {
    message: "Unknown function 'SHOW(...)'. Use OUTPUT without parentheses in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace SHOW(x) with OUTPUT x',
  },
  WRITE: {
    message: "Unknown call 'WRITE(...)'. Use OUTPUT for console output or WRITEFILE for files.",
    guideRef: 'Guide §5.1, §9.1',
    fix: 'Use OUTPUT x (or WRITEFILE "file.txt", x)',
  },
  WRITELN: {
    message: "Unknown call 'WRITELN(...)'. Use OUTPUT in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace WRITELN(x) with OUTPUT x',
  },
  IN: {
    message: "Unknown call 'IN(...)'. Use INPUT <variable> in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace IN(x) with INPUT x',
  },
  GET: {
    message: "Unknown call 'GET(...)'. Use INPUT <variable> in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace GET(x) with INPUT x',
  },
  SCAN: {
    message: "Unknown call 'SCAN(...)'. Use INPUT <variable> in Cambridge 9618.",
    guideRef: 'Guide §5.1, p. 15',
    fix: 'Replace SCAN(x) with INPUT x',
  },
  READ: {
    message: "Unknown call 'READ(...)'. Use INPUT <variable> or READFILE for text files.",
    guideRef: 'Guide §5.1, §9.1',
    fix: 'Use INPUT x (or READFILE "file.txt", x)',
  },
  LEN: {
    message: "Unknown function 'LEN(...)'. Use LENGTH(...) in Cambridge 9618.",
    guideRef: 'Guide §5.5, p. 16',
    fix: 'Replace LEN(s) with LENGTH(s)',
  },
  SUBSTR: {
    message: "Unknown function 'SUBSTR(...)'. Use MID(str, start, length) in Cambridge 9618.",
    guideRef: 'Guide §5.5, p. 17',
    fix: 'Replace SUBSTR(...) with MID(str, start, length)',
  },
  SUBSTRING: {
    message: "Unknown function 'SUBSTRING(...)'. Use MID(str, start, length) in Cambridge 9618.",
    guideRef: 'Guide §5.5, p. 17',
    fix: 'Replace SUBSTRING(...) with MID(str, start, length)',
  },
  UPPER: {
    message: "Unknown function 'UPPER(...)'. Use TO_UPPER(...) or UCASE(char).",
    guideRef: 'Guide §5.5 & Insert',
    fix: 'Replace UPPER(x) with TO_UPPER(x)',
  },
  TOUPPER: {
    message: "Unknown function 'TOUPPER(...)'. Use TO_UPPER(...) or UCASE(char).",
    guideRef: 'Guide §5.5 & Insert',
    fix: 'Replace TOUPPER(x) with TO_UPPER(x)',
  },
  LOWER: {
    message: "Unknown function 'LOWER(...)'. Use TO_LOWER(...) or LCASE(char).",
    guideRef: 'Guide §5.5 & Insert',
    fix: 'Replace LOWER(x) with TO_LOWER(x)',
  },
  TOLOWER: {
    message: "Unknown function 'TOLOWER(...)'. Use TO_LOWER(...) or LCASE(char).",
    guideRef: 'Guide §5.5 & Insert',
    fix: 'Replace TOLOWER(x) with TO_LOWER(x)',
  },
  STR: {
    message: "Unknown function 'STR(...)'. Use NUM_TO_STR(...) in Cambridge 9618.",
    guideRef: 'Paper 2 Insert',
    fix: 'Replace STR(n) with NUM_TO_STR(n)',
  },
};

const TYPE_TYPO_HINTS: Record<string, string> = {
  INT: 'INTEGER',
  STR: 'STRING',
  TEXT: 'STRING',
  FLOAT: 'REAL',
  DOUBLE: 'REAL',
  DECIMAL: 'REAL',
  BOOL: 'BOOLEAN',
  CHARACTER: 'CHAR',
  NUMBER: 'INTEGER or REAL',
  VAR: 'INTEGER / REAL / STRING / CHAR / BOOLEAN / DATE',
  ANY: 'INTEGER / REAL / STRING / CHAR / BOOLEAN / DATE',
};

const PRIMITIVE_TYPES = new Set(['INTEGER', 'REAL', 'CHAR', 'STRING', 'BOOLEAN', 'DATE']);

function normalizeTypeName(t: TypeSpec): string {
  if (t.kind === 'primitive') return t.name;
  if (t.kind === 'array') return 'ARRAY';
  return t.name;
}

function isNumericType(t: string | null): boolean {
  return t === 'INTEGER' || t === 'REAL' || t === 'NUMBER';
}

function isStringLikeType(t: string | null): boolean {
  return t === 'STRING' || t === 'CHAR';
}

function isPrimitiveType(t: string | null): boolean {
  return t !== null && PRIMITIVE_TYPES.has(t);
}

function countLeadingSpaces(line: string): number {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === ' ') count++;
    else if (line[i] === '\t') count += 3;
    else break;
  }
  return count;
}

function countStatements(stmts: Stmt[]): number {
  let total = 0;
  for (const s of stmts) {
    total++;
    if (s.kind === 'if') {
      total += countStatements(s.thenBranch) + countStatements(s.elseBranch);
    } else if (s.kind === 'case') {
      for (const b of s.branches) total += countStatements(b.body);
    } else if (s.kind === 'for' || s.kind === 'while' || s.kind === 'repeat' || s.kind === 'procedure' || s.kind === 'function') {
      total += countStatements(s.body);
    } else if (s.kind === 'class') {
      for (const m of s.methods) total += countStatements(m.body);
    }
  }
  return total;
}

function stripStringsAndComment(raw: string): string {
  let out = '';
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '/' && raw[i + 1] === '/') {
      break;
    }
    if (ch === '"' || ch === '“') {
      const close = ch === '“' ? '”' : '"';
      out += '""';
      i++;
      while (i < raw.length && raw[i] !== close && raw[i] !== '"') {
        i++;
      }
      if (i < raw.length) i++;
      continue;
    }
    if (ch === "'" || ch === '‘' || ch === 'ꞌ') {
      out += "''";
      i++;
      while (i < raw.length && raw[i] !== "'" && raw[i] !== '’' && raw[i] !== 'ꞌ') {
        i++;
      }
      if (i < raw.length) i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function lintPseudocode(source: string): LintReport {
  const issues: LintIssue[] = [];
  const seen = new Set<string>();
  const add = (issue: LintIssue) => {
    const key = `${issue.rule}:${issue.line}`;
    if (!seen.has(key)) {
      seen.add(key);
      issues.push(issue);
    }
  };

  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const { program, errors: parseErrors, tokens } = parsePseudocode(source);

  const lineIndent = (lineNum: number): number => {
    const raw = lines[lineNum - 1] ?? '';
    return countLeadingSpaces(raw);
  };

  // Raw line-level checks: Python/JS leaks, ASCII arrow, ELSE IF style
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i];
    // Strip strings and trailing // comments without truncating at // inside quotes
    const codeOnly = stripStringsAndComment(raw);

    if (/\bprint\s*\(/i.test(codeOnly)) {
      add(
        makeIssue(
          'python-leak',
          'error',
          lineNum,
          "Found Python 'print(...)'. Use OUTPUT in Cambridge 9618 pseudocode.",
          'Guide §5.1, p. 15',
          'Replace print(x) with OUTPUT x'
        )
      );
    }
    if (/\blen\s*\(/i.test(codeOnly)) {
      add(
        makeIssue(
          'python-leak',
          'error',
          lineNum,
          "Found Python 'len(...)'. Use LENGTH(...) in Cambridge 9618 pseudocode.",
          'Guide §5.5, p. 16',
          'Replace len(s) with LENGTH(s)'
        )
      );
    }
    if (/\bdef\s+\w+\s*\(/i.test(codeOnly)) {
      add(
        makeIssue(
          'python-leak',
          'error',
          lineNum,
          "Found Python 'def'. Use PROCEDURE or FUNCTION ... RETURNS <type>.",
          'Guide §8, pp. 22–23'
        )
      );
    }
    if (/\belif\b/i.test(codeOnly)) {
      add(
        makeIssue(
          'python-leak',
          'error',
          lineNum,
          "Found Python 'elif'. Use ELSE followed by nested IF ... ENDIF or CASE OF.",
          'Guide §6, pp. 18–19'
        )
      );
    }
    if (/\bELSE\s+IF\b/i.test(codeOnly)) {
      add(
        makeIssue(
          'else-if-style',
          'warning',
          lineNum,
          "Cambridge 9618 does not have a combined 'ELSE IF' clause. Write ELSE on one line and a nested IF ... ENDIF inside it (or use CASE OF).",
          'Guide §6.1, p. 18'
        )
      );
    }
    if (/\.append\s*\(/i.test(codeOnly)) {
      add(
        makeIssue(
          'python-leak',
          'error',
          lineNum,
          "Found Python '.append()'. Cambridge 9618 arrays are fixed-length; use an index pointer.",
          'Guide §3.1, p. 10'
        )
      );
    }
    if (/==/.test(codeOnly)) {
      add(
        makeIssue(
          'equality-operator',
          'error',
          lineNum,
          "Use '=' for equality comparison, not '=='.",
          'Guide §5.3, p. 16',
          "Replace '==' with '='"
        )
      );
    }
    if (/!=/.test(codeOnly)) {
      add(
        makeIssue(
          'equality-operator',
          'error',
          lineNum,
          "Use '<>' for 'not equal to', not '!='.",
          'Guide §5.3, p. 16',
          "Replace '!=' with '<>'"
        )
      );
    }
    if (codeOnly.includes('<-')) {
      add(
        makeIssue(
          'assignment-arrow',
          'warning',
          lineNum,
          "Use the official left arrow '←' instead of ASCII '<-'.",
          'Guide §2.6, p. 9',
          "Replace '<-' with '←' (or click the ← quick-insert button)."
        )
      );
    }
  }

  // Token-level rules: uppercase keywords, REAL literal format, string quotes
  for (const tok of tokens) {
    if (tok.type === 'KEYWORD' && tok.isUpper === false) {
      add(
        makeIssue(
          'keyword-case',
          'warning',
          tok.line,
          `Keyword '${tok.raw}' should be in UPPERCASE ('${tok.value}').`,
          'Guide §1.3, p. 5',
          `Change '${tok.raw}' to '${tok.value}'`
        )
      );
    }
    if (tok.type === 'REAL') {
      if (tok.raw.startsWith('.') || tok.raw.endsWith('.')) {
        add(
          makeIssue(
            'real-literal-format',
            'warning',
            tok.line,
            `REAL literal '${tok.raw}' must have at least one digit on both sides of the decimal point (e.g. 0.5 or 5.0).`,
            'Guide §2.2, p. 7'
          )
        );
      }
    }
    if (tok.type === 'STRING' && tok.raw.startsWith("'")) {
      add(
        makeIssue(
          'string-quotes',
          'warning',
          tok.line,
          `Strings must use double quotes ("..."), not single quotes ('...'). Single quotes are for single CHAR literals.`,
          'Guide §2.2, p. 7'
        )
      );
    }
  }

  // AST-level Examiner Rules (reuse parsePseudocode result from above)
  for (const pe of parseErrors) {
    add(makeIssue('syntax-error', 'error', pe.line, pe.message, 'Guide §1–§10'));
  }

  const statementCount = countStatements(program.statements);

  const globalDeclared = new Set<string>();
  const globalConstants = new Set<string>();
  const globalTypes = new Map<string, string>(); // lowercase var/const name -> type name
  const globalArrayElemTypes = new Map<string, string>(); // lowercase array name -> element type name
  const enumValues = new Set<string>();
  const enumTypeNames = new Set<string>();
  const pointerTargets = new Map<string, string>(); // lowercase pointer TYPE name -> target type name
  const userTypeNames = new Set<string>();
  const recordFieldTypes = new Map<string, Map<string, string>>(); // lowercase type/class name -> (lowercase field -> type name)
  const classParents = new Map<string, string>(); // lowercase class -> lowercase parent
  const classPropertiesMap = new Map<string, { name: string; type: TypeSpec }[]>(); // lowercase class -> own properties
  const classMethodNames = new Map<string, Set<string>>(); // lowercase class -> lowercase method names
  const classMethodMeta = new Map<string, Map<string, { kind: 'procedure' | 'function'; arity: number; returnType?: string }>>();
  const routineKinds = new Map<string, 'procedure' | 'function'>();
  const routineArity = new Map<string, number>();
  const routineReturnTypes = new Map<string, string>(); // lowercase function -> return type name
  const classMethodReturnTypes = new Map<string, Map<string, string>>(); // lowercase class -> (lowercase method -> return type)
  const classNames = new Set<string>();
  const openedFiles = new Map<string, { line: number; display: string }>();
  const closedFiles = new Set<string>();

  // Pre-collect hoisted names and type metadata
  for (const stmt of program.statements) {
    if (stmt.kind === 'procedure') {
      routineKinds.set(stmt.name.toLowerCase(), 'procedure');
      routineArity.set(stmt.name.toLowerCase(), stmt.params.length);
    }
    if (stmt.kind === 'function') {
      routineKinds.set(stmt.name.toLowerCase(), 'function');
      routineArity.set(stmt.name.toLowerCase(), stmt.params.length);
      routineReturnTypes.set(stmt.name.toLowerCase(), normalizeTypeName(stmt.returnType));
    }
    if (stmt.kind === 'class') {
      const cKey = stmt.name.toLowerCase();
      classNames.add(cKey);
      if (stmt.parentName) classParents.set(cKey, stmt.parentName.toLowerCase());
      const fMap = new Map<string, string>();
      const ownProps: { name: string; type: TypeSpec }[] = [];
      for (const p of stmt.properties) {
        fMap.set(p.name.toLowerCase(), normalizeTypeName(p.type));
        ownProps.push({ name: p.name, type: p.type });
      }
      recordFieldTypes.set(cKey, fMap);
      classPropertiesMap.set(cKey, ownProps);
      const mMap = new Map<string, string>();
      const mNames = new Set<string>();
      const mMeta = new Map<string, { kind: 'procedure' | 'function'; arity: number; returnType?: string }>();
      for (const m of stmt.methods) {
        const mk = m.name.toLowerCase();
        mNames.add(mk);
        mMeta.set(mk, {
          kind: m.kind,
          arity: m.params.length,
          returnType: m.returnType ? normalizeTypeName(m.returnType) : undefined,
        });
        if (m.kind === 'function' && m.returnType) {
          mMap.set(mk, normalizeTypeName(m.returnType));
        }
      }
      classMethodReturnTypes.set(cKey, mMap);
      classMethodNames.set(cKey, mNames);
      classMethodMeta.set(cKey, mMeta);
    }
    if (stmt.kind === 'type') {
      const tKey = stmt.def.name.toLowerCase();
      userTypeNames.add(tKey);
      if (stmt.def.kind === 'enum') {
        enumTypeNames.add(tKey);
        stmt.def.values.forEach((v) => enumValues.add(v.toLowerCase()));
      } else if (stmt.def.kind === 'pointer') {
        pointerTargets.set(tKey, normalizeTypeName(stmt.def.targetType));
      } else if (stmt.def.kind === 'record') {
        const fMap = new Map<string, string>();
        for (const f of stmt.def.fields) {
          fMap.set(f.name.toLowerCase(), normalizeTypeName(f.type));
        }
        recordFieldTypes.set(tKey, fMap);
      }
    }
  }

  const lookupMethodReturn = (classKey: string, methodKey: string): string | null => {
    let cur: string | undefined = classKey;
    const guard = new Set<string>();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      const found = classMethodReturnTypes.get(cur)?.get(methodKey);
      if (found) return found;
      cur = classParents.get(cur);
    }
    return null;
  };

  const lookupFieldType = (ownerKey: string, fieldKey: string): string | null => {
    let cur: string | undefined = ownerKey;
    const guard = new Set<string>();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      const found = recordFieldTypes.get(cur)?.get(fieldKey);
      if (found) return found;
      cur = classParents.get(cur);
    }
    return null;
  };

  const inferExprType = (
    e: Expr,
    scopeTypes: Map<string, string>,
    scopeArrayElems: Map<string, string>
  ): string | null => {
    switch (e.kind) {
      case 'literal':
        switch (e.value.kind) {
          case 'integer':
            return 'INTEGER';
          case 'real':
            return 'REAL';
          case 'char':
            return 'CHAR';
          case 'string':
            return 'STRING';
          case 'boolean':
            return 'BOOLEAN';
          case 'date':
            return 'DATE';
          default:
            return null;
        }
      case 'ident': {
        const lower = e.name.toLowerCase();
        if (scopeTypes.has(lower)) return scopeTypes.get(lower)!;
        if (globalTypes.has(lower)) return globalTypes.get(lower)!;
        if (enumValues.has(lower)) return 'ENUM';
        return null;
      }
      case 'index': {
        if (e.target.kind === 'ident') {
          const lower = e.target.name.toLowerCase();
          return scopeArrayElems.get(lower) ?? globalArrayElemTypes.get(lower) ?? null;
        }
        return null;
      }
      case 'deref': {
        const ptrType = inferExprType(e.operand, scopeTypes, scopeArrayElems);
        if (ptrType) {
          return pointerTargets.get(ptrType.toLowerCase()) ?? null;
        }
        return null;
      }
      case 'member': {
        const ownerType = inferExprType(e.target, scopeTypes, scopeArrayElems);
        if (ownerType) {
          return lookupFieldType(ownerType.toLowerCase(), e.member.toLowerCase());
        }
        return null;
      }
      case 'new':
        return e.className;
      case 'unary': {
        if (e.op === 'NOT') return 'BOOLEAN';
        if (e.op === '-' || e.op === '+') return inferExprType(e.operand, scopeTypes, scopeArrayElems);
        return null;
      }
      case 'binary': {
        if (e.op === '&') return 'STRING';
        if (e.op === '/') return 'REAL';
        if (e.op === 'DIV' || e.op === 'MOD') return 'INTEGER';
        if (['=', '<>', '<', '<=', '>', '>=', 'AND', 'OR', 'IN'].includes(e.op)) return 'BOOLEAN';
        const l = inferExprType(e.left, scopeTypes, scopeArrayElems);
        const r = inferExprType(e.right, scopeTypes, scopeArrayElems);
        if (e.op === '+' || e.op === '-' || e.op === '*') {
          if (e.op === '+' && l && enumTypeNames.has(l.toLowerCase()) && r === 'INTEGER') return l;
          if (l === 'REAL' || r === 'REAL') return 'REAL';
          if (l === 'INTEGER' && r === 'INTEGER') return 'INTEGER';
          if (isNumericType(l) && isNumericType(r)) return 'NUMBER';
        }
        return null;
      }
      case 'call': {
        if (e.callee.kind === 'ident') {
          const u = e.callee.name.toUpperCase();
          const lower = e.callee.name.toLowerCase();
          if (routineReturnTypes.has(lower)) return routineReturnTypes.get(lower)!;
          switch (u) {
            case 'LENGTH':
            case 'ASC':
            case 'INT':
            case 'DIV':
            case 'MOD':
            case 'DAY':
            case 'MONTH':
            case 'YEAR':
            case 'DAYINDEX':
              return 'INTEGER';
            case 'RAND':
              return 'REAL';
            case 'RIGHT':
            case 'LEFT':
            case 'MID':
            case 'NUM_TO_STR':
              return 'STRING';
            case 'LCASE':
            case 'UCASE':
            case 'CHR':
              return 'CHAR';
            case 'TO_UPPER':
            case 'TO_LOWER':
              return e.args[0] ? inferExprType(e.args[0], scopeTypes, scopeArrayElems) ?? 'STRING' : 'STRING';
            case 'STR_TO_NUM':
              if (e.args[0]?.kind === 'literal' && e.args[0].value.kind === 'string') {
                return e.args[0].value.value.includes('.') ? 'REAL' : 'INTEGER';
              }
              return 'NUMBER';
            case 'IS_NUM':
            case 'EOF':
              return 'BOOLEAN';
            case 'SETDATE':
            case 'TODAY':
              return 'DATE';
          }
        } else if (e.callee.kind === 'member') {
          const ownerType = inferExprType(e.callee.target, scopeTypes, scopeArrayElems);
          if (ownerType) {
            return lookupMethodReturn(ownerType.toLowerCase(), e.callee.member.toLowerCase());
          }
        }
        return null;
      }
      default:
        return null;
    }
  };

  const isEnumType = (t: string | null): boolean =>
    t !== null && (t === 'ENUM' || enumTypeNames.has(t.toLowerCase()));

  const validateTypeSpec = (type: TypeSpec, line: number) => {
    if (type.kind === 'array') {
      validateTypeSpec(type.elementType, line);
      return;
    }
    if (type.kind === 'named') {
      const lower = type.name.toLowerCase();
      if (!userTypeNames.has(lower) && !classNames.has(lower)) {
        const hint = TYPE_TYPO_HINTS[type.name.toUpperCase()];
        add(
          makeIssue(
            'unknown-type',
            'error',
            line,
            hint
              ? `Unknown data type '${type.name}'. Did you mean ${hint}?`
              : `Unknown data type '${type.name}'. Define it with TYPE or CLASS first, or use a built-in type.`,
            'Guide §2.1, p. 7 & §4.1, p. 12',
            hint ? `Replace '${type.name}' with ${hint}` : undefined
          )
        );
      }
    }
  };

  const lookupClassMethodMeta = (
    classKey: string | null | undefined,
    methodKey: string
  ): { kind: 'procedure' | 'function'; arity: number; returnType?: string } | null => {
    let cur: string | undefined = classKey ?? undefined;
    const guard = new Set<string>();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      const found = classMethodMeta.get(cur)?.get(methodKey);
      if (found) return found;
      cur = classParents.get(cur);
    }
    return null;
  };

  const checkUnknownCall = (calleeName: string, line: number, argCount: number, activeClassKey?: string | null) => {
    const upper = calleeName.toUpperCase();
    const lower = calleeName.toLowerCase();
    const classMethod = lookupClassMethodMeta(activeClassKey, lower);
    if (classMethod) {
      if (argCount !== classMethod.arity) {
        add(
          makeIssue(
            'wrong-arg-count',
            'error',
            line,
            `'${calleeName}' expects ${classMethod.arity} argument(s), got ${argCount}.`,
            'Guide §8.1–§8.2, pp. 22–23'
          )
        );
      }
      return;
    }

    const userKind = routineKinds.get(lower);

    if (userKind) {
      const expected = routineArity.get(lower);
      if (expected !== undefined && argCount !== expected) {
        add(
          makeIssue(
            'wrong-arg-count',
            'error',
            line,
            `'${calleeName}' expects ${expected} argument(s), got ${argCount}.`,
            'Guide §8.1–§8.2, pp. 22–23'
          )
        );
      }
      return;
    }

    if (BUILTIN_FUNCTIONS.has(upper)) {
      const expected = BUILTIN_ARITY[upper];
      if (expected !== undefined && argCount !== expected) {
        add(
          makeIssue(
            'wrong-arg-count',
            'error',
            line,
            `Built-in function '${upper}' expects ${expected} argument(s), got ${argCount}.`,
            'Guide §5.5–§5.6 & Insert'
          )
        );
      }
      return;
    }

    const typo = CALL_TYPO_HINTS[upper];
    add(
      makeIssue(
        'undefined-subroutine',
        'error',
        line,
        typo ? typo.message : `Subroutine or function '${calleeName}(...)' is not defined in Cambridge 9618.`,
        typo ? typo.guideRef : 'Guide §8, pp. 22–24',
        typo ? typo.fix : `Check spelling or define PROCEDURE/FUNCTION '${calleeName}'.`
      )
    );
  };

  const checkBlockIndentation = (headerLine: number, body: Stmt[], blockLabel: string) => {
    const headerIndent = lineIndent(headerLine);
    for (const child of body) {
      const childLine = child.line;
      if (childLine > headerLine && lineIndent(childLine) <= headerIndent) {
        add(
          makeIssue(
            'indentation-style',
            'warning',
            childLine,
            `Statements inside ${blockLabel} should be indented (3 spaces recommended).`,
            'Guide §1.2, p. 5',
            `Indent line ${childLine} by 3 spaces inside ${blockLabel}.`
          )
        );
        break; // Report once per block to stay helpful, not noisy
      }
    }
  };

  // Helper to check if a block contains a RETURN statement
  const containsReturn = (stmts: Stmt[]): boolean => {
    for (const s of stmts) {
      if (s.kind === 'return') return true;
      if (s.kind === 'if' && (containsReturn(s.thenBranch) || containsReturn(s.elseBranch))) return true;
      if (s.kind === 'case' && s.branches.some((b) => containsReturn(b.body))) return true;
      if ((s.kind === 'for' || s.kind === 'while' || s.kind === 'repeat') && containsReturn(s.body)) return true;
    }
    return false;
  };

  const inspectExpr = (
    e: Expr,
    declaredScope: Set<string>,
    scopeTypes: Map<string, string>,
    scopeArrayElems: Map<string, string>,
    inClass = false,
    activeClassKey: string | null = null
  ) => {
    if (e.kind === 'binary') {
      const lt = inferExprType(e.left, scopeTypes, scopeArrayElems);
      const rt = inferExprType(e.right, scopeTypes, scopeArrayElems);

      if (e.op === '&') {
        const badLeft = lt !== null && !isStringLikeType(lt);
        const badRight = rt !== null && !isStringLikeType(rt);
        if (badLeft || badRight) {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Operator '&' requires STRING or CHAR operands (got ${lt ?? 'UNKNOWN'} & ${rt ?? 'UNKNOWN'}). Use NUM_TO_STR() to convert numbers, or comma-separate values in OUTPUT.`,
              'Guide §5.5, p. 17',
              'Use comma separation in OUTPUT (e.g. OUTPUT Name, " ", Amount) or wrap numbers in NUM_TO_STR(...).'
            )
          );
        }
      } else if (e.op === '+') {
        if (isStringLikeType(lt) || isStringLikeType(rt)) {
          add(
            makeIssue(
              'string-concat-operator',
              'error',
              e.line,
              "Use '&' to concatenate strings in Cambridge 9618 pseudocode, not '+'.",
              'Guide §5.5, p. 17',
              "Replace '+' with '&'"
            )
          );
        } else if (
          (lt !== null && !isNumericType(lt) && !isEnumType(lt)) ||
          (rt !== null && !isNumericType(rt) && !(isEnumType(lt) && rt === 'INTEGER'))
        ) {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Operator '+' is invalid for ${lt ?? 'UNKNOWN'} and ${rt ?? 'UNKNOWN'}.`,
              'Guide §5.2, p. 15'
            )
          );
        }
      } else if (e.op === '-' || e.op === '*' || e.op === '/') {
        if ((lt !== null && !isNumericType(lt)) || (rt !== null && !isNumericType(rt))) {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Operator '${e.op}' requires numeric operands (got ${lt ?? 'UNKNOWN'} and ${rt ?? 'UNKNOWN'}).`,
              'Guide §5.2, p. 15'
            )
          );
        }
      } else if (e.op === 'DIV' || e.op === 'MOD') {
        const badL = lt !== null && lt !== 'INTEGER' && lt !== 'NUMBER';
        const badR = rt !== null && rt !== 'INTEGER' && rt !== 'NUMBER';
        if (badL || badR) {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Operator '${e.op}' requires INTEGER operands (got ${lt ?? 'UNKNOWN'} and ${rt ?? 'UNKNOWN'}).`,
              'Guide §5.2, p. 15'
            )
          );
        }
      } else if (e.op === 'AND' || e.op === 'OR') {
        if ((lt !== null && lt !== 'BOOLEAN') || (rt !== null && rt !== 'BOOLEAN')) {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Logic operator '${e.op}' requires BOOLEAN operands (got ${lt ?? 'UNKNOWN'} and ${rt ?? 'UNKNOWN'}).`,
              'Guide §5.4, p. 16'
            )
          );
        }
      }

      inspectExpr(e.left, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
      inspectExpr(e.right, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
    } else if (e.kind === 'unary') {
      if (e.op === 'NOT') {
        const ot = inferExprType(e.operand, scopeTypes, scopeArrayElems);
        if (ot !== null && ot !== 'BOOLEAN') {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              e.line,
              `Logic operator 'NOT' requires a BOOLEAN operand (got ${ot}).`,
              'Guide §5.4, p. 16'
            )
          );
        }
      }
      inspectExpr(e.operand, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
    } else if (e.kind === 'deref') {
      inspectExpr(e.operand, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
    } else if (e.kind === 'index') {
      inspectExpr(e.target, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
      e.indices.forEach((idx) => inspectExpr(idx, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey));
    } else if (e.kind === 'member') {
      inspectExpr(e.target, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
    } else if (e.kind === 'call') {
      if (e.callee.kind === 'ident') {
        const lower = e.callee.name.toLowerCase();
        const upper = e.callee.name.toUpperCase();
        const classMethod = lookupClassMethodMeta(activeClassKey, lower);
        const rKind = classMethod?.kind ?? routineKinds.get(lower);

        if (rKind === 'procedure') {
          add(
            makeIssue(
              'procedure-in-expression',
              'error',
              e.line,
              `PROCEDURE '${e.callee.name}' does not return a value — invoke it with CALL ${e.callee.name}(...).`,
              'Guide §8.1, p. 22'
            )
          );
        }

        const alreadyPythonLeak =
          (upper === 'PRINT' || upper === 'LEN') &&
          seen.has(`python-leak:${e.line}`);
        if (!alreadyPythonLeak) {
          checkUnknownCall(e.callee.name, e.line, e.args.length, activeClassKey);
        }

        // Static type checks for official built-in functions
        if (BUILTIN_FUNCTIONS.has(upper) && !rKind) {
          const argTypes = e.args.map((a) => inferExprType(a, scopeTypes, scopeArrayElems));
          if (['LENGTH', 'LEFT', 'RIGHT', 'MID', 'TO_UPPER', 'TO_LOWER', 'STR_TO_NUM', 'IS_NUM'].includes(upper)) {
            if (argTypes[0] !== null && !isStringLikeType(argTypes[0])) {
              add(
                makeIssue(
                  'type-mismatch',
                  'error',
                  e.line,
                  `Function '${upper}' expects a STRING or CHAR argument, got ${argTypes[0]}.`,
                  'Guide §5.5 & Insert'
                )
              );
            }
            if ((upper === 'LEFT' || upper === 'RIGHT') && argTypes[1] !== null && argTypes[1] !== 'INTEGER' && argTypes[1] !== 'NUMBER') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects an INTEGER length, got ${argTypes[1]}.`, 'Guide §5.5 & Insert'));
            }
            if (upper === 'MID') {
              if (argTypes[1] !== null && argTypes[1] !== 'INTEGER' && argTypes[1] !== 'NUMBER') {
                add(makeIssue('type-mismatch', 'error', e.line, `MID start position must be INTEGER, got ${argTypes[1]}.`, 'Guide §5.5, p. 17'));
              }
              if (argTypes[2] !== null && argTypes[2] !== 'INTEGER' && argTypes[2] !== 'NUMBER') {
                add(makeIssue('type-mismatch', 'error', e.line, `MID length must be INTEGER, got ${argTypes[2]}.`, 'Guide §5.5, p. 17'));
              }
            }
          } else if (upper === 'LCASE' || upper === 'UCASE' || upper === 'ASC') {
            const isMultiCharLit = e.args[0]?.kind === 'literal' && e.args[0].value.kind === 'string' && e.args[0].value.value.length !== 1;
            if (argTypes[0] === 'STRING' && (isMultiCharLit || e.args[0]?.kind !== 'literal')) {
              const sug = upper === 'LCASE' ? 'TO_LOWER' : upper === 'UCASE' ? 'TO_UPPER' : 'single CHAR';
              add(
                makeIssue(
                  'type-mismatch',
                  'error',
                  e.line,
                  `Function '${upper}' expects a single CHAR, got STRING.${upper !== 'ASC' ? ` Use ${sug} for full strings.` : ''}`,
                  'Guide §5.5, p. 17'
                )
              );
            } else if (argTypes[0] !== null && argTypes[0] !== 'CHAR' && argTypes[0] !== 'STRING') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects a CHAR argument, got ${argTypes[0]}.`, 'Guide §5.5, p. 17'));
            }
          } else if (upper === 'NUM_TO_STR' || upper === 'INT') {
            if (argTypes[0] !== null && !isNumericType(argTypes[0])) {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects a numeric argument (INTEGER/REAL), got ${argTypes[0]}.`, 'Guide §5.6 & Insert'));
            }
          } else if (upper === 'RAND' || upper === 'CHR') {
            if (argTypes[0] !== null && argTypes[0] !== 'INTEGER' && argTypes[0] !== 'NUMBER') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects an INTEGER argument, got ${argTypes[0]}.`, 'Guide §5.6 & Insert'));
            }
          } else if (['DAY', 'MONTH', 'YEAR', 'DAYINDEX'].includes(upper)) {
            if (argTypes[0] !== null && argTypes[0] !== 'DATE') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects a DATE argument, got ${argTypes[0]}.`, 'Paper 2 Insert'));
            }
          } else if (upper === 'DIV' || upper === 'MOD') {
            if (argTypes[0] !== null && argTypes[0] !== 'INTEGER' && argTypes[0] !== 'NUMBER') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects INTEGER arguments, got ${argTypes[0]}.`, 'Guide §5.2, p. 15'));
            }
            if (argTypes[1] !== null && argTypes[1] !== 'INTEGER' && argTypes[1] !== 'NUMBER') {
              add(makeIssue('type-mismatch', 'error', e.line, `Function '${upper}' expects INTEGER arguments, got ${argTypes[1]}.`, 'Guide §5.2, p. 15'));
            }
          } else if (upper === 'SETDATE') {
            for (let ai = 0; ai < 3; ai++) {
              if (argTypes[ai] !== null && argTypes[ai] !== 'INTEGER' && argTypes[ai] !== 'NUMBER') {
                add(makeIssue('type-mismatch', 'error', e.line, `Function 'SETDATE' expects INTEGER arguments, got ${argTypes[ai]}.`, 'Paper 2 Insert'));
                break;
              }
            }
          } else if (upper === 'EOF') {
            if (argTypes[0] !== null && !isStringLikeType(argTypes[0])) {
              add(makeIssue('type-mismatch', 'error', e.line, `Function 'EOF' expects a STRING file identifier, got ${argTypes[0]}.`, 'Guide §9.1, p. 25'));
            }
          }
        }

        if (BUILTIN_FUNCTIONS.has(upper) && e.callee.name !== upper) {
          add(
            makeIssue(
              'builtin-case',
              'info',
              e.line,
              `Built-in function '${e.callee.name}' is written in UPPERCASE ('${upper}') in Cambridge papers.`,
              'Guide §5.5–5.6, pp. 16–17'
            )
          );
        }
      } else {
        inspectExpr(e.callee, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey);
      }
      e.args.forEach((a) => inspectExpr(a, declaredScope, scopeTypes, scopeArrayElems, inClass, activeClassKey));
    } else if (e.kind === 'new') {
      if (!classNames.has(e.className.toLowerCase())) {
        add(
          makeIssue(
            'unknown-type',
            'error',
            e.line,
            `Class '${e.className}' is not defined.`,
            'Guide §10.2, p. 29'
          )
        );
      }
      e.args.forEach((a) => inspectExpr(a, declaredScope, scopeTypes, scopeArrayElems, inClass));
    } else if (e.kind === 'ident') {
      const lower = e.name.toLowerCase();
      if (
        !inClass &&
        !declaredScope.has(lower) &&
        !globalDeclared.has(lower) &&
        !globalConstants.has(lower) &&
        !enumValues.has(lower) &&
        !routineKinds.has(lower) &&
        !classNames.has(lower) &&
        !userTypeNames.has(lower)
      ) {
        add(
          makeIssue(
            'undeclared-variable',
            'warning',
            e.line,
            `Identifier '${e.name}' is used before an explicit DECLARE statement.`,
            'Guide §2.4, p. 8',
            `Add DECLARE ${e.name} : <DATA TYPE> at the top.`
          )
        );
      }
    }
  };

  const isAssignable = (targetType: string, valueType: string, valueExpr: Expr): boolean => {
    if (targetType === valueType) return true;
    if (targetType === 'REAL' && (valueType === 'INTEGER' || valueType === 'NUMBER')) return true;
    if (targetType === 'INTEGER' && valueType === 'NUMBER') return true;
    if (targetType === 'STRING' && valueType === 'CHAR') return true;
    if (targetType === 'CHAR' && valueType === 'STRING') {
      if (valueExpr.kind === 'literal' && valueExpr.value.kind === 'string') {
        return valueExpr.value.value.length === 1;
      }
      return true;
    }
    if (isEnumType(targetType) && valueType === 'ENUM') return true;
    return false;
  };

  const fileKeyFromExpr = (expr: Expr): { key: string; display: string } | null => {
    if (expr.kind === 'literal' && (expr.value.kind === 'string' || expr.value.kind === 'char')) {
      return { key: `lit:${expr.value.value.toLowerCase()}`, display: `"${expr.value.value}"` };
    }
    if (expr.kind === 'ident') {
      return { key: `var:${expr.name.toLowerCase()}`, display: expr.name };
    }
    return null;
  };

  type RoutineCtx = {
    kind: 'procedure' | 'function';
    name: string;
    returnType?: string;
    classKey?: string | null;
  } | null;

  const inspectStmt = (
    stmt: Stmt,
    scope: Set<string>,
    constants: Set<string>,
    scopeTypes: Map<string, string>,
    scopeArrayElems: Map<string, string>,
    inClass = false,
    isTopLevel = false,
    currentRoutine: RoutineCtx = null
  ) => {
    switch (stmt.kind) {
      case 'declare': {
        validateTypeSpec(stmt.type, stmt.line);
        const tName = normalizeTypeName(stmt.type);
        const elemName = stmt.type.kind === 'array' ? normalizeTypeName(stmt.type.elementType) : null;
        for (const name of stmt.names) {
          const lower = name.toLowerCase();
          if (isTopLevel) {
            globalDeclared.add(lower);
            globalTypes.set(lower, tName);
            if (elemName) globalArrayElemTypes.set(lower, elemName);
          } else {
            scope.add(lower);
            scopeTypes.set(lower, tName);
            if (elemName) scopeArrayElems.set(lower, elemName);
          }
        }
        break;
      }
      case 'constant': {
        if (!isLiteralExpr(stmt.value)) {
          add(
            makeIssue(
              'non-literal-constant',
              'error',
              stmt.line,
              `CONSTANT '${stmt.name}' must be assigned a literal value only — never a variable, another constant, or an expression.`,
              'Guide §2.5, p. 8'
            )
          );
        }
        const lower = stmt.name.toLowerCase();
        const inferred = inferExprType(stmt.value, scopeTypes, scopeArrayElems);
        if (isTopLevel) {
          globalConstants.add(lower);
          if (inferred) globalTypes.set(lower, inferred);
        } else {
          constants.add(lower);
          scope.add(lower);
          if (inferred) scopeTypes.set(lower, inferred);
        }
        break;
      }
      case 'defineSet': {
        const lower = stmt.name.toLowerCase();
        if (isTopLevel) {
          globalDeclared.add(lower);
          globalTypes.set(lower, stmt.setType);
        } else {
          scope.add(lower);
          scopeTypes.set(lower, stmt.setType);
        }
        stmt.elements.forEach((el) => inspectExpr(el, scope, scopeTypes, scopeArrayElems, inClass));
        break;
      }
      case 'assign': {
        if (stmt.target.kind === 'ident') {
          const lower = stmt.target.name.toLowerCase();
          if (constants.has(lower) || globalConstants.has(lower)) {
            add(
              makeIssue(
                'constant-reassign',
                'error',
                stmt.line,
                `Cannot reassign CONSTANT '${stmt.target.name}'. Constants cannot be modified after declaration.`,
                'Guide §2.5, p. 8'
              )
            );
          } else if (!inClass && !scope.has(lower) && !globalDeclared.has(lower)) {
            add(
              makeIssue(
                'undeclared-variable',
                'warning',
                stmt.line,
                `Variable '${stmt.target.name}' is assigned without an explicit DECLARE statement.`,
                'Guide §2.4, p. 8',
                `Add: DECLARE ${stmt.target.name} : <DATA TYPE>`
              )
            );
            if (isTopLevel) globalDeclared.add(lower);
            else scope.add(lower);
          }
        } else {
          inspectExpr(stmt.target, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        }
        inspectExpr(stmt.value, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);

        // Static assignment type check
        const tType = inferExprType(stmt.target, scopeTypes, scopeArrayElems);
        const vType = inferExprType(stmt.value, scopeTypes, scopeArrayElems);
        if (tType && vType) {
          if (isPrimitiveType(tType) && !isAssignable(tType, vType, stmt.value)) {
            add(
              makeIssue(
                'type-mismatch',
                'error',
                stmt.line,
                `Type mismatch: cannot assign ${vType} to ${tType}.`,
                'Guide §2.6, p. 9'
              )
            );
          } else if (tType === 'ARRAY' && vType !== 'ARRAY') {
            add(
              makeIssue(
                'type-mismatch',
                'error',
                stmt.line,
                `Type mismatch: cannot assign ${vType} to ARRAY.`,
                'Guide §3.2, p. 11'
              )
            );
          } else if (
            !isPrimitiveType(tType) &&
            tType !== 'ARRAY' &&
            tType !== 'ENUM' &&
            isPrimitiveType(vType)
          ) {
            add(
              makeIssue(
                'type-mismatch',
                'error',
                stmt.line,
                `Type mismatch: cannot assign ${vType} to ${tType}.`,
                'Guide §2.6, p. 9'
              )
            );
          }
        }
        break;
      }
      case 'sliceAssign': {
        add(
          makeIssue(
            'array-slice-assign',
            'error',
            stmt.line,
            `Do NOT assign a range of array elements with '${stmt.target}[... TO ...]'. Use a FOR loop instead.`,
            'Guide §3.2, p. 11'
          )
        );
        break;
      }
      case 'input': {
        if (stmt.target.kind === 'ident') {
          const lower = stmt.target.name.toLowerCase();
          if (constants.has(lower) || globalConstants.has(lower)) {
            add(
              makeIssue(
                'constant-reassign',
                'error',
                stmt.line,
                `Cannot read INPUT into CONSTANT '${stmt.target.name}'.`,
                'Guide §2.5, p. 8'
              )
            );
          }
        }
        inspectExpr(stmt.target, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'output': {
        stmt.values.forEach((v) => inspectExpr(v, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null));
        break;
      }
      case 'if': {
        const condT = inferExprType(stmt.condition, scopeTypes, scopeArrayElems);
        if (condT !== null && condT !== 'BOOLEAN') {
          add(
            makeIssue(
              'type-mismatch',
              'error',
              stmt.line,
              `IF condition must be BOOLEAN (got ${condT}).`,
              'Guide §6.1, p. 18'
            )
          );
        }
        inspectExpr(stmt.condition, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        checkBlockIndentation(stmt.line, stmt.thenBranch, 'IF');
        stmt.thenBranch.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        if (stmt.elseBranch.length > 0 && !(stmt.elseBranch.length === 1 && stmt.elseBranch[0].kind === 'if' && lines[stmt.elseBranch[0].line - 1]?.match(/\bELSE\s+IF\b/i))) {
          const elseLine = stmt.elseLine ?? stmt.line;
          checkBlockIndentation(elseLine, stmt.elseBranch, 'ELSE');
        }
        stmt.elseBranch.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        break;
      }
      case 'case': {
        inspectExpr(stmt.expr, scope, scopeTypes, scopeArrayElems, inClass);
        stmt.branches.forEach((b, idx) => {
          if (b.kind === 'otherwise' && idx !== stmt.branches.length - 1) {
            add(
              makeIssue(
                'case-otherwise-order',
                'error',
                b.line,
                'OTHERWISE must be the last branch in a CASE OF statement.',
                'Guide §6.2, p. 19'
              )
            );
          }
          if (b.value) inspectExpr(b.value, scope, scopeTypes, scopeArrayElems, inClass);
          if (b.rangeEnd) inspectExpr(b.rangeEnd, scope, scopeTypes, scopeArrayElems, inClass);
          b.body.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        });
        break;
      }
      case 'for': {
        const lower = stmt.varName.toLowerCase();
        if (constants.has(lower) || globalConstants.has(lower)) {
          add(
            makeIssue(
              'constant-reassign',
              'error',
              stmt.line,
              `Cannot use CONSTANT '${stmt.varName}' as a FOR loop counter.`,
              'Guide §2.5 & §7.1'
            )
          );
        } else if (!inClass && !scope.has(lower) && !globalDeclared.has(lower)) {
          add(
            makeIssue(
              'undeclared-variable',
              'warning',
              stmt.line,
              `Loop counter '${stmt.varName}' should be explicitly declared as INTEGER.`,
              'Guide §2.4 & §7.1, pp. 8, 20',
              `Add: DECLARE ${stmt.varName} : INTEGER`
            )
          );
          scope.add(lower);
          scopeTypes.set(lower, 'INTEGER');
        } else {
          const counterType = scopeTypes.get(lower) ?? globalTypes.get(lower) ?? null;
          if (counterType && counterType !== 'INTEGER' && counterType !== 'NUMBER') {
            add(
              makeIssue(
                'type-mismatch',
                'error',
                stmt.line,
                `FOR loop counter '${stmt.varName}' must be INTEGER, got ${counterType}.`,
                'Guide §7.1, p. 20'
              )
            );
          }
        }
        if (stmt.usedEndFor) {
          add(
            makeIssue(
              'for-next',
              'error',
              stmt.endLine,
              `Use 'NEXT ${stmt.varName}' to close a FOR loop, not 'ENDFOR'.`,
              'Guide §7.1, p. 20',
              `Replace ENDFOR with NEXT ${stmt.varName}`
            )
          );
        } else if (!stmt.nextVar) {
          add(
            makeIssue(
              'next-identifier',
              'info',
              stmt.endLine,
              `Good practice: repeat the loop identifier after NEXT (e.g. NEXT ${stmt.varName}).`,
              'Guide §7.1, p. 20'
            )
          );
        } else if (stmt.nextVar.toLowerCase() !== lower) {
          add(
            makeIssue(
              'next-mismatch',
              'error',
              stmt.endLine,
              `NEXT '${stmt.nextVar}' does not match FOR loop variable '${stmt.varName}'.`,
              'Guide §7.1, p. 20'
            )
          );
        }
        const startT = inferExprType(stmt.start, scopeTypes, scopeArrayElems);
        const endT = inferExprType(stmt.end, scopeTypes, scopeArrayElems);
        const stepT = stmt.step ? inferExprType(stmt.step, scopeTypes, scopeArrayElems) : null;
        if (startT !== null && startT !== 'INTEGER' && startT !== 'NUMBER') {
          add(makeIssue('type-mismatch', 'error', stmt.line, `FOR start value must be INTEGER, got ${startT}.`, 'Guide §7.1, p. 20'));
        }
        if (endT !== null && endT !== 'INTEGER' && endT !== 'NUMBER') {
          add(makeIssue('type-mismatch', 'error', stmt.line, `FOR end value must be INTEGER, got ${endT}.`, 'Guide §7.1, p. 20'));
        }
        if (stepT !== null && stepT !== 'INTEGER' && stepT !== 'NUMBER') {
          add(makeIssue('type-mismatch', 'error', stmt.line, `FOR STEP value must be INTEGER, got ${stepT}.`, 'Guide §7.1, p. 20'));
        }
        inspectExpr(stmt.start, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        inspectExpr(stmt.end, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        if (stmt.step) inspectExpr(stmt.step, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        checkBlockIndentation(stmt.line, stmt.body, 'FOR');
        stmt.body.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        break;
      }
      case 'repeat': {
        checkBlockIndentation(stmt.line, stmt.body, 'REPEAT');
        stmt.body.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        const untilT = inferExprType(stmt.until, scopeTypes, scopeArrayElems);
        if (untilT !== null && untilT !== 'BOOLEAN') {
          add(makeIssue('type-mismatch', 'error', stmt.endLine, `UNTIL condition must be BOOLEAN (got ${untilT}).`, 'Guide §7.2, p. 21'));
        }
        inspectExpr(stmt.until, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        break;
      }
      case 'while': {
        if (stmt.usedDo) {
          add(
            makeIssue(
              'while-no-do',
              'warning',
              stmt.line,
              "Cambridge 9618 WHILE loops do NOT use 'DO'. Write: WHILE <condition>.",
              'Guide §7.3, p. 21',
              "Remove 'DO' from the WHILE line."
            )
          );
        }
        const whileT = inferExprType(stmt.condition, scopeTypes, scopeArrayElems);
        if (whileT !== null && whileT !== 'BOOLEAN') {
          add(makeIssue('type-mismatch', 'error', stmt.line, `WHILE condition must be BOOLEAN (got ${whileT}).`, 'Guide §7.3, p. 21'));
        }
        inspectExpr(stmt.condition, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        checkBlockIndentation(stmt.line, stmt.body, 'WHILE');
        stmt.body.forEach((s) => inspectStmt(s, scope, constants, scopeTypes, scopeArrayElems, inClass, false, currentRoutine));
        break;
      }
      case 'procedure': {
        const local = new Set<string>(scope);
        const localConsts = new Set<string>(constants);
        const localTypes = new Map<string, string>(scopeTypes);
        const localArrElems = new Map<string, string>(scopeArrayElems);
        stmt.params.forEach((p) => {
          validateTypeSpec(p.type, p.line);
          const pk = p.name.toLowerCase();
          local.add(pk);
          localTypes.set(pk, normalizeTypeName(p.type));
          if (p.type.kind === 'array') localArrElems.set(pk, normalizeTypeName(p.type.elementType));
        });
        checkBlockIndentation(stmt.line, stmt.body, 'PROCEDURE');
        const procCtx: RoutineCtx = { kind: 'procedure', name: stmt.name };
        stmt.body.forEach((s) => inspectStmt(s, local, localConsts, localTypes, localArrElems, inClass, false, procCtx));
        break;
      }
      case 'function': {
        validateTypeSpec(stmt.returnType, stmt.line);
        const local = new Set<string>(scope);
        const localConsts = new Set<string>(constants);
        const localTypes = new Map<string, string>(scopeTypes);
        const localArrElems = new Map<string, string>(scopeArrayElems);
        stmt.params.forEach((p) => {
          validateTypeSpec(p.type, p.line);
          const pk = p.name.toLowerCase();
          local.add(pk);
          localTypes.set(pk, normalizeTypeName(p.type));
          if (p.type.kind === 'array') localArrElems.set(pk, normalizeTypeName(p.type.elementType));
          if (p.passBy === 'BYREF') {
            add(
              makeIssue(
                'function-byref',
                'error',
                p.line,
                `Parameters should NOT be passed BYREF to a FUNCTION ('${p.name}' in '${stmt.name}').`,
                'Guide §8.3, p. 24'
              )
            );
          }
        });
        if (!containsReturn(stmt.body)) {
          add(
            makeIssue(
              'missing-return',
              'error',
              stmt.line,
              `FUNCTION '${stmt.name}' must contain a RETURN statement.`,
              'Guide §8.2, p. 23'
            )
          );
        }
        checkBlockIndentation(stmt.line, stmt.body, 'FUNCTION');
        const fnCtx: RoutineCtx = { kind: 'function', name: stmt.name, returnType: normalizeTypeName(stmt.returnType) };
        stmt.body.forEach((s) => inspectStmt(s, local, localConsts, localTypes, localArrElems, inClass, false, fnCtx));
        break;
      }
      case 'call': {
        if (stmt.callee.kind === 'ident') {
          const upper = stmt.callee.name.toUpperCase();
          const rKind = routineKinds.get(stmt.callee.name.toLowerCase());
          const alreadyPythonLeak =
            (upper === 'PRINT' || upper === 'LEN') &&
            seen.has(`python-leak:${stmt.line}`);

          if (rKind === 'function') {
            if (stmt.hasCallKeyword) {
              add(
                makeIssue(
                  'call-on-function',
                  'error',
                  stmt.line,
                  `Do NOT use CALL when invoking FUNCTION '${stmt.callee.name}'. Call functions as part of an expression.`,
                  'Guide §8.2, p. 23'
                )
              );
            } else {
              add(
                makeIssue(
                  'function-as-statement',
                  'error',
                  stmt.line,
                  `FUNCTION '${stmt.callee.name}' returns a value and cannot be called as a standalone statement. Assign or OUTPUT its result.`,
                  'Guide §8.2, p. 23'
                )
              );
            }
          } else if (rKind === 'procedure' && !stmt.hasCallKeyword) {
            add(
              makeIssue(
                'missing-call-keyword',
                'warning',
                stmt.line,
                `Use 'CALL ${stmt.callee.name}(...)' to call a PROCEDURE.`,
                'Guide §8.1, p. 22'
              )
            );
          } else if (BUILTIN_FUNCTIONS.has(upper) && !rKind) {
            add(
              makeIssue(
                'function-as-statement',
                'error',
                stmt.line,
                `Built-in function '${upper}(...)' returns a value and cannot be used as a standalone statement.`,
                'Guide §8.2, p. 23'
              )
            );
          }

          if (!alreadyPythonLeak) {
            checkUnknownCall(stmt.callee.name, stmt.line, stmt.args.length, currentRoutine?.classKey);
          }
        } else {
          inspectExpr(stmt.callee, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        }
        stmt.args.forEach((a) => inspectExpr(a, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null));
        break;
      }
      case 'return': {
        if (!currentRoutine) {
          add(
            makeIssue(
              'return-outside-function',
              'error',
              stmt.line,
              'RETURN statement can only be used inside a FUNCTION.',
              'Guide §8.2, p. 23'
            )
          );
        } else if (currentRoutine.kind === 'procedure') {
          if (stmt.value) {
            add(
              makeIssue(
                'return-in-procedure',
                'error',
                stmt.line,
                `PROCEDURE '${currentRoutine.name}' cannot return a value. Use a FUNCTION ... RETURNS <type> instead.`,
                'Guide §8.1–§8.2, pp. 22–23'
              )
            );
          }
        } else if (currentRoutine.kind === 'function') {
          if (!stmt.value) {
            add(
              makeIssue(
                'missing-return-value',
                'error',
                stmt.line,
                `RETURN inside FUNCTION '${currentRoutine.name}' must specify a value.`,
                'Guide §8.2, p. 23'
              )
            );
          } else if (currentRoutine.returnType) {
            const retT = inferExprType(stmt.value, scopeTypes, scopeArrayElems);
            if (retT && isPrimitiveType(currentRoutine.returnType) && !isAssignable(currentRoutine.returnType, retT, stmt.value)) {
              add(
                makeIssue(
                  'type-mismatch',
                  'error',
                  stmt.line,
                  `RETURN type mismatch in FUNCTION '${currentRoutine.name}': expected ${currentRoutine.returnType}, got ${retT}.`,
                  'Guide §8.2, p. 23'
                )
              );
            }
          }
        }
        if (stmt.value) inspectExpr(stmt.value, scope, scopeTypes, scopeArrayElems, inClass, currentRoutine?.classKey ?? null);
        break;
      }
      case 'openfile': {
        const fk = fileKeyFromExpr(stmt.file);
        if (fk && !openedFiles.has(fk.key)) {
          openedFiles.set(fk.key, { line: stmt.line, display: fk.display });
        }
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'closefile': {
        const fk = fileKeyFromExpr(stmt.file);
        if (fk) {
          closedFiles.add(fk.key);
        }
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'readfile': {
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        inspectExpr(stmt.target, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'writefile': {
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        inspectExpr(stmt.value, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'seek': {
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        inspectExpr(stmt.address, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'getrecord': {
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        inspectExpr(stmt.target, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'putrecord': {
        inspectExpr(stmt.file, scope, scopeTypes, scopeArrayElems, inClass);
        inspectExpr(stmt.value, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'class': {
        const classScope = new Set<string>(scope);
        const classConsts = new Set<string>(constants);
        const classTypes = new Map<string, string>(scopeTypes);
        const classArrElems = new Map<string, string>(scopeArrayElems);
        const selfKey = stmt.name.toLowerCase();
        if (stmt.parentName && !classNames.has(stmt.parentName.toLowerCase())) {
          add(
            makeIssue(
              'unknown-type',
              'error',
              stmt.line,
              `Superclass '${stmt.parentName}' is not defined.`,
              'Guide §10.2, p. 28'
            )
          );
        }
        // Walk inheritance chain with cycle guard to inherit properties & method names
        const visitedAncestors = new Set<string>([selfKey]);
        let ancestorKey = stmt.parentName?.toLowerCase();
        while (ancestorKey) {
          if (visitedAncestors.has(ancestorKey)) {
            add(
              makeIssue(
                'circular-inheritance',
                'error',
                stmt.line,
                `Circular inheritance detected involving class '${stmt.name}'.`,
                'Guide §10.2, p. 28'
              )
            );
            break;
          }
          visitedAncestors.add(ancestorKey);
          const ancProps = classPropertiesMap.get(ancestorKey) ?? [];
          for (const ap of ancProps) {
            const pk = ap.name.toLowerCase();
            classScope.add(pk);
            classTypes.set(pk, normalizeTypeName(ap.type));
            if (ap.type.kind === 'array') classArrElems.set(pk, normalizeTypeName(ap.type.elementType));
          }
          const ancMethods = classMethodNames.get(ancestorKey);
          if (ancMethods) {
            ancMethods.forEach((mn) => classScope.add(mn));
          }
          ancestorKey = classParents.get(ancestorKey);
        }

        stmt.properties.forEach((p) => {
          validateTypeSpec(p.type, p.line);
          const pk = p.name.toLowerCase();
          classScope.add(pk);
          classTypes.set(pk, normalizeTypeName(p.type));
          if (p.type.kind === 'array') classArrElems.set(pk, normalizeTypeName(p.type.elementType));
        });
        stmt.methods.forEach((m) => {
          classScope.add(m.name.toLowerCase());
        });
        stmt.methods.forEach((m) => {
          const mScope = new Set<string>(classScope);
          const mTypes = new Map<string, string>(classTypes);
          const mArrElems = new Map<string, string>(classArrElems);
          m.params.forEach((p) => {
            validateTypeSpec(p.type, p.line);
            const pk = p.name.toLowerCase();
            mScope.add(pk);
            mTypes.set(pk, normalizeTypeName(p.type));
            if (p.type.kind === 'array') mArrElems.set(pk, normalizeTypeName(p.type.elementType));
            if (m.kind === 'function' && p.passBy === 'BYREF') {
              add(
                makeIssue(
                  'function-byref',
                  'error',
                  p.line,
                  `Parameters should NOT be passed BYREF to a FUNCTION ('${p.name}' in method '${m.name}').`,
                  'Guide §8.3, p. 24'
                )
              );
            }
          });
          if (m.returnType) validateTypeSpec(m.returnType, m.line);
          if (m.kind === 'function' && !containsReturn(m.body)) {
            add(
              makeIssue(
                'missing-return',
                'error',
                m.line,
                `Method FUNCTION '${m.name}' must contain a RETURN statement.`,
                'Guide §8.2, p. 23'
              )
            );
          }
          checkBlockIndentation(m.line, m.body, `method ${m.name}`);
          const mCtx: RoutineCtx = {
            kind: m.kind,
            name: m.name,
            returnType: m.returnType ? normalizeTypeName(m.returnType) : undefined,
            classKey: selfKey,
          };
          m.body.forEach((s) => inspectStmt(s, mScope, classConsts, mTypes, mArrElems, false, false, mCtx));
        });
        break;
      }
      case 'exprStmt': {
        add(
          makeIssue(
            'invalid-statement',
            'error',
            stmt.line,
            'Standalone expression is not a valid Cambridge 9618 statement.',
            'Guide §1–§10'
          )
        );
        inspectExpr(stmt.expr, scope, scopeTypes, scopeArrayElems, inClass);
        break;
      }
      case 'type': {
        if (stmt.def.kind === 'record') {
          stmt.def.fields.forEach((f) => validateTypeSpec(f.type, f.line));
        } else if (stmt.def.kind === 'pointer') {
          validateTypeSpec(stmt.def.targetType, stmt.line);
        } else if (stmt.def.kind === 'set') {
          validateTypeSpec(stmt.def.elementType, stmt.line);
        }
        break;
      }
    }
  };

  for (const stmt of program.statements) {
    inspectStmt(stmt, globalDeclared, globalConstants, globalTypes, globalArrayElemTypes, false, true);
  }

  // Rule 14: Unclosed files (cross-procedure safe, covers literals and variables)
  openedFiles.forEach((info, key) => {
    if (!closedFiles.has(key)) {
      add(
        makeIssue(
          'unclosed-file',
          'error',
          info.line,
          `File ${info.display} was opened but never closed with CLOSEFILE.`,
          'Guide §9.1, p. 25',
          `Add: CLOSEFILE ${info.display}`
        )
      );
    }
  });

  // Sort issues by line number
  issues.sort((a, b) => a.line - b.line);

  let errorCount = 0;
  let warningCount = 0;
  let infoCount = 0;
  let penalty = 0;
  for (const iss of issues) {
    if (iss.severity === 'error') {
      errorCount++;
      penalty += 15;
    } else if (iss.severity === 'warning') {
      warningCount++;
      penalty += 5;
    } else {
      infoCount++;
      penalty += 1;
    }
  }

  const complianceScore =
    statementCount === 0 && issues.length === 0
      ? 0
      : Math.max(0, Math.min(100, 100 - penalty));

  return { issues, complianceScore, errorCount, warningCount, infoCount, statementCount };
}
