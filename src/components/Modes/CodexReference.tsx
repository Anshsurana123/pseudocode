import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookMarked, FlaskConical, Search } from 'lucide-react';
import { CODEX_ENTRIES, PYTHON_TO_9618_TABLE } from '../../data/codex';
import type { CodexCategory } from '../../data/types';
import { useGameStore } from '../../state/useGameStore';
import { InlineText } from '../Common/InlineText';
import { HighlightedCodeBlock } from '../Editor/highlightPseudo';

const CATEGORIES: ('All' | 'Python ↔ 9618' | CodexCategory)[] = [
  'All',
  'Python ↔ 9618',
  'Keyword',
  'Operator',
  'Data Type',
  'Built-in Function',
  'File Handling',
  'UDT & ADT',
  'OOP',
];

export const CodexReference: React.FC = () => {
  const { openInLab } = useGameStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<typeof CATEGORIES[number]>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CODEX_ENTRIES.filter((e) => {
      if (category !== 'All' && category !== 'Python ↔ 9618' && e.category !== category) return false;
      if (!q) return true;
      const filteredPythonRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PYTHON_TO_9618_TABLE;
    return PYTHON_TO_9618_TABLE.filter(
      (r) =>
        r.concept.toLowerCase().includes(q) ||
        r.python.toLowerCase().includes(q) ||
        r.cambridge.toLowerCase().includes(q) ||
        (r.trap ?? '').toLowerCase().includes(q)
    );
  }, [query]);

  return (
        e.term.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        e.syntax.toLowerCase().includes(q) ||
        (e.trap ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const filteredPythonRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PYTHON_TO_9618_TABLE;
    return PYTHON_TO_9618_TABLE.filter(
      (r) =>
        r.concept.toLowerCase().includes(q) ||
        r.python.toLowerCase().includes(q) ||
        r.cambridge.toLowerCase().includes(q) ||
        (r.trap ?? '').toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
            <BookMarked className="w-3.5 h-3.5" /> Official 2027–2029 Guide Index
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mt-0.5">A–Z Pseudocode Codex</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Every symbol, keyword, Paper 2 Insert function, and Python translation — runnable in one click.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search DIV, MID, SEEK, SUPER..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: category === c ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: category === c ? 'var(--accent)' : 'var(--border-subtle)',
              color: category === c ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Python <-> 9618 Translation Table */}
      {category === 'Python ↔ 9618' ? (
        <div className="rounded-2xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                <tr>
                  <th className="text-left px-4 py-3 font-bold">Concept</th>
                  <th className="text-left px-4 py-3 font-bold" style={{ color: 'var(--amber)' }}>Python</th>
                  <th className="text-left px-4 py-3 font-bold" style={{ color: 'var(--emerald)' }}>Cambridge 9618</th>
                  <th className="text-left px-4 py-3 font-bold">Examiner Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredPythonRows.map((row) => (
                  <tr key={row.concept} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <td className="px-4 py-2.5 font-semibold">{row.concept}</td>
                    <td className="px-4 py-2.5 font-mono-code" style={{ color: 'var(--text-secondary)' }}>{row.python}</td>
                    <td className="px-4 py-2.5 font-mono-code font-semibold" style={{ color: 'var(--accent-text)' }}>{row.cambridge}</td>
                    <td className="px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>{row.trap ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl border p-5 flex flex-col justify-between space-y-3"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-card)' }}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-lg">{entry.term}</h2>
                    <div className="flex items-center gap-2 mt-0.5 text-[10.5px]">
                      <span className="font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }}>
                        {entry.category}
                      </span>
                      <span className="font-mono-code" style={{ color: 'var(--text-muted)' }}>{entry.guideRef}</span>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      openInLab({
                        code: entry.exampleCode,
                        inputs: entry.exampleInputs,
                        files: entry.exampleFiles,
                        title: entry.term,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <FlaskConical className="w-3.5 h-3.5" /> Try in Lab
                  </button>
                </div>

                <div className="text-xs font-mono-code px-2.5 py-1.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)', color: 'var(--accent-text)' }}>
                  {entry.syntax}
                </div>

                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <InlineText text={entry.summary} />
                </p>

                {entry.trap && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg border text-[11.5px]" style={{ backgroundColor: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--amber)' }} />
                    <InlineText text={entry.trap} />
                  </div>
                )}

                <HighlightedCodeBlock code={entry.exampleCode} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
