import type { AppState, ToolkitType, TriggerTag } from '../types';

export interface DailyTrendPoint {
  dateKey: string;
  label: string;
  energy: number | null;
  focus: number | null;
  urge: number | null;
  count: number;
}

export interface TriggerStat {
  tag: TriggerTag;
  count: number;
  precedesCrashCount: number;
}

export interface ToolEffectiveness {
  toolType: ToolkitType;
  label: string;
  uses: number;
  helpfulCount: number;
}

export interface WeeklyInsights {
  trend: DailyTrendPoint[];
  peakFocusWindow: string;
  peakFocusDetail: string;
  topTriggers: TriggerStat[];
  toolEffectiveness: ToolEffectiveness[];
  totalFocusMinutes: number;
  completedFocusBlocks: number;
  quietWinsCount: number;
  mentorTakeaway: string;
}

const TOOL_LABELS: Record<ToolkitType, string> = {
  breathing: 'Two-Minute Breathing Reset',
  urge_surfing: 'Guided Urge-Surfing',
  low_stim_activity: 'Low-Stimulation Activity',
};

function bucketLabel(hour: number): string {
  if (hour >= 6 && hour < 10) return 'Early Morning (6–10 AM)';
  if (hour >= 10 && hour < 12) return 'Late Morning (10 AM–12 PM)';
  if (hour >= 12 && hour < 15) return 'Early Afternoon (12–3 PM)';
  if (hour >= 15 && hour < 18) return 'Late Afternoon (3–6 PM)';
  if (hour >= 18 && hour < 21) return 'Evening (6–9 PM)';
  return 'Late Night (9 PM+)';
}

