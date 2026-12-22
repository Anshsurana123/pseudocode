import { BUILTIN_FUNCTIONS, tokenize } from './lexer';
import { parsePseudocode } from './parser';
import type { Expr, LintIssue, LintReport, Stmt } from './types';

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
  const { tokens } = tokenize(source);

  // Rule 16: Python / JS syntax leaks (scan raw non-comment code lines)
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i];
    const noComment = raw.split('//')[0];
    // Strip strings to avoid false positives inside quotes
    const codeOnly = noComment.replace(/"[^"]*"/g, '""').replace(/'[^']*'/g, "''");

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
    if (/\bdef\s+\w+\s*\(/.test(codeOnly)) {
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
    if (/\belif\b/.test(codeOnly)) {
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
    if (/\.append\s*\(/.test(codeOnly)) {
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

    // Check ASCII arrow <-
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

  // Token-level rules: Rule 1 (Uppercase keywords) & Rule 5 (Real literal formatting)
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

  // AST-level Examiner Rules
  const { program, errors: parseErrors } = parsePseudocode(source);
  for (const pe of parseErrors) {
    add(
      makeIssue(
        'syntax-error',
        'error',
        pe.line,
        pe.message,
        'Guide §1–§10'
      )
    );
  }

  const globalDeclared = new Set<string>();
  const globalConstants = new Set<string>();
  const enumValues = new Set<string>();
  const userTypeNames = new Set<string>();
  const routineKinds = new Map<string, 'procedure' | 'function'>();
  const classNames = new Set<string>();
  const openFiles = new Map<string, number>();

  // Pre-collect hoisted names
  for (const stmt of program.statements) {
    if (stmt.kind === 'procedure') routineKinds.set(stmt.name.toLowerCase(), 'procedure');
    if (stmt.kind === 'function') routineKinds.set(stmt.name.toLowerCase(), 'function');
    if (stmt.kind === 'class') classNames.add(stmt.name.toLowerCase());
    if (stmt.kind === 'type') {
      userTypeNames.add(stmt.def.name.toLowerCase());
      if (stmt.def.kind === 'enum') {
        stmt.def.values.forEach((v) => enumValues.add(v.toLowerCase()));
      }
    }
  }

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

  // Simple expression string-type inference for Rule 6 (& vs +)
  const looksStringExpr = (e: Expr): boolean => {
    if (e.kind === 'literal' && (e.value.kind === 'string' || e.value.kind === 'char')) return true;
    if (e.kind === 'call' && e.callee.kind === 'ident') {
      const u = e.callee.name.toUpperCase();
      return ['LEFT', 'RIGHT', 'MID', 'TO_UPPER', 'TO_LOWER', 'NUM_TO_STR', 'UCASE', 'LCASE', 'CHR'].includes(u);
    }
    if (e.kind === 'binary' && e.op === '&') return true;
    return false;
  };

  const inspectExpr = (e: Expr, declaredScope: Set<string>, inClass = false) => {
    if (e.kind === 'binary') {
      // Rule 6: String concatenation with '+' instead of '&'
      if (e.op === '+' && (looksStringExpr(e.left) || looksStringExpr(e.right))) {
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
      }
      inspectExpr(e.left, declaredScope, inClass);
      inspectExpr(e.right, declaredScope, inClass);
    } else if (e.kind === 'unary') {
      inspectExpr(e.operand, declaredScope, inClass);
    } else if (e.kind === 'deref') {
      inspectExpr(e.operand, declaredScope, inClass);
    } else if (e.kind === 'index') {
      inspectExpr(e.target, declaredScope, inClass);
      e.indices.forEach((idx) => inspectExpr(idx, declaredScope, inClass));
    } else if (e.kind === 'member') {
      inspectExpr(e.target, declaredScope, inClass);
    } else if (e.kind === 'call') {
      if (e.callee.kind === 'ident') {
        const lower = e.callee.name.toLowerCase();
        const upper = e.callee.name.toUpperCase();
        if (routineKinds.get(lower) === 'procedure') {
          add(
            makeIssue(
              'missing-call-keyword',
              'warning',
              e.line,
              `PROCEDURE '${e.callee.name}' should be invoked using CALL ${e.callee.name}(...).`,
              'Guide §8.1, p. 22'
            )
          );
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
        inspectExpr(e.callee, declaredScope, inClass);
      }
      e.args.forEach((a) => inspectExpr(a, declaredScope, inClass));
    } else if (e.kind === 'new') {
      e.args.forEach((a) => inspectExpr(a, declaredScope, inClass));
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

  const inspectStmt = (stmt: Stmt, scope: Set<string>, inClass = false, isTopLevel = false) => {
    switch (stmt.kind) {
      case 'declare': {
        for (const name of stmt.names) {
          if (isTopLevel) globalDeclared.add(name.toLowerCase());
          else scope.add(name.toLowerCase());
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
        if (isTopLevel) globalConstants.add(stmt.name.toLowerCase());
        else scope.add(stmt.name.toLowerCase());
        break;
      }
      case 'defineSet': {
        if (isTopLevel) globalDeclared.add(stmt.name.toLowerCase());
        else scope.add(stmt.name.toLowerCase());
        stmt.elements.forEach((el) => inspectExpr(el, scope, inClass));
        break;
      }
      case 'assign': {
        if (stmt.target.kind === 'ident') {
          const lower = stmt.target.name.toLowerCase();
          if (!inClass && !scope.has(lower) && !globalDeclared.has(lower) && !globalConstants.has(lower)) {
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
            // Add to scope so we don't spam repeated warnings on every usage
            if (isTopLevel) globalDeclared.add(lower);
            else scope.add(lower);
          }
        } else {
          inspectExpr(stmt.target, scope, inClass);
        }
        inspectExpr(stmt.value, scope, inClass);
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
        inspectExpr(stmt.target, scope, inClass);
        break;
      }
      case 'output': {
        stmt.values.forEach((v) => inspectExpr(v, scope, inClass));
        break;
      }
      case 'if': {
        inspectExpr(stmt.condition, scope, inClass);
        stmt.thenBranch.forEach((s) => inspectStmt(s, scope, inClass));
        stmt.elseBranch.forEach((s) => inspectStmt(s, scope, inClass));
        break;
      }
      case 'case': {
        inspectExpr(stmt.expr, scope, inClass);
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
          if (b.value) inspectExpr(b.value, scope, inClass);
          if (b.rangeEnd) inspectExpr(b.rangeEnd, scope, inClass);
          b.body.forEach((s) => inspectStmt(s, scope, inClass));
        });
        break;
      }
      case 'for': {
        const lower = stmt.varName.toLowerCase();
        if (!inClass && !scope.has(lower) && !globalDeclared.has(lower)) {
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
        inspectExpr(stmt.start, scope, inClass);
        inspectExpr(stmt.end, scope, inClass);
        if (stmt.step) inspectExpr(stmt.step, scope, inClass);
        stmt.body.forEach((s) => inspectStmt(s, scope, inClass));
        break;
      }
      case 'repeat': {
        stmt.body.forEach((s) => inspectStmt(s, scope, inClass));
        inspectExpr(stmt.until, scope, inClass);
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
        inspectExpr(stmt.condition, scope, inClass);
        stmt.body.forEach((s) => inspectStmt(s, scope, inClass));
        break;
      }
      case 'procedure': {
        const local = new Set<string>(scope);
        stmt.params.forEach((p) => local.add(p.name.toLowerCase()));
        stmt.body.forEach((s) => inspectStmt(s, local, inClass));
        break;
      }
      case 'function': {
        const local = new Set<string>(scope);
        stmt.params.forEach((p) => {
          local.add(p.name.toLowerCase());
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
        stmt.body.forEach((s) => inspectStmt(s, local, inClass));
        break;
      }
      case 'call': {
        if (stmt.callee.kind === 'ident') {
          const rKind = routineKinds.get(stmt.callee.name.toLowerCase());
          if (rKind === 'function' && stmt.hasCallKeyword) {
            add(
              makeIssue(
                'call-on-function',
                'error',
                stmt.line,
                `Do NOT use CALL when invoking FUNCTION '${stmt.callee.name}'. Call functions as part of an expression.`,
                'Guide §8.2, p. 23'
              )
            );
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
          }
        }
        stmt.args.forEach((a) => inspectExpr(a, scope, inClass));
        break;
      }
      case 'return': {
        if (stmt.value) inspectExpr(stmt.value, scope, inClass);
        break;
      }
      case 'openfile': {
        if (stmt.file.kind === 'literal' && stmt.file.value.kind === 'string') {
          openFiles.set(stmt.file.value.value.toLowerCase(), stmt.line);
        }
        inspectExpr(stmt.file, scope, inClass);
        break;
      }
      case 'closefile': {
        if (stmt.file.kind === 'literal' && stmt.file.value.kind === 'string') {
          openFiles.delete(stmt.file.value.value.toLowerCase());
        }
        inspectExpr(stmt.file, scope, inClass);
        break;
      }
      case 'readfile': {
        inspectExpr(stmt.file, scope, inClass);
        inspectExpr(stmt.target, scope, inClass);
        break;
      }
      case 'writefile': {
        inspectExpr(stmt.file, scope, inClass);
        inspectExpr(stmt.value, scope, inClass);
        break;
      }
      case 'seek': {
        inspectExpr(stmt.file, scope, inClass);
        inspectExpr(stmt.address, scope, inClass);
        break;
      }
      case 'getrecord': {
        inspectExpr(stmt.file, scope, inClass);
        inspectExpr(stmt.target, scope, inClass);
        break;
      }
      case 'putrecord': {
        inspectExpr(stmt.file, scope, inClass);
        inspectExpr(stmt.value, scope, inClass);
        break;
      }
      case 'class': {
        const classScope = new Set<string>(scope);
        stmt.properties.forEach((p) => classScope.add(p.name.toLowerCase()));
        stmt.methods.forEach((m) => {
          const mScope = new Set<string>(classScope);
          m.params.forEach((p) => mScope.add(p.name.toLowerCase()));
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
          m.body.forEach((s) => inspectStmt(s, mScope, true));
        });
        break;
      }
      case 'exprStmt':
        inspectExpr(stmt.expr, scope, inClass);
        break;
      case 'type':
        break;
    }
  };

  for (const stmt of program.statements) {
    inspectStmt(stmt, globalDeclared, false, true);
  }

  // Rule 14: Unclosed files
  openFiles.forEach((line, fname) => {
    add(
      makeIssue(
        'unclosed-file',
        'warning',
        line,
        `File "${fname}" was opened but never closed with CLOSEFILE.`,
        'Guide §9.1, p. 25',
        `Add: CLOSEFILE "${fname}"`
      )
    );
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

  const complianceScore = Math.max(0, Math.min(100, 100 - penalty));
  return { issues, complianceScore, errorCount, warningCount, infoCount };
}
