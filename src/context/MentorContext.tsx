import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  AppState,
  AppTab,
  ChatMessage,
  DailyAnchor,
  DailyCheckin,
  FocusSession,
  MemoryCategory,
  MentorAction,
  MentorMemory,
  RegulationReset,
  ToolkitType,
  TriggerLog,
  TriggerTag,
  UserProfile,
} from '../types';
import {
  createCleanState,
  createEmptyAnchor,
  createInitialSeedState,
  DEFAULT_PERSONA,
  todayKey,
} from '../lib/seedData';
import { generateLocalMentorResponse } from '../lib/mentorEngine';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_KEY = 'mentor_ai_state_v1';

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.messages)) {
      return createInitialSeedState();
    }
    const today = todayKey();
    if (!parsed.anchors) parsed.anchors = {};
    if (!parsed.anchors[today]) parsed.anchors[today] = createEmptyAnchor(today);
    if (!parsed.profile.persona) {
      parsed.profile.persona = {
        mentorLabel: DEFAULT_PERSONA.mentorLabel,
        voiceSummary: DEFAULT_PERSONA.voiceSummary,
        educationalPillars: [...DEFAULT_PERSONA.educationalPillars],
      };
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

interface MentorContextValue {
  state: AppState;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  isSending: boolean;
  // Overlays accessible globally from chat, quick-action bar, or Today tab
  checkinDrawerOpen: boolean;
  setCheckinDrawerOpen: (open: boolean) => void;
  toolkitOpen: boolean;
  toolkitInitialTool: ToolkitType;
  openToolkit: (tool?: ToolkitType) => void;
  closeToolkit: () => void;
  // Auth / Cloud status
  supabaseEnabled: boolean;
  authUser: User | null;
  authLoading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  signUpWithEmail: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  // Core domain actions
  sendMessage: (text: string) => Promise<void>;
  addManualCheckin: (input: {
    mentalEnergy: number;
    focus: number;
    urgeIntensity: number;
    triggers: TriggerTag[];
    note: string;
  }) => Promise<void>;
  logRegulationReset: (input: {
    toolType: ToolkitType;
    activityLabel: string;
    durationSeconds: number;
    helpful: boolean;
  }) => Promise<void>;
  startFocusSession: (taskLabel: string, plannedMinutes: number) => Promise<void>;
  finishFocusSession: (
    sessionId: string,
    completedMinutes: number,
    status: 'completed' | 'interrupted'
  ) => Promise<void>;
  todayAnchor: DailyAnchor;
  addMorningPriority: (text: string) => void;
  toggleMorningPriority: (id: string) => void;
  removeMorningPriority: (id: string) => void;
  saveEveningReflection: (input: {
    stabilized: string;
    drained: string;
    note: string;
  }) => void;
  addMemory: (category: MemoryCategory, fact: string) => void;
  updateMemory: (id: string, fact: string, category: MemoryCategory) => void;
  deleteMemory: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  addGuardrail: (label: string) => void;
  toggleGuardrail: (id: string) => void;
  deleteGuardrail: (id: string) => void;
  resetToCleanSlate: () => void;
  restoreSampleData: () => void;
  latestEnergyLevel: number;
  activeFocusSession: FocusSession | null;
}

const MentorContext = createContext<MentorContextValue | null>(null);

export function MentorProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [isSending, setIsSending] = useState(false);

  const [checkinDrawerOpen, setCheckinDrawerOpen] = useState(false);
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [toolkitInitialTool, setToolkitInitialTool] = useState<ToolkitType>('breathing');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  // Persist local state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Optional Supabase Auth & hydration
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setAuthUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Hydrate from Supabase when authenticated
  useEffect(() => {
    if (!supabase || !authUser) return;
    const sb = supabase;
    let cancelled = false;

    async function hydrateFromSupabase() {
      const [profileRes, msgRes, chkRes, trgRes, focRes, memRes, rstRes, ancRes] =
        await Promise.all([
          sb.from('profiles').select('*').eq('id', authUser!.id).maybeSingle(),
          sb.from('messages').select('*').order('created_at', { ascending: true }).limit(80),
          sb.from('daily_checkins').select('*').order('created_at', { ascending: false }).limit(60),
          sb.from('trigger_logs').select('*').order('created_at', { ascending: false }).limit(80),
          sb.from('focus_sessions').select('*').order('started_at', { ascending: false }).limit(40),
          sb.from('mentor_memories').select('*').order('created_at', { ascending: false }),
          sb.from('regulation_resets').select('*').order('created_at', { ascending: false }).limit(50),
          sb.from('daily_anchors').select('*').order('anchor_date', { ascending: false }).limit(14),
        ]);

      if (cancelled) return;

      const today = todayKey();
      const anchorsMap: Record<string, DailyAnchor> = { [today]: createEmptyAnchor(today) };
      for (const row of ancRes.data ?? []) {
        anchorsMap[row.anchor_date] = {
          date: row.anchor_date,
          morningPriorities: Array.isArray(row.morning_priorities) ? row.morning_priorities : [],
          morningCompletedAt: row.morning_completed_at,
          eveningStabilized: row.evening_stabilized ?? '',
          eveningDrained: row.evening_drained ?? '',
          eveningNote: row.evening_note ?? '',
          eveningCompletedAt: row.evening_completed_at,
        };
      }

      const loadedMessages: ChatMessage[] = (msgRes.data ?? []).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        actions: Array.isArray(m.actions) ? m.actions : undefined,
        createdAt: m.created_at,
      }));

      setState((prev) => ({
        profile: profileRes.data
          ? {
              displayName: profileRes.data.display_name ?? '',
              coachingTone: profileRes.data.coaching_tone ?? 'gentle',
              screenCurfew: profileRes.data.screen_curfew ?? '22:30',
              workHours: profileRes.data.work_hours ?? '09:00–17:30',
              guardrails: Array.isArray(profileRes.data.guardrails)
                ? profileRes.data.guardrails
                : prev.profile.guardrails,
              disclaimerAcknowledged: Boolean(profileRes.data.disclaimer_acknowledged),
              persona: prev.profile.persona,
            }
          : prev.profile,
        messages:
          loadedMessages.length > 0
            ? loadedMessages
            : [
                {
                  id: uid('msg'),
                  role: 'assistant',
                  content:
                    "Welcome back. You're synced privately to your Mentor AI account. How is your energy and focus feeling right now?",
                  createdAt: new Date().toISOString(),
                },
              ],
        checkins: (chkRes.data ?? []).map((c) => ({
          id: c.id,
          mentalEnergy: c.mental_energy,
          focus: c.focus,
          urgeIntensity: c.urge_intensity,
          note: c.note ?? '',
          source: c.source,
          createdAt: c.created_at,
        })),
        triggers: (trgRes.data ?? []).map((t) => ({
          id: t.id,
          checkinId: t.checkin_id,
          triggerTag: t.trigger_tag as TriggerTag,
          intensity: t.intensity ?? undefined,
          context: t.context ?? '',
          source: t.source,
          createdAt: t.created_at,
        })),
        focusSessions: (focRes.data ?? []).map((f) => ({
          id: f.id,
          taskLabel: f.task_label,
          plannedMinutes: f.planned_minutes,
          completedMinutes: f.completed_minutes,
          status: f.status,
          startedAt: f.started_at,
          endedAt: f.ended_at,
        })),
        memories: (memRes.data ?? []).map((m) => ({
          id: m.id,
          category: m.category as MemoryCategory,
          fact: m.fact,
          source: m.source,
          createdAt: m.created_at,
          updatedAt: m.updated_at,
        })),
        resets: (rstRes.data ?? []).map((r) => ({
          id: r.id,
          toolType: r.tool_type as ToolkitType,
          activityLabel: r.activity_label,
          durationSeconds: r.duration_seconds,
          helpful: r.helpful,
          energyLevel: r.energy_level ?? undefined,
          createdAt: r.created_at,
        })),
        anchors: anchorsMap,
      }));
    }

    hydrateFromSupabase();
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const openToolkit = useCallback((tool: ToolkitType = 'breathing') => {
    setToolkitInitialTool(tool);
    setToolkitOpen(true);
  }, []);

  const closeToolkit = useCallback(() => setToolkitOpen(false), []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.signUp({ email, password });
    return error ? error.message : null;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return;

      const userMsg: ChatMessage = {
        id: uid('msg'),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({ ...prev, messages: [...prev.messages, userMsg] }));
      setIsSending(true);

      // 1. Try Supabase Edge Function if configured and signed in
      if (supabase && authUser) {
        try {
          const { data, error } = await supabase.functions.invoke('mentor-chat', {
            body: { message: trimmed },
          });
          if (!error && data?.message) {
            const assistantMsg: ChatMessage = {
              id: data.message.id ?? uid('msg'),
              role: 'assistant',
              content: data.message.content,
              actions: Array.isArray(data.actions) ? data.actions : undefined,
              createdAt: data.message.created_at ?? new Date().toISOString(),
            };
            setState((prev) => ({
              ...prev,
              messages: [...prev.messages, assistantMsg],
            }));
            setIsSending(false);
            return;
          }
        } catch {
          // Graceful fallback to local mentor engine if Edge Function isn't deployed yet
        }
      }

      // 2. Local context-aware Mentor engine (instant & offline-capable)
      await new Promise((resolve) => setTimeout(resolve, 420));

      setState((prev) => {
        const result = generateLocalMentorResponse(trimmed, prev);
        const now = new Date().toISOString();
        const actions: MentorAction[] = [];

        let nextCheckins = prev.checkins;
        let nextTriggers = prev.triggers;
        let nextMemories = prev.memories;
        let checkinId: string | null = null;

        if (result.extractedCheckin) {
          checkinId = uid('chk');
          const newCheckin: DailyCheckin = {
            id: checkinId,
            mentalEnergy: result.extractedCheckin.mentalEnergy,
            focus: result.extractedCheckin.focus,
            urgeIntensity: result.extractedCheckin.urgeIntensity,
            note: result.extractedCheckin.note,
            source: 'chat',
            createdAt: now,
          };
          nextCheckins = [newCheckin, ...nextCheckins];
          actions.push({
            type: 'checkin_logged',
            checkinId,
            mentalEnergy: newCheckin.mentalEnergy,
            focus: newCheckin.focus,
            urgeIntensity: newCheckin.urgeIntensity,
          });
        }

        if (result.extractedTriggers.length > 0) {
          const newTriggerLogs: TriggerLog[] = result.extractedTriggers.map((tag) => ({
            id: uid('trg'),
            checkinId,
            triggerTag: tag,
            intensity: result.extractedCheckin?.urgeIntensity,
            context: trimmed.slice(0, 120),
            source: 'chat',
            createdAt: now,
          }));
          nextTriggers = [...newTriggerLogs, ...nextTriggers];
          actions.push({ type: 'triggers_logged', tags: result.extractedTriggers });
        }

        if (result.newMemories.length > 0) {
          const createdMems: MentorMemory[] = result.newMemories.map((m) => ({
            id: uid('mem'),
            category: m.category,
            fact: m.fact,
            source: 'chat',
            createdAt: now,
            updatedAt: now,
          }));
          nextMemories = [...createdMems, ...nextMemories];
          for (const mem of createdMems) {
            actions.push({
              type: 'memory_saved',
              memoryId: mem.id,
              category: mem.category,
              fact: mem.fact,
            });
          }
        }

        if (result.suggestedTool) {
          actions.push({
            type: 'suggest_toolkit',
            tool: result.suggestedTool.tool,
            reason: result.suggestedTool.reason,
          });
        }

        const assistantMsg: ChatMessage = {
          id: uid('msg'),
          role: 'assistant',
          content: result.reply,
          actions: actions.length > 0 ? actions : undefined,
          createdAt: now,
        };

        return {
          ...prev,
          checkins: nextCheckins,
          triggers: nextTriggers,
          memories: nextMemories,
          messages: [...prev.messages, assistantMsg],
        };
      });

      setIsSending(false);
    },
    [authUser, isSending]
  );

  const addManualCheckin = useCallback(
    async (input: {
      mentalEnergy: number;
      focus: number;
      urgeIntensity: number;
      triggers: TriggerTag[];
      note: string;
    }) => {
      const now = new Date().toISOString();
      const checkinId = uid('chk');
      const newCheckin: DailyCheckin = {
        id: checkinId,
        mentalEnergy: input.mentalEnergy,
        focus: input.focus,
        urgeIntensity: input.urgeIntensity,
        note: input.note.trim(),
        source: 'manual',
        createdAt: now,
      };
      const newTriggers: TriggerLog[] = input.triggers.map((tag) => ({
        id: uid('trg'),
        checkinId,
        triggerTag: tag,
        intensity: input.urgeIntensity,
        context: input.note.trim(),
        source: 'manual',
        createdAt: now,
      }));

      setState((prev) => {
        const urgeHigh = input.urgeIntensity >= 4;
        const lowEnergy = input.mentalEnergy <= 2;
        const mentorFollowUp: ChatMessage | null =
          urgeHigh || lowEnergy
            ? {
                id: uid('msg'),
                role: 'assistant',
                content: urgeHigh
                  ? `I noticed your check-in (urge ${input.urgeIntensity}/5, focus ${input.focus}/5). You don't have to fight the pull through willpower alone—want to take a short pause to let the wave crest?`
                  : `Check-in logged (energy ${input.mentalEnergy}/5, focus ${input.focus}/5). Low energy makes high-stimulation scrolling tempting, even though it drains you further. A quiet offline reset might serve you better right now.`,
                actions: [
                  {
                    type: 'checkin_logged',
                    checkinId,
                    mentalEnergy: input.mentalEnergy,
                    focus: input.focus,
                    urgeIntensity: input.urgeIntensity,
                  },
                  {
                    type: 'suggest_toolkit',
                    tool: urgeHigh ? 'urge_surfing' : 'low_stim_activity',
                    reason: urgeHigh
                      ? 'Ride out the current urge for 3 minutes.'
                      : 'Match your current energy with a screen-free reset.',
                  },
                ],
                createdAt: now,
              }
            : null;

        return {
          ...prev,
          checkins: [newCheckin, ...prev.checkins],
          triggers: [...newTriggers, ...prev.triggers],
          messages: mentorFollowUp ? [...prev.messages, mentorFollowUp] : prev.messages,
        };
      });

      if (supabase && authUser) {
        const { data } = await supabase
          .from('daily_checkins')
          .insert({
            user_id: authUser.id,
            mental_energy: input.mentalEnergy,
            focus: input.focus,
            urge_intensity: input.urgeIntensity,
            note: input.note.trim(),
            source: 'manual',
          })
          .select()
          .single();

        if (data && input.triggers.length > 0) {
          await supabase.from('trigger_logs').insert(
            input.triggers.map((tag) => ({
              user_id: authUser.id,
              checkin_id: data.id,
              trigger_tag: tag,
              intensity: input.urgeIntensity,
              context: input.note.trim(),
              source: 'manual',
            }))
          );
        }
      }
    },
    [authUser]
  );

  const latestEnergyLevel = useMemo(
    () => state.checkins[0]?.mentalEnergy ?? 3,
    [state.checkins]
  );

  const activeFocusSession = useMemo(
    () => state.focusSessions.find((s) => s.status === 'active') ?? null,
    [state.focusSessions]
  );

  const logRegulationReset = useCallback(
    async (input: {
      toolType: ToolkitType;
      activityLabel: string;
      durationSeconds: number;
      helpful: boolean;
    }) => {
      const now = new Date().toISOString();
      const reset: RegulationReset = {
        id: uid('rst'),
        toolType: input.toolType,
        activityLabel: input.activityLabel,
        durationSeconds: input.durationSeconds,
        helpful: input.helpful,
        energyLevel: latestEnergyLevel,
        createdAt: now,
      };

      const quietWinMsg: ChatMessage = {
        id: uid('msg'),
        role: 'assistant',
        content: input.helpful
          ? `Quiet win logged: ${input.activityLabel}. Notice how your baseline feels right now before you choose your next move.`
          : `Logged ${input.activityLabel}. Good data to know it didn't quite land this time—we can try a different reset next time an urge shows up.`,
        actions: [{ type: 'reset_completed', tool: input.toolType, label: input.activityLabel }],
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        resets: [reset, ...prev.resets],
        messages: [...prev.messages, quietWinMsg],
      }));

      if (supabase && authUser) {
        await supabase.from('regulation_resets').insert({
          user_id: authUser.id,
          tool_type: input.toolType,
          activity_label: input.activityLabel,
          duration_seconds: input.durationSeconds,
          helpful: input.helpful,
          energy_level: latestEnergyLevel,
        });
      }
    },
    [authUser, latestEnergyLevel]
  );

  const startFocusSession = useCallback(
    async (taskLabel: string, plannedMinutes: number) => {
      const now = new Date().toISOString();
      const session: FocusSession = {
        id: uid('foc'),
        taskLabel: taskLabel.trim(),
        plannedMinutes,
        completedMinutes: 0,
        status: 'active',
        startedAt: now,
        endedAt: null,
      };

      setState((prev) => ({
        ...prev,
        focusSessions: [
          session,
          ...prev.focusSessions.map((s) =>
            s.status === 'active' ? { ...s, status: 'interrupted' as const, endedAt: now } : s
          ),
        ],
      }));

      if (supabase && authUser) {
        await supabase.from('focus_sessions').insert({
          user_id: authUser.id,
          task_label: session.taskLabel,
          planned_minutes: plannedMinutes,
          status: 'active',
        });
      }
    },
    [authUser]
  );

  const finishFocusSession = useCallback(
    async (sessionId: string, completedMinutes: number, status: 'completed' | 'interrupted') => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        focusSessions: prev.focusSessions.map((s) =>
          s.id === sessionId
            ? { ...s, completedMinutes, status, endedAt: now }
            : s
        ),
      }));

      if (supabase && authUser) {
        await supabase
          .from('focus_sessions')
          .update({ completed_minutes: completedMinutes, status, ended_at: now })
          .eq('id', sessionId);
      }
    },
    [authUser]
  );

  const today = todayKey();
  const todayAnchor: DailyAnchor = state.anchors[today] ?? createEmptyAnchor(today);

  const syncAnchorToSupabase = useCallback(
    (anchor: DailyAnchor) => {
      if (!supabase || !authUser) return;
      supabase
        .from('daily_anchors')
        .upsert(
          {
            user_id: authUser.id,
            anchor_date: anchor.date,
            morning_priorities: anchor.morningPriorities,
            morning_completed_at: anchor.morningCompletedAt ?? null,
            evening_stabilized: anchor.eveningStabilized,
            evening_drained: anchor.eveningDrained,
            evening_note: anchor.eveningNote,
            evening_completed_at: anchor.eveningCompletedAt ?? null,
          },
          { onConflict: 'user_id,anchor_date' }
        )
        .then(() => {});
    },
    [authUser]
  );

  const addMorningPriority = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setState((prev) => {
        const key = todayKey();
        const cur = prev.anchors[key] ?? createEmptyAnchor(key);
        if (cur.morningPriorities.length >= 2) return prev;
        const updated: DailyAnchor = {
          ...cur,
          morningPriorities: [...cur.morningPriorities, { id: uid('pri'), text: clean, done: false }],
          morningCompletedAt: cur.morningCompletedAt ?? new Date().toISOString(),
        };
        syncAnchorToSupabase(updated);
        return { ...prev, anchors: { ...prev.anchors, [key]: updated } };
      });
    },
    [syncAnchorToSupabase]
  );

  const toggleMorningPriority = useCallback(
    (id: string) => {
      setState((prev) => {
        const key = todayKey();
        const cur = prev.anchors[key] ?? createEmptyAnchor(key);
        const updated: DailyAnchor = {
          ...cur,
          morningPriorities: cur.morningPriorities.map((p) =>
            p.id === id ? { ...p, done: !p.done } : p
          ),
        };
        syncAnchorToSupabase(updated);
        return { ...prev, anchors: { ...prev.anchors, [key]: updated } };
      });
    },
    [syncAnchorToSupabase]
  );

  const removeMorningPriority = useCallback(
    (id: string) => {
      setState((prev) => {
        const key = todayKey();
        const cur = prev.anchors[key] ?? createEmptyAnchor(key);
        const updated: DailyAnchor = {
          ...cur,
          morningPriorities: cur.morningPriorities.filter((p) => p.id !== id),
        };
        syncAnchorToSupabase(updated);
        return { ...prev, anchors: { ...prev.anchors, [key]: updated } };
      });
    },
    [syncAnchorToSupabase]
  );

  const saveEveningReflection = useCallback(
    (input: { stabilized: string; drained: string; note: string }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const key = todayKey();
        const cur = prev.anchors[key] ?? createEmptyAnchor(key);
        const updated: DailyAnchor = {
          ...cur,
          eveningStabilized: input.stabilized.trim(),
          eveningDrained: input.drained.trim(),
          eveningNote: input.note.trim(),
          eveningCompletedAt: now,
        };
        syncAnchorToSupabase(updated);
        return { ...prev, anchors: { ...prev.anchors, [key]: updated } };
      });
    },
    [syncAnchorToSupabase]
  );

  const addMemory = useCallback(
    (category: MemoryCategory, fact: string) => {
      const clean = fact.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      const mem: MentorMemory = {
        id: uid('mem'),
        category,
        fact: clean,
        source: 'user',
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, memories: [mem, ...prev.memories] }));

      if (supabase && authUser) {
        supabase
          .from('mentor_memories')
          .insert({ user_id: authUser.id, category, fact: clean, source: 'user' })
          .then(() => {});
      }
    },
    [authUser]
  );

  const updateMemory = useCallback(
    (id: string, fact: string, category: MemoryCategory) => {
      const clean = fact.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        memories: prev.memories.map((m) =>
          m.id === id ? { ...m, fact: clean, category, updatedAt: now } : m
        ),
      }));
      if (supabase && authUser) {
        supabase
          .from('mentor_memories')
          .update({ fact: clean, category })
          .eq('id', id)
          .then(() => {});
      }
    },
    [authUser]
  );

  const deleteMemory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
      }));
      if (supabase && authUser) {
        supabase.from('mentor_memories').delete().eq('id', id).then(() => {});
      }
    },
    [authUser]
  );

  const syncProfile = useCallback(
    (profile: UserProfile) => {
      if (!supabase || !authUser) return;
      supabase
        .from('profiles')
        .upsert({
          id: authUser.id,
          display_name: profile.displayName,
          coaching_tone: profile.coachingTone,
          screen_curfew: profile.screenCurfew,
          work_hours: profile.workHours,
          guardrails: profile.guardrails,
          disclaimer_acknowledged: profile.disclaimerAcknowledged,
        })
        .then(() => {});
    },
    [authUser]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => {
        const updated = { ...prev.profile, ...patch };
        syncProfile(updated);
        return { ...prev, profile: updated };
      });
    },
    [syncProfile]
  );

  const addGuardrail = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      setState((prev) => {
        const updated: UserProfile = {
          ...prev.profile,
          guardrails: [...prev.profile.guardrails, { id: uid('gr'), label: clean, enabled: true }],
        };
        syncProfile(updated);
        return { ...prev, profile: updated };
      });
    },
    [syncProfile]
  );

  const toggleGuardrail = useCallback(
    (id: string) => {
      setState((prev) => {
        const updated: UserProfile = {
          ...prev.profile,
          guardrails: prev.profile.guardrails.map((g) =>
            g.id === id ? { ...g, enabled: !g.enabled } : g
          ),
        };
        syncProfile(updated);
        return { ...prev, profile: updated };
      });
    },
    [syncProfile]
  );

  const deleteGuardrail = useCallback(
    (id: string) => {
      setState((prev) => {
        const updated: UserProfile = {
          ...prev.profile,
          guardrails: prev.profile.guardrails.filter((g) => g.id !== id),
        };
        syncProfile(updated);
        return { ...prev, profile: updated };
      });
    },
    [syncProfile]
  );

  const resetToCleanSlate = useCallback(() => {
    setState(createCleanState());
  }, []);

  const restoreSampleData = useCallback(() => {
    setState(createInitialSeedState());
  }, []);

  const value: MentorContextValue = {
    state,
    activeTab,
    setActiveTab,
    isSending,
    checkinDrawerOpen,
    setCheckinDrawerOpen,
    toolkitOpen,
    toolkitInitialTool,
    openToolkit,
    closeToolkit,
    supabaseEnabled: isSupabaseConfigured,
    authUser,
    authLoading,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    sendMessage,
    addManualCheckin,
    logRegulationReset,
    startFocusSession,
    finishFocusSession,
    todayAnchor,
    addMorningPriority,
    toggleMorningPriority,
    removeMorningPriority,
    saveEveningReflection,
    addMemory,
    updateMemory,
    deleteMemory,
    updateProfile,
    addGuardrail,
    toggleGuardrail,
    deleteGuardrail,
    resetToCleanSlate,
    restoreSampleData,
    latestEnergyLevel,
    activeFocusSession,
  };

  return <MentorContext.Provider value={value}>{children}</MentorContext.Provider>;
}

export function useMentor(): MentorContextValue {
  const ctx = useContext(MentorContext);
  if (!ctx) throw new Error('useMentor must be used within MentorProvider');
  return ctx;
}
