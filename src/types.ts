export type CoachingTone = 'gentle' | 'direct' | 'analytical';

export const TRIGGER_TAGS = [
  'Doomscrolling',
  'Sugar / Caffeine',
  'Context Switching',
  'Late-Night Screens',
  'Notifications',
  'Boredom',
  'Stress / Avoidance',
  'News / Feeds',
] as const;

export type TriggerTag = (typeof TRIGGER_TAGS)[number];

export type MemoryCategory =
  | 'trigger'
  | 'schedule'
  | 'sleep'
  | 'goal'
  | 'guardrail'
  | 'preference';

export type ToolkitType = 'urge_surfing' | 'breathing' | 'low_stim_activity';

export type AppTab = 'chat' | 'today' | 'insights' | 'settings';

export interface Guardrail {
  id: string;
  label: string;
  enabled: boolean;
}

export type EducationalPillar =
  | 'study_focus'
  | 'dopamine_science'
  | 'life_career'
  | 'tech_coding';

export interface MentorPersona {
  mentorLabel: string;
  voiceSummary: string;
  educationalPillars: EducationalPillar[];
}

export interface UserProfile {
  displayName: string;
  coachingTone: CoachingTone;
  screenCurfew: string;
  workHours: string;
  guardrails: Guardrail[];
  disclaimerAcknowledged: boolean;
  persona: MentorPersona;
}

export type MentorAction =
  | {
      type: 'checkin_logged';
      checkinId: string;
      mentalEnergy: number;
      focus: number;
      urgeIntensity: number;
    }
  | {
      type: 'triggers_logged';
      tags: TriggerTag[];
    }
  | {
      type: 'memory_saved';
      memoryId: string;
      category: MemoryCategory;
      fact: string;
    }
  | {
      type: 'suggest_toolkit';
      tool: ToolkitType;
      reason: string;
    }
  | {
      type: 'reset_completed';
      tool: ToolkitType;
      label: string;
    };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: MentorAction[];
  createdAt: string;
}

export interface DailyCheckin {
  id: string;
  mentalEnergy: number; // 1..5
  focus: number; // 1..5
  urgeIntensity: number; // 1..5
  note: string;
  source: 'manual' | 'chat';
  createdAt: string;
}

export interface TriggerLog {
  id: string;
  checkinId?: string | null;
  triggerTag: TriggerTag;
  intensity?: number;
  context: string;
  source: 'manual' | 'chat';
  createdAt: string;
}

export interface FocusSession {
  id: string;
  taskLabel: string;
  plannedMinutes: number;
  completedMinutes: number;
  status: 'active' | 'completed' | 'interrupted';
  startedAt: string;
  endedAt?: string | null;
}

export interface MentorMemory {
  id: string;
  category: MemoryCategory;
  fact: string;
  source: 'chat' | 'user';
  createdAt: string;
  updatedAt: string;
}

export interface MorningPriority {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyAnchor {
  date: string; // YYYY-MM-DD
  morningPriorities: MorningPriority[];
  morningCompletedAt?: string | null;
  eveningStabilized: string;
  eveningDrained: string;
  eveningNote: string;
  eveningCompletedAt?: string | null;
}

export interface RegulationReset {
  id: string;
  toolType: ToolkitType;
  activityLabel: string;
  durationSeconds: number;
  helpful: boolean;
  energyLevel?: number;
  createdAt: string;
}

export interface AppState {
  profile: UserProfile;
  messages: ChatMessage[];
  checkins: DailyCheckin[];
  triggers: TriggerLog[];
  focusSessions: FocusSession[];
  memories: MentorMemory[];
  anchors: Record<string, DailyAnchor>;
  resets: RegulationReset[];
}
