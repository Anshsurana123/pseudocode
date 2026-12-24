import type {
  CaseBranch,
  ClassMethodDef,
  ClassPropertyDef,
  Expr,
  ParamDef,
  Program,
  PseudoValue,
  RangeBound,
  RecordFieldDef,
  Stmt,
  Token,
  TypeSpec,
} from './types';
import { tokenize } from './lexer';

export interface ParseError {
  line: number;
  col: number;
  message: string;
}

export interface ParseResult {
  program: Program;
  errors: ParseError[];
  tokens: Token[];
}

class Parser {
  private tokens: Token[];
  private pos = 0;
  public errors: ParseError[] = [];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    const idx = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[idx];
  }

  private isAtEnd(): boolean {
    return this.peek().type === 'EOF';
  }

  private advance(): Token {
    const t = this.peek();
    if (!this.isAtEnd()) this.pos++;
    return t;
  }

  private skipNewlines(): void {
    while (this.peek().type === 'NEWLINE') this.advance();
  }

  private checkKeyword(kw: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.type === 'KEYWORD' && t.value === kw;
  }

  private matchKeyword(kw: string): Token | null {
    if (this.checkKeyword(kw)) return this.advance();
    return null;
  }

  private matchType(type: Token['type'], value?: string): Token | null {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      return this.advance();
    }
    return null;
  }

  private expectKeyword(kw: string, msg?: string): Token {
    const t = this.peek();
    if (t.type === 'KEYWORD' && t.value === kw) return this.advance();
    this.error(t, msg ?? `Expected keyword '${kw}', got '${t.raw || t.type}'.`);
    return t;
  }

  private expect(type: Token['type'], value?: string, msg?: string): Token {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) return this.advance();
    this.error(t, msg ?? `Expected '${value ?? type}', got '${t.raw || t.type}'.`);
    return t;
  }

  private error(token: Token, message: string): void {
    this.errors.push({ line: token.line, col: token.col, message });
  }

  private synchronize(): void {
    while (!this.isAtEnd() && this.peek().type !== 'NEWLINE') {
      this.advance();
    }
    this.skipNewlines();
  }

  private consumeEndOfStatement(): void {
    if (this.peek().type === 'NEWLINE') {
      this.skipNewlines();
    } else if (!this.isAtEnd()) {
      // Check if an ending keyword immediately follows on same line (rare inline case)
      const next = this.peek();
      if (
        next.type === 'KEYWORD' &&
        ['ENDIF', 'ELSE', 'ENDCASE', 'NEXT', 'ENDFOR', 'UNTIL', 'ENDWHILE', 'ENDPROCEDURE', 'ENDFUNCTION', 'ENDCLASS', 'ENDTYPE'].includes(
          next.value
        )
      ) {
        return;
      }
      this.error(next, `Unexpected token '${next.raw}' at end of statement.`);
      this.synchronize();
    }
  }

  public parseProgram(): Program {
    const statements: Stmt[] = [];
    this.skipNewlines();
    while (!this.isAtEnd()) {
      const startPos = this.pos;
      const stmt = this.parseStatement();
      if (stmt) statements.push(stmt);
      this.skipNewlines();
      // Safety guarantee against infinite loop on bad input
      if (this.pos === startPos && !this.isAtEnd()) {
        this.advance();
      }
    }
    return { statements };
  }

  private isBlockTerminator(terminators: string[]): boolean {
    const t = this.peek();
    return t.type === 'KEYWORD' && terminators.includes(t.value);
  }

  private parseBlock(terminators: string[]): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (!this.isAtEnd() && !this.isBlockTerminator(terminators)) {
      const startPos = this.pos;
      const s = this.parseStatement();
      if (s) stmts.push(s);
      this.skipNewlines();
      if (this.pos === startPos && !this.isAtEnd()) {
        this.advance();
      }
    }
    return stmts;
  }

  private parseStatement(): Stmt | null {
    const t = this.peek();
    if (t.type === 'NEWLINE') {
      this.skipNewlines();
      return null;
    }
    if (t.type === 'EOF') return null;

    if (t.type === 'KEYWORD') {
      switch (t.value) {
        case 'DECLARE':
          return this.parseDeclare();
        case 'CONSTANT':
          return this.parseConstant();
        case 'TYPE':
          return this.parseTypeDef();
        case 'DEFINE':
          return this.parseDefineSet();
        case 'INPUT':
          return this.parseInput();
        case 'OUTPUT':
          return this.parseOutput();
        case 'IF':
          return this.parseIf();
        case 'CASE':
          return this.parseCase();
        case 'FOR':
          return this.parseFor();
        case 'REPEAT':
          return this.parseRepeat();
        case 'WHILE':
          return this.parseWhile();
        case 'PROCEDURE':
          return this.parseProcedureStmt();
        case 'FUNCTION':
          return this.parseFunction();
        case 'CALL':
          return this.parseCallStmt();
        case 'RETURN':
          return this.parseReturn();
        case 'OPENFILE':
          return this.parseOpenFile();
        case 'CLOSEFILE':
          return this.parseCloseFile();
        case 'READFILE':
          return this.parseReadFile();
        case 'WRITEFILE':
          return this.parseWriteFile();
        case 'SEEK':
          return this.parseSeek();
        case 'GETRECORD':
          return this.parseGetRecord();
        case 'PUTRECORD':
          return this.parsePutRecord();
        case 'CLASS':
          return this.parseClass();
        case 'PRIVATE':
        case 'PUBLIC':
          // Allow standalone PRIVATE/PUBLIC declarations (Guide §10.1 snippet style)
          return this.parseStandaloneAccessMember();
        case 'SUPER':
          return this.parseSuperOrAssign();
        default:
          this.error(t, `Unexpected keyword '${t.raw}' at start of statement.`);
          this.synchronize();
          return null;
      }
    }

    return this.parseAssignOrCall();
  }

  private parseIdentifierName(msg = 'Expected identifier.'): string {
    const t = this.peek();
    if (t.type === 'IDENT') return this.advance().value;
    // Allow built-in function names or soft words? No, disallow real keywords unless e.g. missing
    if (t.type === 'KEYWORD') {
      this.error(t, `'${t.raw}' is a reserved keyword and cannot be used as an identifier.`);
      return this.advance().raw;
    }
    this.error(t, msg);
    return '__error__';
  }

  private parseTypeSpec(): TypeSpec {
    const t = this.peek();
    if (t.type === 'KEYWORD') {
      if (['INTEGER', 'REAL', 'CHAR', 'STRING', 'BOOLEAN', 'DATE'].includes(t.value)) {
        this.advance();
        return { kind: 'primitive', name: t.value as TypeSpec & { kind: 'primitive' } extends { name: infer N } ? N : never };
      }
      if (t.value === 'ARRAY') {
        this.advance();
        this.expect('LBRACKET', '[', "Expected '[' after ARRAY.");
        const dimensions: RangeBound[] = [];
        do {
          const lower = this.parseSignedInt();
          this.expect('COLON', ':', "Expected ':' between lower and upper array bounds (e.g. ARRAY[1:10]).");
          const upper = this.parseSignedInt();
          dimensions.push({ lower, upper });
        } while (this.matchType('COMMA'));
        this.expect('RBRACKET', ']', "Expected ']' after array bounds.");
        this.expectKeyword('OF', "Expected 'OF' after array bounds.");
        const elementType = this.parseTypeSpec();
        return { kind: 'array', dimensions, elementType };
      }
    }
    if (t.type === 'IDENT') {
      this.advance();
      return { kind: 'named', name: t.value };
    }
    this.error(t, `Expected a data type, got '${t.raw || t.type}'.`);
    return { kind: 'primitive', name: 'ANY' };
  }

  private parseSignedInt(): number {
    let sign = 1;
    if (this.matchType('OP', '-')) sign = -1;
    else if (this.matchType('OP', '+')) sign = 1;
    const t = this.peek();
    if (t.type === 'INT') {
      this.advance();
      return sign * parseInt(t.value, 10);
    }
    this.error(t, `Expected integer array bound, got '${t.raw || t.type}'.`);
    return 1;
  }

  private parseDeclare(): Stmt {
    const start = this.advance(); // DECLARE
    const names: string[] = [];
    names.push(this.parseIdentifierName('Expected variable identifier after DECLARE.'));
    while (this.matchType('COMMA')) {
      names.push(this.parseIdentifierName('Expected variable identifier after comma.'));
    }
    this.expect('COLON', ':', "Expected ':' after identifier in DECLARE statement.");
    const type = this.parseTypeSpec();
    this.consumeEndOfStatement();
    return { kind: 'declare', names, type, line: start.line };
  }

  private parseConstant(): Stmt {
    const start = this.advance(); // CONSTANT
    const name = this.parseIdentifierName('Expected constant name after CONSTANT.');
    // Allow = (official) or ← (so linter catches if used)
    if (!this.matchType('OP', '=')) {
      if (this.matchType('ASSIGN')) {
        this.error(start, "CONSTANT declarations must use '=', not '←' (Guide §2.5).");
      } else {
        this.expect('OP', '=', "Expected '=' in CONSTANT declaration.");
      }
    }
    const value = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'constant', name, value, line: start.line };
  }

  private parseTypeDef(): Stmt {
    const start = this.advance(); // TYPE
    const name = this.parseIdentifierName('Expected type name after TYPE.');

    if (this.matchType('OP', '=')) {
      // Enumerated: TYPE Season = (Spring, Summer, Autumn, Winter)
      if (this.matchType('LPAREN')) {
        const values: string[] = [];
        if (!this.matchType('RPAREN')) {
          do {
            values.push(this.parseIdentifierName('Expected enum value identifier.'));
          } while (this.matchType('COMMA'));
          this.expect('RPAREN', ')', "Expected ')' after enum values.");
        }
        this.consumeEndOfStatement();
        return { kind: 'type', def: { kind: 'enum', name, values, line: start.line }, line: start.line };
      }

      // Pointer: TYPE TIntPointer = ^INTEGER
      if (this.matchType('OP', '^')) {
        const targetType = this.parseTypeSpec();
        this.consumeEndOfStatement();
        return { kind: 'type', def: { kind: 'pointer', name, targetType, line: start.line }, line: start.line };
      }

      // Set: TYPE LetterSet = SET OF CHAR
      if (this.matchKeyword('SET')) {
        this.expectKeyword('OF', "Expected 'OF' after 'SET'.");
        const elementType = this.parseTypeSpec();
        this.consumeEndOfStatement();
        return { kind: 'type', def: { kind: 'set', name, elementType, line: start.line }, line: start.line };
      }

      this.error(this.peek(), "Expected '(', '^', or 'SET OF' in TYPE definition.");
      this.synchronize();
      return { kind: 'type', def: { kind: 'enum', name, values: [], line: start.line }, line: start.line };
    }

    // Record: TYPE StudentRecord ... ENDTYPE
    this.consumeEndOfStatement();
    const fields: RecordFieldDef[] = [];
    this.skipNewlines();
    while (!this.isAtEnd() && !this.checkKeyword('ENDTYPE')) {
      const fLine = this.peek().line;
      this.matchKeyword('DECLARE');
      const fNames: string[] = [];
      fNames.push(this.parseIdentifierName('Expected field name in record TYPE.'));
      while (this.matchType('COMMA')) {
        fNames.push(this.parseIdentifierName('Expected field name after comma.'));
      }
      this.expect('COLON', ':', "Expected ':' in record field declaration.");
      const fType = this.parseTypeSpec();
      for (const fn of fNames) {
        fields.push({ name: fn, type: fType, line: fLine });
      }
      this.consumeEndOfStatement();
      this.skipNewlines();
    }
    this.expectKeyword('ENDTYPE', "Expected 'ENDTYPE' to close record TYPE definition.");
    this.consumeEndOfStatement();
    return { kind: 'type', def: { kind: 'record', name, fields, line: start.line }, line: start.line };
  }

  private parseDefineSet(): Stmt {
    const start = this.advance(); // DEFINE
    const name = this.parseIdentifierName('Expected set identifier after DEFINE.');
    this.expect('LPAREN', '(', "Expected '(' before set elements.");
    const elements: Expr[] = [];
    if (!this.matchType('RPAREN')) {
      do {
        elements.push(this.parseExpression());
      } while (this.matchType('COMMA'));
      this.expect('RPAREN', ')', "Expected ')' after set elements.");
    }
    this.expect('COLON', ':', "Expected ':' before set type name.");
    const setType = this.parseIdentifierName('Expected set type name.');
    this.consumeEndOfStatement();
    return { kind: 'defineSet', name, elements, setType, line: start.line };
  }

  private parseInput(): Stmt {
    const start = this.advance(); // INPUT
    const target = this.parseLValue();
    this.consumeEndOfStatement();
    return { kind: 'input', target, line: start.line };
  }

  private parseOutput(): Stmt {
    const start = this.advance(); // OUTPUT
    const values: Expr[] = [];
    if (this.peek().type !== 'NEWLINE' && !this.isAtEnd()) {
      values.push(this.parseExpression());
      while (this.matchType('COMMA')) {
        values.push(this.parseExpression());
      }
    } else {
      this.error(start, 'OUTPUT statement requires at least one expression.');
    }
    this.consumeEndOfStatement();
    return { kind: 'output', values, line: start.line };
  }

  private parseIf(): Stmt {
    const start = this.advance(); // IF
    const condition = this.parseExpression();
    this.expectKeyword('THEN', "Expected 'THEN' after IF condition.");
    this.consumeEndOfStatement();

    const thenBranch = this.parseBlock(['ELSE', 'ENDIF']);
    let elseBranch: Stmt[] = [];
    let elseLine: number | undefined;

    const elseTok = this.matchKeyword('ELSE');
    if (elseTok) {
      if (this.checkKeyword('IF')) {
        // Gracefully parse ELSE IF as nested IF in elseBranch
        const nestedIf = this.parseIf();
        elseBranch = [nestedIf];
        return {
          kind: 'if',
          condition,
          thenBranch,
          elseBranch,
          line: start.line,
          elseLine: elseTok.line,
          endLine: nestedIf.kind === 'if' ? nestedIf.endLine : start.line,
        };
      }
      elseLine = elseTok.line;
      this.consumeEndOfStatement();
      elseBranch = this.parseBlock(['ENDIF']);
    }

    const endTok = this.expectKeyword('ENDIF', "Expected 'ENDIF' to close IF statement.");
    this.consumeEndOfStatement();
    return { kind: 'if', condition, thenBranch, elseBranch, line: start.line, elseLine, endLine: endTok.line };
  }

  private parseCase(): Stmt {
    const start = this.advance(); // CASE
    this.expectKeyword('OF', "Expected 'OF' after 'CASE' (CASE OF <identifier>).");
    const expr = this.parseExpression();
    this.consumeEndOfStatement();

    const branches: CaseBranch[] = [];
    this.skipNewlines();

    while (!this.isAtEnd() && !this.checkKeyword('ENDCASE')) {
      const bLine = this.peek().line;
      if (this.matchKeyword('OTHERWISE')) {
        this.expect('COLON', ':', "Expected ':' after OTHERWISE.");
        const body = this.parseCaseBranchBody();
        branches.push({ kind: 'otherwise', body, line: bLine });
      } else {
        const val = this.parseExpression();
        if (this.matchKeyword('TO')) {
          const endVal = this.parseExpression();
          this.expect('COLON', ':', "Expected ':' after CASE range.");
          const body = this.parseCaseBranchBody();
          branches.push({ kind: 'range', value: val, rangeEnd: endVal, body, line: bLine });
        } else {
          this.expect('COLON', ':', "Expected ':' after CASE value.");
          const body = this.parseCaseBranchBody();
          branches.push({ kind: 'single', value: val, body, line: bLine });
        }
      }
      this.skipNewlines();
    }

    const endTok = this.expectKeyword('ENDCASE', "Expected 'ENDCASE' to close CASE OF statement.");
    this.consumeEndOfStatement();
    return { kind: 'case', expr, branches, line: start.line, endLine: endTok.line };
  }

  private looksLikeCaseLabel(): boolean {
    if (this.checkKeyword('ENDCASE') || this.checkKeyword('OTHERWISE')) return true;
    // Scan ahead on the same line for ':' before NEWLINE/EOF (avoiding ':' inside DECLARE)
    if (
      this.checkKeyword('DECLARE') ||
      this.checkKeyword('DEFINE') ||
      this.checkKeyword('CONSTANT') ||
      this.checkKeyword('TYPE') ||
      this.checkKeyword('OPENFILE') ||
      this.checkKeyword('CLOSEFILE') ||
      this.checkKeyword('READFILE') ||
      this.checkKeyword('WRITEFILE') ||
      this.checkKeyword('SEEK') ||
      this.checkKeyword('GETRECORD') ||
      this.checkKeyword('PUTRECORD') ||
      this.checkKeyword('IF') ||
      this.checkKeyword('FOR') ||
      this.checkKeyword('WHILE') ||
      this.checkKeyword('REPEAT') ||
      this.checkKeyword('OUTPUT') ||
      this.checkKeyword('INPUT') ||
      this.checkKeyword('CALL') ||
      this.checkKeyword('RETURN')
    ) {
      return false;
    }
    let i = 0;
    let depth = 0;
    while (true) {
      const t = this.peek(i);
      if (t.type === 'NEWLINE' || t.type === 'EOF') return false;
      if (t.type === 'LPAREN' || t.type === 'LBRACKET') depth++;
      else if (t.type === 'RPAREN' || t.type === 'RBRACKET') depth = Math.max(0, depth - 1);
      else if (depth === 0 && t.type === 'COLON') return true;
      else if (depth === 0 && t.type === 'ASSIGN') return false;
      i++;
      if (i > 20) return false;
    }
  }

  private parseCaseBranchBody(): Stmt[] {
    const body: Stmt[] = [];
    // Same-line statement after ':'
    if (this.peek().type !== 'NEWLINE' && !this.isAtEnd()) {
      const s = this.parseStatement();
      if (s) body.push(s);
    }
    this.skipNewlines();
    while (!this.isAtEnd() && !this.looksLikeCaseLabel()) {
      const startPos = this.pos;
      const s = this.parseStatement();
      if (s) body.push(s);
      this.skipNewlines();
      if (this.pos === startPos && !this.isAtEnd()) this.advance();
    }
    return body;
  }

  private parseFor(): Stmt {
    const start = this.advance(); // FOR
    const varName = this.parseIdentifierName('Expected loop counter variable after FOR.');
    const arrow = this.matchType('ASSIGN');
    if (!arrow) {
      // Tolerate '=' only with error so user gets a clear message
      if (!this.matchType('OP', '=')) {
        this.expect('ASSIGN', '←', "Expected '←' in FOR loop header.");
      } else {
        this.error(start, "FOR loop initialization must use '←', not '='.");
      }
    }
    const startExpr = this.parseExpression();
    this.expectKeyword('TO', "Expected 'TO' in FOR loop header.");
    const endExpr = this.parseExpression();
    let stepExpr: Expr | null = null;
    if (this.matchKeyword('STEP')) {
      stepExpr = this.parseExpression();
    }
    this.consumeEndOfStatement();

    const body = this.parseBlock(['NEXT', 'ENDFOR']);
    let nextVar: string | null = null;
    let usedEndFor = false;
    let endLine = start.line;

    if (this.matchKeyword('NEXT')) {
      endLine = this.tokens[Math.max(0, this.pos - 1)].line;
      if (this.peek().type === 'IDENT') {
        nextVar = this.advance().value;
      }
    } else if (this.matchKeyword('ENDFOR')) {
      usedEndFor = true;
      endLine = this.tokens[Math.max(0, this.pos - 1)].line;
      if (this.peek().type === 'IDENT') {
        nextVar = this.advance().value;
      }
    } else {
      this.expectKeyword('NEXT', "Expected 'NEXT <identifier>' to close FOR loop (Guide §7.1).");
    }

    this.consumeEndOfStatement();
    return {
      kind: 'for',
      varName,
      start: startExpr,
      end: endExpr,
      step: stepExpr,
      nextVar,
      usedEndFor,
      body,
      line: start.line,
      endLine,
    };
  }

  private parseRepeat(): Stmt {
    const start = this.advance(); // REPEAT
    this.consumeEndOfStatement();
    const body = this.parseBlock(['UNTIL']);
    const untilTok = this.expectKeyword('UNTIL', "Expected 'UNTIL <condition>' to close REPEAT loop.");
    const until = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'repeat', body, until, line: start.line, endLine: untilTok.line };
  }

  private parseWhile(): Stmt {
    const start = this.advance(); // WHILE
    const condition = this.parseExpression();
    let usedDo = false;
    if (this.matchKeyword('DO')) {
      usedDo = true;
    }
    this.consumeEndOfStatement();
    const body = this.parseBlock(['ENDWHILE']);
    const endTok = this.expectKeyword('ENDWHILE', "Expected 'ENDWHILE' to close WHILE loop.");
    this.consumeEndOfStatement();
    return { kind: 'while', condition, body, usedDo, line: start.line, endLine: endTok.line };
  }

  private parseParams(): ParamDef[] {
    const params: ParamDef[] = [];
    this.expect('LPAREN', '(', "Expected '(' for parameter list.");
    if (!this.matchType('RPAREN')) {
      // Sticky BYVAL / BYREF per Guide §8.3:
      // "If there are several parameters passed by the same method, the BYVAL or BYREF keyword need not be repeated."
      let currentPassBy: 'BYVAL' | 'BYREF' = 'BYVAL';
      do {
        const pLine = this.peek().line;
        let explicitPassBy = false;
        if (this.matchKeyword('BYREF')) {
          currentPassBy = 'BYREF';
          explicitPassBy = true;
        } else if (this.matchKeyword('BYVAL')) {
          currentPassBy = 'BYVAL';
          explicitPassBy = true;
        }
        const name = this.parseIdentifierName('Expected parameter name.');
        this.expect('COLON', ':', "Expected ':' before parameter data type.");
        const type = this.parseTypeSpec();
        params.push({ name, type, passBy: currentPassBy, explicitPassBy, line: pLine });
      } while (this.matchType('COMMA'));
      this.expect('RPAREN', ')', "Expected ')' after parameter list.");
    }
    return params;
  }

  private parseProcedure(allowNewName = false): {
    name: string;
    params: ParamDef[];
    body: Stmt[];
    line: number;
    endLine: number;
  } {
    const start = this.advance(); // PROCEDURE
    let name: string;
    if (allowNewName && this.checkKeyword('NEW')) {
      name = this.advance().value; // 'NEW' constructor
    } else {
      name = this.parseIdentifierName('Expected procedure name.');
    }
    const params = this.parseParams();
    this.consumeEndOfStatement();
    const body = this.parseBlock(['ENDPROCEDURE']);
    const endTok = this.expectKeyword('ENDPROCEDURE', "Expected 'ENDPROCEDURE' to close PROCEDURE.");
    this.consumeEndOfStatement();
    return { name, params, body, line: start.line, endLine: endTok.line };
  }

  private parseProcedureStmt(): Stmt {
    return { kind: 'procedure', ...this.parseProcedure(false) };
  }

  private parseFunctionHeaderAndBody(): {
    name: string;
    params: ParamDef[];
    returnType: TypeSpec;
    body: Stmt[];
    line: number;
    endLine: number;
  } {
    const start = this.advance(); // FUNCTION
    const name = this.parseIdentifierName('Expected function name.');
    const params = this.parseParams();
    this.expectKeyword('RETURNS', "Expected 'RETURNS <data type>' in FUNCTION header (Guide §8.2).");
    const returnType = this.parseTypeSpec();
    this.consumeEndOfStatement();
    const body = this.parseBlock(['ENDFUNCTION']);
    const endTok = this.expectKeyword('ENDFUNCTION', "Expected 'ENDFUNCTION' to close FUNCTION.");
    this.consumeEndOfStatement();
    return { name, params, returnType, body, line: start.line, endLine: endTok.line };
  }

  private parseFunction(): Stmt {
    return { kind: 'function', ...this.parseFunctionHeaderAndBody() };
  }

  private parseCallStmt(): Stmt {
    const start = this.advance(); // CALL
    const callee = this.parsePostfixBase(true);
    let args: Expr[] = [];
    if (callee.kind === 'call') {
      args = callee.args;
      this.consumeEndOfStatement();
      return { kind: 'call', callee: callee.callee, args, hasCallKeyword: true, line: start.line };
    }
    if (this.matchType('LPAREN')) {
      if (!this.matchType('RPAREN')) {
        do {
          args.push(this.parseExpression());
        } while (this.matchType('COMMA'));
        this.expect('RPAREN', ')', "Expected ')' after arguments.");
      }
    }
    this.consumeEndOfStatement();
    return { kind: 'call', callee, args, hasCallKeyword: true, line: start.line };
  }

  private parseReturn(): Stmt {
    const start = this.advance(); // RETURN
    let value: Expr | null = null;
    if (this.peek().type !== 'NEWLINE' && !this.isAtEnd()) {
      value = this.parseExpression();
    }
    this.consumeEndOfStatement();
    return { kind: 'return', value, line: start.line };
  }

  private parseOpenFile(): Stmt {
    const start = this.advance(); // OPENFILE
    const file = this.parseExpression();
    this.expectKeyword('FOR', "Expected 'FOR' in OPENFILE statement (OPENFILE <file> FOR <mode>).");
    const modeTok = this.peek();
    let mode: 'READ' | 'WRITE' | 'APPEND' | 'RANDOM' = 'READ';
    if (modeTok.type === 'KEYWORD' && ['READ', 'WRITE', 'APPEND', 'RANDOM'].includes(modeTok.value)) {
      mode = modeTok.value as typeof mode;
      this.advance();
    } else {
      this.error(modeTok, `Expected file mode READ, WRITE, APPEND, or RANDOM; got '${modeTok.raw}'.`);
    }
    this.consumeEndOfStatement();
    return { kind: 'openfile', file, mode, line: start.line };
  }

  private parseCloseFile(): Stmt {
    const start = this.advance(); // CLOSEFILE
    const file = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'closefile', file, line: start.line };
  }

  private parseReadFile(): Stmt {
    const start = this.advance(); // READFILE
    const file = this.parseExpression();
    this.expect('COMMA', ',', "Expected ',' between file name and variable in READFILE.");
    const target = this.parseLValue();
    this.consumeEndOfStatement();
    return { kind: 'readfile', file, target, line: start.line };
  }

  private parseWriteFile(): Stmt {
    const start = this.advance(); // WRITEFILE
    const file = this.parseExpression();
    this.expect('COMMA', ',', "Expected ',' between file name and data in WRITEFILE.");
    const value = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'writefile', file, value, line: start.line };
  }

  private parseSeek(): Stmt {
    const start = this.advance(); // SEEK
    const file = this.parseExpression();
    this.expect('COMMA', ',', "Expected ',' between file name and address in SEEK.");
    const address = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'seek', file, address, line: start.line };
  }

  private parseGetRecord(): Stmt {
    const start = this.advance(); // GETRECORD
    const file = this.parseExpression();
    this.expect('COMMA', ',', "Expected ',' between file name and record variable in GETRECORD.");
    const target = this.parseLValue();
    this.consumeEndOfStatement();
    return { kind: 'getrecord', file, target, line: start.line };
  }

  private parsePutRecord(): Stmt {
    const start = this.advance(); // PUTRECORD
    const file = this.parseExpression();
    this.expect('COMMA', ',', "Expected ',' between file name and record variable in PUTRECORD.");
    const value = this.parseExpression();
    this.consumeEndOfStatement();
    return { kind: 'putrecord', file, value, line: start.line };
  }

  private parseClass(): Stmt {
    const start = this.advance(); // CLASS
    const name = this.parseIdentifierName('Expected class name after CLASS.');
    let parentName: string | null = null;
    if (this.matchKeyword('INHERITS')) {
      parentName = this.parseIdentifierName('Expected superclass name after INHERITS.');
    }
    this.consumeEndOfStatement();

    const properties: ClassPropertyDef[] = [];
    const methods: ClassMethodDef[] = [];
    this.skipNewlines();

    while (!this.isAtEnd() && !this.checkKeyword('ENDCLASS')) {
      const mStart = this.peek();
      let visibility: 'PUBLIC' | 'PRIVATE' = 'PUBLIC';
      if (this.matchKeyword('PRIVATE')) {
        visibility = 'PRIVATE';
      } else if (this.matchKeyword('PUBLIC')) {
        visibility = 'PUBLIC';
      }

      if (this.checkKeyword('PROCEDURE')) {
        const proc = this.parseProcedure(true);
        methods.push({
          kind: 'procedure',
          name: proc.name,
          params: proc.params,
          visibility,
          body: proc.body,
          line: mStart.line,
          endLine: proc.endLine,
        });
      } else if (this.checkKeyword('FUNCTION')) {
        const fn = this.parseFunctionHeaderAndBody();
        methods.push({
          kind: 'function',
          name: fn.name,
          params: fn.params,
          returnType: fn.returnType,
          visibility,
          body: fn.body,
          line: mStart.line,
          endLine: fn.endLine,
        });
      } else {
        this.matchKeyword('DECLARE');
        const pNames: string[] = [];
        pNames.push(this.parseIdentifierName('Expected property name in CLASS body.'));
        while (this.matchType('COMMA')) {
          pNames.push(this.parseIdentifierName('Expected property name after comma.'));
        }
        this.expect('COLON', ':', "Expected ':' in class property declaration.");
        const pType = this.parseTypeSpec();
        for (const pn of pNames) {
          properties.push({ name: pn, type: pType, visibility, line: mStart.line });
        }
        this.consumeEndOfStatement();
      }
      this.skipNewlines();
    }

    const endTok = this.expectKeyword('ENDCLASS', "Expected 'ENDCLASS' to close CLASS definition.");
    this.consumeEndOfStatement();
    return { kind: 'class', name, parentName, properties, methods, line: start.line, endLine: endTok.line };
  }

  private parseStandaloneAccessMember(): Stmt {
    const start = this.advance(); // PRIVATE | PUBLIC
    if (this.checkKeyword('PROCEDURE')) {
      return this.parseProcedureStmt();
    }
    if (this.checkKeyword('FUNCTION')) {
      return this.parseFunction();
    }
    const name = this.parseIdentifierName('Expected identifier after PRIVATE/PUBLIC.');
    this.expect('COLON', ':', "Expected ':' in declaration.");
    const type = this.parseTypeSpec();
    this.consumeEndOfStatement();
    return { kind: 'declare', names: [name], type, line: start.line };
  }

  private parseSuperOrAssign(): Stmt {
    const expr = this.parsePostfixBase(true);
    if (expr.kind === 'call') {
      this.consumeEndOfStatement();
      return { kind: 'call', callee: expr.callee, args: expr.args, hasCallKeyword: false, line: expr.line };
    }
    this.consumeEndOfStatement();
    return { kind: 'exprStmt', expr, line: expr.line };
  }

  private parseAssignOrCall(): Stmt {
    const start = this.peek();
    // Detect slice assignment: StudentNames[1 TO 30] ← ""
    if (
      start.type === 'IDENT' &&
      this.peek(1).type === 'LBRACKET'
    ) {
      const savePos = this.pos;
      const targetName = this.advance().value;
      this.advance(); // [
      const lower = this.parseExpression();
      if (this.matchKeyword('TO')) {
        const upper = this.parseExpression();
        this.expect('RBRACKET', ']', "Expected ']' in slice expression.");
        this.expect('ASSIGN', '←', "Expected '←' after array slice.");
        const value = this.parseExpression();
        this.consumeEndOfStatement();
        return { kind: 'sliceAssign', target: targetName, lower, upper, value, line: start.line };
      }
      // Backtrack
      this.pos = savePos;
    }

    const lhs = this.parsePostfixBase(true);

    // Check assignment operator ← (or <-)
    const assignTok = this.matchType('ASSIGN');
    if (assignTok) {
      const value = this.parseExpression();
      this.consumeEndOfStatement();
      return {
        kind: 'assign',
        target: lhs,
        value,
        usedAsciiArrow: assignTok.raw === '<-',
        line: start.line,
      };
    }

    // Check call statement without CALL keyword (e.g. Player.SetAttempts(5) or MyProc())
    if (lhs.kind === 'call') {
      this.consumeEndOfStatement();
      return {
        kind: 'call',
        callee: lhs.callee,
        args: lhs.args,
        hasCallKeyword: false,
        line: start.line,
      };
    }

    // Check accidental '=' used for assignment
    if (this.peek().type === 'OP' && this.peek().value === '=') {
      this.error(this.peek(), "Use '←' for assignment in Cambridge 9618 pseudocode ('=' is for comparison only).");
      this.advance();
      const value = this.parseExpression();
      this.consumeEndOfStatement();
      return {
        kind: 'assign',
        target: lhs,
        value,
        usedAsciiArrow: false,
        line: start.line,
      };
    }

    this.error(start, `Unexpected statement starting with '${start.raw}'.`);
    this.synchronize();
    return { kind: 'exprStmt', expr: lhs, line: start.line };
  }

  private parseLValue(): Expr {
    return this.parsePostfixBase(false);
  }

  private parsePostfixBase(allowCalls: boolean): Expr {
    let expr = this.parsePrimary(allowCalls);
    while (true) {
      if (this.matchType('LBRACKET')) {
        const indices: Expr[] = [];
        indices.push(this.parseExpression());
        while (this.matchType('COMMA')) {
          indices.push(this.parseExpression());
        }
        this.expect('RBRACKET', ']', "Expected ']' after array index.");
        expr = { kind: 'index', target: expr, indices, line: expr.line, col: expr.col };
      } else if (this.matchType('DOT')) {
        let member: string;
        if (this.checkKeyword('NEW')) {
          member = this.advance().value;
        } else {
          member = this.parseIdentifierName('Expected field or method name after dot.');
        }
        expr = { kind: 'member', target: expr, member, line: expr.line, col: expr.col };
      } else if (allowCalls && this.matchType('LPAREN')) {
        const args: Expr[] = [];
        if (!this.matchType('RPAREN')) {
          do {
            args.push(this.parseExpression());
          } while (this.matchType('COMMA'));
          this.expect('RPAREN', ')', "Expected ')' after call arguments.");
        }
        expr = { kind: 'call', callee: expr, args, line: expr.line, col: expr.col };
      } else if (this.peek().type === 'OP' && this.peek().value === '^') {
        // Postfix dereference: MyPointer^
        this.advance();
        expr = { kind: 'deref', operand: expr, line: expr.line, col: expr.col };
      } else {
        break;
      }
    }
    return expr;
  }

  // Expression precedence (lowest -> highest):
  // OR -> AND -> NOT -> Relational (= <> < <= > >= IN) -> Concat (&) -> Additive (+ -) -> Multiplicative (* / DIV MOD) -> Unary (- + ^) -> Postfix -> Primary
  private parseExpression(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.checkKeyword('OR')) {
      const op = this.advance().value;
      const right = this.parseAnd();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.checkKeyword('AND')) {
      const op = this.advance().value;
      const right = this.parseNot();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.checkKeyword('NOT')) {
      const tok = this.advance();
      const operand = this.parseNot();
      return { kind: 'unary', op: 'NOT', operand, line: tok.line, col: tok.col };
    }
    return this.parseRelational();
  }

  private parseRelational(): Expr {
    let left = this.parseConcat();
    while (true) {
      const t = this.peek();
      if (t.type === 'OP' && ['=', '<>', '<', '<=', '>', '>='].includes(t.value)) {
        const op = this.advance().value;
        const right = this.parseConcat();
        left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
      } else if (this.checkKeyword('IN')) {
        this.advance();
        const right = this.parseConcat();
        left = { kind: 'binary', op: 'IN', left, right, line: left.line, col: left.col };
      } else {
        break;
      }
    }
    return left;
  }

  private parseConcat(): Expr {
    let left = this.parseAdditive();
    while (this.peek().type === 'OP' && this.peek().value === '&') {
      this.advance();
      const right = this.parseAdditive();
      left = { kind: 'binary', op: '&', left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value;
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (true) {
      const t = this.peek();
      if (t.type === 'OP' && (t.value === '*' || t.value === '/')) {
        const op = this.advance().value;
        const right = this.parseUnary();
        left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
      } else if (t.type === 'KEYWORD' && (t.value === 'DIV' || t.value === 'MOD')) {
        const op = this.advance().value;
        const right = this.parseUnary();
        left = { kind: 'binary', op, left, right, line: left.line, col: left.col };
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): Expr {
    const t = this.peek();
    if (t.type === 'OP' && (t.value === '-' || t.value === '+' || t.value === '^')) {
      const op = this.advance().value as '-' | '+' | '^';
      const operand = this.parseUnary();
      return { kind: 'unary', op, operand, line: t.line, col: t.col };
    }
    return this.parsePostfixBase(true);
  }

  private parsePrimary(allowCalls: boolean): Expr {
    const t = this.peek();

    if (t.type === 'INT') {
      this.advance();
      return {
        kind: 'literal',
        value: { kind: 'integer', value: parseInt(t.value, 10) },
        line: t.line,
        col: t.col,
        raw: t.raw,
      };
    }

    if (t.type === 'REAL') {
      this.advance();
      return {
        kind: 'literal',
        value: { kind: 'real', value: parseFloat(t.value) },
        line: t.line,
        col: t.col,
        raw: t.raw,
      };
    }

    if (t.type === 'CHAR') {
      this.advance();
      return {
        kind: 'literal',
        value: { kind: 'char', value: t.value },
        line: t.line,
        col: t.col,
        raw: t.raw,
      };
    }

    if (t.type === 'STRING') {
      this.advance();
      return {
        kind: 'literal',
        value: { kind: 'string', value: t.value },
        line: t.line,
        col: t.col,
        raw: t.raw,
      };
    }

    if (t.type === 'DATE') {
      this.advance();
      const [dd, mm, yyyy] = t.value.split('/').map((n) => parseInt(n, 10));
      return {
        kind: 'literal',
        value: { kind: 'date', value: { day: dd, month: mm, year: yyyy } },
        line: t.line,
        col: t.col,
        raw: t.raw,
      };
    }

    if (t.type === 'KEYWORD') {
      if (t.value === 'TRUE') {
        this.advance();
        return { kind: 'literal', value: { kind: 'boolean', value: true }, line: t.line, col: t.col };
      }
      if (t.value === 'FALSE') {
        this.advance();
        return { kind: 'literal', value: { kind: 'boolean', value: false }, line: t.line, col: t.col };
      }
      // NEW ClassName(args)
      if (t.value === 'NEW') {
        this.advance();
        const className = this.parseIdentifierName('Expected class name after NEW.');
        const args: Expr[] = [];
        if (this.matchType('LPAREN')) {
          if (!this.matchType('RPAREN')) {
            do {
              args.push(this.parseExpression());
            } while (this.matchType('COMMA'));
            this.expect('RPAREN', ')', "Expected ')' after constructor arguments.");
          }
        }
        return { kind: 'new', className, args, line: t.line, col: t.col };
      }
      // SUPER.Method / SUPER.NEW
      if (t.value === 'SUPER') {
        this.advance();
        this.expect('DOT', '.', "Expected '.' after SUPER.");
        const member = this.checkKeyword('NEW')
          ? this.advance().value
          : this.parseIdentifierName('Expected method name after SUPER.');
        return { kind: 'superMember', member, line: t.line, col: t.col };
      }
      // Built-in keywords usable as function calls: EOF(...), DIV(a,b), MOD(a,b)
      if (allowCalls && ['EOF', 'DIV', 'MOD'].includes(t.value) && this.peek(1).type === 'LPAREN') {
        this.advance();
        return { kind: 'ident', name: t.value, line: t.line, col: t.col };
      }
    }

    if (t.type === 'IDENT') {
      this.advance();
      return { kind: 'ident', name: t.value, line: t.line, col: t.col };
    }

    if (t.type === 'LPAREN') {
      this.advance();
      const expr = this.parseExpression();
      this.expect('RPAREN', ')', "Expected closing ')'.");
      return expr;
    }

    this.error(t, `Expected expression, got '${t.raw || t.type}'.`);
    return { kind: 'literal', value: { kind: 'null' }, line: t.line, col: t.col };
  }
}

export function parsePseudocode(source: string): ParseResult {
  const { tokens, errors: lexErrors } = tokenize(source);
  const parser = new Parser(tokens);
  const program = parser.parseProgram();
  return {
    program,
    errors: [...lexErrors, ...parser.errors],
    tokens,
  };
}
