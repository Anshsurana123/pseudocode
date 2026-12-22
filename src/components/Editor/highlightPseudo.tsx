import React from 'react';
import { BUILTIN_FUNCTIONS, DATA_TYPE_KEYWORDS, KEYWORDS } from '../../engine/lexer';

// Single-line syntax highlighter for Cambridge 9618 pseudocode
export function highlightLine(line: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comment //
    if (ch === '/' && line[i + 1] === '/') {
      nodes.push(
        <span key={`${keyPrefix}-c-${i}`} style={{ color: 'var(--syn-comment)', fontStyle: 'italic' }}>
          {line.slice(i)}
        </span>
      );
      break;
    }

    // String literal "..."
    if (ch === '"' || ch === '“') {
      let j = i + 1;
      while (j < line.length && line[j] !== '"' && line[j] !== '”') j++;
      if (j < line.length) j++;
      nodes.push(
        <span key={`${keyPrefix}-s-${i}`} style={{ color: 'var(--syn-string)' }}>
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Char literal '...'
    if (ch === "'" || ch === '‘') {
      let j = i + 1;
      while (j < line.length && line[j] !== "'" && line[j] !== '’') j++;
      if (j < line.length) j++;
      nodes.push(
        <span key={`${keyPrefix}-ch-${i}`} style={{ color: 'var(--syn-string)' }}>
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Arrow or multi-char operators
    const two = line.slice(i, i + 2);
    if (ch === '←' || ch === '^' || ch === '&' || ch === '=' || ch === '<' || ch === '>' || ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      const len = two === '<-' || two === '<=' || two === '>=' || two === '<>' || two === '==' || two === '!=' ? 2 : 1;
      nodes.push(
        <span key={`${keyPrefix}-o-${i}`} style={{ color: 'var(--syn-operator)', fontWeight: ch === '←' ? 700 : 500 }}>
          {line.slice(i, i + len)}
        </span>
      );
      i += len;
      continue;
    }

    // Date or Number literal
    if (ch >= '0' && ch <= '9') {
      const dateMatch = line.slice(i).match(/^\d{2}\/\d{2}\/\d{4}/);
      if (dateMatch) {
        nodes.push(
          <span key={`${keyPrefix}-d-${i}`} style={{ color: 'var(--syn-number)' }}>
            {dateMatch[0]}
          </span>
        );
        i += dateMatch[0].length;
        continue;
      }
      let j = i;
      while (j < line.length && ((line[j] >= '0' && line[j] <= '9') || line[j] === '.')) j++;
      nodes.push(
        <span key={`${keyPrefix}-n-${i}`} style={{ color: 'var(--syn-number)' }}>
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Identifier / Keyword / Builtin
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      let j = i;
      while (
        j < line.length &&
        ((line[j] >= 'a' && line[j] <= 'z') ||
          (line[j] >= 'A' && line[j] <= 'Z') ||
          (line[j] >= '0' && line[j] <= '9') ||
          line[j] === '_')
      ) {
        j++;
      }
      const word = line.slice(i, j);
      const upper = word.toUpperCase();
      if (DATA_TYPE_KEYWORDS.has(upper)) {
        nodes.push(
          <span key={`${keyPrefix}-t-${i}`} style={{ color: 'var(--syn-type)', fontWeight: 600 }}>
            {word}
          </span>
        );
      } else if (BUILTIN_FUNCTIONS.has(upper) && line[j] === '(') {
        nodes.push(
          <span key={`${keyPrefix}-b-${i}`} style={{ color: 'var(--syn-builtin)', fontWeight: 600 }}>
            {word}
          </span>
        );
      } else if (KEYWORDS.has(upper)) {
        nodes.push(
          <span key={`${keyPrefix}-k-${i}`} style={{ color: 'var(--syn-keyword)', fontWeight: 600 }}>
            {word}
          </span>
        );
      } else {
        nodes.push(
          <span key={`${keyPrefix}-id-${i}`} style={{ color: 'var(--syn-ident)' }}>
            {word}
          </span>
        );
      }
      i = j;
      continue;
    }

    // Plain char
    let j = i + 1;
    while (
      j < line.length &&
      !/[/"'‘“←^&=<>+\-*/0-9a-zA-Z_]/.test(line[j])
    ) {
      j++;
    }
    nodes.push(<span key={`${keyPrefix}-p-${i}`}>{line.slice(i, j)}</span>);
    i = j;
  }

  return nodes;
}

export const HighlightedCodeBlock: React.FC<{
  code: string;
  activeLine?: number | null;
  highlightLines?: number[];
  className?: string;
  onLineClick?: (lineNum: number) => void;
}> = ({ code, activeLine = null, highlightLines = [], className = '', onLineClick }) => {
  const lines = code.split('\n');
  return (
    <div
      className={`rounded-xl border overflow-auto font-mono-code text-[13px] leading-[22px] ${className}`}
      style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)' }}
    >
      <div className="py-2 min-w-max">
        {lines.map((line, idx) => {
          const lineNum = idx + 1;
          const isActive = activeLine === lineNum;
          const isFlagged = highlightLines.includes(lineNum);
          return (
            <div
              key={lineNum}
              onClick={onLineClick ? () => onLineClick(lineNum) : undefined}
              className={`flex px-3 ${onLineClick ? 'cursor-pointer hover:opacity-90' : ''}`}
              style={{
                backgroundColor: isActive
                  ? 'var(--syn-active-line)'
                  : isFlagged
                    ? 'var(--syn-error-line)'
                    : 'transparent',
                borderLeft: isActive
                  ? '3px solid var(--accent)'
                  : isFlagged
                    ? '3px solid var(--rose)'
                    : '3px solid transparent',
              }}
            >
              <span
                className="w-8 pr-3 text-right select-none shrink-0 text-[12px]"
                style={{ color: isActive ? 'var(--accent-text)' : 'var(--text-muted)' }}
              >
                {lineNum}
              </span>
              <span className="whitespace-pre">{line.length > 0 ? highlightLine(line, `b-${lineNum}`) : ' '}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
