import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, Plus, Trash2 } from 'lucide-react';
import { SANDBOX_TEMPLATES } from '../../data/sandboxTemplates';
import { executePseudocode, lintPseudocode } from '../../engine';
import type { VirtualFileInit } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { ExecutionPanel } from '../Editor/ExecutionPanel';
import { PseudoEditor } from '../Editor/PseudoEditor';

export const SandboxLab: React.FC = () => {
  const { sandboxPayload, clearSandboxPayload, recordSandboxRun, playSound } = useGameStore();
  const defaultTpl = SANDBOX_TEMPLATES[0];

  const [selectedTemplateId, setSelectedTemplateId] = useState(defaultTpl.id);
  const [activeTitle, setActiveTitle] = useState(defaultTpl.title);
  const [code, setCode] = useState(defaultTpl.code);
  const [inputText, setInputText] = useState((defaultTpl.inputs ?? []).join('\n'));
  const [files, setFiles] = useState<VirtualFileInit[]>(defaultTpl.files ?? []);
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');
  const [execution, setExecution] = useState<ReturnType<typeof executePseudocode> | null>(null);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!sandboxPayload) return;
    setSelectedTemplateId('custom');
    setCode(sandboxPayload.code);
    setInputText((sandboxPayload.inputs ?? []).join('\n'));
    setFiles(sandboxPayload.files ?? []);
    setActiveTitle(sandboxPayload.title ?? 'Codex Example');
    setExecution(null);
    setStepIdx(0);
    clearSandboxPayload();
  }, [sandboxPayload, clearSandboxPayload]);

  const lint = useMemo(() => lintPseudocode(code), [code]);
  const activeLine =
    execution && execution.steps.length > 0
      ? execution.steps[Math.min(stepIdx, execution.steps.length - 1)]?.line ?? null
      : null;

  const loadTemplate = (id: string) => {
    const tpl = SANDBOX_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setSelectedTemplateId(tpl.id);
    setActiveTitle(tpl.title);
    setCode(tpl.code);
    setInputText((tpl.inputs ?? []).join('\n'));
    setFiles(tpl.files ?? []);
    setExecution(null);
    setStepIdx(0);
    playSound('click');
  };

  const handleRun = () => {
    const inputs = inputText === '' ? [] : inputText.split('\n');
    const res = executePseudocode(code, { inputs, initialFiles: files });
    setExecution(res);
    setStepIdx(Math.max(0, res.steps.length - 1));
    recordSandboxRun();
    playSound(res.ok ? 'pass' : 'error');
  };

  const addTextFile = () => {
    const name = newFileName.trim();
    if (!name) return;
    setFiles((prev) => [
      ...prev.filter((f) => f.name.toLowerCase() !== name.toLowerCase()),
      {
        name,
        kind: 'text',
        lines: newFileContent === '' ? [] : newFileContent.replace(/\\n/g, '\n').split('\n'),
      },
    ]);
    setNewFileName('');
    setNewFileContent('');
    playSound('click');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--emerald)' }}>
            <FlaskConical className="w-3.5 h-3.5" /> Unrestricted Cambridge 9618 IDE
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mt-0.5">The Lab — {activeTitle}</h1>
        </div>

        <select
          onChange={(e) => loadTemplate(e.target.value)}
          value={selectedTemplateId}
          className="px-3 py-2 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        >
          {selectedTemplateId === 'custom' && (
            <option value="custom" disabled>
              Loaded: {activeTitle}
            </option>
          )}
          {SANDBOX_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              Template: {t.title} ({t.level})
            </option>
          ))}
        </select>
      </div>

      {/* Template Quick Grid */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {SANDBOX_TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => loadTemplate(t.id)}
            className="px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
            style={{
              backgroundColor: activeTitle === t.title ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: activeTitle === t.title ? 'var(--accent)' : 'var(--border-subtle)',
              color: activeTitle === t.title ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 space-y-4">
          <PseudoEditor
            value={code}
            onChange={setCode}
            activeLine={activeLine}
            lintIssues={lint.issues}
            onRunShortcut={handleRun}
            minHeight={420}
          />

          {/* Custom Virtual Text File Creator */}
          <div className="rounded-xl border p-4 space-y-3" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Initial Virtual Files ({files.length})
            </div>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {files.map((f) => (
                  <span
                    key={f.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono-code"
                    style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                  >
                    {f.name} ({f.kind})
                    <button
                      onClick={() => setFiles((prev) => prev.filter((x) => x.name !== f.name))}
                      className="cursor-pointer opacity-70 hover:opacity-100"
                      title="Remove file"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. Data.txt"
                className="px-2.5 py-1.5 rounded-lg border font-mono-code text-xs outline-none"
                style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
              <input
                value={newFileContent}
                onChange={(e) => setNewFileContent(e.target.value)}
                placeholder="Line1\nLine2 (or paste)"
                className="px-2.5 py-1.5 rounded-lg border font-mono-code text-xs outline-none sm:col-span-1"
                style={{ backgroundColor: 'var(--bg-editor)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
              <button
                onClick={addTextFile}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Text File
              </button>
            </div>
          </div>
        </div>

        <div className="xl:col-span-5">
          <ExecutionPanel
            execution={execution}
            lint={lint}
            stepIdx={stepIdx}
            setStepIdx={setStepIdx}
            onRun={handleRun}
            onReset={() => {
              setExecution(null);
              setStepIdx(0);
            }}
            inputText={inputText}
            setInputText={setInputText}
            defaultTab="console"
          />
        </div>
      </div>
    </div>
  );
};
