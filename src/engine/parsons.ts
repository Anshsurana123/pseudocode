function stripTrailingComment(line: string): string {
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '/' && line[i + 1] === '/') {
      return line.slice(0, i);
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      while (i < line.length && line[i] !== quote) {
        i++;
      }
      if (i < line.length) i++;
      continue;
    }
    i++;
  }
  return line;
}

/**
 * Computes expected Cambridge 9618 block indentation depth for each line
 * purely from program structure, so duplicate lines (e.g. ELSE, ENDIF)
 * are interchangeable regardless of their original tile IDs.
 */
export function computeStructuralIndents(lines: string[]): number[] {
  const result: number[] = [];
  let depth = 0;

  for (const raw of lines) {
    const u = stripTrailingComment(raw).trim().toUpperCase();

    if (/^(ENDIF|NEXT|ENDFOR|ENDWHILE|UNTIL|ENDCASE|ENDPROCEDURE|ENDFUNCTION|ENDCLASS|ENDTYPE)\b/.test(u)) {
      depth = Math.max(0, depth - 1);
      result.push(depth);
      continue;
    }

    if (/^ELSE\b/.test(u)) {
      result.push(Math.max(0, depth - 1));
      continue;
    }

    const isOpener =
      (/^IF\b/.test(u) && !/\bENDIF\b/.test(u)) ||
      /^(FOR|WHILE|REPEAT|CLASS)\b/.test(u) ||
      /^CASE\s+OF\b/.test(u) ||
      /^(?:(?:PUBLIC|PRIVATE)\s+)?(?:PROCEDURE|FUNCTION)\b/.test(u) ||
      /^TYPE\s+[A-Z_]\w*\s*$/.test(u);

    result.push(depth);
    if (isOpener) {
      depth++;
    }
  }

  return result;
}
