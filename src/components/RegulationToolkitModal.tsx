import { useEffect, useMemo, useState } from 'react';
import { X, Wind, Waves, Leaf, Play, Pause, RotateCcw, Check } from 'lucide-react';
import type { ToolkitType } from '../types';
import { useMentor } from '../context/MentorContext';

interface LowStimOption {
  label: string;
  durationLabel: string;
  seconds: number;
  detail: string;
}

const LOW_STIM_BY_ENERGY: Record<'low' | 'medium' | 'high', LowStimOption[]> = {
  low: [
    {
      label: 'Drink a full glass of water slowly',
      durationLabel: '2 min',
      seconds: 120,
      detail: 'No phone in hand. Notice temperature and swallow slowly.',
    },
    {
      label: 'Look out a window at distant objects',
      durationLabel: '2 min',
      seconds: 120,
      detail: 'Let your visual focus soften past the screen plane.',
    },
    {
      label: 'Lie back and close your eyes in silence',
      durationLabel: '4 min',
      seconds: 240,
      detail: 'True quiet restores baseline far better than passive scrolling.',
    },
  ],
  medium: [
    {
      label: 'Step outside without your phone',
      durationLabel: '3 min',
      seconds: 180,
      detail: 'Natural daylight and fresh air reset restlessness cleanly.',
    },
    {
      label: 'Clear one flat surface on your desk',
      durationLabel: '3 min',
      seconds: 180,
      detail: 'A simple physical finish creates calm, steady momentum.',
    },
    {
      label: 'Write 3 lines on paper about what matters next',
      durationLabel: '3 min',
      seconds: 180,
      detail: 'Externalize mental tabs before touching a keyboard.',
    },
  ],
  high: [
    {
      label: 'Take a 5-minute walk with zero audio',
      durationLabel: '5 min',
      seconds: 300,
      detail: 'No podcasts, no music—let your thoughts settle on their own.',
    },
    {
      label: 'Do 15 slow body-weight stretches or shoulder rolls',
      durationLabel: '3 min',
      seconds: 180,
      detail: 'Channel restless physical energy out of the nervous system.',
    },
    {
      label: 'Make tea or coffee while watching only the process',
      durationLabel: '4 min',
      seconds: 240,
      detail: 'Single-task one ordinary ritual from start to finish.',
    },
  ],
};

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function RegulationToolkitModal() {
  const {
    toolkitOpen,
    toolkitInitialTool,
    closeToolkit,
    latestEnergyLevel,
    logRegulationReset,
  } = useMentor();

  const [activeTool, setActiveTool] = useState<ToolkitType>(toolkitInitialTool);

  // Breathing state (2 minutes = 120s, 14s cycle: 4s inhale, 4s hold, 6s exhale)
  const [breathRemaining, setBreathRemaining] = useState(120);
  const [breathRunning, setBreathRunning] = useState(false);

  // Urge surfing state (3 min = 180s or 5 min = 300s)
  const [urgeTotal, setUrgeTotal] = useState(180);
  const [urgeRemaining, setUrgeRemaining] = useState(180);
  const [urgeRunning, setUrgeRunning] = useState(false);

  // Low-stim activity energy selector
  const defaultEnergyTier: 'low' | 'medium' | 'high' =
    latestEnergyLevel <= 2 ? 'low' : latestEnergyLevel === 3 ? 'medium' : 'high';
  const [energyTier, setEnergyTier] = useState<'low' | 'medium' | 'high'>(defaultEnergyTier);
  const [selectedActivity, setSelectedActivity] = useState<LowStimOption | null>(null);

  // Quiet completion reflection
  const [completedPayload, setCompletedPayload] = useState<{
    toolType: ToolkitType;
    activityLabel: string;
    durationSeconds: number;
  } | null>(null);

  useEffect(() => {
    if (toolkitOpen) {
      setActiveTool(toolkitInitialTool);
      setEnergyTier(
        latestEnergyLevel <= 2 ? 'low' : latestEnergyLevel === 3 ? 'medium' : 'high'
      );
      setCompletedPayload(null);
      setBreathRunning(false);
      setBreathRemaining(120);
      setUrgeRunning(false);
      setUrgeRemaining(urgeTotal);
      setSelectedActivity(null);
    }
  }, [toolkitOpen, toolkitInitialTool, latestEnergyLevel, urgeTotal]);

  // Breathing timer tick
  useEffect(() => {
    if (!breathRunning) return;
    if (breathRemaining <= 0) {
      setBreathRunning(false);
      setCompletedPayload({
        toolType: 'breathing',
        activityLabel: 'Two-Minute Breathing Reset',
        durationSeconds: 120,
      });
      return;
    }
    const id = window.setInterval(() => setBreathRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(id);
  }, [breathRunning, breathRemaining]);

  // Urge-surfing timer tick
  useEffect(() => {
    if (!urgeRunning) return;
    if (urgeRemaining <= 0) {
      setUrgeRunning(false);
      setCompletedPayload({
        toolType: 'urge_surfing',
        activityLabel: `Guided Urge-Surfing (${Math.round(urgeTotal / 60)} min)`,
        durationSeconds: urgeTotal,
      });
      return;
    }
    const id = window.setInterval(() => setUrgeRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(id);
  }, [urgeRunning, urgeRemaining, urgeTotal]);

  const breathPhase = useMemo(() => {
    const elapsed = 120 - breathRemaining;
    const cyclePos = elapsed % 14;
    if (!breathRunning && elapsed === 0) {
      return { label: 'Ready when you are', sub: '4s inhale · 4s hold · 6s exhale', scale: 0.92 };
    }
    if (cyclePos < 4) {
      return { label: 'Inhale slowly', sub: `Through the nose · ${4 - cyclePos}s`, scale: 1.08 };
    }
    if (cyclePos < 8) {
      return { label: 'Hold softly', sub: `Unclench your jaw · ${8 - cyclePos}s`, scale: 1.08 };
    }
    return { label: 'Long exhale', sub: `Drop your shoulders · ${14 - cyclePos}s`, scale: 0.88 };
  }, [breathRemaining, breathRunning]);

  const urgeStage = useMemo(() => {
    const progress = (urgeTotal - urgeRemaining) / urgeTotal;
    if (progress < 0.25) {
      return {
        title: '1. Name the pull',
        body: 'Label it quietly: "This is just an urge for quick stimulation." You do not have to obey or fight it.',
      };
    }
    if (progress < 0.55) {
      return {
        title: '2. Notice where it sits',
        body: 'Scan your chest, hands, or eyes. Restlessness is a physical sensation—observe it with curiosity.',
      };
    }
    if (progress < 0.82) {
      return {
        title: '3. Watch the wave crest',
        body: 'Like any wave, an impulse peaks and loses momentum when you refrain from feeding it.',
      };
    }
    return {
      title: '4. Let it taper off',
      body: 'Feel the quiet space returning. When the timer ends, choose your next step deliberately.',
    };
  }, [urgeRemaining, urgeTotal]);

  if (!toolkitOpen) return null;

  const finishAndLog = async (helpful: boolean) => {
    if (!completedPayload) return;
    await logRegulationReset({
      ...completedPayload,
      helpful,
    });
    closeToolkit();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#282622]/25 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={closeToolkit}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-6 shadow-lg max-h-[90vh] overflow-y-auto animate-calm-fade"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="font-serif text-2xl text-[#282622] leading-tight">
              Regulation Toolkit
            </h2>
            <p className="text-xs text-[#6C665D] mt-0.5">
              Low-stimulation resets to steady your baseline in the moment.
            </p>
          </div>
          <button
            type="button"
            onClick={closeToolkit}
            className="p-2 rounded-full text-[#6C665D] hover:bg-[#EDE8DE] transition-colors"
            aria-label="Close toolkit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quiet Win Completion Screen */}
        {completedPayload ? (
          <div className="py-6 text-center space-y-5 animate-calm-fade">
            <div className="w-12 h-12 rounded-full bg-[#E5ECE7] text-[#4B6858] mx-auto flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-serif text-2xl text-[#282622]">A quiet win</h3>
              <p className="text-sm text-[#6C665D] max-w-xs mx-auto">
                You completed <span className="text-[#282622] font-medium">{completedPayload.activityLabel}</span>. Did this help steady your attention?
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => finishAndLog(true)}
                className="px-5 py-2.5 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-sm font-medium hover:bg-[#3F594B] transition-colors"
              >
                Yes, I feel steadier
              </button>
              <button
                type="button"
                onClick={() => finishAndLog(false)}
                className="px-5 py-2.5 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] text-[#6C665D] text-sm hover:border-[#C7BEB0] transition-colors"
              >
                Not quite this time
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Tool Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] mb-6">
              {(
                [
                  { id: 'breathing', label: 'Breathe', icon: Wind },
                  { id: 'urge_surfing', label: 'Urge Surf', icon: Waves },
                  { id: 'low_stim_activity', label: 'Alternatives', icon: Leaf },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = activeTool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTool(id);
                      setBreathRunning(false);
                      setUrgeRunning(false);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#FCFBF7] text-[#282622] shadow-xs border border-[#E2DBD0]'
                        : 'text-[#6C665D] hover:text-[#282622]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* 1. Two-Minute Breathing Reset */}
            {activeTool === 'breathing' && (
              <div className="flex flex-col items-center text-center space-y-6 py-2">
                <div className="relative flex items-center justify-center w-48 h-48">
                  <div
                    className="absolute inset-4 rounded-full bg-[#E5ECE7] transition-transform duration-[4000ms] ease-in-out"
                    style={{ transform: `scale(${breathPhase.scale})` }}
                  />
                  <div
                    className="absolute inset-9 rounded-full bg-[#D3E0D7] transition-transform duration-[4000ms] ease-in-out"
                    style={{ transform: `scale(${breathPhase.scale})` }}
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="font-serif text-3xl text-[#282622] tabular-nums">
                      {formatClock(breathRemaining)}
                    </span>
                    <span className="text-xs font-medium text-[#4B6858] mt-1">
                      {breathPhase.label}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#6C665D]">{breathPhase.sub}</p>

                <div className="flex items-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => setBreathRunning((r) => !r)}
                    className="flex-1 py-3 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-sm font-medium hover:bg-[#3F594B] transition-colors flex items-center justify-center gap-2"
                  >
                    {breathRunning ? (
                      <>
                        <Pause className="w-4 h-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> {breathRemaining < 120 ? 'Resume' : 'Begin 2-Min Reset'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBreathRunning(false);
                      setBreathRemaining(120);
                    }}
                    className="p-3 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] text-[#6C665D] hover:text-[#282622]"
                    aria-label="Reset breathing timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {breathRemaining < 120 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBreathRunning(false);
                      setCompletedPayload({
                        toolType: 'breathing',
                        activityLabel: 'Two-Minute Breathing Reset',
                        durationSeconds: Math.max(15, 120 - breathRemaining),
                      });
                    }}
                    className="text-xs text-[#6C665D] underline underline-offset-4 hover:text-[#282622]"
                  >
                    I feel calmer — log quiet win now
                  </button>
                )}
              </div>
            )}

            {/* 2. Guided Urge-Surfing Timer */}
            {activeTool === 'urge_surfing' && (
              <div className="space-y-5 py-1">
                <div className="flex items-center justify-center gap-2">
                  {[180, 300].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={urgeRunning}
                      onClick={() => {
                        setUrgeTotal(sec);
                        setUrgeRemaining(sec);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors ${
                        urgeTotal === sec
                          ? 'bg-[#EDE8DE] border-[#8B734B] text-[#282622] font-medium'
                          : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D]'
                      }`}
                    >
                      {sec / 60} minutes
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-5 text-center space-y-3">
                  <div className="font-serif text-4xl text-[#282622] tabular-nums">
                    {formatClock(urgeRemaining)}
                  </div>
                  {/* Soft wave progress bar */}
                  <div className="w-full h-1.5 rounded-full bg-[#E2DBD0] overflow-hidden">
                    <div
                      className="h-full bg-[#4B6858] transition-all duration-1000 ease-linear"
                      style={{ width: `${((urgeTotal - urgeRemaining) / urgeTotal) * 100}%` }}
                    />
                  </div>
                  <div className="pt-2 space-y-1">
                    <p className="text-sm font-medium text-[#282622]">{urgeStage.title}</p>
                    <p className="text-xs text-[#6C665D] leading-relaxed">{urgeStage.body}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setUrgeRunning((r) => !r)}
                    className="flex-1 py-3 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-sm font-medium hover:bg-[#3F594B] transition-colors flex items-center justify-center gap-2"
                  >
                    {urgeRunning ? (
                      <>
                        <Pause className="w-4 h-4" /> Pause Wave
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> {urgeRemaining < urgeTotal ? 'Resume' : 'Start Urge-Surfing'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUrgeRunning(false);
                      setUrgeRemaining(urgeTotal);
                    }}
                    className="p-3 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] text-[#6C665D] hover:text-[#282622]"
                    aria-label="Reset urge timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {urgeRemaining < urgeTotal && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setUrgeRunning(false);
                        setCompletedPayload({
                          toolType: 'urge_surfing',
                          activityLabel: `Guided Urge-Surfing (${Math.round(urgeTotal / 60)} min)`,
                          durationSeconds: Math.max(20, urgeTotal - urgeRemaining),
                        });
                      }}
                      className="text-xs text-[#6C665D] underline underline-offset-4 hover:text-[#282622]"
                    >
                      The urge passed — log quiet win
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 3. Low-Stimulation Alternatives */}
            {activeTool === 'low_stim_activity' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6C665D]">Match your current energy:</span>
                  <div className="flex gap-1.5">
                    {(['low', 'medium', 'high'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          setEnergyTier(tier);
                          setSelectedActivity(null);
                        }}
                        className={`px-3 py-1 rounded-full text-xs capitalize border transition-colors ${
                          energyTier === tier
                            ? 'bg-[#E5ECE7] border-[#4B6858] text-[#2B4034] font-medium'
                            : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D]'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {LOW_STIM_BY_ENERGY[energyTier].map((opt) => {
                    const isSelected = selectedActivity?.label === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedActivity(opt)}
                        className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                          isSelected
                            ? 'bg-[#E5ECE7]/60 border-[#4B6858]'
                            : 'bg-[#F6F3EC] border-[#E2DBD0] hover:border-[#C7BEB0]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#282622]">{opt.label}</span>
                          <span className="text-[11px] text-[#6C665D] shrink-0">
                            {opt.durationLabel}
                          </span>
                        </div>
                        <p className="text-xs text-[#6C665D] mt-1 leading-relaxed">{opt.detail}</p>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!selectedActivity}
                  onClick={() => {
                    if (!selectedActivity) return;
                    setCompletedPayload({
                      toolType: 'low_stim_activity',
                      activityLabel: selectedActivity.label,
                      durationSeconds: selectedActivity.seconds,
                    });
                  }}
                  className="w-full py-3 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-sm font-medium hover:bg-[#3F594B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {selectedActivity
                    ? 'I did this — Log Quiet Win'
                    : 'Choose one offline reset above'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
