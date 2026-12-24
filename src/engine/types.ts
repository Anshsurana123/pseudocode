// Core AST, Value, Runtime, Linter, and Trace Table types for PseudoQuest 9618
// Strictly faithful to Cambridge International AS & A Level Computer Science 9618
// Pseudocode Guide for Teachers (2027, 2028, 2029).

export type BaseTypeName =
  | 'INTEGER'
  | 'REAL'
  | 'CHAR'
  | 'STRING'
  | 'BOOLEAN'
  | 'DATE'
  | 'ANY';

export interface RangeBound {
  lower: number;
  upper: number;
}

export type TypeSpec =
  | { kind: 'primitive'; name: BaseTypeName }
  | { kind: 'array'; dimensions: RangeBound[]; elementType: TypeSpec }
  | { kind: 'named'; name: string }; // Enum, Record, Pointer, Set, Class

export interface RecordFieldDef {
  name: string;
  type: TypeSpec;
  line: number;
}

export type UserTypeDef =
  | { kind: 'enum'; name: string; values: string[]; line: number }
  | { kind: 'pointer'; name: string; targetType: TypeSpec; line: number }
  | { kind: 'record'; name: string; fields: RecordFieldDef[]; line: number }
  | { kind: 'set'; name: string; elementType: TypeSpec; line: number };

// Runtime values
export interface DateValue {
  day: number;
  month: number;
  year: number;
}

export interface ArrayValue {
  kind: 'array';
  dimensions: RangeBound[];
  elementType: TypeSpec;
  data: Map<string, PseudoValue>;
}

export interface RecordValue {
  kind: 'record';
  typeName: string;
  fields: Map<string, PseudoValue>;
}

export interface EnumValue {
  kind: 'enum';
  typeName: string;
  member: string;
  ordinal: number;
}

export interface PointerValue {
  kind: 'pointer';
  targetType: TypeSpec;
  address: number | null; // references memory cell id in interpreter
  label?: string;
}

export interface SetValue {
  kind: 'set';
  typeName: string;
  elementType: TypeSpec;
  elements: PseudoValue[];
}

export interface ObjectValue {
  kind: 'object';
  id: number;
  className: string;
  fields: Map<string, PseudoValue>;
  fieldVisibility: Map<string, 'PUBLIC' | 'PRIVATE'>;
  fieldTypes?: Map<string, TypeSpec>;
}

export type PseudoValue =
  | { kind: 'integer'; value: number }
  | { kind: 'real'; value: number }
  | { kind: 'char'; value: string }
  | { kind: 'string'; value: string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'date'; value: DateValue }
  | { kind: 'null' }
  | ArrayValue
  | RecordValue
  | EnumValue
  | PointerValue
  | SetValue
  | ObjectValue;

// Serialized snapshot for UI/Trace Table
export type SerializedValue = string;

// Lexer Tokens
export type TokenType =
  | 'KEYWORD'
  | 'IDENT'
  | 'INT'
  | 'REAL'
  | 'CHAR'
  | 'STRING'
  | 'DATE'
  | 'ASSIGN' // ← or <-
  | 'OP' // + - * / = <> < <= > >= & ^
  | 'COLON'
  | 'COMMA'
  | 'DOT'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'NEWLINE'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
  raw: string;
  line: number;
  col: number;
  isUpper?: boolean;
}

// Expressions
export type Expr =
  | { kind: 'literal'; value: PseudoValue; line: number; col: number; raw?: string }
  | { kind: 'ident'; name: string; line: number; col: number }
  | { kind: 'index'; target: Expr; indices: Expr[]; line: number; col: number }
  | { kind: 'member'; target: Expr; member: string; line: number; col: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number; col: number }
  | { kind: 'unary'; op: '-' | '+' | 'NOT' | '^'; operand: Expr; line: number; col: number }
  | { kind: 'deref'; operand: Expr; line: number; col: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number; col: number }
  | { kind: 'new'; className: string; args: Expr[]; line: number; col: number }
  | { kind: 'superMember'; member: string; line: number; col: number };

// Statements
export interface ParamDef {
  name: string;
  type: TypeSpec;
  passBy: 'BYVAL' | 'BYREF';
  explicitPassBy: boolean;
  line: number;
}

export interface CaseBranch {
  kind: 'single' | 'range' | 'otherwise';
  value?: Expr;
  rangeEnd?: Expr;
  body: Stmt[];
  line: number;
}

export interface ClassPropertyDef {
  name: string;
  type: TypeSpec;
  visibility: 'PUBLIC' | 'PRIVATE';
  line: number;
}

export interface ClassMethodDef {
  kind: 'procedure' | 'function';
  name: string;
  params: ParamDef[];
  returnType?: TypeSpec;
  visibility: 'PUBLIC' | 'PRIVATE';
  body: Stmt[];
  line: number;
  endLine: number;
}

