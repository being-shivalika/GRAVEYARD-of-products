import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { getLocalDateKey, formatReadableDate, formatTimeOnly } from '../../utils/dateUtils';
import { IconCheck, IconTrash } from '../ui/Icons';

const AUTOSAVE_DELAY_MS = 700;

export default function DailyNoteCard() {
  const { dailyNotes, saveDailyNote, deleteDailyNote, pushToast } = useArchive();
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const [draft, setDraft] = useState(null); // null means read live from store
  const [saveState, setSaveState] = useState('idle'); // idle | dirty | saving | saved | error
  const timerRef = useRef(null);
  const inFlightRef = useRef(false);
  const latestDraftRef = useRef({ date: todayKey, text: null });

  // Refresh local date key if the tab remains open across midnight
  useEffect(() => {
    const syncDate = () => {
      const next = getLocalDateKey();
      setTodayKey((prev) => {
        if (prev === next) return prev;
        setDraft(null);
        setSaveState('idle');
        return next;
      });
    };
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  const savedNote = useMemo(
    () => dailyNotes.find((n) => n.date === todayKey) || null,
    [dailyNotes, todayKey],
  );

  const savedContent = savedNote?.content || '';
  const displayText = draft !== null ? draft : savedContent;
  const isDirty = draft !== null && draft !== savedContent;

  useEffect(() => {
    latestDraftRef.current = { date: todayKey, text: draft };
  }, [todayKey, draft]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const persistNote = useCallback(
    async (date, content, { showToast = false } = {}) => {
      if (inFlightRef.current) return;
      // Avoid creating a phantom empty note if nothing exists yet
      const existing = dailyNotes.find((n) => n.date === date);
      if (!existing && !content.trim()) {
        setDraft(null);
        setSaveState('idle');
        return;
      }

      inFlightRef.current = true;
      setSaveState('saving');
      try {
        await saveDailyNote(date, content);
        // Only clear draft if the user hasn't typed newer text while saving
        if (latestDraftRef.current.date === date && latestDraftRef.current.text === content) {
          setDraft(null);
        }
        setSaveState('saved');
        if (showToast) pushToast('Note saved', 'success');
      } catch (err) {
        setSaveState('error');
        if (showToast) pushToast(err.message || 'Could not save note', 'error');
      } finally {
        inFlightRef.current = false;
      }
    },
    [dailyNotes, saveDailyNote, pushToast],
  );

  // Debounced auto-save whenever the user edits today's note
  useEffect(() => {
    if (!isDirty) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      persistNote(todayKey, draft);
    }, AUTOSAVE_DELAY_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [draft, isDirty, todayKey, persistNote]);

  const handleManualSave = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    await persistNote(todayKey, displayText, { showToast: true });
  };

  const handleBlur = () => {
    if (isDirty) {
      if (timerRef.current) clearTimeout(timerRef.current);
      persistNote(todayKey, displayText);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleManualSave();
    }
  };

  const statusText = useMemo(() => {
    if (saveState === 'saving') return 'Saving...';
    if (saveState === 'error') return 'Could not save — click Save to retry';
    if (saveState === 'dirty') return 'Unsaved changes';
    if (saveState === 'saved' || savedNote?.updatedAt) {
      const t = savedNote?.updatedAt ? formatTimeOnly(savedNote.updatedAt) : '';
      return t ? `Saved at ${t}` : 'Saved';
    }
    return 'Saves automatically as you type';
  }, [saveState, savedNote]);

  return (
    <section className="rounded-[14px] bg-white border border-[var(--border-default)] p-6 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[21px] font-semibold tracking-[-0.02em] text-[#242424]">
            A LITTLE NOTE FOR TODAY
          </h2>
          <p className="text-[12.5px] text-[#777777]">{formatReadableDate(todayKey)}</p>
        </div>

        <Link
          to="/tasks?tab=notes"
          className="nb-btn-secondary h-8 min-h-[34px] text-[12.5px] shrink-0"
        >
          Notes history →
        </Link>
      </div>

      <textarea
        rows={3}
        value={displayText}
        onChange={(e) => {
          setDraft(e.target.value);
          setSaveState('dirty');
        }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder="Thoughts, reminders, or anything worth jotting down..."
        className="nb-input min-h-[96px] resize-y text-[14px] leading-relaxed"
        aria-label="Today's daily note"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`text-[12px] ${
            saveState === 'error'
              ? 'text-[#7B2F2F] font-medium'
              : saveState === 'saved'
                ? 'text-[#364430]'
                : 'text-[#777777]'
          }`}
        >
          {statusText}
        </span>

        <div className="flex items-center gap-2 ml-auto">
          {savedNote && (
            <button
              type="button"
              onClick={async () => {
                if (timerRef.current) clearTimeout(timerRef.current);
                await deleteDailyNote(todayKey);
                setDraft(null);
                setSaveState('idle');
              }}
              className="nb-btn-ghost h-8 min-h-[34px] text-[12px] text-[#7B2F2F] hover:bg-[#F8EFEF]"
            >
              <IconTrash className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="button"
            disabled={saveState === 'saving' || (!isDirty && saveState !== 'error')}
            onClick={handleManualSave}
            className="nb-btn-primary h-8 min-h-[34px] px-3.5 text-[12.5px]"
          >
            <IconCheck className="w-3.5 h-3.5" />
            <span>{saveState === 'saving' ? 'Saving...' : 'Save note'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
