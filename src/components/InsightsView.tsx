import { useMemo, useState } from 'react';
import { Clock, Compass, Leaf, AlertCircle } from 'lucide-react';
import { useMentor } from '../context/MentorContext';
import { computeWeeklyInsights, type DailyTrendPoint } from '../lib/insightsEngine';

function SoftTrendChart({ points }: { points: DailyTrendPoint[] }) {
  const [visible, setVisible] = useState({
    focus: true,
    energy: true,
    urge: true,
  });

  const width = 560;
  const height = 190;
  const padX = 32;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    points.length <= 1 ? padX + innerW / 2 : padX + (idx / (points.length - 1)) * innerW;
  const yFor = (val: number) => padTop + innerH - ((val - 1) / 4) * innerH;

  const buildPath = (key: 'focus' | 'energy' | 'urge') => {
    const valid = points
      .map((pt, idx) => ({ idx, val: pt[key] }))
      .filter((item): item is { idx: number; val: number } => item.val !== null);

    if (valid.length === 0) return { path: '', dots: [] as Array<{ x: number; y: number; v: number }> };

    const coords = valid.map((item) => ({ x: xFor(item.idx), y: yFor(item.val), v: item.val }));
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const midX = (prev.x + curr.x) / 2;
      d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return { path: d, dots: coords };
  };

  const focusSeries = buildPath('focus');
  const energySeries = buildPath('energy');
  const urgeSeries = buildPath('urge');
  const hasAnyData = points.some((p) => p.count > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl text-[#282622]">7-Day Rhythm</h2>
          <p className="text-xs text-[#6C665D]">Soft daily averages (1–5 scale)</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {(
            [
              { key: 'focus', label: 'Focus', color: '#4B6858' },
              { key: 'energy', label: 'Energy', color: '#8B734B' },
              { key: 'urge', label: 'Urge', color: '#9E634C' },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setVisible((v) => ({ ...v, [s.key]: !v[s.key] }))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-opacity ${
                visible[s.key]
                  ? 'bg-[#F6F3EC] border-[#E2DBD0] text-[#282622]'
                  : 'opacity-45 bg-transparent border-transparent text-[#6C665D]'
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {!hasAnyData ? (
        <div className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-8 text-center text-xs text-[#6C665D]">
          Log your first check-in or mention how you feel in chat to begin mapping your calm weekly
          rhythm.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[300px]"
            role="img"
            aria-label="Weekly focus, energy, and urge trend chart"
          >
            {/* Subtle horizontal guide lines for 1, 3, 5 */}
            {[1, 3, 5].map((level) => (
              <g key={level}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={yFor(level)}
                  y2={yFor(level)}
                  stroke="#E8E2D7"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <text
                  x={12}
                  y={yFor(level) + 3}
                  fontSize="10"
                  fill="#948D82"
                  fontFamily="Inter, sans-serif"
                >
                  {level}
                </text>
              </g>
            ))}

            {/* Energy line */}
            {visible.energy && energySeries.path && (
              <g>
                <path
                  d={energySeries.path}
                  fill="none"
                  stroke="#8B734B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                {energySeries.dots.map((dot, i) => (
                  <circle key={i} cx={dot.x} cy={dot.y} r="3.2" fill="#8B734B" />
                ))}
              </g>
            )}

            {/* Urge line */}
            {visible.urge && urgeSeries.path && (
              <g>
                <path
                  d={urgeSeries.path}
                  fill="none"
                  stroke="#9E634C"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                {urgeSeries.dots.map((dot, i) => (
                  <circle key={i} cx={dot.x} cy={dot.y} r="3.2" fill="#9E634C" />
                ))}
              </g>
            )}

            {/* Focus line */}
            {visible.focus && focusSeries.path && (
              <g>
                <path
                  d={focusSeries.path}
                  fill="none"
                  stroke="#4B6858"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {focusSeries.dots.map((dot, i) => (
                  <circle
                    key={i}
                    cx={dot.x}
                    cy={dot.y}
                    r="3.8"
                    fill="#FCFBF7"
                    stroke="#4B6858"
                    strokeWidth="2"
                  />
                ))}
              </g>
            )}

            {/* Day labels */}
            {points.map((pt, idx) => (
              <text
                key={pt.dateKey}
                x={xFor(idx)}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#6C665D"
                fontFamily="Inter, sans-serif"
              >
                {pt.label}
              </text>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

export function InsightsView() {
  const { state } = useMentor();
  const insights = useMemo(() => computeWeeklyInsights(state), [state]);
  const maxTriggerCount = insights.topTriggers[0]?.count ?? 1;

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-2xl mx-auto space-y-6 pb-8">
        <header>
          <p className="text-xs uppercase tracking-wider text-[#948D82]">Last 7 Days</p>
          <h1 className="font-serif text-3xl text-[#282622] mt-0.5">Pattern Insights</h1>
          <p className="text-xs text-[#6C665D] mt-1">
            Quiet observations drawn from your check-ins, focus blocks, and conversations.
          </p>
        </header>

        {/* Plain-Language Mentor Takeaway */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#4B6858]">
            <Compass className="w-4 h-4" />
            <span>Mentor&apos;s Weekly Takeaway</span>
          </div>
          <p className="text-[15px] text-[#282622] leading-relaxed">{insights.mentorTakeaway}</p>
        </section>

        {/* Soft Weekly Trend Line */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6">
          <SoftTrendChart points={insights.trend} />
        </section>

        {/* Peak Focus Window & Quiet Weekly Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#6C665D]">
              <Clock className="w-4 h-4 text-[#4B6858]" />
              <span>Peak Focus Window</span>
            </div>
            <p className="font-serif text-2xl text-[#282622] leading-snug">
              {insights.peakFocusWindow}
            </p>
            <p className="text-xs text-[#6C665D] leading-relaxed">{insights.peakFocusDetail}</p>
          </section>

          <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 space-y-3">
            <p className="text-xs text-[#6C665D]">Steady Effort This Week</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-3">
                <p className="font-serif text-2xl text-[#282622]">{insights.totalFocusMinutes}m</p>
                <p className="text-[11px] text-[#6C665D]">
                  across {insights.completedFocusBlocks}{' '}
                  {insights.completedFocusBlocks === 1 ? 'block' : 'blocks'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#E5ECE7]/60 border border-[#CFE0D4] p-3">
                <p className="font-serif text-2xl text-[#2B4034]">{insights.quietWinsCount}</p>
                <p className="text-[11px] text-[#4B6858]">quiet resets logged</p>
              </div>
            </div>
          </section>
        </div>

        {/* Common Triggers Preceding Crashes */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#9E634C]" />
            <h2 className="font-serif text-xl text-[#282622]">Triggers Preceding Attention Dips</h2>
          </div>

          {insights.topTriggers.length === 0 ? (
            <p className="text-xs text-[#6C665D]">
              No triggers logged this week yet. Tagging moments when urges spike helps reveal your
              patterns.
            </p>
          ) : (
            <div className="space-y-3">
              {insights.topTriggers.map((t) => (
                <div key={t.tag} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-medium text-[#282622]">{t.tag}</span>
                    <span className="text-[#6C665D]">
                      {t.count}x logged
                      {t.precedesCrashCount > 0 ? ` · ${t.precedesCrashCount} before high urge/dip` : ''}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F6F3EC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C99A86]"
                      style={{ width: `${Math.max(14, (t.count / maxTriggerCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Which Regulation Tools Actually Helped */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-[#4B6858]" />
            <h2 className="font-serif text-xl text-[#282622]">What Actually Helped</h2>
          </div>

          {insights.toolEffectiveness.length === 0 ? (
            <p className="text-xs text-[#6C665D]">
              Once you try a breathing reset, urge-surfing timer, or offline alternative, I&apos;ll
              track which ones steady you most reliably.
            </p>
          ) : (
            <div className="space-y-2.5">
              {insights.toolEffectiveness.map((tool) => (
                <div
                  key={tool.toolType}
                  className="flex items-center justify-between rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] px-4 py-3 text-xs"
                >
                  <span className="font-medium text-[#282622]">{tool.label}</span>
                  <span className="text-[#4B6858]">
                    Helped {tool.helpfulCount}/{tool.uses} times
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