export type Stmt =
  | { kind: 'declare'; names: string[]; type: TypeSpec; line: number }
  | { kind: 'constant'; name: string; value: Expr; line: number }
  | { kind: 'type'; def: UserTypeDef; line: number }
  | { kind: 'defineSet'; name: string; elements: Expr[]; setType: string; line: number }
  | { kind: 'assign'; target: Expr; value: Expr; usedAsciiArrow: boolean; line: number }
  | { kind: 'sliceAssign'; target: string; lower: Expr; upper: Expr; value: Expr; line: number }
  | { kind: 'input'; target: Expr; line: number }
  | { kind: 'output'; values: Expr[]; line: number }
  | { kind: 'if'; condition: Expr; thenBranch: Stmt[]; elseBranch: Stmt[]; line: number; elseLine?: number; endLine: number }
  | { kind: 'case'; expr: Expr; branches: CaseBranch[]; line: number; endLine: number }
  | {
      kind: 'for';
      varName: string;
      start: Expr;
      end: Expr;
      step: Expr | null;
      nextVar: string | null;
      usedEndFor: boolean;
      body: Stmt[];
      line: number;
      endLine: number;
    }
  | { kind: 'repeat'; body: Stmt[]; until: Expr; line: number; endLine: number }
  | { kind: 'while'; condition: Expr; body: Stmt[]; usedDo: boolean; line: number; endLine: number }
  | {
      kind: 'procedure';
      name: string;
      params: ParamDef[];
      body: Stmt[];
      line: number;
      endLine: number;
    }
  | {
      kind: 'function';
      name: string;
      params: ParamDef[];
      returnType: TypeSpec;
      body: Stmt[];
      line: number;
      endLine: number;
    }
  | { kind: 'call'; callee: Expr; args: Expr[]; hasCallKeyword: boolean; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'openfile'; file: Expr; mode: 'READ' | 'WRITE' | 'APPEND' | 'RANDOM'; line: number }
  | { kind: 'closefile'; file: Expr; line: number }
  | { kind: 'readfile'; file: Expr; target: Expr; line: number }
  | { kind: 'writefile'; file: Expr; value: Expr; line: number }
  | { kind: 'seek'; file: Expr; address: Expr; line: number }
  | { kind: 'getrecord'; file: Expr; target: Expr; line: number }
  | { kind: 'putrecord'; file: Expr; value: Expr; line: number }
  | {
      kind: 'class';
      name: string;
      parentName: string | null;
      properties: ClassPropertyDef[];
      methods: ClassMethodDef[];
      line: number;
      endLine: number;
    }
  | { kind: 'exprStmt'; expr: Expr; line: number };

export interface Program {
  statements: Stmt[];
}

// Virtual Filesystem
export interface VirtualFileInit {
  name: string;
  kind: 'text' | 'random';
  lines?: string[];
  records?: Record<number, Record<string, string | number | boolean>>;
}

export interface VirtualFileState {
  name: string;
  kind: 'text' | 'random';
  mode: 'CLOSED' | 'READ' | 'WRITE' | 'APPEND' | 'RANDOM';
  lines: string[];
  readPointer: number; // 0-based index for text READ
  seekPointer: number; // integer address for random files
  records: Record<number, Record<string, string>>;
}

// Execution Trace & Debugging
export interface VarSnapshot {
  name: string;
  type: string;
  value: string;
  raw?: unknown;
  scope: string;
  changed: boolean;
  isArray?: boolean;
  arrayData?: {
    dims: RangeBound[];
    values: Record<string, string>;
  };
  isRecord?: boolean;
  recordFields?: Record<string, string>;
  isObject?: boolean;
  objectClass?: string;
  isPointer?: boolean;
  pointerTarget?: string | null;
}

export interface CallFrameSnapshot {
  name: string;
  line: number;
  kind: 'main' | 'procedure' | 'function' | 'method' | 'constructor';
}

export interface ExecutionStep {
  stepIndex: number;
  line: number;
  statementLabel: string;
  outputs: string[];
  newOutput: string | null;
  variables: VarSnapshot[];
  changedVars: string[];
  callStack: CallFrameSnapshot[];
  files: VirtualFileState[];
  error?: string;
}

export interface ExecutionError {
  line: number;
  message: string;
  kind: 'syntax' | 'runtime' | 'type' | 'timeout' | 'guide';
  guideRef?: string;
}

export interface ExecutionResult {
  ok: boolean;
  outputs: string[];
  steps: ExecutionStep[];
  errors: ExecutionError[];
  finalVariables: VarSnapshot[];
  finalFiles: VirtualFileState[];
  unclosedFiles: string[];
  remainingInputs: string[];
  totalSteps: number;
}

// Linter (Cambridge 9618 Examiner Audit)
export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintIssue {
  id: string;
  rule: string;
  severity: LintSeverity;
  line: number;
  message: string;
  guideRef: string;
  fixSuggestion?: string;
}

export interface LintReport {
  issues: LintIssue[];
  complianceScore: number; // 0-100
  errorCount: number;
  warningCount: number;
  infoCount: number;
  statementCount: number;
}

// Trace Table
export interface TraceTableRow {
  stepIndex: number;
  line: number;
  cells: Record<string, string>; // key: column name (var name or "OUTPUT")
  changedCols: string[];
}

export interface TraceTable {
  columns: string[];
  rows: TraceTableRow[];
  fullRows: TraceTableRow[];
}

// Grading
export interface TestCase {
  id: string;
  label: string;
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  expectedOutputs?: string[];
  outputMatchMode?: 'exact' | 'trimmed' | 'contains' | 'lines';
  expectedVars?: Record<string, string>;
  expectedFiles?: Record<string, string[]>;
  hidden?: boolean;
  description?: string;
  regexPattern?: string;
  mustContainKeywords?: string[];
}

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  actualOutput: string[];
  expectedOutput?: string[];
  reason?: string;
  hidden?: boolean;
}

export interface GradeResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
  lint: LintReport;
  execution: ExecutionResult;
  stars: 0 | 1 | 2 | 3;
  lintBlocked: boolean;
}