export function computeWeeklyInsights(state: AppState): WeeklyInsights {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  // Build 7-day trend buckets
  const trend: DailyTrendPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });

    const dayCheckins = state.checkins.filter((c) => {
      const cd = new Date(c.createdAt);
      const ck = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(
        cd.getDate()
      ).padStart(2, '0')}`;
      return ck === key;
    });

    if (dayCheckins.length === 0) {
      trend.push({ dateKey: key, label, energy: null, focus: null, urge: null, count: 0 });
    } else {
      const avg = (vals: number[]) =>
        Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
      trend.push({
        dateKey: key,
        label,
        energy: avg(dayCheckins.map((c) => c.mentalEnergy)),
        focus: avg(dayCheckins.map((c) => c.focus)),
        urge: avg(dayCheckins.map((c) => c.urgeIntensity)),
        count: dayCheckins.length,
      });
    }
  }

  const recentCheckins = state.checkins.filter((c) => new Date(c.createdAt) >= sevenDaysAgo);
  const recentTriggers = state.triggers.filter((t) => new Date(t.createdAt) >= sevenDaysAgo);
  const recentFocus = state.focusSessions.filter(
    (s) => new Date(s.startedAt) >= sevenDaysAgo && s.status === 'completed'
  );
  const recentResets = state.resets.filter((r) => new Date(r.createdAt) >= sevenDaysAgo);

  // Peak focus window from high-focus check-ins & completed focus blocks
  const windowScores: Record<string, { score: number; samples: number }> = {};
  for (const c of recentCheckins) {
    const bucket = bucketLabel(new Date(c.createdAt).getHours());
    if (!windowScores[bucket]) windowScores[bucket] = { score: 0, samples: 0 };
    windowScores[bucket].score += c.focus;
    windowScores[bucket].samples += 1;
  }
  for (const f of recentFocus) {
    const bucket = bucketLabel(new Date(f.startedAt).getHours());
    if (!windowScores[bucket]) windowScores[bucket] = { score: 0, samples: 0 };
    windowScores[bucket].score += 4.5;
    windowScores[bucket].samples += 1;
  }

  let peakFocusWindow = 'Not enough data yet';
  let peakFocusDetail = 'Log a few check-ins or focus blocks to reveal your steadiest window.';
  const rankedWindows = Object.entries(windowScores)
    .map(([label, v]) => ({ label, avg: v.score / v.samples, samples: v.samples }))
    .sort((a, b) => b.avg - a.avg || b.samples - a.samples);

  if (rankedWindows.length > 0) {
    peakFocusWindow = rankedWindows[0].label;
    peakFocusDetail = `Averaging ${rankedWindows[0].avg.toFixed(1)}/5 focus across ${
      rankedWindows[0].samples
    } logged ${rankedWindows[0].samples === 1 ? 'entry' : 'entries'}.`;
  }

  // Trigger statistics & crash correlation (check-in with focus <= 2 or urge >= 4)
  const triggerMap = new Map<TriggerTag, { count: number; crashes: number }>();
  for (const t of recentTriggers) {
    const entry = triggerMap.get(t.triggerTag) ?? { count: 0, crashes: 0 };
    entry.count += 1;
    const linked = t.checkinId ? recentCheckins.find((c) => c.id === t.checkinId) : undefined;
    const isCrash =
      (linked && (linked.focus <= 2 || linked.urgeIntensity >= 4)) ||
      (t.intensity !== undefined && t.intensity >= 4);
    if (isCrash) entry.crashes += 1;
    triggerMap.set(t.triggerTag, entry);
  }

  const topTriggers: TriggerStat[] = Array.from(triggerMap.entries())
    .map(([tag, v]) => ({ tag, count: v.count, precedesCrashCount: v.crashes }))
    .sort((a, b) => b.count - a.count || b.precedesCrashCount - a.precedesCrashCount)
    .slice(0, 4);

  // Regulation tool effectiveness
  const toolMap = new Map<ToolkitType, { uses: number; helpful: number }>();
  for (const r of recentResets) {
    const entry = toolMap.get(r.toolType) ?? { uses: 0, helpful: 0 };
    entry.uses += 1;
    if (r.helpful) entry.helpful += 1;
    toolMap.set(r.toolType, entry);
  }

  const toolEffectiveness: ToolEffectiveness[] = Array.from(toolMap.entries())
    .map(([toolType, v]) => ({
      toolType,
      label: TOOL_LABELS[toolType],
      uses: v.uses,
      helpfulCount: v.helpful,
    }))
    .sort((a, b) => b.helpfulCount - a.helpfulCount || b.uses - a.uses);

  const totalFocusMinutes = recentFocus.reduce((acc, s) => acc + s.completedMinutes, 0);

  // Plain-language mentor weekly takeaway
  let mentorTakeaway =
    'As you check in and talk through your week, I will synthesize clear, plain-language patterns here—without noisy scores.';

  if (recentCheckins.length > 0) {
    const parts: string[] = [];
    if (rankedWindows.length > 0) {
      parts.push(
        `Your clearest, lowest-friction attention consistently shows up during ${peakFocusWindow.toLowerCase()}. Protecting that window for your top morning priority gives you the highest return.`
      );
    }
    if (topTriggers.length > 0) {
      const mainTrig = topTriggers[0];
      parts.push(
        `${mainTrig.tag} appeared most frequently before attention dips (${mainTrig.count}x this week). Noticing the first 30 seconds of restlessness before opening a feed is where the leverage sits.`
      );
    }
    if (toolEffectiveness.length > 0) {
      const bestTool = toolEffectiveness[0];
      parts.push(
        `${bestTool.label} helped you reset ${bestTool.helpfulCount} of ${bestTool.uses} times—worth keeping as your default pause when urges spike.`
      );
    }
    mentorTakeaway = parts.join(' ');
  }

  return {
    trend,
    peakFocusWindow,
    peakFocusDetail,
    topTriggers,
    toolEffectiveness,
    totalFocusMinutes,
    completedFocusBlocks: recentFocus.length,
    quietWinsCount: recentResets.length,
    mentorTakeaway,
  };
}
