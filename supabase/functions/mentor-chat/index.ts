// Supabase Edge Function: mentor-chat
// Deploy with: supabase functions deploy mentor-chat
// Required secrets:
//   LLM_API_KEY   (OpenAI-compatible API key)
//   LLM_BASE_URL  (optional, default: https://api.openai.com/v1)
//   LLM_MODEL     (optional, default: gpt-4o-mini)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MentorLLMOutput {
  reply: string;
  extracted_checkin?: {
    mental_energy: number;
    focus: number;
    urge_intensity: number;
    note?: string;
  } | null;
  extracted_triggers?: string[];
  new_memories?: Array<{
    category: 'trigger' | 'schedule' | 'sleep' | 'goal' | 'guardrail' | 'preference';
    fact: string;
  }>;
  suggested_tool?: {
    tool: 'urge_surfing' | 'breathing' | 'low_stim_activity';
    reason: string;
  } | null;
}

const TONE_GUIDES: Record<string, string> = {
  gentle:
    'Warm, unhurried, and steady. Validate without coddling. Normalize friction gently and invite one small grounded step.',
  direct:
    'Clear, honest, and concise. Name avoidance or dopamine-chasing plainly without shame, and propose one concrete boundary or action.',
  analytical:
    'Observant, structured, and curious. Point out cause-and-effect loops between triggers, energy, and urges, and frame the next action as a small experiment.',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const llmApiKey = Deno.env.get('LLM_API_KEY');
    const llmBaseUrl = (Deno.env.get('LLM_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    const llmModel = Deno.env.get('LLM_MODEL') ?? 'gpt-4o-mini';

    // Authenticated client scoped strictly to the calling user via RLS
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { message } = (await req.json()) as { message?: string };
    const trimmedMessage = message?.trim();
    if (!trimmedMessage) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Gather user context in parallel
    const [profileRes, messagesRes, checkinsRes, triggersRes, focusRes, memoriesRes, resetsRes] =
      await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('messages')
          .select('role, content, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(14),
        supabase
          .from('daily_checkins')
          .select('mental_energy, focus, urge_intensity, note, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(6),
        supabase
          .from('trigger_logs')
          .select('trigger_tag, context, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('focus_sessions')
          .select('task_label, planned_minutes, status, started_at')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(3),
        supabase
          .from('mentor_memories')
          .select('category, fact')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(25),
        supabase
          .from('regulation_resets')
          .select('tool_type, activity_label, helpful, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

    const profile = profileRes.data;
    const tone = profile?.coaching_tone ?? 'gentle';
    const guardrails = Array.isArray(profile?.guardrails) ? profile.guardrails : [];
    const activeFocus = (focusRes.data ?? []).find((s) => s.status === 'active') ?? null;

    const systemPrompt = `You are Mentor AI, an educational personal mentor with warm, real-talk big-brother energy—encouraging, honest, calm, and zero fluff. You help the user regulate dopamine, build deep focus, and grow across four educational pillars:
1. Studying & deep focus (beating phone distraction, active recall, exam/project prep)
2. Dopamine & habit science (tonic vs. phasic dopamine, reward loops, attention residue, and friction design in plain language)
3. Life & career direction (systems over fleeting motivation, boring consistency, long-term goals)
4. Tech, coding & building projects without burnout (small vertical slices, screen-free recovery, escaping tutorial hell)

CORE STYLE:
- Tone: ${tone} — ${TONE_GUIDES[tone] ?? TONE_GUIDES.gentle}
- Speak like a steady, trustworthy older brother or mentor: warm, candid, practical, and zero preachy lectures or fake hype.
- Keep replies concise (2 to 4 short sentences) with genuinely useful educational advice or a clear bite-sized insight.
- Ask at most ONE grounded, specific follow-up question when helpful.
- Help the user distinguish between chasing quick dopamine hits vs. building steady focus.
- Boundary: You are a personal habit and focus support tool, not a therapist, doctor, or clinical care provider. Never diagnose or give medical advice.

USER CONTEXT:
- Work hours: ${profile?.work_hours ?? 'Not set'}
- Screen curfew: ${profile?.screen_curfew ?? 'Not set'}
- Personal guardrails: ${JSON.stringify(guardrails)}
- Active focus block: ${activeFocus ? JSON.stringify(activeFocus) : 'None'}
- Saved memories: ${JSON.stringify(memoriesRes.data ?? [])}
- Recent check-ins (1-5 scales): ${JSON.stringify(checkinsRes.data ?? [])}
- Recent triggers: ${JSON.stringify(triggersRes.data ?? [])}
- Recent regulation resets: ${JSON.stringify(resetsRes.data ?? [])}

STRUCTURED OUTPUT (respond with valid JSON only):
{
  "reply": "Your concise mentor reply",
  "extracted_checkin": null | { "mental_energy": 1-5, "focus": 1-5, "urge_intensity": 1-5, "note": "short summary" },
  "extracted_triggers": [],
  "new_memories": [],
  "suggested_tool": null | { "tool": "urge_surfing" | "breathing" | "low_stim_activity", "reason": "short grounded reason" }
}

EXTRACTION RULES:
- Only set extracted_checkin if the user explicitly describes their current energy, focus, or urge state.
- Allowed trigger tags: ["Doomscrolling", "Sugar / Caffeine", "Context Switching", "Late-Night Screens", "Notifications", "Boredom", "Stress / Avoidance", "News / Feeds"].
- Only add to new_memories if the user states a durable personal fact (work hours, sleep schedule, recurring trigger, goal, or boundary) not already in Saved memories.
- Only set suggested_tool if the user expresses restlessness, urges, overstimulation, or distraction right now.`;

    if (!llmApiKey) {
      return new Response(
        JSON.stringify({
          error: 'LLM_API_KEY secret is not configured in Supabase Edge Function environment.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const recentHistory = (messagesRes.data ?? [])
      .reverse()
      .map((m) => ({ role: m.role, content: m.content }));

    const llmResponse = await fetch(`${llmBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${llmApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: llmModel,
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: trimmedMessage },
        ],
      }),
    });

    if (!llmResponse.ok) {
      const errText = await llmResponse.text();
      return new Response(JSON.stringify({ error: `LLM request failed: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const llmJson = await llmResponse.json();
    const rawContent = llmJson.choices?.[0]?.message?.content ?? '{}';
    const parsed: MentorLLMOutput = JSON.parse(rawContent);

    // Persist user message
    await supabase.from('messages').insert({
      user_id: user.id,
      role: 'user',
      content: trimmedMessage,
    });

    const actions: Array<Record<string, unknown>> = [];

    // Persist extracted check-in if present
    let createdCheckinId: string | null = null;
    if (parsed.extracted_checkin) {
      const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
      const { data: checkinRow } = await supabase
        .from('daily_checkins')
        .insert({
          user_id: user.id,
          mental_energy: clamp(parsed.extracted_checkin.mental_energy),
          focus: clamp(parsed.extracted_checkin.focus),
          urge_intensity: clamp(parsed.extracted_checkin.urge_intensity),
          note: parsed.extracted_checkin.note ?? trimmedMessage.slice(0, 140),
          source: 'chat',
        })
        .select()
        .single();

      if (checkinRow) {
        createdCheckinId = checkinRow.id;
        actions.push({
          type: 'checkin_logged',
          checkinId: checkinRow.id,
          mentalEnergy: checkinRow.mental_energy,
          focus: checkinRow.focus,
          urgeIntensity: checkinRow.urge_intensity,
        });
      }
    }

    // Persist extracted triggers
    if (Array.isArray(parsed.extracted_triggers) && parsed.extracted_triggers.length > 0) {
      const triggerRows = parsed.extracted_triggers.map((tag) => ({
        user_id: user.id,
        checkin_id: createdCheckinId,
        trigger_tag: tag,
        context: trimmedMessage.slice(0, 140),
        source: 'chat',
      }));
      await supabase.from('trigger_logs').insert(triggerRows);
      actions.push({ type: 'triggers_logged', tags: parsed.extracted_triggers });
    }

    // Persist newly learned memories
    if (Array.isArray(parsed.new_memories) && parsed.new_memories.length > 0) {
      const memoryRows = parsed.new_memories.map((m) => ({
        user_id: user.id,
        category: m.category,
        fact: m.fact,
        source: 'chat',
      }));
      const { data: savedMems } = await supabase
        .from('mentor_memories')
        .insert(memoryRows)
        .select();
      for (const mem of savedMems ?? []) {
        actions.push({
          type: 'memory_saved',
          memoryId: mem.id,
          category: mem.category,
          fact: mem.fact,
        });
      }
    }

    // Attach toolkit suggestion action if present
    if (parsed.suggested_tool) {
      actions.push({
        type: 'suggest_toolkit',
        tool: parsed.suggested_tool.tool,
        reason: parsed.suggested_tool.reason,
      });
    }

    // Persist assistant reply
    const { data: assistantMessage } = await supabase
      .from('messages')
      .insert({
        user_id: user.id,
        role: 'assistant',
        content: parsed.reply,
        actions,
      })
      .select()
      .single();

    return new Response(
      JSON.stringify({
        message: assistantMessage,
        actions,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
