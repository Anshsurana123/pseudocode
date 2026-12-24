import { callBuiltin, createSeededRandom, formatValue, formatValueForInspector } from './builtins';
import { BUILTIN_FUNCTIONS } from './lexer';
import { parsePseudocode } from './parser';
import type {
  ArrayValue,
  CallFrameSnapshot,
  ClassMethodDef,
  ClassPropertyDef,
  ExecutionError,
  ExecutionResult,
  ExecutionStep,
  Expr,
  ObjectValue,
  ParamDef,
  PseudoValue,
  RangeBound,
  RecordValue,
  Stmt,
  TypeSpec,
  UserTypeDef,
  VarSnapshot,
  VirtualFileInit,
  VirtualFileState,
} from './types';

export interface RunOptions {
  inputs?: string[];
  initialFiles?: VirtualFileInit[];
  maxSteps?: number;
  maxCallDepth?: number;
  seed?: number;
}

interface Binding {
  cellId: number;
  displayName: string;
  type: TypeSpec;
  isConstant?: boolean;
}

interface Scope {
  name: string;
  bindings: Map<string, Binding>; // lowercase key
  parent: Scope | null;
}

interface RoutineDef {
  kind: 'procedure' | 'function';
  name: string;
  params: ParamDef[];
  returnType?: TypeSpec;
  body: Stmt[];
  line: number;
}

interface ClassRuntimeDef {
  name: string;
  parentName: string | null;
  properties: ClassPropertyDef[];
  methods: Map<string, ClassMethodDef>; // lowercase key
}

class ReturnSignal {
  public value: PseudoValue | null;
  constructor(value: PseudoValue | null) {
    this.value = value;
  }
}

class RuntimeError extends Error {
  public line: number;
  public kind: ExecutionError['kind'];
  public guideRef?: string;
  constructor(line: number, message: string, kind: ExecutionError['kind'] = 'runtime', guideRef?: string) {
    super(message);
    this.line = line;
    this.kind = kind;
    this.guideRef = guideRef;
  }
}

function deepCloneValue(val: PseudoValue): PseudoValue {
  switch (val.kind) {
    case 'array': {
      const data = new Map<string, PseudoValue>();
      val.data.forEach((v, k) => data.set(k, deepCloneValue(v)));
      return {
        kind: 'array',
        dimensions: val.dimensions.map((d) => ({ ...d })),
        elementType: val.elementType,
        data,
      };
    }
    case 'record': {
      const fields = new Map<string, PseudoValue>();
      val.fields.forEach((v, k) => fields.set(k, deepCloneValue(v)));
      return { kind: 'record', typeName: val.typeName, fields };
    }
    case 'date':
      return { kind: 'date', value: { ...val.value } };
    case 'set':
      return {
        kind: 'set',
        typeName: val.typeName,
        elementType: val.elementType,
        elements: val.elements.map(deepCloneValue),
      };
    default:
      return val;
  }
}

function typeSpecToString(t: TypeSpec): string {
  if (t.kind === 'primitive') return t.name;
  if (t.kind === 'named') return t.name;
  const dims = t.dimensions.map((d) => `${d.lower}:${d.upper}`).join(',');
  return `ARRAY[${dims}] OF ${typeSpecToString(t.elementType)}`;
}

function valuesEqual(a: PseudoValue, b: PseudoValue): boolean {
  if (a.kind === 'integer' && b.kind === 'real') return a.value === b.value;
  if (a.kind === 'real' && b.kind === 'integer') return a.value === b.value;
  if (a.kind === 'char' && b.kind === 'string') return a.value === b.value;
  if (a.kind === 'string' && b.kind === 'char') return a.value === b.value;
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'integer':
    case 'real':
      return a.value === (b as typeof a).value;
    case 'char':
    case 'string':
      return a.value === (b as typeof a).value;
    case 'boolean':
      return a.value === (b as typeof a).value;
    case 'date': {
      const bd = (b as typeof a).value;
      return a.value.day === bd.day && a.value.month === bd.month && a.value.year === bd.year;
    }
    case 'enum':
      return a.typeName.toLowerCase() === (b as typeof a).typeName.toLowerCase() && a.ordinal === (b as typeof a).ordinal;
    case 'pointer':
      return a.address === (b as typeof a).address;
    case 'object':
      return a.id === (b as typeof a).id;
    case 'null':
      return true;
    default:
      return false;
  }
}

function compareValues(a: PseudoValue, b: PseudoValue, line: number): number {
  if ((a.kind === 'integer' || a.kind === 'real') && (b.kind === 'integer' || b.kind === 'real')) {
    return a.value - b.value;
  }
  if ((a.kind === 'string' || a.kind === 'char') && (b.kind === 'string' || b.kind === 'char')) {
    return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
  }
  if (a.kind === 'enum' && b.kind === 'enum') {
    if (a.typeName.toLowerCase() !== b.typeName.toLowerCase()) {
      throw new RuntimeError(line, `Cannot compare enum '${a.typeName}' with enum '${b.typeName}'.`, 'type');
    }
    return a.ordinal - b.ordinal;
  }
  if (a.kind === 'date' && b.kind === 'date') {
    const da = a.value.year * 10000 + a.value.month * 100 + a.value.day;
    const db = b.value.year * 10000 + b.value.month * 100 + b.value.day;
    return da - db;
  }
  if (a.kind === 'boolean' && b.kind === 'boolean') {
    return Number(a.value) - Number(b.value);
  }
  throw new RuntimeError(line, `Cannot compare ${a.kind.toUpperCase()} with ${b.kind.toUpperCase()}.`, 'type');
}

function arrayKey(indices: number[]): string {
  return indices.join(',');
}

function parseInputToType(raw: string, targetType: TypeSpec | null, line = 0): PseudoValue {
  const trimmed = raw.trim();
  if (!targetType || targetType.kind === 'primitive') {
    const kind = targetType?.name ?? 'ANY';
    if (kind === 'INTEGER') {
      if (!/^-?\d+$/.test(trimmed)) {
        throw new RuntimeError(line, `INPUT expected INTEGER, got "${raw}".`, 'type');
      }
      return { kind: 'integer', value: parseInt(trimmed, 10) };
    }
    if (kind === 'REAL') {
      const n = Number(trimmed);
      if (trimmed === '' || Number.isNaN(n)) {
        throw new RuntimeError(line, `INPUT expected REAL number, got "${raw}".`, 'type');
      }
      return { kind: 'real', value: n };
    }
    if (kind === 'BOOLEAN') {
      const u = trimmed.toUpperCase();
      if (u === 'TRUE' || u === '1') return { kind: 'boolean', value: true };
      if (u === 'FALSE' || u === '0') return { kind: 'boolean', value: false };
      throw new RuntimeError(line, `INPUT expected BOOLEAN (TRUE/FALSE), got "${raw}".`, 'type');
    }
    if (kind === 'CHAR') {
      return { kind: 'char', value: raw.length > 0 ? raw[0] : '' };
    }
    if (kind === 'STRING') {
      return { kind: 'string', value: raw };
    }
    if (kind === 'DATE') {
      const m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) {
        return {
          kind: 'date',
          value: { day: parseInt(m[1], 10), month: parseInt(m[2], 10), year: parseInt(m[3], 10) },
        };
      }
      throw new RuntimeError(line, `INPUT expected DATE (dd/mm/yyyy), got "${raw}".`, 'type');
    }
    // Untyped / inferred
    if (/^-?\d+$/.test(trimmed)) return { kind: 'integer', value: parseInt(trimmed, 10) };
    if (/^-?\d+\.\d+$/.test(trimmed)) return { kind: 'real', value: parseFloat(trimmed) };
    if (trimmed.toUpperCase() === 'TRUE') return { kind: 'boolean', value: true };
    if (trimmed.toUpperCase() === 'FALSE') return { kind: 'boolean', value: false };
    return { kind: 'string', value: raw };
  }
  return { kind: 'string', value: raw };
}

class Interpreter {
  private cells = new Map<number, PseudoValue>();
  private cellTypes = new Map<number, TypeSpec>();
  private nextCellId = 1;
  private nextObjId = 1;

  private globalScope: Scope = { name: 'main', bindings: new Map(), parent: null };
  private currentScope: Scope;

  private userTypes = new Map<string, UserTypeDef>(); // lowercase key
  private enumMembers = new Map<string, { typeName: string; member: string; ordinal: number }>(); // lowercase key
  private routines = new Map<string, RoutineDef>(); // lowercase key
  private classes = new Map<string, ClassRuntimeDef>(); // lowercase key
  private files = new Map<string, VirtualFileState>(); // lowercase key

  private inputs: string[];
  private inputCursor = 0;
  private outputs: string[] = [];
  private steps: ExecutionStep[] = [];
  private callStack: CallFrameSnapshot[] = [{ name: 'main', line: 1, kind: 'main' }];
  private currentObject: ObjectValue | null = null;
  private currentClass: ClassRuntimeDef | null = null;

  private prevSnapshotMap = new Map<string, string>();
  private stepCount = 0;
  private maxSteps: number;
  private maxCallDepth: number;
  private random: () => number;

