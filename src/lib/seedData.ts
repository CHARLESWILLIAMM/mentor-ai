import type { AppState, DailyAnchor } from '../types';

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysAgoIso(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createEmptyAnchor(dateStr = todayKey()): DailyAnchor {
  return {
    date: dateStr,
    morningPriorities: [],
    morningCompletedAt: null,
    eveningStabilized: '',
    eveningDrained: '',
    eveningNote: '',
    eveningCompletedAt: null,
  };
}

export const DEFAULT_PERSONA = {
  mentorLabel: 'Mentor AI · Real-Talk Big-Brother Edition',
  voiceSummary:
    'Warm, real-talk big-brother mentor energy — encouraging, honest, zero fluff. Teaches practical habits, dopamine science, study focus, career consistency, and burnout-free building.',
  educationalPillars: [
    'study_focus',
    'dopamine_science',
    'life_career',
    'tech_coding',
  ] as const,
};

export function createInitialSeedState(): AppState {
  const today = todayKey();
  const yesterday = todayKey(new Date(Date.now() - 86400000));

  return {
    profile: {
      displayName: '',
      coachingTone: 'gentle',
      screenCurfew: '22:30',
      workHours: '09:00–17:30',
      disclaimerAcknowledged: true,
      persona: {
        mentorLabel: DEFAULT_PERSONA.mentorLabel,
        voiceSummary: DEFAULT_PERSONA.voiceSummary,
        educationalPillars: [...DEFAULT_PERSONA.educationalPillars],
      },
      guardrails: [
        {
          id: 'gr-1',
          label: 'No feeds or short-form video before my first focus block',
          enabled: true,
        },
        {
          id: 'gr-2',
          label: 'Phone charges outside the bedroom after 10:30 PM',
          enabled: true,
        },
        {
          id: 'gr-3',
          label: 'One browser window and single task during focus blocks',
          enabled: true,
        },
      ],
    },
    memories: [
      {
        id: 'mem-1',
        category: 'trigger',
        fact: 'Mid-afternoon energy dips around 3 PM often trigger quick phone checking and doomscrolling.',
        source: 'chat',
        createdAt: daysAgoIso(5, 15, 20),
        updatedAt: daysAgoIso(5, 15, 20),
      },
      {
        id: 'mem-2',
        category: 'schedule',
        fact: 'Deepest natural focus happens between 9:30 AM and 11:30 AM before meetings.',
        source: 'chat',
        createdAt: daysAgoIso(4, 11, 10),
        updatedAt: daysAgoIso(4, 11, 10),
      },
      {
        id: 'mem-3',
        category: 'sleep',
        fact: 'Aims for lights out by 11:00 PM; late-night scrolling noticeably lowers next-day focus.',
        source: 'user',
        createdAt: daysAgoIso(3, 21, 45),
        updatedAt: daysAgoIso(3, 21, 45),
      },
      {
        id: 'mem-4',
        category: 'goal',
        fact: 'Building calmer, single-threaded attention without feeling the need to constantly reach for stimulation.',
        source: 'user',
        createdAt: daysAgoIso(6, 9, 15),
        updatedAt: daysAgoIso(6, 9, 15),
      },
    ],
    messages: [
      {
        id: 'msg-welcome-1',
        role: 'assistant',
        content:
          "Hey — glad you're here. No fake hype, no guilt streaks, just real talk and steady progress. Whether you're trying to lock in for a study session, understand why your phone keeps hijacking your brain, build a tech project without burning out, or stay consistent on your bigger goals, I've got your back. What's on your plate right now?",
        createdAt: daysAgoIso(0, Math.max(8, new Date().getHours() - 1), 12),
      },
    ],
    checkins: [
      {
        id: 'chk-1',
        mentalEnergy: 4,
        focus: 4,
        urgeIntensity: 2,
        note: 'Clear start after tea, kept phone in the other room.',
        source: 'manual',
        createdAt: daysAgoIso(6, 9, 40),
      },
      {
        id: 'chk-2',
        mentalEnergy: 2,
        focus: 2,
        urgeIntensity: 4,
        note: 'Post-lunch slump, bounced between tabs and feeds.',
        source: 'chat',
        createdAt: daysAgoIso(5, 15, 10),
      },
      {
        id: 'chk-3',
        mentalEnergy: 4,
        focus: 4,
        urgeIntensity: 2,
        note: 'Steady morning block before checking messages.',
        source: 'manual',
        createdAt: daysAgoIso(4, 10, 5),
      },
      {
        id: 'chk-4',
        mentalEnergy: 3,
        focus: 3,
        urgeIntensity: 3,
        note: 'Mild restlessness after back-to-back calls.',
        source: 'chat',
        createdAt: daysAgoIso(3, 14, 30),
      },
      {
        id: 'chk-5',
        mentalEnergy: 2,
        focus: 2,
        urgeIntensity: 4,
        note: 'Stayed up past curfew scrolling news.',
        source: 'manual',
        createdAt: daysAgoIso(2, 22, 50),
      },
      {
        id: 'chk-6',
        mentalEnergy: 4,
        focus: 4,
        urgeIntensity: 2,
        note: 'Morning walk reset baseline well.',
        source: 'manual',
        createdAt: daysAgoIso(1, 9, 50),
      },
      {
        id: 'chk-7',
        mentalEnergy: 3,
        focus: 4,
        urgeIntensity: 2,
        note: 'Felt an urge mid-afternoon, used breathing reset instead.',
        source: 'chat',
        createdAt: daysAgoIso(1, 15, 25),
      },
    ],
    triggers: [
      {
        id: 'trg-1',
        checkinId: 'chk-2',
        triggerTag: 'Doomscrolling',
        intensity: 4,
        context: 'Reached for phone during 3 PM energy dip.',
        source: 'chat',
        createdAt: daysAgoIso(5, 15, 10),
      },
      {
        id: 'trg-2',
        checkinId: 'chk-2',
        triggerTag: 'Context Switching',
        intensity: 3,
        context: 'Had 12 tabs open across email and chat.',
        source: 'chat',
        createdAt: daysAgoIso(5, 15, 12),
      },
      {
        id: 'trg-3',
        checkinId: 'chk-4',
        triggerTag: 'Stress / Avoidance',
        intensity: 3,
        context: 'Avoided starting a dense draft by checking feeds.',
        source: 'chat',
        createdAt: daysAgoIso(3, 14, 30),
      },
      {
        id: 'trg-4',
        checkinId: 'chk-5',
        triggerTag: 'Late-Night Screens',
        intensity: 4,
        context: 'Read news in bed past 10:30 PM curfew.',
        source: 'manual',
        createdAt: daysAgoIso(2, 22, 50),
      },
      {
        id: 'trg-5',
        checkinId: 'chk-5',
        triggerTag: 'Doomscrolling',
        intensity: 4,
        context: 'Endless refresh loop when already tired.',
        source: 'manual',
        createdAt: daysAgoIso(2, 22, 51),
      },
      {
        id: 'trg-6',
        checkinId: 'chk-7',
        triggerTag: 'Sugar / Caffeine',
        intensity: 3,
        context: 'Second afternoon coffee raised restlessness.',
        source: 'chat',
        createdAt: daysAgoIso(1, 15, 25),
      },
    ],
    focusSessions: [
      {
        id: 'foc-1',
        taskLabel: 'Draft project outline without email open',
        plannedMinutes: 45,
        completedMinutes: 45,
        status: 'completed',
        startedAt: daysAgoIso(4, 9, 45),
        endedAt: daysAgoIso(4, 10, 30),
      },
      {
        id: 'foc-2',
        taskLabel: 'Review notes & clear top 3 replies',
        plannedMinutes: 25,
        completedMinutes: 25,
        status: 'completed',
        startedAt: daysAgoIso(3, 10, 15),
        endedAt: daysAgoIso(3, 10, 40),
      },
      {
        id: 'foc-3',
        taskLabel: 'Deep writing — chapter section',
        plannedMinutes: 45,
        completedMinutes: 45,
        status: 'completed',
        startedAt: daysAgoIso(1, 10, 0),
        endedAt: daysAgoIso(1, 10, 45),
      },
    ],
    resets: [
      {
        id: 'rst-1',
        toolType: 'breathing',
        activityLabel: 'Two-Minute Breathing Reset',
        durationSeconds: 120,
        helpful: true,
        energyLevel: 3,
        createdAt: daysAgoIso(3, 14, 35),
      },
      {
        id: 'rst-2',
        toolType: 'urge_surfing',
        activityLabel: 'Guided Urge-Surfing (3 min)',
        durationSeconds: 180,
        helpful: true,
        energyLevel: 2,
        createdAt: daysAgoIso(2, 16, 5),
      },
      {
        id: 'rst-3',
        toolType: 'low_stim_activity',
        activityLabel: 'Step outside without phone for 3 minutes',
        durationSeconds: 180,
        helpful: true,
        energyLevel: 3,
        createdAt: daysAgoIso(1, 15, 30),
      },
      {
        id: 'rst-4',
        toolType: 'breathing',
        activityLabel: 'Two-Minute Breathing Reset',
        durationSeconds: 120,
        helpful: true,
        energyLevel: 3,
        createdAt: daysAgoIso(1, 17, 10),
      },
    ],
    anchors: {
      [yesterday]: {
        date: yesterday,
        morningPriorities: [
          { id: 'p-y1', text: 'Complete 45m deep writing block before opening messages', done: true },
          { id: 'p-y2', text: 'Take a silent afternoon walk', done: true },
        ],
        morningCompletedAt: daysAgoIso(1, 8, 55),
        eveningStabilized: 'Starting the morning without my phone and taking a 2-minute breathing reset at 3 PM.',
        eveningDrained: 'A late afternoon coffee made me restless during reading.',
        eveningNote: 'Keeping the phone in the hallway made winding down much easier.',
        eveningCompletedAt: daysAgoIso(1, 21, 50),
      },
      [today]: createEmptyAnchor(today),
    },
  };
}

export function createCleanState(): AppState {
  const today = todayKey();
  return {
    profile: {
      displayName: '',
      coachingTone: 'gentle',
      screenCurfew: '22:30',
      workHours: '09:00–17:30',
      disclaimerAcknowledged: true,
      persona: {
        mentorLabel: DEFAULT_PERSONA.mentorLabel,
        voiceSummary: DEFAULT_PERSONA.voiceSummary,
        educationalPillars: [...DEFAULT_PERSONA.educationalPillars],
      },
      guardrails: [
        {
          id: 'gr-clean-1',
          label: 'No feeds before my first morning intention',
          enabled: true,
        },
        {
          id: 'gr-clean-2',
          label: 'Screens off 30 minutes before sleep',
          enabled: true,
        },
      ],
    },
    memories: [],
    messages: [
      {
        id: 'msg-clean-1',
        role: 'assistant',
        content:
          "Welcome to Mentor AI. Think of me as a calm, honest older brother in your corner—here to help you protect your focus, learn how dopamine actually drives your habits, and stay consistent on your studies, builds, and long-term goals. Tell me what you're working on or struggling with today.",
        createdAt: new Date().toISOString(),
      },
    ],
    checkins: [],
    triggers: [],
    focusSessions: [],
    resets: [],
    anchors: {
      [today]: createEmptyAnchor(today),
    },
  };
}
