import React, { useMemo, useRef } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import type { LintIssue } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { highlightLine } from './highlightPseudo';

const QUICK_INSERTS = [
  { label: '←', insert: '← ' },
  { label: '<>', insert: '<> ' },
  { label: '<=', insert: '<= ' },
  { label: '>=', insert: '>= ' },
  { label: '&', insert: '& ' },
  { label: 'DECLARE', insert: 'DECLARE ' },
  { label: 'ENDIF', insert: 'ENDIF' },
  { label: 'NEXT', insert: 'NEXT ' },
  { label: 'ENDWHILE', insert: 'ENDWHILE' },
  { label: 'ENDCASE', insert: 'ENDCASE' },
  { label: 'CALL', insert: 'CALL ' },
  { label: 'RETURN', insert: 'RETURN ' },
];

interface PseudoEditorProps {
  value: string;
  onChange: (val: string) => void;
  activeLine?: number | null;
  lintIssues?: LintIssue[];
  onRunShortcut?: () => void;
  minHeight?: number;
  readOnly?: boolean;
  showQuickBar?: boolean;
  placeholder?: string;
}

export const PseudoEditor: React.FC<PseudoEditorProps> = ({
  value,
  onChange,
  activeLine = null,
  lintIssues = [],
  onRunShortcut,
  minHeight = 260,
  readOnly = false,
  showQuickBar = true,
  placeholder,
}) => {
  const { state, toggleAutoConvertArrow } = useGameStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => value.split('\n'), [value]);

  const issueByLine = useMemo(() => {
    const map = new Map<number, LintIssue>();
    for (const iss of lintIssues) {
      const existing = map.get(iss.line);
      if (!existing || (existing.severity !== 'error' && iss.severity === 'error')) {
        map.set(iss.line, iss);
      }
    }
    return map;
  }, [lintIssues]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (overlayRef.current) {
      overlayRef.current.scrollTop = ta.scrollTop;
      overlayRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const insertAtCursor = (snippet: string) => {
    if (readOnly) return;
    const ta = textareaRef.current;
    if (!ta) {
      onChange(value + snippet);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const convertArrowsOutsideStringsAndComments = (text: string, selStart: number): { next: string; delta: number } => {
    let out = '';
    let i = 0;
    let delta = 0;
    let inString: '"' | "'" | '“' | '‘' | null = null;
    let inComment = false;

    while (i < text.length) {
      const ch = text[i];
      if (ch === '\n') {
        inComment = false;
        inString = null;
        out += ch;
        i++;
        continue;
      }
      if (inComment) {
        out += ch;
        i++;
        continue;
      }
      if (inString) {
        out += ch;
        if (
          (inString === '"' && ch === '"') ||
          (inString === "'" && ch === "'") ||
          (inString === '“' && (ch === '”' || ch === '"')) ||
          (inString === '‘' && (ch === '’' || ch === "'"))
        ) {
          inString = null;
        }
        i++;
        continue;
      }
      if (ch === '/' && text[i + 1] === '/') {
        inComment = true;
        out += '//';
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '“' || ch === '‘') {
        inString = ch;
        out += ch;
        i++;
        continue;
      }
      if (ch === '<' && text[i + 1] === '-') {
        out += '←';
        if (i + 2 <= selStart) delta -= 1;
        i += 2;
        continue;
      }
      out += ch;
      i++;
    }
    return { next: out, delta };
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let next = e.target.value;
    const selStart = e.target.selectionStart;
    let delta = 0;

    if (state.autoConvertArrow && next.includes('<-')) {
      const converted = convertArrowsOutsideStringsAndComments(next, selStart);
      next = converted.next;
      delta = converted.delta;
    }

    onChange(next);
    if (delta !== 0) {
      const ta = e.target;
      requestAnimationFrame(() => {
        ta.setSelectionRange(selStart + delta, selStart + delta);
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRunShortcut) {
      e.preventDefault();
      onRunShortcut();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      insertAtCursor('   '); // Official Guide §1.2: 3-space indentation
    }
  };

  return (
    <div className="flex flex-col rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-editor)' }}>
      {/* Quick-Insert Symbol Bar */}
      {showQuickBar && !readOnly && (
        <div
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b overflow-x-auto"
          style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-1 shrink-0">
            {QUICK_INSERTS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => insertAtCursor(q.insert)}
                className="px-2 py-0.5 rounded-md border text-[11px] font-mono-code font-semibold transition-colors cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border)',
                  color: q.label === '←' ? 'var(--syn-operator)' : 'var(--text-secondary)',
                }}
                title={`Insert ${q.label}`}
              >
                {q.label}
              </button>
            ))}
          </div>
          <label className="hidden sm:flex items-center gap-1.5 text-[11px] cursor-pointer shrink-0 select-none" style={{ color: 'var(--text-muted)' }}>
            <input
              type="checkbox"
              checked={state.autoConvertArrow}
              onChange={toggleAutoConvertArrow}
              className="accent-current"
            />
            auto <code>&lt;-</code> → <code>←</code>
          </label>
        </div>
      )}

      {/* Editor Body */}
      <div className="relative flex flex-1 overflow-hidden" style={{ minHeight }}>
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          className="w-12 shrink-0 overflow-hidden select-none border-r py-[12px] text-right font-mono-code text-[12px] leading-[22px]"
          style={{ backgroundColor: 'var(--bg-gutter)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const iss = issueByLine.get(lineNum);
            const isActive = activeLine === lineNum;
            return (
              <div
                key={lineNum}
                className="flex items-center justify-end gap-1 pr-2 h-[22px]"
                style={{
                  color: isActive ? 'var(--accent-text)' : iss?.severity === 'error' ? 'var(--rose)' : 'var(--text-muted)',
                  backgroundColor: isActive ? 'var(--syn-active-line)' : 'transparent',
                  fontWeight: isActive ? 700 : 400,
                }}
                title={iss ? `${iss.message} (${iss.guideRef})` : undefined}
              >
                {iss?.severity === 'error' && <AlertCircle className="w-3 h-3 shrink-0" style={{ color: 'var(--rose)' }} />}
                {iss?.severity === 'warning' && <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: 'var(--amber)' }} />}
                <span>{lineNum}</span>
              </div>
            );
          })}
        </div>

        {/* Synchronized Highlight Layer + Transparent Textarea */}
        <div className="relative flex-1 overflow-hidden">
          <div
            ref={overlayRef}
            aria-hidden="true"
            className="pseudo-code-layer absolute inset-0 overflow-hidden pointer-events-none"
          >
            <div className="min-w-full w-max">
              {lines.map((line, idx) => {
                const lineNum = idx + 1;
                const isActive = activeLine === lineNum;
                const iss = issueByLine.get(lineNum);
                return (
                  <div
                    key={lineNum}
                    className="h-[22px]"
                    style={{
                      marginLeft: -16,
                      marginRight: -16,
                      paddingLeft: 16,
                      paddingRight: 16,
                      backgroundColor: isActive
                        ? 'var(--syn-active-line)'
                        : iss?.severity === 'error'
                          ? 'var(--syn-error-line)'
                          : iss?.severity === 'warning'
                            ? 'var(--syn-warn-line)'
                            : 'transparent',
                    }}
                  >
                    {line.length > 0 ? highlightLine(line, `ed-${lineNum}`) : ' '}
                  </div>
                );
              })}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            readOnly={readOnly}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            placeholder={placeholder}
            className="pseudo-code-layer relative z-10 w-full h-full bg-transparent outline-none resize-none overflow-auto"
            style={{
              color: 'transparent',
              caretColor: 'var(--text-primary)',
              minHeight,
            }}
          />
        </div>
      </div>

      <div
        className="flex items-center justify-between px-3 py-1 border-t text-[10.5px]"
        style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <span>{lines.length} lines • Tab = 3 spaces (Guide §1.2)</span>
        <span>Ctrl+Enter to Run</span>
      </div>
    </div>
  );
};
