import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { TRIGGER_TAGS, type TriggerTag } from '../types';
import { useMentor } from '../context/MentorContext';

interface ScaleRowProps {
  label: string;
  lowLabel: string;
  highLabel: string;
  value: number;
  onChange: (val: number) => void;
  tone?: 'sage' | 'clay';
}

function ScaleRow({
  label,
  lowLabel,
  highLabel,
  value,
  onChange,
  tone = 'sage',
}: ScaleRowProps) {
  const activeClass =
    tone === 'clay'
      ? 'bg-[#9E634C] text-[#FCFBF7] border-[#9E634C]'
      : 'bg-[#4B6858] text-[#FCFBF7] border-[#4B6858]';

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-[#282622]">{label}</span>
        <span className="text-xs text-[#6C665D]">
          {value}/5 · {value <= 2 ? lowLabel : value === 3 ? 'Moderate' : highLabel}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`h-10 rounded-xl border text-sm font-medium transition-colors ${
              value === n
                ? activeClass
                : 'bg-[#F6F3EC] text-[#6C665D] border-[#E2DBD0] hover:border-[#C7BEB0]'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-[#948D82]">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );
}

export function QuickCheckinDrawer() {
  const { checkinDrawerOpen, setCheckinDrawerOpen, addManualCheckin } = useMentor();
  const [mentalEnergy, setMentalEnergy] = useState(3);
  const [focus, setFocus] = useState(3);
  const [urgeIntensity, setUrgeIntensity] = useState(2);
  const [selectedTriggers, setSelectedTriggers] = useState<TriggerTag[]>([]);
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!checkinDrawerOpen) return null;

  const toggleTrigger = (tag: TriggerTag) => {
    setSelectedTriggers((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async () => {
    await addManualCheckin({
      mentalEnergy,
      focus,
      urgeIntensity,
      triggers: selectedTriggers,
      note,
    });
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      setSelectedTriggers([]);
      setNote('');
      setCheckinDrawerOpen(false);
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#282622]/25 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={() => setCheckinDrawerOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-6 shadow-lg max-h-[90vh] overflow-y-auto animate-calm-fade"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="font-serif text-2xl text-[#282622] leading-tight">
              Quick State Check-In
            </h2>
            <p className="text-xs text-[#6C665D] mt-1">
              Takes under 15 seconds. Just notice where you are—no judgment.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCheckinDrawerOpen(false)}
            className="p-2 rounded-full text-[#6C665D] hover:bg-[#EDE8DE] transition-colors"
            aria-label="Close check-in"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5">
          <ScaleRow
            label="Mental Energy"
            lowLabel="Depleted"
            highLabel="Clear & rested"
            value={mentalEnergy}
            onChange={setMentalEnergy}
          />

          <ScaleRow
            label="Focus"
            lowLabel="Scattered"
            highLabel="Steady"
            value={focus}
            onChange={setFocus}
          />

          <ScaleRow
            label="Urge Intensity"
            lowLabel="Quiet"
            highLabel="Strong pull"
            value={urgeIntensity}
            onChange={setUrgeIntensity}
            tone="clay"
          />

          <div className="space-y-2.5 pt-1">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#282622]">
                Triggers present <span className="text-[#948D82] font-normal">(optional)</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TRIGGER_TAGS.map((tag) => {
                const active = selectedTriggers.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTrigger(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                      active
                        ? 'bg-[#F3E7E1] border-[#9E634C] text-[#6F4130] font-medium'
                        : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D] hover:border-[#C7BEB0]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="checkin-note" className="text-xs text-[#6C665D]">
              One-line context (optional)
            </label>
            <input
              id="checkin-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Afternoon dip after meetings, tempted to open feeds..."
              className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={savedNotice}
            className="w-full py-3 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-sm font-medium hover:bg-[#3F594B] transition-colors flex items-center justify-center gap-2"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                Check-in logged
              </>
            ) : (
              'Save Check-In'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