  constructor(options: RunOptions = {}) {
    this.currentScope = this.globalScope;
    this.inputs = [...(options.inputs ?? [])];
    this.maxSteps = options.maxSteps ?? 10000;
    this.maxCallDepth = options.maxCallDepth ?? 200;
    this.random = options.seed !== undefined ? createSeededRandom(options.seed) : Math.random;

    for (const f of options.initialFiles ?? []) {
      const records: Record<number, Record<string, string>> = {};
      if (f.records) {
        for (const [addr, rec] of Object.entries(f.records)) {
          const converted: Record<string, string> = {};
          for (const [k, v] of Object.entries(rec)) converted[k] = String(v);
          records[Number(addr)] = converted;
        }
      }
      this.files.set(f.name.toLowerCase(), {
        name: f.name,
        kind: f.kind,
        mode: 'CLOSED',
        lines: [...(f.lines ?? [])],
        readPointer: 0,
        seekPointer: 1,
        records,
      });
    }
  }

  private allocCell(val: PseudoValue, type?: TypeSpec): number {
    const id = this.nextCellId++;
    this.cells.set(id, val);
    if (type) this.cellTypes.set(id, type);
    return id;
  }

  private defaultValueForType(type: TypeSpec, line = 0, visited: Set<string> = new Set()): PseudoValue {
    if (type.kind === 'primitive') {
      switch (type.name) {
        case 'INTEGER':
          return { kind: 'integer', value: 0 };
        case 'REAL':
          return { kind: 'real', value: 0.0 };
        case 'CHAR':
          return { kind: 'char', value: '' };
        case 'STRING':
          return { kind: 'string', value: '' };
        case 'BOOLEAN':
          return { kind: 'boolean', value: false };
        case 'DATE':
          return { kind: 'date', value: { day: 1, month: 1, year: 2000 } };
        default:
          return { kind: 'null' };
      }
    }
    if (type.kind === 'array') {
      let totalElements = 1;
      for (const d of type.dimensions) {
        if (d.lower > d.upper) {
          throw new RuntimeError(
            line,
            `Invalid array bounds [${d.lower}:${d.upper}]: lower bound cannot exceed upper bound.`,
            'runtime'
          );
        }
        const span = d.upper - d.lower + 1;
        totalElements *= span;
        if (totalElements > 50000) {
          throw new RuntimeError(
            line,
            `Array size (${totalElements}) exceeds the maximum allowed limit (50,000 elements).`,
            'runtime'
          );
        }
      }
      const data = new Map<string, PseudoValue>();
      const populate = (dimIdx: number, prefix: number[]) => {
        const d = type.dimensions[dimIdx];
        for (let idx = d.lower; idx <= d.upper; idx++) {
          if (dimIdx === type.dimensions.length - 1) {
            data.set(arrayKey([...prefix, idx]), this.defaultValueForType(type.elementType, line, visited));
          } else {
            populate(dimIdx + 1, [...prefix, idx]);
          }
        }
      };
      populate(0, []);
      return { kind: 'array', dimensions: type.dimensions.map((d) => ({ ...d })), elementType: type.elementType, data };
    }
    // Named user type or class
    const uKey = type.name.toLowerCase();
    const uDef = this.userTypes.get(uKey);
    if (uDef) {
      if (uDef.kind === 'record') {
        if (visited.has(uKey)) {
          throw new RuntimeError(line, `Circular record TYPE definition detected involving '${uDef.name}'.`, 'type');
        }
        const nextVisited = new Set(visited);
        nextVisited.add(uKey);
        const fields = new Map<string, PseudoValue>();
        for (const f of uDef.fields) {
          fields.set(f.name, this.defaultValueForType(f.type, line, nextVisited));
        }
        return { kind: 'record', typeName: uDef.name, fields };
      }
      if (uDef.kind === 'enum') {
        return { kind: 'enum', typeName: uDef.name, member: uDef.values[0] ?? '', ordinal: 0 };
      }
      if (uDef.kind === 'pointer') {
        return { kind: 'pointer', targetType: uDef.targetType, address: null };
      }
      if (uDef.kind === 'set') {
        return { kind: 'set', typeName: uDef.name, elementType: uDef.elementType, elements: [] };
      }
    }
    return { kind: 'null' };
  }

  private lookupBinding(name: string): Binding | null {
    const key = name.toLowerCase();
    let s: Scope | null = this.currentScope;
    while (s) {
      const b = s.bindings.get(key);
      if (b) return b;
      s = s.parent;
    }
    return null;
  }

  private findObjectFieldKey(obj: ObjectValue, name: string): string | null {
    const lower = name.toLowerCase();
    for (const k of obj.fields.keys()) {
      if (k.toLowerCase() === lower) return k;
    }
    return null;
  }

  private findRecordFieldKey(rec: RecordValue, name: string): string | null {
    const lower = name.toLowerCase();
    for (const k of rec.fields.keys()) {
      if (k.toLowerCase() === lower) return k;
    }
    return null;
  }

  private cloneFiles(): VirtualFileState[] {
    const list: VirtualFileState[] = [];
    this.files.forEach((f) => {
      const recCopy: Record<number, Record<string, string>> = {};
      for (const [k, v] of Object.entries(f.records)) {
        recCopy[Number(k)] = { ...v };
      }
      list.push({
        ...f,
        lines: [...f.lines],
        records: recCopy,
      });
    });
    return list;
  }

  private snapshotVariables(): { vars: VarSnapshot[]; changed: string[] } {
    const vars: VarSnapshot[] = [];
    const changed: string[] = [];
    const seen = new Set<string>();

    const collectScope = (scope: Scope, scopeLabel: string) => {
      scope.bindings.forEach((binding) => {
        if (binding.isConstant && scope.parent !== null) return;
        const mapKey = `${scopeLabel}:${binding.displayName}`;
        if (seen.has(mapKey)) return;
        seen.add(mapKey);
        const val = this.cells.get(binding.cellId) ?? { kind: 'null' };
        const formatted = formatValue(val);
        const prev = this.prevSnapshotMap.get(mapKey);
        const isChanged = prev !== undefined ? prev !== formatted : true;
        if (isChanged) changed.push(binding.displayName);
        this.prevSnapshotMap.set(mapKey, formatted);

        const snap: VarSnapshot = {
          name: binding.displayName,
          type: typeSpecToString(binding.type),
          value: formatted,
          scope: scopeLabel,
          changed: isChanged,
        };

        if (val.kind === 'array') {
          snap.isArray = true;
          const vals: Record<string, string> = {};
          val.data.forEach((v, k) => {
            vals[k] = formatValue(v);
          });
          snap.arrayData = { dims: val.dimensions, values: vals };
        } else if (val.kind === 'record') {
          snap.isRecord = true;
          const rf: Record<string, string> = {};
          val.fields.forEach((v, k) => {
            rf[k] = formatValueForInspector(v);
          });
          snap.recordFields = rf;
        } else if (val.kind === 'object') {
          snap.isObject = true;
          snap.objectClass = val.className;
          const rf: Record<string, string> = {};
          val.fields.forEach((v, k) => {
            rf[k] = formatValueForInspector(v);
          });
          snap.recordFields = rf;
        } else if (val.kind === 'pointer') {
          snap.isPointer = true;
          snap.pointerTarget = val.address === null ? null : val.label ?? `#${val.address}`;
        }

        vars.push(snap);
      });
    };

    // Show current local scope first if inside a routine, then global
    if (this.currentScope !== this.globalScope) {
      collectScope(this.currentScope, this.currentScope.name);
    }
    collectScope(this.globalScope, 'global');

    return { vars, changed };
  }

  private formatLValueNames(target: Expr): string[] {
    if (target.kind === 'ident') return [target.name];
    if (target.kind === 'index') {
      const root = target.target.kind === 'ident' ? target.target.name : null;
      if (root) {
        try {
          const idxs = target.indices.map((e) => formatValue(this.evalExpr(e))).join(',');
          return [root, `${root}[${idxs}]`];
        } catch {
          return [root];
        }
      }
    }
    if (target.kind === 'member' && target.target.kind === 'ident') {
      return [target.target.name, `${target.target.name}.${target.member}`];
    }
    return [];
  }

  private recordStep(
    line: number,
    label: string,
    newOutput: string | null = null,
    error?: string,
    forcedChanged?: string[]
  ): void {
    this.stepCount++;
    if (this.stepCount > this.maxSteps) {
      throw new RuntimeError(
        line,
        `Execution halted after ${this.maxSteps} steps (possible infinite loop).`,
        'timeout'
      );
    }
    const { vars, changed } = this.snapshotVariables();
    if (forcedChanged) {
      for (const name of forcedChanged) {
        if (!changed.some((c) => c.toLowerCase() === name.toLowerCase())) {
          changed.push(name);
        }
      }
    }
    this.steps.push({
      stepIndex: this.steps.length,
      line,
      statementLabel: label,
      outputs: [...this.outputs],
      newOutput,
      variables: vars,
      changedVars: changed,
      callStack: this.callStack.map((f) => ({ ...f })),
      files: this.cloneFiles(),
      error,
    });
  }

