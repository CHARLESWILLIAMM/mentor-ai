# Mentor AI

A calm, mobile-first web application for sustainable dopamine regulation through ongoing conversation, 15-second state check-ins, daily anchor routines, an interactive Regulation Toolkit, and understated weekly pattern insights.

## Features

- **Persistent AI Mentor Chat**: Context-aware coaching that remembers triggers, schedules, sleep habits, goals, and guardrails across sessions — automatically extracting check-ins, triggers, and durable memories from natural conversation.
- **15-Second Check-In & Trigger Logging**: Tactile 1–5 scales for Mental Energy, Focus, and Urge Intensity, plus one-tap trigger tags (`Doomscrolling`, `Sugar / Caffeine`, `Context Switching`, `Late-Night Screens`, etc.).
- **Interactive Regulation Toolkit**:
  - Guided Urge-Surfing Timer (3 or 5 minutes)
  - Two-Minute Breathing Reset (4-4-6 gentle cadence)
  - Energy-Matched Low-Stimulation Alternatives
  - Logs quiet wins that inform future Mentor guidance and Insights.
- **Three Gentle Daily Anchors**:
  - Morning Intention (1–2 meaningful priorities before high-dopamine distractions)
  - Midday Focus Blocks (distraction-free single-task timer)
  - Evening Wind-Down Reflection (what stabilized vs. drained attention)
- **Calm Insights View**: Soft weekly SVG trend lines, peak focus windows, triggers preceding crashes, regulation tool effectiveness, and plain-language Mentor takeaways.
- **Settings & Memory Transparency**: Adjust coaching style (`Gentle Encouragement`, `Direct Accountability`, `Analytical Coaching`), manage personal guardrails, and inspect/edit/delete every saved memory.
- **Supabase Backend Ready**: Includes complete SQL migration with Row-Level Security (`supabase/migrations/001_initial_schema.sql`) and an authenticated Edge Function (`supabase/functions/mentor-chat/index.ts`). Works immediately in local-first mode when Supabase env vars are not set.

## Quick Start

```bash
npm install
npm run dev
```

## Connecting Supabase (Optional for Cloud Sync & Live LLM)

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) in the SQL Editor.
2. Deploy the Edge Function:
   ```bash
   supabase functions deploy mentor-chat
   supabase secrets set LLM_API_KEY=your_api_key
   ```
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

---

*Wellness Disclaimer: Mentor AI is a personal habit, reflection, and focus support tool. It is not medical advice, therapy, or clinical care.*
