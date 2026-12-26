import { useState, useRef } from 'react';
import { IconCheck, IconCode, IconLink, IconCheckSquare } from './Icons';

/**
 * Lightweight Notion-like structured documentation editor.
 * Supports headings, bold, bulleted lists, interactive checklists, links, and code snippets.
 */
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-[#1c1c1a]">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1 py-0.5 rounded bg-[#f2f2ee] font-mono text-[12px] text-[#33332f]">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2563eb] underline decoration-[#bfdbfe] hover:decoration-[#2563eb]"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

export default function NotebookEditor({
  value = '',
  onSave,
  placeholder = 'Write notes, checklists (`- [ ]`), bullet lists, links, or code snippets...',
  minRows = 3,
  initialMode = 'preview',
}) {
  const [mode, setMode] = useState(value?.trim() ? initialMode : 'edit');
  const [draft, setDraft] = useState(value);
  const [savedState, setSavedState] = useState(''); // '' | 'saved'
  const textareaRef = useRef(null);

  const startEdit = () => {
    setDraft(value || '');
    setMode('edit');
  };

  const commitSave = () => {
    if (draft !== value) {
      onSave(draft);
      setSavedState('saved');
      setTimeout(() => setSavedState(''), 1800);
    }
    setMode('preview');
  };

  const insertSnippet = (prefix, suffix = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draft.slice(start, end);
    const next = draft.slice(0, start) + prefix + selected + suffix + draft.slice(end);
    setDraft(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const toggleChecklistLine = (lineIdx) => {
    const lines = (value || '').split('\n');
    const line = lines[lineIdx];
    if (line.startsWith('- [ ] ')) lines[lineIdx] = '- [x] ' + line.slice(6);
    else if (line.startsWith('- [x] ')) lines[lineIdx] = '- [ ] ' + line.slice(6);
    onSave(lines.join('\n'));
  };

  if (mode === 'edit') {
    return (
      <div className="space-y-2 pt-2">
        {/* Clean Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1 pb-1.5 border-b border-[#efefef]">
          <button type="button" onClick={() => insertSnippet('### ')} className="px-2 py-1 rounded text-[11px] font-medium text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer" title="Heading">H</button>
          <button type="button" onClick={() => insertSnippet('**', '**')} className="px-2 py-1 rounded text-[11px] font-bold text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer" title="Bold">B</button>
          <button type="button" onClick={() => insertSnippet('- ')} className="px-2 py-1 rounded text-[11px] text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer" title="Bullet list">• List</button>
          <button type="button" onClick={() => insertSnippet('- [ ] ')} className="px-2 py-1 rounded text-[11px] text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer inline-flex items-center gap-1" title="Checklist">
            <IconCheckSquare className="w-3 h-3" /> Task
          </button>
          <button type="button" onClick={() => insertSnippet('[label](', ')')} className="px-2 py-1 rounded text-[11px] text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer inline-flex items-center gap-1" title="Link">
            <IconLink className="w-3 h-3" /> Link
          </button>
          <button type="button" onClick={() => insertSnippet('```\n', '\n```')} className="px-2 py-1 rounded text-[11px] text-[#52524c] hover:bg-[#f4f4f1] cursor-pointer inline-flex items-center gap-1" title="Code snippet">
            <IconCode className="w-3 h-3" /> Code
          </button>
          <span className="ml-auto text-[10px] font-mono text-[#96968e]">Markdown supported</span>
        </div>

        <textarea
          ref={textareaRef}
          rows={Math.max(minRows, Math.min(14, (draft || '').split('\n').length + 1))}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="nb-input font-sans text-[13px] leading-relaxed resize-y"
          autoFocus
        />

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => setMode('preview')} className="nb-btn-ghost">Cancel</button>
          <button type="button" onClick={commitSave} className="nb-btn-primary">Save</button>
        </div>
      </div>
    );
  }

  // Preview mode with clickable checkboxes
  const content = (value || '').trim();
  if (!content) {
    return (
      <button
        type="button"
        onClick={startEdit}
        className="w-full text-left pt-2 pb-1 text-xs text-[#919189] hover:text-[#1c1c1a] italic cursor-pointer"
      >
        Click to add notes...
      </button>
    );
  }

  const lines = value.split('\n');
  const blocks = [];
  let inCode = false;
  let codeBuf = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push({ kind: 'code', text: codeBuf.join('\n'), idx });
        codeBuf = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }
    if (inCode) {
      codeBuf.push(line);
      return;
    }
    blocks.push({ kind: 'line', text: line, idx });
  });
  if (inCode && codeBuf.length) {
    blocks.push({ kind: 'code', text: codeBuf.join('\n'), idx: lines.length });
  }

  return (
    <div className="pt-2 space-y-1.5 group relative">
      {savedState === 'saved' && (
        <span className="absolute top-0 right-0 text-[10px] font-mono text-[#2f6f55]">Saved</span>
      )}
      <div className="space-y-1 text-[13.5px] text-[#30302c] leading-relaxed">
        {blocks.map((b) => {
          if (b.kind === 'code') {
            return (
              <pre
                key={b.idx}
                className="my-2 p-3 rounded-md bg-[#f5f5f2] border border-[#e7e7e2] font-mono text-[12px] text-[#262623] overflow-x-auto"
              >
                <code>{b.text}</code>
              </pre>
            );
          }
          const line = b.text;
          if (!line.trim()) return <div key={b.idx} className="h-1.5" />;
          if (line.startsWith('### ')) {
            return <h4 key={b.idx} className="text-sm font-semibold text-[#1c1c1a] pt-1">{renderInline(line.slice(4))}</h4>;
          }
          if (line.startsWith('## ')) {
            return <h3 key={b.idx} className="text-base font-semibold text-[#1c1c1a] pt-1.5">{renderInline(line.slice(3))}</h3>;
          }
          if (line.startsWith('- [ ] ') || line.startsWith('- [x] ')) {
            const done = line.startsWith('- [x] ');
            return (
              <button
                key={b.idx}
                type="button"
                onClick={() => toggleChecklistLine(b.idx)}
                className="flex items-start gap-2 w-full text-left py-0.5 cursor-pointer hover:bg-[#fafaf8] rounded px-1 -mx-1"
              >
                <span className={`mt-0.5 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                  done ? 'bg-[#1c1c1a] border-[#1c1c1a] text-white' : 'border-[#c8c8c0] bg-white'
                }`}>
                  {done && <IconCheck className="w-2.5 h-2.5" />}
                </span>
                <span className={done ? 'line-through text-[#8a8a82]' : ''}>{renderInline(line.slice(6))}</span>
              </button>
            );
          }
          if (line.startsWith('- ')) {
            return (
              <div key={b.idx} className="flex items-start gap-2 pl-1">
                <span className="text-[#999990] select-none">•</span>
                <span>{renderInline(line.slice(2))}</span>
              </div>
            );
          }
          return <p key={b.idx}>{renderInline(line)}</p>;
        })}
      </div>
      <div className="pt-1">
        <button
          type="button"
          onClick={startEdit}
          className="text-[11px] font-medium text-[#7b7b73] hover:text-[#1c1c1a] cursor-pointer"
        >
          Edit section
        </button>
      </div>
    </div>
  );
}