  public run(statements: Stmt[]): ExecutionResult {
    // Hoist definitions so procedures/functions/types/classes can be called before or after declaration
    for (const stmt of statements) {
      if (stmt.kind === 'procedure') {
        this.routines.set(stmt.name.toLowerCase(), {
          kind: 'procedure',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          line: stmt.line,
        });
      } else if (stmt.kind === 'function') {
        this.routines.set(stmt.name.toLowerCase(), {
          kind: 'function',
          name: stmt.name,
          params: stmt.params,
          returnType: stmt.returnType,
          body: stmt.body,
          line: stmt.line,
        });
      } else if (stmt.kind === 'class') {
        const methods = new Map<string, ClassMethodDef>();
        for (const m of stmt.methods) methods.set(m.name.toLowerCase(), m);
        this.classes.set(stmt.name.toLowerCase(), {
          name: stmt.name,
          parentName: stmt.parentName,
          properties: stmt.properties,
          methods,
        });
      }
    }

    const errors: ExecutionError[] = [];
    try {
      for (const stmt of statements) {
        if (stmt.kind === 'procedure' || stmt.kind === 'function' || stmt.kind === 'class') {
          continue;
        }
        this.execStmt(stmt);
      }
    } catch (err) {
      if (err instanceof ReturnSignal) {
        errors.push({ line: 0, message: 'RETURN statement used outside a FUNCTION.', kind: 'runtime' });
      } else if (err instanceof RuntimeError) {
        errors.push({ line: err.line, message: err.message, kind: err.kind, guideRef: err.guideRef });
        this.steps.push({
          stepIndex: this.steps.length,
          line: err.line,
          statementLabel: 'ERROR',
          outputs: [...this.outputs],
          newOutput: null,
          variables: this.snapshotVariables().vars,
          changedVars: [],
          callStack: this.callStack.map((f) => ({ ...f })),
          files: this.cloneFiles(),
          error: err.message,
        });
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push({ line: 0, message: msg, kind: 'runtime' });
      }
    }

    const unclosedFiles: string[] = [];
    this.files.forEach((f) => {
      if (f.mode !== 'CLOSED') unclosedFiles.push(f.name);
    });

    const finalVars = this.snapshotVariables().vars.map((v) => ({ ...v, changed: false }));
    return {
      ok: errors.length === 0,
      outputs: [...this.outputs],
      steps: this.steps,
      errors,
      finalVariables: finalVars,
      finalFiles: this.cloneFiles(),
      unclosedFiles,
      remainingInputs: this.inputs.slice(this.inputCursor),
      totalSteps: this.steps.length,
    };
  }

  private execBlock(stmts: Stmt[]): void {
    for (const s of stmts) {
      this.execStmt(s);
    }
  }

