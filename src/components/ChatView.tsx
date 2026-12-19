import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Wind,
  Waves,
  Leaf,
  SlidersHorizontal,
  BookmarkCheck,
  CheckCircle2,
  Timer,
  Sparkles,
} from 'lucide-react';
import { useMentor } from '../context/MentorContext';
import type { MentorAction, ToolkitType } from '../types';

const TONE_LABEL: Record<string, string> = {
  gentle: 'Gentle encouragement',
  direct: 'Direct accountability',
  analytical: 'Analytical coaching',
};

const TOOL_BUTTON_LABEL: Record<ToolkitType, { title: string; icon: typeof Wind }> = {
  breathing: { title: 'Start 2-Minute Breathing Reset', icon: Wind },
  urge_surfing: { title: 'Start Guided Urge-Surfing', icon: Waves },
  low_stim_activity: { title: 'Browse Low-Stim Alternatives', icon: Leaf },
};

const STARTER_PROMPTS = [
  'Why does scrolling wreck my focus? (Dopamine science)',
  'How do I study without grabbing my phone?',
  "I'm stuck coding and starting to burn out",
  'Give me real-talk advice on staying consistent with big goals',
];

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function ChatView() {
  const {
    state,
    isSending,
    sendMessage,
    setCheckinDrawerOpen,
    openToolkit,
    setActiveTab,
    activeFocusSession,
  } = useMentor();

  const [input, setInput] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.messages.length, isSending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input;
    setInput('');
    await sendMessage(text);
  };

  const renderAction = (action: MentorAction, idx: number) => {
    switch (action.type) {
      case 'checkin_logged':
        return (
          <div
            key={idx}
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F6F3EC] border border-[#E2DBD0] px-3 py-1.5 text-[11px] text-[#6C665D]"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#4B6858]" />
            <span className="font-medium text-[#282622]">State logged</span>
            <span>· Energy {action.mentalEnergy}/5</span>
            <span>· Focus {action.focus}/5</span>
            <span>· Urge {action.urgeIntensity}/5</span>
          </div>
        );

      case 'triggers_logged':
        return (
          <div
            key={idx}
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F3E7E1]/70 border border-[#E7CFC4] px-3 py-1.5 text-[11px] text-[#6F4130]"
          >
            <span>Trigger noted:</span>
            <span className="font-medium">{action.tags.join(', ')}</span>
          </div>
        );

      case 'memory_saved':
        return (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveTab('settings')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1ECE0] border border-[#E2DBD0] px-3 py-1.5 text-[11px] text-[#6C665D] hover:border-[#C5BCAD] transition-colors text-left"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-[#8B734B] shrink-0" />
            <span>
              Remembered ({action.category}):{' '}
              <span className="text-[#282622]">{action.fact}</span>
            </span>
          </button>
        );

      case 'reset_completed':
        return (
          <div
            key={idx}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5ECE7] border border-[#CFE0D4] px-3 py-1.5 text-[11px] text-[#2E483A]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Quiet win recorded · {action.label}</span>
          </div>
        );

      case 'suggest_toolkit': {
        const meta = TOOL_BUTTON_LABEL[action.tool];
        const Icon = meta.icon;
        return (
          <div
            key={idx}
            className="mt-1 rounded-2xl bg-[#F6F3EC] border border-[#E2DBD0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-[#282622]">{meta.title}</p>
              <p className="text-xs text-[#6C665D]">{action.reason}</p>
            </div>
            <button
              type="button"
              onClick={() => openToolkit(action.tool)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4B6858] text-[#FCFBF7] text-xs font-medium hover:bg-[#3F594B] transition-colors"
            >
              <Icon className="w-3.5 h-3.5" />
              Open tool
            </button>
          </div>
        );
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Subtle Top Workspace Header */}
      <header className="shrink-0 px-4 sm:px-6 py-4 border-b border-[#E2DBD0]/80 bg-[#F6F3EC]/90 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl text-[#282622] tracking-tight leading-none">
              Mentor AI
            </h1>
            <p className="text-xs text-[#6C665D] mt-1">
              Real-talk educational mentor · {TONE_LABEL[state.profile.coachingTone]} ·{' '}
              {state.memories.length} {state.memories.length === 1 ? 'memory' : 'memories'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeFocusSession && (
              <button
                type="button"
                onClick={() => setActiveTab('today')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E5ECE7] border border-[#C6D8CC] text-[#2B4034] text-xs font-medium"
              >
                <Timer className="w-3.5 h-3.5" />
                <span className="max-w-[130px] truncate">{activeFocusSession.taskLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCheckinDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#282622] hover:border-[#C5BCAD] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#4B6858]" />
              <span>15s Check-In</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {state.messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col animate-calm-fade ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-[15px] leading-relaxed ${
                    isUser
                      ? 'bg-[#282622] text-[#FCFBF7] rounded-br-md'
                      : 'bg-[#FCFBF7] text-[#282622] border border-[#E2DBD0] rounded-bl-md'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {/* Structured Mentor Actions */}
                {!isUser && msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2 max-w-[92%] sm:max-w-[84%] flex flex-col gap-1.5">
                    {msg.actions.map((action, i) => renderAction(action, i))}
                  </div>
                )}

                <span className="text-[11px] text-[#948D82] mt-1.5 px-1">
                  {isUser ? 'You' : 'Mentor'} · {formatTime(msg.createdAt)}
                </span>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-start animate-calm-fade">
              <div className="rounded-2xl rounded-bl-md bg-[#FCFBF7] border border-[#E2DBD0] px-4 py-3 text-sm text-[#6C665D]">
                Reflecting…
              </div>
            </div>
          )}

          {/* Subtle Starter Suggestions when conversation is fresh */}
          {state.messages.length <= 2 && !isSending && (
            <div className="pt-2 space-y-2">
              <p className="text-xs text-[#948D82] px-1">Or start from where you are:</p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-left px-3.5 py-2 rounded-2xl bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622] hover:border-[#C5BCAD] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Quick-Action Regulation Bar + Composer */}
      <div className="shrink-0 px-4 sm:px-6 pt-2 pb-3 border-t border-[#E2DBD0]/80 bg-[#F6F3EC]">
        <div className="max-w-2xl mx-auto space-y-2.5">
          {/* Quick-Action Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => openToolkit('breathing')}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622] hover:border-[#C5BCAD] transition-colors"
            >
              <Wind className="w-3.5 h-3.5 text-[#4B6858]" />
              2m Breathe
            </button>
            <button
              type="button"
              onClick={() => openToolkit('urge_surfing')}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622] hover:border-[#C5BCAD] transition-colors"
            >
              <Waves className="w-3.5 h-3.5 text-[#8B734B]" />
              Urge Surf
            </button>
            <button
              type="button"
              onClick={() => openToolkit('low_stim_activity')}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622] hover:border-[#C5BCAD] transition-colors"
            >
              <Leaf className="w-3.5 h-3.5 text-[#4B6858]" />
              Low-Stim Reset
            </button>
            <button
              type="button"
              onClick={() => setCheckinDrawerOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCFBF7] border border-[#E2DBD0] text-xs text-[#6C665D] hover:text-[#282622] hover:border-[#C5BCAD] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#9E634C]" />
              Log State
            </button>
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-2xl bg-[#FCFBF7] border border-[#E2DBD0] p-2 focus-within:border-[#4B6858] transition-colors"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Share what you're doing, feeling, or tempted by…"
              className="flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[#282622] placeholder:text-[#948D82] focus:outline-none max-h-32"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="shrink-0 w-9 h-9 rounded-xl bg-[#4B6858] text-[#FCFBF7] flex items-center justify-center hover:bg-[#3F594B] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[11px] text-[#948D82] text-center">
            Personal habit & focus tool — not medical or clinical care.
          </p>
        </div>
      </div>
    </div>
  );
}
