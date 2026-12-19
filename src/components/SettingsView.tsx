import { useState } from 'react';
import {
  ShieldCheck,
  Brain,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Cloud,
  Info,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { useMentor } from '../context/MentorContext';
import type { CoachingTone, EducationalPillar, MemoryCategory } from '../types';

const PILLAR_LABELS: Array<{ id: EducationalPillar; label: string }> = [
  { id: 'study_focus', label: 'Studying & Deep Focus' },
  { id: 'dopamine_science', label: 'Dopamine & Habit Science' },
  { id: 'life_career', label: 'Life & Career Direction' },
  { id: 'tech_coding', label: 'Tech & Coding Without Burnout' },
];

const TONE_OPTIONS: Array<{
  id: CoachingTone;
  title: string;
  desc: string;
}> = [
  {
    id: 'gentle',
    title: 'Gentle Encouragement',
    desc: 'Warm, unhurried, and steady. Normalizes friction and invites one small grounded step.',
  },
  {
    id: 'direct',
    title: 'Direct Accountability',
    desc: 'Clear and concise. Names avoidance or dopamine-chasing plainly without shame.',
  },
  {
    id: 'analytical',
    title: 'Analytical Coaching',
    desc: 'Observant and structured. Connects triggers, energy curves, and practical experiments.',
  },
];

const MEMORY_CATEGORIES: MemoryCategory[] = [
  'trigger',
  'schedule',
  'sleep',
  'goal',
  'guardrail',
  'preference',
];

export function SettingsView() {
  const {
    state,
    updateProfile,
    addGuardrail,
    toggleGuardrail,
    deleteGuardrail,
    addMemory,
    updateMemory,
    deleteMemory,
    resetToCleanSlate,
    restoreSampleData,
    supabaseEnabled,
    authUser,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useMentor();

  // Guardrails state
  const [newGuardrail, setNewGuardrail] = useState('');

  // Memory management state
  const [memoryFilter, setMemoryFilter] = useState<'all' | MemoryCategory>('all');
  const [newMemCategory, setNewMemCategory] = useState<MemoryCategory>('goal');
  const [newMemFact, setNewMemFact] = useState('');
  const [editingMemId, setEditingMemId] = useState<string | null>(null);
  const [editingMemText, setEditingMemText] = useState('');
  const [editingMemCat, setEditingMemCat] = useState<MemoryCategory>('preference');

  // Optional Supabase auth state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authStatus, setAuthStatus] = useState<string | null>(null);

  const filteredMemories =
    memoryFilter === 'all'
      ? state.memories
      : state.memories.filter((m) => m.category === memoryFilter);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatus(null);
    const err =
      authMode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);
    if (err) {
      setAuthStatus(err);
    } else if (authMode === 'signup') {
      setAuthStatus('Account created—check your inbox if email confirmation is enabled.');
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-2xl mx-auto space-y-6 pb-10">
        <header>
          <p className="text-xs uppercase tracking-wider text-[#948D82]">Preferences & Memory</p>
          <h1 className="font-serif text-3xl text-[#282622] mt-0.5">Settings</h1>
          <p className="text-xs text-[#6C665D] mt-1">
            Shape how your mentor communicates, define your personal guardrails, and review every
            memory saved about you.
          </p>
        </header>

        {/* 0. Mentor Personality & Educational Focus */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#4B6858]" />
            <div>
              <h2 className="font-serif text-xl text-[#282622] leading-tight">
                Mentor Personality &amp; Educational Voice
              </h2>
              <p className="text-xs text-[#6C665D]">
                Customize your mentor&apos;s personality and educational advice areas.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#6C665D] mb-1">Voice &amp; personality bio</label>
              <textarea
                rows={2}
                value={state.profile.persona.voiceSummary}
                onChange={(e) =>
                  updateProfile({
                    persona: { ...state.profile.persona, voiceSummary: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#282622] focus:outline-none focus:border-[#4B6858]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs text-[#6C665D]">Active educational pillars</p>
              <div className="flex flex-wrap gap-2">
                {PILLAR_LABELS.map((pillar) => {
                  const active = state.profile.persona.educationalPillars.includes(pillar.id);
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => {
                        const current = state.profile.persona.educationalPillars;
                        const next = active
                          ? current.filter((p) => p !== pillar.id)
                          : [...current, pillar.id];
                        updateProfile({
                          persona: { ...state.profile.persona, educationalPillars: next },
                        });
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                        active
                          ? 'bg-[#E5ECE7] border-[#4B6858] text-[#2B4034] font-medium'
                          : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D]'
                      }`}
                    >
                      {pillar.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 1. Coaching Tone */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-xl text-[#282622]">Mentor Coaching Style</h2>
          <div className="space-y-2.5">
            {TONE_OPTIONS.map((opt) => {
              const active = state.profile.coachingTone === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateProfile({ coachingTone: opt.id })}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                    active
                      ? 'bg-[#E5ECE7]/65 border-[#4B6858]'
                      : 'bg-[#F6F3EC] border-[#E2DBD0] hover:border-[#C5BCAD]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#282622]">{opt.title}</span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        active ? 'border-[#4B6858] bg-[#4B6858]' : 'border-[#C5BCAD]'
                      }`}
                    >
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-[#FCFBF7]" />}
                    </span>
                  </div>
                  <p className="text-xs text-[#6C665D] mt-1 leading-relaxed">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Personal Guardrails & Schedule */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#4B6858]" />
            <h2 className="font-serif text-xl text-[#282622]">Personal Guardrails</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6C665D] mb-1">Typical work hours</label>
              <input
                type="text"
                value={state.profile.workHours}
                onChange={(e) => updateProfile({ workHours: e.target.value })}
                placeholder="09:00–17:30"
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3 py-2 text-sm text-[#282622] focus:outline-none focus:border-[#4B6858]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6C665D] mb-1">Evening screen curfew</label>
              <input
                type="time"
                value={state.profile.screenCurfew}
                onChange={(e) => updateProfile({ screenCurfew: e.target.value })}
                className="w-full rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3 py-2 text-sm text-[#282622] focus:outline-none focus:border-[#4B6858]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs text-[#6C665D]">Non-negotiable boundaries</p>
            {state.profile.guardrails.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => toggleGuardrail(g.id)}
                  className="flex items-center gap-3 text-left flex-1"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      g.enabled
                        ? 'bg-[#4B6858] border-[#4B6858] text-[#FCFBF7]'
                        : 'bg-[#FCFBF7] border-[#C5BCAD]'
                    }`}
                  >
                    {g.enabled && <Check className="w-3 h-3" />}
                  </span>
                  <span
                    className={`text-sm ${
                      g.enabled ? 'text-[#282622]' : 'text-[#948D82] line-through'
                    }`}
                  >
                    {g.label}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteGuardrail(g.id)}
                  className="p-1 text-[#948D82] hover:text-[#9E634C]"
                  aria-label="Delete guardrail"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newGuardrail.trim()) return;
              addGuardrail(newGuardrail);
              setNewGuardrail('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newGuardrail}
              onChange={(e) => setNewGuardrail(e.target.value)}
              placeholder="Add a personal boundary (e.g., No news before noon)…"
              className="flex-1 rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
            />
            <button
              type="submit"
              disabled={!newGuardrail.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#282622] text-[#FCFBF7] text-xs font-medium disabled:opacity-35 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        </section>

        {/* 3. Transparent Mentor Memory View */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-[#8B734B]" />
              <div>
                <h2 className="font-serif text-xl text-[#282622] leading-tight">Mentor Memory</h2>
                <p className="text-xs text-[#6C665D]">
                  Inspect, edit, or delete anything your mentor remembers about you.
                </p>
              </div>
            </div>
            <span className="text-xs text-[#6C665D] shrink-0">
              {state.memories.length} {state.memories.length === 1 ? 'fact' : 'facts'}
            </span>
          </div>

          {/* Category filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {(['all', ...MEMORY_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMemoryFilter(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] capitalize border transition-colors ${
                  memoryFilter === cat
                    ? 'bg-[#EDE8DE] border-[#8B734B] text-[#282622] font-medium'
                    : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#6C665D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Memory List */}
          {filteredMemories.length === 0 ? (
            <p className="text-xs text-[#6C665D] py-2">
              No saved memories in this category yet. As you talk with Mentor AI, important details
              like triggers, sleep rhythms, and goals appear here automatically.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredMemories.map((mem) => {
                const isEditing = editingMemId === mem.id;
                return (
                  <div
                    key={mem.id}
                    className="rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-3.5 space-y-2"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={editingMemCat}
                            onChange={(e) => setEditingMemCat(e.target.value as MemoryCategory)}
                            className="rounded-lg border border-[#E2DBD0] bg-[#FCFBF7] px-2 py-1 text-xs text-[#282622]"
                          >
                            {MEMORY_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={editingMemText}
                          onChange={(e) => setEditingMemText(e.target.value)}
                          className="w-full rounded-xl border border-[#E2DBD0] bg-[#FCFBF7] px-3 py-2 text-sm text-[#282622] focus:outline-none focus:border-[#4B6858]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMemId(null)}
                            className="px-2.5 py-1 rounded-lg text-xs text-[#6C665D] hover:bg-[#EDE8DE] flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateMemory(mem.id, editingMemText, editingMemCat);
                              setEditingMemId(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-[#4B6858] text-[#FCFBF7] text-xs font-medium flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EDE8DE] text-[#6C665D]">
                              {mem.category}
                            </span>
                            <span className="text-[10px] text-[#948D82]">
                              {mem.source === 'chat' ? 'Learned from chat' : 'Added by you'}
                            </span>
                          </div>
                          <p className="text-sm text-[#282622] leading-relaxed">{mem.fact}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemId(mem.id);
                              setEditingMemText(mem.fact);
                              setEditingMemCat(mem.category);
                            }}
                            className="p-1.5 rounded-lg text-[#948D82] hover:text-[#282622] hover:bg-[#EDE8DE]"
                            aria-label="Edit memory"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMemory(mem.id)}
                            className="p-1.5 rounded-lg text-[#948D82] hover:text-[#9E634C] hover:bg-[#F3E7E1]"
                            aria-label="Delete memory"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Memory Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMemFact.trim()) return;
              addMemory(newMemCategory, newMemFact);
              setNewMemFact('');
            }}
            className="pt-2 border-t border-[#E2DBD0]/80 space-y-2"
          >
            <p className="text-xs text-[#6C665D]">Add a fact for your mentor to remember</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={newMemCategory}
                onChange={(e) => setNewMemCategory(e.target.value as MemoryCategory)}
                className="rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3 py-2 text-xs text-[#282622] capitalize"
              >
                {MEMORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newMemFact}
                onChange={(e) => setNewMemFact(e.target.value)}
                placeholder="e.g., Afternoon walks help me avoid evening scrolling"
                className="flex-1 rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3.5 py-2 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none focus:border-[#4B6858]"
              />
              <button
                type="submit"
                disabled={!newMemFact.trim()}
                className="px-4 py-2 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium disabled:opacity-35"
              >
                Save Fact
              </button>
            </div>
          </form>
        </section>

        {/* 4. Supabase Sync & Local Workspace Controls */}
        <section className="rounded-3xl bg-[#FCFBF7] border border-[#E2DBD0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#4B6858]" />
              <h2 className="font-serif text-xl text-[#282622]">Private Storage & Sync</h2>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#F6F3EC] border border-[#E2DBD0] text-[#6C665D]">
              {supabaseEnabled
                ? authUser
                  ? 'Supabase Connected'
                  : 'Supabase Ready'
                : 'Local-First Mode'}
            </span>
          </div>

          {supabaseEnabled ? (
            authUser ? (
              <div className="flex items-center justify-between rounded-2xl bg-[#E5ECE7]/55 border border-[#CFE0D4] px-4 py-3 text-xs">
                <span className="text-[#2B4034]">
                  Signed in as <strong>{authUser.email}</strong> (Row-Level Security active)
                </span>
                <button
                  type="button"
                  onClick={signOut}
                  className="text-[#6C665D] underline hover:text-[#282622]"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                <p className="text-xs text-[#6C665D]">
                  Sign in to sync your memories, check-ins, and chat privately across devices via
                  Supabase RLS.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3 py-2 text-sm text-[#282622]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (6+ chars)"
                    className="rounded-xl border border-[#E2DBD0] bg-[#F6F3EC] px-3 py-2 text-sm text-[#282622]"
                  />
                </div>
                {authStatus && <p className="text-xs text-[#9E634C]">{authStatus}</p>}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
                    className="text-xs text-[#6C665D] underline"
                  >
                    {authMode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium"
                  >
                    {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <p className="text-xs text-[#6C665D] leading-relaxed">
              Your conversations, check-ins, and memories are saved privately in your browser right
              now. Add <code className="text-[#282622]">VITE_SUPABASE_URL</code> and{' '}
              <code className="text-[#282622]">VITE_SUPABASE_ANON_KEY</code> to enable Supabase
              Auth, multi-device sync, and the live Edge Function LLM backend.
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2DBD0]/80">
            <button
              type="button"
              onClick={resetToCleanSlate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Start with a clean slate
            </button>
            <button
              type="button"
              onClick={restoreSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622]"
            >
              Load sample week
            </button>
          </div>
        </section>

        {/* 5. Wellness Disclaimer */}
        <section className="rounded-2xl bg-[#F1ECE0]/70 border border-[#E2DBD0] p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#8B734B] shrink-0 mt-0.5" />
          <div className="text-xs text-[#6C665D] leading-relaxed space-y-1">
            <p className="font-medium text-[#282622]">Wellness Disclaimer</p>
            <p>
              Mentor AI is a personal habit, reflection, and focus regulation tool designed for
              everyday attention hygiene. It does not provide medical advice, diagnosis, therapy, or
              clinical care. If you are experiencing distress or a mental health crisis, please
              reach out to a qualified healthcare professional.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