  private execStmt(stmt: Stmt): void {
    switch (stmt.kind) {
      case 'declare': {
        for (const name of stmt.names) {
          const val = this.defaultValueForType(stmt.type, stmt.line);
          const cellId = this.allocCell(val, stmt.type);
          this.currentScope.bindings.set(name.toLowerCase(), {
            cellId,
            displayName: name,
            type: stmt.type,
          });
        }
        this.recordStep(stmt.line, `DECLARE ${stmt.names.join(', ')}`);
        break;
      }

      case 'constant': {
        const val = this.evalExpr(stmt.value);
        const type: TypeSpec =
          val.kind === 'integer'
            ? { kind: 'primitive', name: 'INTEGER' }
            : val.kind === 'real'
              ? { kind: 'primitive', name: 'REAL' }
              : val.kind === 'char'
                ? { kind: 'primitive', name: 'CHAR' }
                : val.kind === 'string'
                  ? { kind: 'primitive', name: 'STRING' }
                  : val.kind === 'boolean'
                    ? { kind: 'primitive', name: 'BOOLEAN' }
                    : val.kind === 'date'
                      ? { kind: 'primitive', name: 'DATE' }
                      : { kind: 'primitive', name: 'ANY' };
        const cellId = this.allocCell(val, type);
        this.currentScope.bindings.set(stmt.name.toLowerCase(), {
          cellId,
          displayName: stmt.name,
          type,
          isConstant: true,
        });
        this.recordStep(stmt.line, `CONSTANT ${stmt.name}`);
        break;
      }

      case 'type': {
        this.userTypes.set(stmt.def.name.toLowerCase(), stmt.def);
        if (stmt.def.kind === 'enum') {
          stmt.def.values.forEach((m, idx) => {
            this.enumMembers.set(m.toLowerCase(), {
              typeName: stmt.def.name,
              member: m,
              ordinal: idx,
            });
          });
        }
        this.recordStep(stmt.line, `TYPE ${stmt.def.name}`);
        break;
      }

      case 'defineSet': {
        const uDef = this.userTypes.get(stmt.setType.toLowerCase());
        const elemType: TypeSpec =
          uDef && uDef.kind === 'set' ? uDef.elementType : { kind: 'primitive', name: 'ANY' };
        const elements = stmt.elements.map((e) => this.evalExpr(e));
        const val: PseudoValue = {
          kind: 'set',
          typeName: stmt.setType,
          elementType: elemType,
          elements,
        };
        const setTypeSpec: TypeSpec = { kind: 'named', name: stmt.setType };
        const cellId = this.allocCell(val, setTypeSpec);
        this.currentScope.bindings.set(stmt.name.toLowerCase(), {
          cellId,
          displayName: stmt.name,
          type: setTypeSpec,
        });
        this.recordStep(stmt.line, `DEFINE ${stmt.name}`);
        break;
      }

      case 'sliceAssign': {
        throw new RuntimeError(
          stmt.line,
          `Array slice assignment (${stmt.target}[... TO ...]) is NOT allowed in Cambridge 9618 pseudocode. Use a FOR loop to assign elements individually.`,
          'guide',
          'Guide §3.2, p. 11'
        );
      }

      case 'assign': {
        const val = this.evalExpr(stmt.value);
        this.assignLValue(stmt.target, val, stmt.line);
        this.recordStep(stmt.line, `ASSIGN ${formatValue(val)}`, null, undefined, this.formatLValueNames(stmt.target));
        break;
      }

      case 'input': {
        if (this.inputCursor >= this.inputs.length) {
          throw new RuntimeError(
            stmt.line,
            'Program requested INPUT, but no more input values were provided in the Input Queue.',
            'runtime'
          );
        }
        const raw = this.inputs[this.inputCursor++];
        const targetType = this.getLValueType(stmt.target);
        const val = parseInputToType(raw, targetType, stmt.line);
        this.assignLValue(stmt.target, val, stmt.line);
        this.recordStep(stmt.line, `INPUT → ${formatValue(val)}`, null, undefined, this.formatLValueNames(stmt.target));
        break;
      }

      case 'output': {
        const parts = stmt.values.map((e) => formatValue(this.evalExpr(e)));
        const lineOut = parts.join('');
        this.outputs.push(lineOut);
        this.recordStep(stmt.line, `OUTPUT`, lineOut);
        break;
      }

      case 'if': {
        const cond = this.evalBool(stmt.condition, stmt.line);
        this.recordStep(stmt.line, `IF → ${cond ? 'TRUE' : 'FALSE'}`);
        if (cond) {
          this.execBlock(stmt.thenBranch);
        } else if (stmt.elseBranch.length > 0) {
          this.execBlock(stmt.elseBranch);
        }
        break;
      }

      case 'case': {
        const subject = this.evalExpr(stmt.expr);
        this.recordStep(stmt.line, `CASE OF ${formatValue(subject)}`);
        for (const branch of stmt.branches) {
          if (branch.kind === 'otherwise') {
            this.execBlock(branch.body);
            break;
          }
          if (branch.kind === 'single' && branch.value) {
            const v = this.evalExpr(branch.value);
            if (valuesEqual(subject, v)) {
              this.execBlock(branch.body);
              break;
            }
          }
          if (branch.kind === 'range' && branch.value && branch.rangeEnd) {
            const lo = this.evalExpr(branch.value);
            const hi = this.evalExpr(branch.rangeEnd);
            if (compareValues(subject, lo, branch.line) >= 0 && compareValues(subject, hi, branch.line) <= 0) {
              this.execBlock(branch.body);
              break;
            }
          }
        }
        break;
      }

      case 'for': {
        const startV = this.evalInt(stmt.start, stmt.line);
        const endV = this.evalInt(stmt.end, stmt.line);
        const stepV = stmt.step ? this.evalInt(stmt.step, stmt.line) : 1;
        if (stepV === 0) {
          throw new RuntimeError(stmt.line, 'FOR loop STEP cannot be 0.', 'runtime');
        }
        let binding = this.lookupBinding(stmt.varName);
        if (binding) {
          if (binding.isConstant) {
            throw new RuntimeError(stmt.line, `Cannot use CONSTANT '${binding.displayName}' as a FOR loop counter.`, 'guide', 'Guide §2.5');
          }
          if (binding.type.kind !== 'primitive' || (binding.type.name !== 'INTEGER' && binding.type.name !== 'ANY')) {
            throw new RuntimeError(
              stmt.line,
              `FOR loop counter '${binding.displayName}' must be INTEGER, got ${typeSpecToString(binding.type)}.`,
              'type',
              'Guide §7.1, p. 20'
            );
          }
        } else {
          // Auto-create in current scope so runner works even if user forgot DECLARE (linter still catches it!)
          const intType: TypeSpec = { kind: 'primitive', name: 'INTEGER' };
          const cellId = this.allocCell({ kind: 'integer', value: startV }, intType);
          binding = {
            cellId,
            displayName: stmt.varName,
            type: intType,
          };
          this.currentScope.bindings.set(stmt.varName.toLowerCase(), binding);
        }

        let current = startV;
        const shouldContinue = () => (stepV > 0 ? current <= endV : current >= endV);
        while (shouldContinue()) {
          this.cells.set(binding.cellId, { kind: 'integer', value: current });
          this.recordStep(stmt.line, `FOR ${stmt.varName} = ${current}`, null, undefined, [binding.displayName]);
          this.execBlock(stmt.body);
          current += stepV;
        }
        break;
      }

      case 'repeat': {
        do {
          this.recordStep(stmt.line, 'REPEAT');
          this.execBlock(stmt.body);
          const done = this.evalBool(stmt.until, stmt.endLine);
          this.recordStep(stmt.endLine, `UNTIL → ${done ? 'TRUE' : 'FALSE'}`);
          if (done) break;
        } while (true);
        break;
      }

      case 'while': {
        while (true) {
          const cond = this.evalBool(stmt.condition, stmt.line);
          this.recordStep(stmt.line, `WHILE → ${cond ? 'TRUE' : 'FALSE'}`);
          if (!cond) break;
          this.execBlock(stmt.body);
        }
        break;
      }

      case 'procedure':
      case 'function':
      case 'class':
        // Already hoisted
        break;

      case 'call': {
        this.invokeCallable(stmt.callee, stmt.args, stmt.line, stmt.hasCallKeyword, true);
        break;
      }

      case 'return': {
        const val = stmt.value ? this.evalExpr(stmt.value) : null;
        this.recordStep(stmt.line, val ? `RETURN ${formatValue(val)}` : 'RETURN');
        throw new ReturnSignal(val);
      }

      case 'openfile': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const key = fileName.toLowerCase();
        let f = this.files.get(key);
        if (!f) {
          if (stmt.mode === 'READ') {
            throw new RuntimeError(stmt.line, `File "${fileName}" does not exist for READ.`, 'runtime');
          }
          f = {
            name: fileName,
            kind: stmt.mode === 'RANDOM' ? 'random' : 'text',
            mode: stmt.mode,
            lines: [],
            readPointer: 0,
            seekPointer: 1,
            records: {},
          };
          this.files.set(key, f);
        } else {
          if (f.mode !== 'CLOSED') {
            throw new RuntimeError(stmt.line, `File "${fileName}" is already open in ${f.mode} mode.`, 'guide', 'Guide §9.1');
          }
          f.mode = stmt.mode;
          if (stmt.mode === 'WRITE') {
            f.lines = [];
            f.readPointer = 0;
          } else if (stmt.mode === 'READ') {
            f.readPointer = 0;
          } else if (stmt.mode === 'RANDOM') {
            f.kind = 'random';
            f.seekPointer = 1;
          }
        }
        this.recordStep(stmt.line, `OPENFILE "${fileName}" FOR ${stmt.mode}`);
        break;
      }

      case 'closefile': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || f.mode === 'CLOSED') {
          throw new RuntimeError(stmt.line, `Cannot CLOSEFILE "${fileName}" — file is not currently open.`, 'runtime');
        }
        f.mode = 'CLOSED';
        this.recordStep(stmt.line, `CLOSEFILE "${fileName}"`);
        break;
      }

      case 'readfile': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || f.mode !== 'READ') {
          throw new RuntimeError(stmt.line, `File "${fileName}" must be opened FOR READ before READFILE.`, 'runtime');
        }
        if (f.readPointer >= f.lines.length) {
          throw new RuntimeError(stmt.line, `Cannot READFILE past EOF("${fileName}").`, 'runtime');
        }
        const lineText = f.lines[f.readPointer++];
        this.assignLValue(stmt.target, { kind: 'string', value: lineText }, stmt.line);
        this.recordStep(stmt.line, `READFILE "${fileName}" → "${lineText}"`, null, undefined, this.formatLValueNames(stmt.target));
        break;
      }

      case 'writefile': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || (f.mode !== 'WRITE' && f.mode !== 'APPEND')) {
          throw new RuntimeError(stmt.line, `File "${fileName}" must be opened FOR WRITE or APPEND before WRITEFILE.`, 'runtime');
        }
        const data = formatValue(this.evalExpr(stmt.value));
        f.lines.push(data);
        this.recordStep(stmt.line, `WRITEFILE "${fileName}", "${data}"`);
        break;
      }

      case 'seek': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || f.mode !== 'RANDOM') {
          throw new RuntimeError(stmt.line, `File "${fileName}" must be opened FOR RANDOM before SEEK.`, 'runtime');
        }
        const addr = this.evalInt(stmt.address, stmt.line);
        f.seekPointer = addr;
        this.recordStep(stmt.line, `SEEK "${fileName}", ${addr}`);
        break;
      }

      case 'getrecord': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || f.mode !== 'RANDOM') {
          throw new RuntimeError(stmt.line, `File "${fileName}" must be opened FOR RANDOM before GETRECORD.`, 'runtime');
        }
        const targetType = this.getLValueType(stmt.target);
        const rawRec = f.records[f.seekPointer];
        const recVal = targetType ? this.defaultValueForType(targetType, stmt.line) : { kind: 'record' as const, typeName: 'Record', fields: new Map() };
        if (rawRec && recVal.kind === 'record') {
          const recDef = this.userTypes.get(recVal.typeName.toLowerCase());
          for (const [fieldName, fieldStr] of Object.entries(rawRec)) {
            const k = this.findRecordFieldKey(recVal, fieldName) ?? fieldName;
            let fType: TypeSpec | null = null;
            if (recDef && recDef.kind === 'record') {
              const fDef = recDef.fields.find((fd) => fd.name.toLowerCase() === k.toLowerCase());
              if (fDef) fType = fDef.type;
            }
            recVal.fields.set(k, parseInputToType(fieldStr, fType, stmt.line));
          }
        }
        this.assignLValue(stmt.target, recVal, stmt.line);
        this.recordStep(stmt.line, `GETRECORD "${fileName}" @${f.seekPointer}`, null, undefined, this.formatLValueNames(stmt.target));
        break;
      }

      case 'putrecord': {
        const fileName = this.evalFileName(stmt.file, stmt.line);
        const f = this.files.get(fileName.toLowerCase());
        if (!f || f.mode !== 'RANDOM') {
          throw new RuntimeError(stmt.line, `File "${fileName}" must be opened FOR RANDOM before PUTRECORD.`, 'runtime');
        }
        const val = this.evalExpr(stmt.value);
        if (val.kind === 'record') {
          const serialized: Record<string, string> = {};
          val.fields.forEach((fv, fk) => {
            serialized[fk] = formatValue(fv);
          });
          f.records[f.seekPointer] = serialized;
        } else {
          f.records[f.seekPointer] = { Value: formatValue(val) };
        }
        this.recordStep(stmt.line, `PUTRECORD "${fileName}" @${f.seekPointer}`);
        break;
      }

      case 'exprStmt': {
        this.evalExpr(stmt.expr);
        break;
      }
    }
  }

  private evalFileName(expr: Expr, line: number): string {
    const v = this.evalExpr(expr);
    if (v.kind === 'string' || v.kind === 'char') return v.value;
    throw new RuntimeError(line, `File identifier must be a STRING, got ${v.kind.toUpperCase()}.`, 'type');
  }

  private getLValueType(expr: Expr): TypeSpec | null {
    if (expr.kind === 'ident') {
      const b = this.lookupBinding(expr.name);
      if (b) return b.type;
      return null;
    }
    if (expr.kind === 'index') {
      const t = this.getLValueType(expr.target);
      if (t && t.kind === 'array') return t.elementType;
    }
    if (expr.kind === 'member') {
      const objType = this.getLValueType(expr.target);
      if (objType && objType.kind === 'named') {
        const uDef = this.userTypes.get(objType.name.toLowerCase());
        if (uDef && uDef.kind === 'record') {
          const field = uDef.fields.find((f) => f.name.toLowerCase() === expr.member.toLowerCase());
          if (field) return field.type;
        }
      }
    }
    return null;
  }

  private assignLValue(target: Expr, value: PseudoValue, line: number): void {
    const cloned = deepCloneValue(value);

    // Simple identifier (variable or current object property)
    if (target.kind === 'ident') {
      const b = this.lookupBinding(target.name);
      if (b) {
        if (b.isConstant) {
          throw new RuntimeError(line, `Cannot reassign CONSTANT '${b.displayName}'.`, 'guide', 'Guide §2.5');
        }
        // Enforce strict type checking on assignment
        this.cells.set(b.cellId, this.coerceForType(cloned, b.type, line));
        return;
      }
      // Check current object's properties inside class method
      if (this.currentObject) {
        const fKey = this.findObjectFieldKey(this.currentObject, target.name);
        if (fKey) {
          const fType = this.currentObject.fieldTypes?.get(fKey);
          this.currentObject.fields.set(fKey, fType ? this.coerceForType(cloned, fType, line) : cloned);
          return;
        }
      }
      // Implicitly create variable so beginners can still run code while Linter flags missing DECLARE
      const inferred: TypeSpec =
        cloned.kind === 'integer'
          ? { kind: 'primitive', name: 'INTEGER' }
          : cloned.kind === 'real'
            ? { kind: 'primitive', name: 'REAL' }
            : cloned.kind === 'char'
              ? { kind: 'primitive', name: 'CHAR' }
              : cloned.kind === 'string'
                ? { kind: 'primitive', name: 'STRING' }
                : cloned.kind === 'boolean'
                  ? { kind: 'primitive', name: 'BOOLEAN' }
                  : cloned.kind === 'date'
                    ? { kind: 'primitive', name: 'DATE' }
                    : cloned.kind === 'object'
                      ? { kind: 'named', name: cloned.className }
                      : { kind: 'primitive', name: 'ANY' };
      const cellId = this.allocCell(cloned, inferred);
      this.currentScope.bindings.set(target.name.toLowerCase(), {
        cellId,
        displayName: target.name,
        type: inferred,
      });
      return;
    }

    // Dereference assignment: Ptr^ ← value
    if (target.kind === 'deref') {
      const ptr = this.evalExpr(target.operand);
      if (ptr.kind !== 'pointer') {
        throw new RuntimeError(line, `Cannot dereference non-pointer value of type ${ptr.kind.toUpperCase()}.`, 'type');
      }
      if (ptr.address === null) {
        throw new RuntimeError(line, 'Null pointer dereference.', 'runtime');
      }
      const targetType = this.cellTypes.get(ptr.address);
      this.cells.set(ptr.address, targetType ? this.coerceForType(cloned, targetType, line) : cloned);
      return;
    }

    // Array element assignment: Arr[i] ← value / Grid[r, c] ← value
    if (target.kind === 'index') {
      const arr = this.evalExpr(target.target);
      if (arr.kind !== 'array') {
        throw new RuntimeError(line, `Cannot index non-array value of type ${arr.kind.toUpperCase()}.`, 'type');
      }
      if (target.indices.length !== arr.dimensions.length) {
        throw new RuntimeError(
          line,
          `Array expects ${arr.dimensions.length} index(es), got ${target.indices.length}.`,
          'runtime'
        );
      }
      const idxs = target.indices.map((e, i) => {
        const n = this.evalInt(e, line);
        const dim = arr.dimensions[i];
        if (n < dim.lower || n > dim.upper) {
          throw new RuntimeError(
            line,
            `Array index ${n} out of bounds [${dim.lower}:${dim.upper}].`,
            'runtime'
          );
        }
        return n;
      });
      arr.data.set(arrayKey(idxs), this.coerceForType(cloned, arr.elementType, line));
      return;
    }

    // Record / Object field assignment: Pupil.LastName ← "Ali"
    if (target.kind === 'member') {
      const owner = this.evalExpr(target.target);
      if (owner.kind === 'record') {
        const k = this.findRecordFieldKey(owner, target.member);
        if (!k) {
          throw new RuntimeError(line, `Record '${owner.typeName}' has no field '${target.member}'.`, 'runtime');
        }
        const recDef = this.userTypes.get(owner.typeName.toLowerCase());
        let fieldType: TypeSpec | undefined;
        if (recDef && recDef.kind === 'record') {
          fieldType = recDef.fields.find((fd) => fd.name.toLowerCase() === k.toLowerCase())?.type;
        }
        owner.fields.set(k, fieldType ? this.coerceForType(cloned, fieldType, line) : cloned);
        return;
      }
      if (owner.kind === 'object') {
        const k = this.findObjectFieldKey(owner, target.member);
        if (!k) {
          throw new RuntimeError(line, `Object of class '${owner.className}' has no property '${target.member}'.`, 'runtime');
        }
        const vis = owner.fieldVisibility.get(k) ?? 'PUBLIC';
        if (vis === 'PRIVATE' && this.currentObject?.id !== owner.id) {
          throw new RuntimeError(
            line,
            `Cannot access PRIVATE property '${k}' of class '${owner.className}' from outside the class.`,
            'guide',
            'Guide §10.1, p. 28'
          );
        }
        const fType = owner.fieldTypes?.get(k);
        owner.fields.set(k, fType ? this.coerceForType(cloned, fType, line) : cloned);
        return;
      }
      throw new RuntimeError(line, `Cannot access field '.${target.member}' on ${owner.kind.toUpperCase()}.`, 'type');
    }

    throw new RuntimeError(line, 'Invalid assignment target.', 'syntax');
  }

  private typeSpecsCompatible(a: TypeSpec, b: TypeSpec): boolean {
    if (a.kind === 'primitive' && a.name === 'ANY') return true;
    if (b.kind === 'primitive' && b.name === 'ANY') return true;
    if (a.kind !== b.kind) return false;
    if (a.kind === 'primitive' && b.kind === 'primitive') return a.name === b.name;
    if (a.kind === 'named' && b.kind === 'named') return a.name.toLowerCase() === b.name.toLowerCase();
    if (a.kind === 'array' && b.kind === 'array') {
      if (a.dimensions.length !== b.dimensions.length) return false;
      for (let i = 0; i < a.dimensions.length; i++) {
        if (a.dimensions[i].lower !== b.dimensions[i].lower || a.dimensions[i].upper !== b.dimensions[i].upper) {
          return false;
        }
      }
      return this.typeSpecsCompatible(a.elementType, b.elementType);
    }
    return false;
  }

  private isSubclassOrSame(actualClassName: string, targetClassName: string): boolean {
    const targetLower = targetClassName.toLowerCase();
    let cur: string | null = actualClassName.toLowerCase();
    const visited = new Set<string>();
    while (cur && !visited.has(cur)) {
      if (cur === targetLower) return true;
      visited.add(cur);
      cur = this.classes.get(cur)?.parentName?.toLowerCase() ?? null;
    }
    return false;
  }

  private coerceForType(val: PseudoValue, type: TypeSpec, line = 0): PseudoValue {
    if (type.kind === 'primitive' && type.name !== 'ANY') {
      switch (type.name) {
        case 'INTEGER':
          if (val.kind === 'integer') return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to INTEGER.`, 'type');
        case 'REAL':
          if (val.kind === 'real') return val;
          if (val.kind === 'integer') return { kind: 'real', value: val.value };
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to REAL.`, 'type');
        case 'STRING':
          if (val.kind === 'string') return val;
          if (val.kind === 'char') return { kind: 'string', value: val.value };
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to STRING.`, 'type');
        case 'CHAR':
          if (val.kind === 'char') return val;
          if (val.kind === 'string' && val.value.length === 1) return { kind: 'char', value: val.value };
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to CHAR (must be a single character).`, 'type');
        case 'BOOLEAN':
          if (val.kind === 'boolean') return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to BOOLEAN.`, 'type');
        case 'DATE':
          if (val.kind === 'date') return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to DATE.`, 'type');
      }
    }
    if (type.kind === 'array') {
      if (val.kind !== 'array') {
        throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to ${typeSpecToString(type)}.`, 'type');
      }
      if (val.dimensions.length !== type.dimensions.length) {
        throw new RuntimeError(
          line,
          `Type mismatch: array dimensions differ (${val.dimensions.length}D vs ${type.dimensions.length}D).`,
          'type'
        );
      }
      for (let i = 0; i < type.dimensions.length; i++) {
        if (val.dimensions[i].lower !== type.dimensions[i].lower || val.dimensions[i].upper !== type.dimensions[i].upper) {
          throw new RuntimeError(
            line,
            `Type mismatch: array bounds [${val.dimensions[i].lower}:${val.dimensions[i].upper}] do not match [${type.dimensions[i].lower}:${type.dimensions[i].upper}].`,
            'type'
          );
        }
      }
      if (!this.typeSpecsCompatible(type.elementType, val.elementType)) {
        throw new RuntimeError(
          line,
          `Type mismatch: array element type ${typeSpecToString(val.elementType)} does not match ${typeSpecToString(type.elementType)}.`,
          'type'
        );
      }
      return val;
    }
    if (type.kind === 'named') {
      const lower = type.name.toLowerCase();
      const uDef = this.userTypes.get(lower);
      if (uDef) {
        if (uDef.kind === 'record') {
          if (val.kind === 'record' && val.typeName.toLowerCase() === lower) return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to record type '${uDef.name}'.`, 'type');
        }
        if (uDef.kind === 'enum') {
          if (val.kind === 'enum' && val.typeName.toLowerCase() === lower) return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to enum type '${uDef.name}'.`, 'type');
        }
        if (uDef.kind === 'set') {
          if (val.kind === 'set' && val.typeName.toLowerCase() === lower) return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to set type '${uDef.name}'.`, 'type');
        }
        if (uDef.kind === 'pointer') {
          if (val.kind === 'pointer') return val;
          throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind.toUpperCase()} to pointer type '${uDef.name}'.`, 'type');
        }
      }
      const cls = this.classes.get(lower);
      if (cls) {
        if (val.kind === 'null') return val;
        if (val.kind === 'object' && this.isSubclassOrSame(val.className, cls.name)) return val;
        throw new RuntimeError(line, `Type mismatch: cannot assign ${val.kind === 'object' ? val.className : val.kind.toUpperCase()} to class '${cls.name}'.`, 'type');
      }
    }
    return val;
  }

  private resolveAddress(expr: Expr): number | null {
    if (expr.kind === 'ident') {
      const b = this.lookupBinding(expr.name);
      return b ? b.cellId : null;
    }
    return null;
  }

  private evalBool(expr: Expr, line: number): boolean {
    const v = this.evalExpr(expr);
    if (v.kind !== 'boolean') {
      throw new RuntimeError(line, `Expected BOOLEAN condition, got ${v.kind.toUpperCase()}.`, 'type');
    }
    return v.value;
  }

  private evalInt(expr: Expr, line: number): number {
    const v = this.evalExpr(expr);
    if (v.kind === 'integer') return Math.trunc(v.value);
    if (v.kind === 'real' && Number.isInteger(v.value)) return v.value;
    throw new RuntimeError(line, `Expected INTEGER value, got ${v.kind.toUpperCase()}.`, 'type');
  }

  private evalExpr(expr: Expr): PseudoValue {
    switch (expr.kind) {
      case 'literal':
        return deepCloneValue(expr.value);

      case 'ident': {
        const b = this.lookupBinding(expr.name);
        if (b) {
          return this.cells.get(b.cellId) ?? { kind: 'null' };
        }
        // Check active object property
        if (this.currentObject) {
          const fk = this.findObjectFieldKey(this.currentObject, expr.name);
          if (fk) return this.currentObject.fields.get(fk) ?? { kind: 'null' };
        }
        // Check enum member literal
        const enumMem = this.enumMembers.get(expr.name.toLowerCase());
        if (enumMem) {
          return {
            kind: 'enum',
            typeName: enumMem.typeName,
            member: enumMem.member,
            ordinal: enumMem.ordinal,
          };
        }
        throw new RuntimeError(expr.line, `Identifier '${expr.name}' is not declared or defined.`, 'runtime');
      }

      case 'index': {
        const arr = this.evalExpr(expr.target);
        if (arr.kind !== 'array') {
          throw new RuntimeError(expr.line, `Cannot index non-array of type ${arr.kind.toUpperCase()}.`, 'type');
        }
        if (expr.indices.length !== arr.dimensions.length) {
          throw new RuntimeError(
            expr.line,
            `Array expects ${arr.dimensions.length} index(es), got ${expr.indices.length}.`,
            'runtime'
          );
        }
        const idxs = expr.indices.map((e, i) => {
          const n = this.evalInt(e, expr.line);
          const dim = arr.dimensions[i];
          if (n < dim.lower || n > dim.upper) {
            throw new RuntimeError(
              expr.line,
              `Array index ${n} out of bounds [${dim.lower}:${dim.upper}].`,
              'runtime'
            );
          }
          return n;
        });
        return arr.data.get(arrayKey(idxs)) ?? { kind: 'null' };
      }

      case 'member': {
        const owner = this.evalExpr(expr.target);
        if (owner.kind === 'record') {
          const k = this.findRecordFieldKey(owner, expr.member);
          if (!k) throw new RuntimeError(expr.line, `Record '${owner.typeName}' has no field '${expr.member}'.`, 'runtime');
          return owner.fields.get(k) ?? { kind: 'null' };
        }
        if (owner.kind === 'object') {
          const k = this.findObjectFieldKey(owner, expr.member);
          if (!k) throw new RuntimeError(expr.line, `Object '${owner.className}' has no property '${expr.member}'.`, 'runtime');
          const vis = owner.fieldVisibility.get(k) ?? 'PUBLIC';
          if (vis === 'PRIVATE' && this.currentObject?.id !== owner.id) {
            throw new RuntimeError(
              expr.line,
              `Cannot access PRIVATE property '${k}' of class '${owner.className}'.`,
              'guide',
              'Guide §10.1, p. 28'
            );
          }
          return owner.fields.get(k) ?? { kind: 'null' };
        }
        throw new RuntimeError(expr.line, `Cannot access '.${expr.member}' on ${owner.kind.toUpperCase()}.`, 'type');
      }

      case 'unary': {
        if (expr.op === '^') {
          const cellId = this.resolveAddress(expr.operand);
          if (cellId === null) {
            throw new RuntimeError(expr.line, 'Address-of operator ^ requires a declared variable.', 'runtime');
          }
          const label = expr.operand.kind === 'ident' ? expr.operand.name : undefined;
          return {
            kind: 'pointer',
            targetType: { kind: 'primitive', name: 'ANY' },
            address: cellId,
            label,
          };
        }
        const v = this.evalExpr(expr.operand);
        if (expr.op === '-') {
          if (v.kind === 'integer') return { kind: 'integer', value: -v.value };
          if (v.kind === 'real') return { kind: 'real', value: -v.value };
          throw new RuntimeError(expr.line, `Unary '-' expects number, got ${v.kind.toUpperCase()}.`, 'type');
        }
        if (expr.op === '+') {
          if (v.kind === 'integer' || v.kind === 'real') return v;
          throw new RuntimeError(expr.line, `Unary '+' expects number, got ${v.kind.toUpperCase()}.`, 'type');
        }
        if (expr.op === 'NOT') {
          if (v.kind !== 'boolean') {
            throw new RuntimeError(expr.line, `NOT expects BOOLEAN, got ${v.kind.toUpperCase()}.`, 'type');
          }
          return { kind: 'boolean', value: !v.value };
        }
        return v;
      }

      case 'deref': {
        const ptr = this.evalExpr(expr.operand);
        if (ptr.kind !== 'pointer') {
          throw new RuntimeError(expr.line, `Cannot dereference non-pointer type ${ptr.kind.toUpperCase()}.`, 'type');
        }
        if (ptr.address === null) {
          throw new RuntimeError(expr.line, 'Null pointer dereference.', 'runtime');
        }
        return this.cells.get(ptr.address) ?? { kind: 'null' };
      }

      case 'binary': {
        // Short-circuit logic operators
        if (expr.op === 'AND') {
          const l = this.evalBool(expr.left, expr.line);
          if (!l) return { kind: 'boolean', value: false };
          return { kind: 'boolean', value: this.evalBool(expr.right, expr.line) };
        }
        if (expr.op === 'OR') {
          const l = this.evalBool(expr.left, expr.line);
          if (l) return { kind: 'boolean', value: true };
          return { kind: 'boolean', value: this.evalBool(expr.right, expr.line) };
        }

        const l = this.evalExpr(expr.left);
        const r = this.evalExpr(expr.right);

        switch (expr.op) {
          case '&': {
            if (
              (l.kind !== 'string' && l.kind !== 'char') ||
              (r.kind !== 'string' && r.kind !== 'char')
            ) {
              throw new RuntimeError(
                expr.line,
                `Operator '&' expects STRING or CHAR operands (got ${l.kind.toUpperCase()} & ${r.kind.toUpperCase()}). Use NUM_TO_STR() to convert numbers.`,
                'type',
                'Guide §5.5, p. 17'
              );
            }
            return { kind: 'string', value: l.value + r.value };
          }
          case '+': {
            if ((l.kind === 'string' || l.kind === 'char') && (r.kind === 'string' || r.kind === 'char')) {
              throw new RuntimeError(
                expr.line,
                "Cannot use '+' to join strings in Cambridge 9618 pseudocode — use '&' instead!",
                'guide',
                'Guide §5.5, p. 17'
              );
            }
            // Enum ordinal arithmetic (Guide p. 14: NextSeason ← MyPointer^ + 1)
            if (l.kind === 'enum' && r.kind === 'integer') {
              const def = this.userTypes.get(l.typeName.toLowerCase());
              if (def && def.kind === 'enum') {
                const newOrd = (l.ordinal + r.value) % def.values.length;
                const safeOrd = newOrd < 0 ? newOrd + def.values.length : newOrd;
                return { kind: 'enum', typeName: def.name, member: def.values[safeOrd], ordinal: safeOrd };
              }
            }
            if ((l.kind === 'integer' || l.kind === 'real') && (r.kind === 'integer' || r.kind === 'real')) {
              if (l.kind === 'real' || r.kind === 'real') return { kind: 'real', value: l.value + r.value };
              return { kind: 'integer', value: l.value + r.value };
            }
            throw new RuntimeError(expr.line, `Operator '+' invalid for ${l.kind.toUpperCase()} and ${r.kind.toUpperCase()}.`, 'type');
          }
          case '-': {
            if (l.kind === 'enum' && r.kind === 'integer') {
              const def = this.userTypes.get(l.typeName.toLowerCase());
              if (def && def.kind === 'enum') {
                const newOrd = (l.ordinal - r.value) % def.values.length;
                const safeOrd = newOrd < 0 ? newOrd + def.values.length : newOrd;
                return { kind: 'enum', typeName: def.name, member: def.values[safeOrd], ordinal: safeOrd };
              }
            }
            if ((l.kind === 'integer' || l.kind === 'real') && (r.kind === 'integer' || r.kind === 'real')) {
              if (l.kind === 'real' || r.kind === 'real') return { kind: 'real', value: l.value - r.value };
              return { kind: 'integer', value: l.value - r.value };
            }
            throw new RuntimeError(expr.line, `Operator '-' invalid for ${l.kind.toUpperCase()} and ${r.kind.toUpperCase()}.`, 'type');
          }
          case '*': {
            if ((l.kind === 'integer' || l.kind === 'real') && (r.kind === 'integer' || r.kind === 'real')) {
              if (l.kind === 'real' || r.kind === 'real') return { kind: 'real', value: l.value * r.value };
              return { kind: 'integer', value: l.value * r.value };
            }
            throw new RuntimeError(expr.line, `Operator '*' invalid for ${l.kind.toUpperCase()} and ${r.kind.toUpperCase()}.`, 'type');
          }
          case '/': {
            if ((l.kind === 'integer' || l.kind === 'real') && (r.kind === 'integer' || r.kind === 'real')) {
              if (r.value === 0) throw new RuntimeError(expr.line, 'Division by zero.', 'runtime');
              // Per Guide §5.2 p. 15: "/" ALWAYS returns REAL even for integers!
              return { kind: 'real', value: l.value / r.value };
            }
            throw new RuntimeError(expr.line, `Operator '/' invalid for ${l.kind.toUpperCase()} and ${r.kind.toUpperCase()}.`, 'type');
          }
          case 'DIV': {
            if (l.kind === 'integer' && r.kind === 'integer') {
              if (r.value === 0) throw new RuntimeError(expr.line, 'Division by zero in DIV.', 'runtime');
              const rem = ((l.value % r.value) + Math.abs(r.value)) % Math.abs(r.value);
              const q = Math.trunc((l.value - rem) / r.value);
              return { kind: 'integer', value: q === 0 ? 0 : q };
            }
            throw new RuntimeError(expr.line, `DIV expects INTEGER operands (got ${l.kind.toUpperCase()}, ${r.kind.toUpperCase()}).`, 'type', 'Guide §5.2, p. 15');
          }
          case 'MOD': {
            if (l.kind === 'integer' && r.kind === 'integer') {
              if (r.value === 0) throw new RuntimeError(expr.line, 'Division by zero in MOD.', 'runtime');
              const rem = ((l.value % r.value) + Math.abs(r.value)) % Math.abs(r.value);
              return { kind: 'integer', value: rem === 0 ? 0 : rem };
            }
            throw new RuntimeError(expr.line, `MOD expects INTEGER operands (got ${l.kind.toUpperCase()}, ${r.kind.toUpperCase()}).`, 'type', 'Guide §5.2, p. 15');
          }
          case '=':
            return { kind: 'boolean', value: valuesEqual(l, r) };
          case '<>':
            return { kind: 'boolean', value: !valuesEqual(l, r) };
          case '<':
            return { kind: 'boolean', value: compareValues(l, r, expr.line) < 0 };
          case '<=':
            return { kind: 'boolean', value: compareValues(l, r, expr.line) <= 0 };
          case '>':
            return { kind: 'boolean', value: compareValues(l, r, expr.line) > 0 };
          case '>=':
            return { kind: 'boolean', value: compareValues(l, r, expr.line) >= 0 };
          case 'IN': {
            if (r.kind !== 'set') {
              throw new RuntimeError(expr.line, "Operator 'IN' expects a SET on the right-hand side.", 'type');
            }
            return { kind: 'boolean', value: r.elements.some((el) => valuesEqual(l, el)) };
          }
          default:
            throw new RuntimeError(expr.line, `Unknown operator '${expr.op}'.`, 'syntax');
        }
      }

      case 'new': {
        return this.instantiateObject(expr.className, expr.args, expr.line);
      }

      case 'call': {
        return this.invokeCallable(expr.callee, expr.args, expr.line, false, false);
      }

      case 'superMember': {
        throw new RuntimeError(expr.line, 'SUPER can only be used to call a superclass method.', 'syntax');
      }
    }
  }

  private collectClassProperties(
    cls: ClassRuntimeDef,
    line: number,
    visited: Set<string> = new Set()
  ): { name: string; type: TypeSpec; visibility: 'PUBLIC' | 'PRIVATE' }[] {
    const key = cls.name.toLowerCase();
    if (visited.has(key)) {
      throw new RuntimeError(line, `Circular class inheritance detected involving '${cls.name}'.`, 'type');
    }
    visited.add(key);
    const props: { name: string; type: TypeSpec; visibility: 'PUBLIC' | 'PRIVATE' }[] = [];
    if (cls.parentName) {
      const parent = this.classes.get(cls.parentName.toLowerCase());
      if (parent) props.push(...this.collectClassProperties(parent, line, visited));
    }
    for (const p of cls.properties) props.push(p);
    return props;
  }

  private findMethodInHierarchy(
    cls: ClassRuntimeDef,
    methodName: string,
    line = 0,
    visited: Set<string> = new Set()
  ): { owner: ClassRuntimeDef; method: ClassMethodDef } | null {
    const key = cls.name.toLowerCase();
    if (visited.has(key)) {
      throw new RuntimeError(line, `Circular class inheritance detected involving '${cls.name}'.`, 'type');
    }
    visited.add(key);
    const m = cls.methods.get(methodName.toLowerCase());
    if (m) return { owner: cls, method: m };
    if (cls.parentName) {
      const parent = this.classes.get(cls.parentName.toLowerCase());
      if (parent) return this.findMethodInHierarchy(parent, methodName, line, visited);
    }
    return null;
  }

  private instantiateObject(className: string, args: Expr[], line: number): ObjectValue {
    const cls = this.classes.get(className.toLowerCase());
    if (!cls) {
      throw new RuntimeError(line, `Class '${className}' is not defined.`, 'runtime');
    }
    const fields = new Map<string, PseudoValue>();
    const fieldVisibility = new Map<string, 'PUBLIC' | 'PRIVATE'>();
    const fieldTypes = new Map<string, TypeSpec>();
    for (const p of this.collectClassProperties(cls, line)) {
      fields.set(p.name, this.defaultValueForType(p.type, line));
      fieldVisibility.set(p.name, p.visibility);
      fieldTypes.set(p.name, p.type);
    }
    const obj: ObjectValue = {
      kind: 'object',
      id: this.nextObjId++,
      className: cls.name,
      fields,
      fieldVisibility,
      fieldTypes,
    };

    const ctor = this.findMethodInHierarchy(cls, 'NEW', line);
    if (ctor) {
      this.execRoutine(
        ctor.method.name,
        ctor.method.params,
        ctor.method.body,
        args,
        line,
        'constructor',
        obj,
        ctor.owner,
        ctor.method.returnType
      );
    }
    return obj;
  }

  private invokeCallable(
    callee: Expr,
    args: Expr[],
    line: number,
    hasCallKeyword: boolean,
    isStatement: boolean
  ): PseudoValue {
    // SUPER.NEW(...) or SUPER.Method(...)
    if (callee.kind === 'superMember') {
      if (!this.currentObject || !this.currentClass?.parentName) {
        throw new RuntimeError(line, 'SUPER can only be called inside a subclass method.', 'runtime');
      }
      const parentCls = this.classes.get(this.currentClass.parentName.toLowerCase());
      if (!parentCls) {
        throw new RuntimeError(line, `Superclass '${this.currentClass.parentName}' not found.`, 'runtime');
      }
      const found = this.findMethodInHierarchy(parentCls, callee.member, line);
      if (!found) {
        throw new RuntimeError(line, `Superclass '${parentCls.name}' has no method '${callee.member}'.`, 'runtime');
      }
      return this.execRoutine(
        `SUPER.${found.method.name}`,
        found.method.params,
        found.method.body,
        args,
        line,
        found.method.kind === 'function' ? 'function' : 'method',
        this.currentObject,
        found.owner,
        found.method.returnType
      );
    }

    // Object method call: Obj.Method(args)
    if (callee.kind === 'member') {
      const ownerVal = this.evalExpr(callee.target);
      if (ownerVal.kind !== 'object') {
        throw new RuntimeError(line, `Cannot call method '.${callee.member}' on non-object type ${ownerVal.kind.toUpperCase()}.`, 'type');
      }
      const cls = this.classes.get(ownerVal.className.toLowerCase());
      if (!cls) throw new RuntimeError(line, `Class '${ownerVal.className}' not found.`, 'runtime');
      const found = this.findMethodInHierarchy(cls, callee.member, line);
      if (!found) {
        throw new RuntimeError(line, `Class '${cls.name}' has no method '${callee.member}'.`, 'runtime');
      }
      if (found.method.visibility === 'PRIVATE' && this.currentObject?.id !== ownerVal.id) {
        throw new RuntimeError(
          line,
          `Cannot call PRIVATE method '${found.method.name}' of class '${cls.name}' from outside.`,
          'guide',
          'Guide §10.1, p. 28'
        );
      }
      return this.execRoutine(
        `${ownerVal.className}.${found.method.name}`,
        found.method.params,
        found.method.body,
        args,
        line,
        found.method.kind === 'function' ? 'function' : 'method',
        ownerVal,
        found.owner,
        found.method.returnType
      );
    }

    // Standalone built-in, intra-class method, or user routine
    if (callee.kind === 'ident') {
      const upper = callee.name.toUpperCase();
      // Built-in check: only evaluate arguments once, and only when callee is a built-in
      if (BUILTIN_FUNCTIONS.has(upper)) {
        const evaluatedArgs = args.map((a) => this.evalExpr(a));
        try {
          const builtinRes = callBuiltin(upper, evaluatedArgs, {
            random: this.random,
            eof: (fileName) => {
              const f = this.files.get(fileName.toLowerCase());
              if (!f || f.mode === 'CLOSED') {
                throw new Error(`File "${fileName}" is not open for EOF check.`);
              }
              if (f.mode !== 'READ') {
                throw new Error(`EOF("${fileName}") requires the file to be opened FOR READ (currently ${f.mode}).`);
              }
              return f.readPointer >= f.lines.length;
            },
          });
          if (builtinRes !== null) return builtinRes;
        } catch (e) {
          throw new RuntimeError(line, e instanceof Error ? e.message : String(e), 'type');
        }
      }

      // Unqualified intra-class method call inside a class method
      if (this.currentObject && this.currentClass) {
        const foundMethod = this.findMethodInHierarchy(this.currentClass, callee.name, line);
        if (foundMethod) {
          if (foundMethod.method.kind === 'function' && hasCallKeyword) {
            throw new RuntimeError(
              line,
              `Do NOT use CALL with FUNCTION '${foundMethod.method.name}' — call functions inside an expression instead (Guide §8.2, p. 23).`,
              'guide',
              'Guide §8.2, p. 23'
            );
          }
          if (foundMethod.method.kind === 'procedure' && !isStatement) {
            throw new RuntimeError(
              line,
              `PROCEDURE '${foundMethod.method.name}' does not return a value; invoke it with CALL ${foundMethod.method.name}(...).`,
              'guide',
              'Guide §8.1, p. 22'
            );
          }
          return this.execRoutine(
            `${this.currentObject.className}.${foundMethod.method.name}`,
            foundMethod.method.params,
            foundMethod.method.body,
            args,
            line,
            foundMethod.method.kind === 'function' ? 'function' : 'method',
            this.currentObject,
            foundMethod.owner,
            foundMethod.method.returnType
          );
        }
      }

      // User procedure / function
      const routine = this.routines.get(callee.name.toLowerCase());
      if (!routine) {
        throw new RuntimeError(line, `Subroutine '${callee.name}' is not defined.`, 'runtime');
      }
      if (routine.kind === 'function' && hasCallKeyword) {
        throw new RuntimeError(
          line,
          `Do NOT use CALL with FUNCTION '${routine.name}' — call functions inside an expression instead (Guide §8.2, p. 23).`,
          'guide',
          'Guide §8.2, p. 23'
        );
      }
      if (routine.kind === 'procedure' && !isStatement) {
        throw new RuntimeError(
          line,
          `PROCEDURE '${routine.name}' does not return a value; invoke it with CALL ${routine.name}(...).`,
          'guide',
          'Guide §8.1, p. 22'
        );
      }

      // Note: pass raw args for BYREF support (evaluated once inside execRoutine)
      return this.execRoutine(
        routine.name,
        routine.params,
        routine.body,
        args,
        line,
        routine.kind,
        null,
        null,
        routine.returnType
      );
    }

    throw new RuntimeError(line, 'Invalid callable expression.', 'syntax');
  }

  private execRoutine(
    name: string,
    params: ParamDef[],
    body: Stmt[],
    args: Expr[],
    line: number,
    kind: CallFrameSnapshot['kind'],
    thisObj: ObjectValue | null,
    activeClass: ClassRuntimeDef | null,
    returnType?: TypeSpec
  ): PseudoValue {
    if (this.callStack.length >= this.maxCallDepth) {
      throw new RuntimeError(line, `Stack overflow: maximum recursion depth (${this.maxCallDepth}) exceeded.`, 'runtime');
    }
    if (args.length !== params.length) {
      throw new RuntimeError(
        line,
        `'${name}' expects ${params.length} argument(s), got ${args.length}.`,
        'runtime'
      );
    }

    const newScope: Scope = { name, bindings: new Map(), parent: this.globalScope };
    const byRefWritebacks: Array<() => void> = [];

    for (let i = 0; i < params.length; i++) {
      const p = params[i];
      const argExpr = args[i];
      if (p.passBy === 'BYREF') {
        if (argExpr.kind === 'ident') {
          const binding = this.lookupBinding(argExpr.name);
          if (binding) {
            if (binding.isConstant) {
              throw new RuntimeError(
                line,
                `Cannot pass CONSTANT '${binding.displayName}' BYREF to parameter '${p.name}'.`,
                'guide',
                'Guide §2.5 & §8.3'
              );
            }
            if (
              binding.type.kind === 'primitive' &&
              p.type.kind === 'primitive' &&
              binding.type.name !== 'ANY' &&
              p.type.name !== 'ANY' &&
              binding.type.name !== p.type.name
            ) {
              throw new RuntimeError(
                line,
                `Type mismatch for BYREF parameter '${p.name}': expected ${p.type.name}, got ${binding.type.name}.`,
                'type'
              );
            }
            newScope.bindings.set(p.name.toLowerCase(), {
              cellId: binding.cellId,
              displayName: p.name,
              type: p.type,
            });
            continue;
          }
          if (this.currentObject) {
            const obj = this.currentObject;
            const fk = this.findObjectFieldKey(obj, argExpr.name);
            if (fk) {
              const curVal = deepCloneValue(obj.fields.get(fk) ?? { kind: 'null' });
              const fType = obj.fieldTypes?.get(fk);
              const cellId = this.allocCell(this.coerceForType(curVal, p.type, line), p.type);
              newScope.bindings.set(p.name.toLowerCase(), { cellId, displayName: p.name, type: p.type });
              byRefWritebacks.push(() => {
                const updated = deepCloneValue(this.cells.get(cellId) ?? { kind: 'null' });
                obj.fields.set(fk, fType ? this.coerceForType(updated, fType, line) : updated);
              });
              continue;
            }
          }
          throw new RuntimeError(
            line,
            `BYREF parameter '${p.name}' requires a declared variable argument.`,
            'runtime',
            'Guide §8.3, p. 24'
          );
        } else if (argExpr.kind === 'index') {
          const arr = this.evalExpr(argExpr.target);
          if (arr.kind !== 'array') {
            throw new RuntimeError(line, `Cannot index non-array of type ${arr.kind.toUpperCase()}.`, 'type');
          }
          if (argExpr.indices.length !== arr.dimensions.length) {
            throw new RuntimeError(line, `Array expects ${arr.dimensions.length} index(es), got ${argExpr.indices.length}.`, 'runtime');
          }
          const idxs = argExpr.indices.map((e, idxPos) => {
            const n = this.evalInt(e, line);
            const dim = arr.dimensions[idxPos];
            if (n < dim.lower || n > dim.upper) {
              throw new RuntimeError(line, `Array index ${n} out of bounds [${dim.lower}:${dim.upper}].`, 'runtime');
            }
            return n;
          });
          const key = arrayKey(idxs);
          const curVal = deepCloneValue(arr.data.get(key) ?? { kind: 'null' });
          const cellId = this.allocCell(this.coerceForType(curVal, p.type, line), p.type);
          newScope.bindings.set(p.name.toLowerCase(), { cellId, displayName: p.name, type: p.type });
          byRefWritebacks.push(() => {
            const updated = deepCloneValue(this.cells.get(cellId) ?? { kind: 'null' });
            arr.data.set(key, this.coerceForType(updated, arr.elementType, line));
          });
        } else if (argExpr.kind === 'member') {
          const owner = this.evalExpr(argExpr.target);
          if (owner.kind === 'record') {
            const k = this.findRecordFieldKey(owner, argExpr.member);
            if (!k) throw new RuntimeError(line, `Record '${owner.typeName}' has no field '${argExpr.member}'.`, 'runtime');
            const recDef = this.userTypes.get(owner.typeName.toLowerCase());
            const fieldType = recDef && recDef.kind === 'record'
              ? recDef.fields.find((fd) => fd.name.toLowerCase() === k.toLowerCase())?.type
              : undefined;
            const curVal = deepCloneValue(owner.fields.get(k) ?? { kind: 'null' });
            const cellId = this.allocCell(this.coerceForType(curVal, p.type, line), p.type);
            newScope.bindings.set(p.name.toLowerCase(), { cellId, displayName: p.name, type: p.type });
            byRefWritebacks.push(() => {
              const updated = deepCloneValue(this.cells.get(cellId) ?? { kind: 'null' });
              owner.fields.set(k, fieldType ? this.coerceForType(updated, fieldType, line) : updated);
            });
          } else if (owner.kind === 'object') {
            const k = this.findObjectFieldKey(owner, argExpr.member);
            if (!k) throw new RuntimeError(line, `Object of class '${owner.className}' has no property '${argExpr.member}'.`, 'runtime');
            const vis = owner.fieldVisibility.get(k) ?? 'PUBLIC';
            if (vis === 'PRIVATE' && this.currentObject?.id !== owner.id) {
              throw new RuntimeError(line, `Cannot pass PRIVATE property '${k}' of class '${owner.className}' BYREF.`, 'guide', 'Guide §10.1, p. 28');
            }
            const fType = owner.fieldTypes?.get(k);
            const curVal = deepCloneValue(owner.fields.get(k) ?? { kind: 'null' });
            const cellId = this.allocCell(this.coerceForType(curVal, p.type, line), p.type);
            newScope.bindings.set(p.name.toLowerCase(), { cellId, displayName: p.name, type: p.type });
            byRefWritebacks.push(() => {
              const updated = deepCloneValue(this.cells.get(cellId) ?? { kind: 'null' });
              owner.fields.set(k, fType ? this.coerceForType(updated, fType, line) : updated);
            });
          } else {
            throw new RuntimeError(line, `Cannot pass field '.${argExpr.member}' of ${owner.kind.toUpperCase()} BYREF.`, 'type');
          }
        } else {
          throw new RuntimeError(
            line,
            `BYREF parameter '${p.name}' requires a variable argument.`,
            'runtime',
            'Guide §8.3, p. 24'
          );
        }
      } else {
        const val = deepCloneValue(this.evalExpr(argExpr));
        const coerced = this.coerceForType(val, p.type, line);
        newScope.bindings.set(p.name.toLowerCase(), {
          cellId: this.allocCell(coerced, p.type),
          displayName: p.name,
          type: p.type,
        });
      }
    }

    const prevScope = this.currentScope;
    const prevObj = this.currentObject;
    const prevClass = this.currentClass;

    this.currentScope = newScope;
    this.currentObject = thisObj;
    this.currentClass = activeClass;
    this.callStack.push({ name, line, kind });
    this.recordStep(line, `ENTER ${name}`);

    let returnVal: PseudoValue = { kind: 'null' };
    let didReturn = false;
    try {
      this.execBlock(body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        didReturn = true;
        returnVal = sig.value ?? { kind: 'null' };
      } else {
        this.callStack.pop();
        this.currentScope = prevScope;
        this.currentObject = prevObj;
        this.currentClass = prevClass;
        throw sig;
      }
    }

    this.callStack.pop();
    this.currentScope = prevScope;
    this.currentObject = prevObj;
    this.currentClass = prevClass;

    for (const wb of byRefWritebacks) {
      wb();
    }

    if (kind === 'function') {
      if (!didReturn) {
        throw new RuntimeError(
          line,
          `FUNCTION '${name}' ended without executing a RETURN statement.`,
          'guide',
          'Guide §8.2, p. 23'
        );
      }
      if (returnType) {
        returnVal = this.coerceForType(returnVal, returnType, line);
      }
    }

    return returnVal;
  }
}

export function executePseudocode(source: string, options: RunOptions = {}): ExecutionResult {
  const { program, errors: parseErrors } = parsePseudocode(source);
  if (parseErrors.length > 0) {
    return {
      ok: false,
      outputs: [],
      steps: [],
      errors: parseErrors.map((e) => ({
        line: e.line,
        message: e.message,
        kind: 'syntax',
      })),
      finalVariables: [],
      finalFiles: [],
      unclosedFiles: [],
      remainingInputs: options.inputs ?? [],
      totalSteps: 0,
    };
  }
  const interpreter = new Interpreter(options);
  return interpreter.run(program.statements);
}
