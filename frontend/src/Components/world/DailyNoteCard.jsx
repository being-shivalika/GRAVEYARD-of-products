import { useMemo, useState } from 'react';
import { useArchive } from '../../data/archiveStore';
import { getLocalDateKey, formatReadableDate } from '../../utils/dateUtils';
import { IconCheck, IconTrash, IconCalendar } from '../ui/Icons';

export default function DailyNoteCard() {
  const { dailyNotes, saveDailyNote, deleteDailyNote, pushToast } = useArchive();
  const todayKey = useMemo(() => getLocalDateKey(), []);

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [draft, setDraft] = useState(null); // null means read live from store
  const [saving, setSaving] = useState(false);

  const savedNote = useMemo(
    () => dailyNotes.find((n) => n.date === selectedDate) || null,
    [dailyNotes, selectedDate],
  );

  const displayText = draft !== null ? draft : (savedNote?.content || '');
  const isDirty = draft !== null && draft !== (savedNote?.content || '');

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDailyNote(selectedDate, displayText);
      setDraft(null);
      pushToast('Note saved', 'success');
    } catch (err) {
      pushToast(err.message || 'Could not save note', 'error');
    } finally {
      setSaving(false);
    }
  };

  const switchDate = (nextDate) => {
    setSelectedDate(nextDate || todayKey);
    setDraft(null);
  };

  return (
    <section className="rounded-[14px] bg-white border border-[var(--border-default)] p-6 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[21px] font-semibold tracking-[-0.02em] text-[#242424]">
            A LITTLE NOTE FOR TODAY
          </h2>
          <p className="text-[12.5px] text-[#777777]">{formatReadableDate(selectedDate)}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <IconCalendar className="w-3.5 h-3.5 text-[#777777] absolute left-2.5 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => switchDate(e.target.value)}
              className="nb-input h-8 min-h-[34px] pl-8 pr-2 text-[12px] w-[148px]"
              aria-label="Select note date"
            />
          </div>
          {selectedDate !== todayKey && (
            <button type="button" onClick={() => switchDate(todayKey)} className="nb-btn-ghost text-[12px]">
              Today
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={3}
        value={displayText}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Thoughts, reminders, or anything worth jotting down..."
        className="nb-input min-h-[96px] resize-y text-[14px] leading-relaxed"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Previous notes quick pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {dailyNotes.slice(0, 4).map((n) => (
            <button
              key={n.date}
              type="button"
              onClick={() => switchDate(n.date)}
              className={`px-2 py-0.5 rounded-[5px] font-mono text-[11px] border cursor-pointer transition-colors ${
                n.date === selectedDate
                  ? 'bg-[#242424] border-[#242424] text-white'
                  : 'bg-[#F8F8F6] border-[#E8E7E3] text-[#5D5D59] hover:border-[#D99543]'
              }`}
            >
              {n.date === todayKey ? 'Today' : n.date.slice(5)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {savedNote && (
            <button
              type="button"
              onClick={async () => {
                await deleteDailyNote(selectedDate);
                setDraft(null);
              }}
              className="nb-btn-ghost h-8 min-h-[34px] text-[12px] text-[#7B2F2F] hover:bg-[#F8EFEF]"
            >
              <IconTrash className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving || (!isDirty && !savedNote && !displayText.trim())}
            onClick={handleSave}
            className="nb-btn-primary h-8 min-h-[34px] px-3.5 text-[12.5px]"
          >
            <IconCheck className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save note'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
