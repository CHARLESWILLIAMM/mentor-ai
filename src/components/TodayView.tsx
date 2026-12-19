import { useEffect, useMemo, useState } from 'react';
import {
  Sunrise,
  Target,
  Moon,
  Plus,
  Check,
  Trash2,
  Play,
  Pause,
  Square,
  SlidersHorizontal,
  Wind,
  MessageCircle,
} from 'lucide-react';
import { useMentor } from '../context/MentorContext';
import { todayKey } from '../lib/seedData';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TodayView() {
  const {
    state,
    todayAnchor,
    addMorningPriority,
    toggleMorningPriority,
    removeMorningPriority,
    saveEveningReflection,
    startFocusSession,
    finishFocusSession,
    activeFocusSession,
    setCheckinDrawerOpen,
    openToolkit,
    setActiveTab,
    sendMessage,
  } = useMentor();

  // Morning intention input
  const [priorityText, setPriorityText] = useState('');

  // Midday focus block setup & timer
  const [taskLabel, setTaskLabel] = useState('');
  const [plannedMinutes, setPlannedMinutes] = useState(25);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [timerPaused, setTimerPaused] = useState(false);

  // Evening reflection form
  const [stabilized, setStabilized] = useState(todayAnchor.eveningStabilized);
  const [drained, setDrained] = useState(todayAnchor.eveningDrained);
  const [eveningNote, setEveningNote] = useState(todayAnchor.eveningNote);
  const [eveningSaved, setEveningSaved] = useState(false);

  useEffect(() => {
    setStabilized(todayAnchor.eveningStabilized);
    setDrained(todayAnchor.eveningDrained);
    setEveningNote(todayAnchor.eveningNote);
  }, [todayAnchor.date, todayAnchor.eveningStabilized, todayAnchor.eveningDrained, todayAnchor.eveningNote]);

  // Sync active focus session remaining clock
  useEffect(() => {
    if (!activeFocusSession) {
      setRemainingSeconds(plannedMinutes * 60);
      setTimerPaused(false);
      return;
    }
    const elapsed = Math.floor(
      (Date.now() - new Date(activeFocusSession.startedAt).getTime()) / 1000
    );
    const left = Math.max(0, activeFocusSession.plannedMinutes * 60 - elapsed);
    setRemainingSeconds(left);
  }, [activeFocusSession, plannedMinutes]);

  useEffect(() => {
    if (!activeFocusSession || timerPaused) return;
    if (remainingSeconds <= 0) {
      finishFocusSession(activeFocusSession.id, activeFocusSession.plannedMinutes, 'completed');
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeFocusSession, timerPaused, remainingSeconds, finishFocusSession]);

  const today = todayKey();
  const todaysCheckins = useMemo(
    () => state.checkins.filter((c) => todayKey(new Date(c.createdAt)) === today),
    [state.checkins, today]
  );
  const todaysCompletedFocus = useMemo(
    () =>
      state.focusSessions.filter(
        (s) => s.status === 'completed' && todayKey(new Date(s.startedAt)) === today
      ),
    [state.focusSessions, today]
  );
  const todaysResets = useMemo(
    () => state.resets.filter((r) => todayKey(new Date(r.createdAt)) === today),
    [state.resets, today]
  );

  const handleStartFocus = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = taskLabel.trim();
    if (!label) return;
    setRemainingSeconds(plannedMinutes * 60);
    setTimerPaused(false);
    await startFocusSession(label, plannedMinutes);
    setTaskLabel('');
  };

  const handleFinishEarly = async (status: 'completed' | 'interrupted') => {
    if (!activeFocusSession) return;
    const elapsedMinutes = Math.max(
      1,
      Math.round((activeFocusSession.plannedMinutes * 60 - remainingSeconds) / 60)
    );
    await finishFocusSession(activeFocusSession.id, elapsedMinutes, status);
  };

  const handleSaveEvening = (e: React.FormEvent) => {
    e.preventDefault();
    saveEveningReflection({ stabilized, drained, note: eveningNote });
    setEveningSaved(true);
    setTimeout(() => setEveningSaved(false), 1800);
  };

  const talkAboutMorning = () => {
    setActiveTab('chat');
    sendMessage('Help me choose 1 or 2 calm morning priorities before I touch high-dopamine apps.');
  };

  const shareEveningWithMentor = () => {
    const summary = [
      stabilized ? `What stabilized me: ${stabilized}.` : '',
      drained ? `What drained me: ${drained}.` : '',
      eveningNote ? `Note: ${eveningNote}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    setActiveTab('chat');
    sendMessage(summary || "I'm winding down for the evening and want to debrief today.");
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-2xl mx-auto space-y-6 pb-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#948D82]">
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <h1 className="font-serif text-3xl text-[#282622] mt-0.5">Daily Anchors</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openToolkit('breathing')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622]"
            >
              <Wind className="w-3.5 h-3.5 text-[#4B6858]" />
              Toolkit
            </button>
            <button
              type="button"
              onClick={() => setCheckinDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium hover:bg-[#3F594B] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              15s Check-In
            </button>
          </div>
        </header>

        {/* Anchor 1: Morning Intention */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#F1ECE0] text-[#8B734B] flex items-center justify-center">
                <Sunrise className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#282622] leading-tight">
                  Morning Intention
                </h2>
                <p className="text-xs text-[#6C665D]">
                  Pick 1–2 meaningful priorities before touching feeds.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={talkAboutMorning}
              className="inline-flex items-center gap-1 text-xs text-[#4B6858] hover:underline shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Ask Mentor
            </button>
          </div>

          {todayAnchor.morningPriorities.length > 0 && (
            <ul className="space-y-2">
              {todayAnchor.morningPriorities.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleMorningPriority(p.id)}
                    className="flex items-center gap-3 text-left flex-1"
                  >
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                        p.done
                          ? 'bg-[#4B6858] border-[#4B6858] text-[#FCFBF7]'
                          : 'border-[#C5BCAD] bg-[#FCFBF7]'
                      }`}
                    >
                      {p.done && <Check className="w-3 h-3" />}
                    </span>
                    <span
                      className={`text-sm ${
                        p.done ? 'line-through text-[#948D82]' : 'text-[#282622]'
                      }`}
                    >
                      {p.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMorningPriority(p.id)}
                    className="p-1 text-[#948D82] hover:text-[#9E634C]"
                    aria-label="Remove priority"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {todayAnchor.morningPriorities.length < 2 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!priorityText.trim()) return;
                addMorningPriority(priorityText);
                setPriorityText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={priorityText}
                onChange={(e) => setPriorityText(e.target.value)}
                placeholder={
                  todayAnchor.morningPriorities.length === 0
                    ? 'Priority 1 — what matters most this morning?'
                    : 'Optional second priority…'
                }
                className="flex-1 rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
              <button
                type="submit"
                disabled={!priorityText.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-[#282622] text-[#FCFBF7] text-xs font-medium disabled:opacity-35 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#6C665D]">
              Two clear priorities set. Keeping the list short protects your focus.
            </p>
          )}
        </section>

        {/* Anchor 2: Midday Focus Block */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E5ECE7] text-[#4B6858] flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#282622] leading-tight">
                Midday Focus Block
              </h2>
              <p className="text-xs text-[#6C665D]">
                Distraction-free single-task timer—one label, zero clutter.
              </p>
            </div>
          </div>

          {activeFocusSession ? (
            <div className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-6 text-center space-y-5">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#4B6858] font-medium">
                  Active Focus Block
                </p>
                <p className="text-base font-medium text-[#282622]">
                  {activeFocusSession.taskLabel}
                </p>
              </div>

              <div className="font-serif text-5xl text-[#282622] tabular-nums tracking-tight">
                {formatTimer(remainingSeconds)}
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#E2DBD0] overflow-hidden">
                <div
                  className="h-full bg-[#4B6858] transition-all duration-1000 ease-linear"
                  style={{
                    width: `${
                      ((activeFocusSession.plannedMinutes * 60 - remainingSeconds) /
                        (activeFocusSession.plannedMinutes * 60)) *
                      100
                    }%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTimerPaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#282622] text-[#FCFBF7] text-xs font-medium"
                >
                  {timerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {timerPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => handleFinishEarly('completed')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" />
                  Finish Block
                </button>
                <button
                  type="button"
                  onClick={() => handleFinishEarly('interrupted')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622]"
                >
                  <Square className="w-3 h-3" />
                  Step Away
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStartFocus} className="space-y-3">
              <input
                type="text"
                value={taskLabel}
                onChange={(e) => setTaskLabel(e.target.value)}
                placeholder="Single task label (e.g., Outline Q3 memo without email)"
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[15, 25, 45, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setPlannedMinutes(min)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                        plannedMinutes === min
                          ? 'bg-[#E5ECE7] border-[#4B6858] text-[#2B4034] font-medium'
                          : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D]'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={!taskLabel.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium hover:bg-[#3F594B] disabled:opacity-35 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Begin Block
                </button>
              </div>
            </form>
          )}

          {todaysCompletedFocus.length > 0 && (
            <div className="pt-2 border-t border-[#E2DBD0]/70 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider text-[#948D82]">
                Completed today
              </p>
              {todaysCompletedFocus.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-xs text-[#6C665D]"
                >
                  <span className="text-[#282622]">{s.taskLabel}</span>
                  <span>{s.completedMinutes} min</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Anchor 3: Evening Wind-Down Reflection */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#EDE8DE] text-[#6C665D] flex items-center justify-center">
                <Moon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#282622] leading-tight">
                  Evening Wind-Down
                </h2>
                <p className="text-xs text-[#6C665D]">
                  Debrief what stabilized or drained your attention today.
                </p>
              </div>
            </div>
            {state.profile.screenCurfew && (
              <span className="text-[11px] text-[#6C665D] bg-[#F6F3EC] border border-[#E2DBD0] px-2.5 py-1 rounded-full shrink-0">
                Curfew {state.profile.screenCurfew}
              </span>
            )}
          </div>

          <form onSubmit={handleSaveEvening} className="space-y-3">
            <div>
              <label className="block text-xs text-[#6C665D] mb-1">
                What stabilized my attention today?
              </label>
              <input
                type="text"
                value={stabilized}
                onChange={(e) => setStabilized(e.target.value)}
                placeholder="e.g., Leaving my phone in the hallway during my first block"
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#6C665D] mb-1">
                What drained or pulled at my focus?
              </label>
              <input
                type="text"
                value={drained}
                onChange={(e) => setDrained(e.target.value)}
                placeholder="e.g., Afternoon tab-switching when energy dipped"
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#6C665D] mb-1">
                One quiet note for tomorrow (optional)
              </label>
              <input
                type="text"
                value={eveningNote}
                onChange={(e) => setEveningNote(e.target.value)}
                placeholder="e.g., Start with tea and one paper list before opening laptop"
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={shareEveningWithMentor}
                className="text-xs text-[#4B6858] hover:underline"
              >
                Debrief with Mentor in chat →
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#282622] text-[#FCFBF7] text-xs font-medium hover:bg-[#3A3732] transition-colors"
              >
                {eveningSaved ? 'Reflection saved' : 'Save Reflection'}
              </button>
            </div>
          </form>
        </section>

        {/* Today's Check-Ins & Quiet Wins */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-[#282622]">Today&apos;s Log</h2>
            <span className="text-xs text-[#6C665D]">
              {todaysCheckins.length} check-ins · {todaysResets.length} quiet resets
            </span>
          </div>

          {todaysCheckins.length === 0 && todaysResets.length === 0 ? (
            <p className="text-sm text-[#6C665D]">
              Nothing logged yet today. Talk naturally in chat or tap <strong>15s Check-In</strong>{' '}
              whenever you want to capture your current state.
            </p>
          ) : (
            <div className="space-y-2.5">
              {todaysCheckins.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] px-4 py-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[#6C665D]">
                    <span className="font-medium text-[#282622]">
                      Energy {c.mentalEnergy}/5 · Focus {c.focus}/5 · Urge {c.urgeIntensity}/5
                    </span>
                    <span>
                      {c.source === 'chat' ? 'From chat · ' : ''}
                      {new Date(c.createdAt).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {c.note && <p className="text-[#6C665D]">{c.note}</p>}
                </div>
              ))}

              {todaysResets.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-[#E5ECE7]/55 border border-[#CFE0D4] px-4 py-2.5 text-xs flex items-center justify-between text-[#2B4034]"
                >
                  <span>Quiet win · {r.activityLabel}</span>
                  <span>
                    {new Date(r.createdAt).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
