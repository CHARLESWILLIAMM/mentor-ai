import type {
  AppState,
  CoachingTone,
  MemoryCategory,
  ToolkitType,
  TriggerTag,
} from '../types';

export interface LocalMentorResponse {
  reply: string;
  extractedCheckin?: {
    mentalEnergy: number;
    focus: number;
    urgeIntensity: number;
    note: string;
  };
  extractedTriggers: TriggerTag[];
  newMemories: Array<{ category: MemoryCategory; fact: string }>;
  suggestedTool?: {
    tool: ToolkitType;
    reason: string;
  };
}

const TRIGGER_PATTERNS: Array<{ tag: TriggerTag; regex: RegExp }> = [
  {
    tag: 'Doomscrolling',
    regex: /\b(doomscroll|scroll|scrolling|tiktok|instagram|reels|shorts|twitter|x\.com|reddit|youtube|feed|feeds|phone)\b/i,
  },
  {
    tag: 'Sugar / Caffeine',
    regex: /\b(sugar|sweet|candy|snack|snacking|coffee|caffeine|energy drink|espresso|soda|chocolate)\b/i,
  },
  {
    tag: 'Context Switching',
    regex: /\b(context switch|tab|tabs|multitask|bouncing|jumping between|slack|email|inbox|scattered)\b/i,
  },
  {
    tag: 'Late-Night Screens',
    regex: /\b(late night|midnight|in bed|past curfew|staying up|can'?t sleep|before bed|2am|1am|11pm|12am)\b/i,
  },
  {
    tag: 'Notifications',
    regex: /\b(notification|ping|alert|buzz|message|texting|ding)\b/i,
  },
  {
    tag: 'Boredom',
    regex: /\b(bored|boredom|understimulated|nothing to do|restless|fidgety)\b/i,
  },
  {
    tag: 'Stress / Avoidance',
    regex: /\b(avoid|avoiding|procrastinat|overwhelm|overwhelmed|anxious|stressed|dreading|stuck|putting off)\b/i,
  },
  {
    tag: 'News / Feeds',
    regex: /\b(news|headlines|refreshing|refresh|articles)\b/i,
  },
];

function extractTriggers(text: string): TriggerTag[] {
  const found: TriggerTag[] = [];
  for (const { tag, regex } of TRIGGER_PATTERNS) {
    if (regex.test(text)) {
      found.push(tag);
    }
  }
  return found.slice(0, 3);
}

function extractCheckinFromText(
  text: string,
  triggers: TriggerTag[]
): LocalMentorResponse['extractedCheckin'] | undefined {
  const lower = text.toLowerCase();

  const mentionsLowEnergy = /\b(tired|exhausted|drained|fatigued|slump|low energy|wiped|foggy|sleepy|burned out|burnt out|burnout)\b/.test(
    lower
  );
  const mentionsHighEnergy = /\b(energized|rested|fresh|sharp|good energy|awake|clear-headed|clear headed)\b/.test(
    lower
  );
  const mentionsLowFocus = /\b(distracted|scattered|can'?t focus|unfocused|foggy|all over the place|losing focus|hard to concentrate|drifting)\b/.test(
    lower
  );
  const mentionsHighFocus = /\b(focused|locked in|steady|in flow|deep work|productive|clear)\b/.test(
    lower
  );
  const mentionsHighUrge = /\b(tempted|urge|craving|itching to|keep checking|can'?t stop|pulling me|compuls|restless|want to scroll|want to check)\b/.test(
    lower
  );
  const mentionsLowUrge = /\b(calm|grounded|no urge|steady|peaceful|settled)\b/.test(lower);

  const hasStateSignal =
    mentionsLowEnergy ||
    mentionsHighEnergy ||
    mentionsLowFocus ||
    mentionsHighFocus ||
    mentionsHighUrge ||
    mentionsLowUrge;

  if (!hasStateSignal) return undefined;

  let mentalEnergy = 3;
  if (mentionsLowEnergy) mentalEnergy = 2;
  if (/\b(exhausted|wiped|burned out|burnt out|burnout|drained)\b/.test(lower)) mentalEnergy = 1;
  if (mentionsHighEnergy) mentalEnergy = 4;

  let focus = 3;
  if (mentionsLowFocus) focus = 2;
  if (/\b(can'?t focus|totally scattered|zero focus)\b/.test(lower)) focus = 1;
  if (mentionsHighFocus) focus = 4;

  let urgeIntensity = 2;
  if (mentionsHighUrge) urgeIntensity = 4;
  if (/\b(strong urge|can'?t stop|overwhelming urge|really tempted)\b/.test(lower)) urgeIntensity = 5;
  if (mentionsLowUrge && !mentionsHighUrge) urgeIntensity = 1;
  if (triggers.length > 0 && urgeIntensity < 3 && !mentionsLowUrge) urgeIntensity = 3;

  return {
    mentalEnergy,
    focus,
    urgeIntensity,
    note: text.trim().slice(0, 120),
  };
}

function extractMemoriesFromText(
  text: string,
  existingFacts: string[]
): Array<{ category: MemoryCategory; fact: string }> {
  const candidates: Array<{ category: MemoryCategory; fact: string }> = [];
  const clean = text.trim();

  const scheduleMatch = clean.match(
    /(?:i (?:usually |typically )?work|my work hours are|my schedule is|i study)\s+([^.!?]{4,90})/i
  );
  if (scheduleMatch) {
    candidates.push({
      category: 'schedule',
      fact: `Schedule: ${scheduleMatch[0].trim()}.`,
    });
  }

  const sleepMatch = clean.match(
    /(?:i (?:usually |try to )?(?:sleep|go to bed|wake up)|my bedtime is)\s+([^.!?]{4,90})/i
  );
  if (sleepMatch) {
    candidates.push({
      category: 'sleep',
      fact: `Sleep rhythm: ${sleepMatch[0].trim()}.`,
    });
  }

  const goalMatch = clean.match(
    /(?:my goal is|i'?m trying to|i want to build|i'?m working toward|i'?m preparing for)\s+([^.!?]{6,110})/i
  );
  if (goalMatch) {
    candidates.push({
      category: 'goal',
      fact: `Goal: ${goalMatch[1].trim()}.`,
    });
  }

  const triggerMatch = clean.match(
    /(?:my biggest trigger is|i always end up|every afternoon i|whenever i feel [^,.]+ i)\s+([^.!?]{6,100})/i
  );
  if (triggerMatch) {
    candidates.push({
      category: 'trigger',
      fact: triggerMatch[0].trim().replace(/^[a-z]/, (c) => c.toUpperCase()) + '.',
    });
  }

  const existingLower = existingFacts.map((f) => f.toLowerCase());
  return candidates.filter(
    (c) => !existingLower.some((ex) => ex.includes(c.fact.toLowerCase().slice(0, 28)))
  );
}

function selectSuggestedTool(
  text: string,
  checkin?: LocalMentorResponse['extractedCheckin'],
  triggers: TriggerTag[] = []
): LocalMentorResponse['suggestedTool'] | undefined {
  const lower = text.toLowerCase();

  if (/\b(urge|craving|tempted|want to scroll|keep reaching|can'?t stop|itching to)\b/.test(lower)) {
    return {
      tool: 'urge_surfing',
      reason: 'Ride the impulse wave for 3 minutes instead of feeding the feed.',
    };
  }

  if (
    /\b(anxious|overwhelm|overwhelmed|stressed|racing|wired|restless|scattered|jittery|caffeine)\b/.test(
      lower
    )
  ) {
    return {
      tool: 'breathing',
      reason: 'Reset your nervous system in two quiet minutes before deciding your next move.',
    };
  }

  if (
    /\b(bored|slump|drained|tired|afternoon dip|foggy|unmotivated|burnout|burned out|burnt out)\b/.test(
      lower
    ) ||
    (checkin && checkin.mentalEnergy <= 2)
  ) {
    return {
      tool: 'low_stim_activity',
      reason: 'Recharge your real baseline with a short screen-free reset.',
    };
  }

  if (triggers.includes('Doomscrolling') || triggers.includes('Context Switching')) {
    return {
      tool: 'breathing',
      reason: 'Put a calm 2-minute pause between the itch and the next tab.',
    };
  }

  return undefined;
}

function formatByTone(
  tone: CoachingTone,
  variants: { gentle: string; direct: string; analytical: string }
): string {
  return variants[tone] ?? variants.gentle;
}

/**
 * Warm, real-talk big-brother mentor engine with educational depth across:
 * 1) Studying & deep focus
 * 2) Dopamine & habit science
 * 3) Life & career direction
 * 4) Tech, coding & building without burnout
 */
export function generateLocalMentorResponse(
  userText: string,
  state: AppState
): LocalMentorResponse {
  const tone = state.profile.coachingTone;
  const triggers = extractTriggers(userText);
  const extractedCheckin = extractCheckinFromText(userText, triggers);
  const newMemories = extractMemoriesFromText(
    userText,
    state.memories.map((m) => m.fact)
  );
  const suggestedTool = selectSuggestedTool(userText, extractedCheckin, triggers);

  const activeFocus = state.focusSessions.find((s) => s.status === 'active');
  const latestReset = state.resets[0];
  const triggerMemory = state.memories.find((m) => m.category === 'trigger');
  const scheduleMemory = state.memories.find((m) => m.category === 'schedule');
  const enabledGuardrail = state.profile.guardrails.find((g) => g.enabled);

  const lower = userText.toLowerCase();
  let reply = '';

  // EDUCATIONAL PILLAR 1: Dopamine & Habit Science
  if (
    /\b(how does dopamine|why does scrolling|dopamine science|dopamine detox|habit loop|willpower|why can'?t i stop|reward loop|baseline dopamine|explain dopamine)\b/.test(
      lower
    )
  ) {
    reply = formatByTone(tone, {
      gentle:
        "Real talk: dopamine isn't actually the 'pleasure' chemical—it's the molecule of craving and anticipation. When you scroll short videos or jump between feeds, you spike dopamine fast and free, which makes your baseline drop afterward so normal studying or building feels weirdly painful. The fix isn't superhero willpower—it's lowering cheap spikes so meaningful work feels rewarding again. Which daily habit drains your baseline the most right now?",
      direct:
        "Here's the truth about dopamine: it drives pursuit, not satisfaction. Cheap, high-novelty hits (Reels, TikTok, endless tabs) spike it artificially and leave your baseline below normal—that's why real work suddenly feels boring. Stop blaming willpower and change the friction around your triggers. What's the #1 cheap dopamine loop you're ready to cut friction on today?",
      analytical:
        "From a neuroscience lens, rapid variable-reward feeds cause sharp phasic dopamine spikes followed by a drop below tonic baseline. That dip is what creates restlessness and kills motivation for slower, effortful work. Lowering cue exposure before deep work preserves baseline drive. Which trigger most reliably spikes and crashes your attention?",
    });
  }
  // EDUCATIONAL PILLAR 2: Studying & Deep Focus
  else if (
    /\b(study|studying|exam|exams|homework|revision|textbook|memorize|lecture|assignment|class|school|college|uni)\b/.test(
      lower
    )
  ) {
    reply = formatByTone(tone, {
      gentle:
        "Look, nobody magically feels like studying—even top students fight the first 5 minutes of friction. Put your phone in another room (not just face down—research shows even seeing it taxes attention), close extra tabs, and do one 25-minute active-recall block where you explain the concept out loud or write it from memory instead of passively rereading. What exact topic or chapter are you tackling first?",
      direct:
        "Real talk: passive rereading with your phone next to you isn't studying—it's just feeling busy while your brain looks for an escape. Put the phone out of reach, set one 25-minute focus block in the Today tab, and test yourself from a blank page. What single topic are you locking in on right now?",
      analytical:
        "Effective studying comes down to minimizing attention residue and using active recall. Checking a phone mid-session leaves cognitive residue for 15–20 minutes afterward. Pairing one 25-minute single-task block with self-testing beats two hours of distracted reading. Which specific subject or problem set is highest priority right now?",
    });
  }
  // EDUCATIONAL PILLAR 3: Tech, Coding & Building Without Burnout
  else if (
    /\b(cod(e|ing)|program|developer|software|bug|debug|build(ing)?|project|app|github|tutorial|burnout|burned out|burnt out|tech)\b/.test(
      lower
    )
  ) {
    reply = formatByTone(tone, {
      gentle:
        "I've seen this a hundred times in tech: staring at a stubborn bug for 3 hours straight or bouncing across 18 tutorial tabs fries your nervous system without shipping anything. Step away from the screen for 5 minutes with zero audio—your brain's diffuse mode solves coding problems way better off-screen—then come back and ship one tiny vertical slice. What's the one small piece of the build that actually moves it forward today?",
      direct:
        "Honest take: grinding while fried doesn't make you a better builder—it makes you write sloppy code and reach for distractions. Close the extra tabs, pick one concrete milestone you can finish in 45 minutes, and step completely away from screens when you hit a wall. What's the single deliverable you're shipping next?",
      analytical:
        "In coding and technical work, burnout usually comes from high cognitive load paired with zero real recovery (replacing coding with scrolling keeps the brain in high-stimulation mode). Working in defined 45-minute single-feature blocks followed by screen-free breaks keeps debugging quality high. Are you stuck on a specific technical problem, or scattered across too many ideas?",
    });
  }
  // EDUCATIONAL PILLAR 4: Life, Discipline & Career Direction
  else if (
    /\b(career|life|future|discipline|consistent|consistency|motivation|lost|direction|purpose|long[- ]term|success|advice|habits?)\b/.test(
      lower
    )
  ) {
    reply = formatByTone(tone, {
      gentle:
        "Here's the real-talk truth I wish more people heard early: motivation is unreliable weather, so don't build your life on it. Consistency is built by showing up on boring Tuesdays for 30–60 minutes on the skills that compound—and protecting your attention from apps engineered to steal your years one scroll at a time. You don't need the whole 5-year map today; what's one skill or direction worth investing 45 honest minutes into this week?",
      direct:
        "No fluff: your future career and confidence are shaped by what you do in the unglamorous hours when nobody is watching. Stop waiting to 'feel ready'—pick one high-leverage skill, put a daily non-negotiable block on it, and guard your sleep and mornings. What's the one goal you've been putting off that actually matters most?",
      analytical:
        "Long-term career momentum is a compounding function of deliberate practice plus low distraction drag. Most people overestimate what they can do in a hyped weekend and underestimate 45 focused minutes five days a week. Which single skill or project has the highest long-term leverage for where you want to be a year from now?",
    });
  }
  // Morning / priority setting conversation
  else if (/\b(morning|priorit|plan my day|start my day|today'?s focus|first thing)\b/.test(lower)) {
    const scheduleHint = scheduleMemory
      ? ` Keeping in mind that ${scheduleMemory.fact.replace(/\.$/, '').toLowerCase()},`
      : '';
    reply = formatByTone(tone, {
      gentle: `Good move pausing here before the day grabs you by the collar.${scheduleHint} Don't write a 12-item wishlist—pick 1 or 2 meaningful priorities before touching feeds so your morning dopamine stays clean. What's the one thing that would make you proud of today?`,
      direct: `Set the terms of your day before your phone sets them for you.${scheduleHint} Pick one main priority—two max—and don't open social feeds until block one is done. What's priority #1?`,
      analytical: `Morning baseline dopamine is cleanest before high-novelty inputs.${scheduleHint} Anchoring 1–2 concrete priorities now reduces decision fatigue and context switching later. Which task deserves your clearest window today?`,
    });
  }
  // Evening / wind-down reflection
  else if (/\b(evening|wind down|tonight|end of day|debrief|before bed|curfew)\b/.test(lower)) {
    const curfewNote = state.profile.screenCurfew
      ? ` Your screen curfew is ${state.profile.screenCurfew}.`
      : '';
    reply = formatByTone(tone, {
      gentle: `You made it through the day—no need to beat yourself up over imperfect hours.${curfewNote} Real growth comes from honest debriefs: what's one thing that kept you steady today, and one thing that pulled you off track?`,
      direct: `Close the day cleanly so tomorrow doesn't inherit today's fatigue.${curfewNote} One sentence each: what held your focus today, and what broke it?`,
      analytical: `Evening debriefs turn raw habits into clear feedback.${curfewNote} Looking at today's energy curve, which environmental cue protected or disrupted your attention the most?`,
    });
  }
  // Active focus block check-in
  else if (activeFocus && /\b(distract|urge|hard|stuck|check|phone|scroll|break)\b/.test(lower)) {
    reply = formatByTone(tone, {
      gentle: `Hey—you're right in the middle of "${activeFocus.taskLabel}". That restless itch right now is just your brain trying to trade friction for a quick hit of novelty. Give yourself two quiet minutes to breathe before deciding anything; once you push past this dip, focus usually clicks in. Want to run a quick reset or name the very next tiny step?`,
      direct: `You're mid-block on "${activeFocus.taskLabel}". Bailing right when friction shows up trains your brain to run every time things get real. Take a 2-minute breath if you need it, then stay in the chair. What's the exact next step in front of you?`,
      analytical: `Mid-session friction during "${activeFocus.taskLabel}" is a classic activation barrier that triggers stimulation-seeking. A 2-minute physiological pause interrupts the escape loop without breaking context. Which exact sub-step feels unclear right now?`,
    });
  }
  // Urge / scrolling / distraction / restlessness
  else if (suggestedTool?.tool === 'urge_surfing' || triggers.includes('Doomscrolling')) {
    const memNote = triggerMemory
      ? ` Notice how close this is to your usual pattern (${triggerMemory.fact.replace(/\.$/, '').toLowerCase()}).`
      : '';
    const resetHint = latestReset
      ? ` Remember, ${latestReset.activityLabel.toLowerCase()} steadied you last time.`
      : '';
    reply = formatByTone(tone, {
      gentle: `Real talk: you're not actually curious about what's on the feed—your brain is just asking for quick, low-effort relief.${memNote}${resetHint} Most urges peak and fade inside 3 minutes if you don't feed them. Put the phone face down, ride out the urge-surfing timer with me, or tell me what uncomfortable task you're dodging right now.`,
      direct: `Call it what it is: a quick-dopamine loop trying to hijack your next 40 minutes.${memNote} Don't negotiate with it—step back for 3 minutes and let the wave drop. Are you starting the urge-surfing timer, or naming the task you're avoiding?`,
      analytical: `That's a conditioned cue-craving loop rather than genuine interest.${memNote}${resetHint} Without visual reinforcement, urge intensity typically decays within 180 seconds. What emotion or friction showed up in the 60 seconds right before you reached for your phone?`,
    });
  }
  // Overwhelm / stress / context switching
  else if (
    suggestedTool?.tool === 'breathing' ||
    triggers.includes('Context Switching') ||
    triggers.includes('Stress / Avoidance')
  ) {
    reply = formatByTone(tone, {
      gentle: `When you've got ten mental tabs open, everything feels twice as heavy as it really is. You don't have to fix the whole week in the next hour—take two quiet minutes to drop your shoulders and breathe, then pick just one thread to pull. Which single thing matters most right now?`,
      direct: `Context switching feels productive while quietly burning your fuel. Close every tab except one, take a 2-minute breathing reset, and commit to one concrete output. Which single tab stays open?`,
      analytical: `Rapid task switching creates cognitive residue and elevates stress, pushing the brain toward easy distractions. Down-regulating for two minutes restores working memory faster than forcing through. Which single thread carries the highest impact right now?`,
    });
  }
  // Low energy / slump / boredom
  else if (suggestedTool?.tool === 'low_stim_activity') {
    reply = formatByTone(tone, {
      gentle: `Being tired isn't laziness—it's a signal. The trap is thinking scrolling counts as rest, when it actually fries your nervous system even more and leaves you foggier. Step away from every screen for 3–5 minutes: water, sunlight, or quiet eyes closed. Can you give yourself a real offline reset right now?`,
      direct: `Low energy is when cheap dopamine looks most tempting and hurts you the most. Scrolling isn't rest. Step away from screens for 3 minutes, drink water, and reset your baseline properly. Can you step away right now?`,
      analytical: `Fatigue frequently masquerades as boredom, triggering stimulation-seeking that blocks true cognitive recovery. A brief zero-screen reset restores baseline far better than passive feeds. Have you stepped away from screens or had water in the last two hours?`,
    });
  }
  // User shared a durable memory / boundary / goal
  else if (newMemories.length > 0) {
    reply = formatByTone(tone, {
      gentle: `Locked in—I've saved that so I remember how you actually live and work, not some generic routine. Real habits only stick when they fit your actual day. How's your energy and focus feeling right now?`,
      direct: `Got it and saved. I'll hold you to that context so we build around reality, not wishful thinking. What's the one task or boundary you're protecting next?`,
      analytical: `Saved to your profile context. Tailoring routines to your actual schedule and goals makes your pattern insights far sharper. Which part of your day currently causes the biggest drop in focus?`,
    });
  }
  // Positive focus / calm win
  else if (extractedCheckin && extractedCheckin.focus >= 4 && extractedCheckin.urgeIntensity <= 2) {
    reply = formatByTone(tone, {
      gentle: `Respect—that's the exact calm, steady state that builds real results over time. Don't ruin a clean focus block by 'rewarding' yourself with a 30-minute scroll afterward. What helped you get locked in today so we can repeat it?`,
      direct: `Solid work. Protect that momentum—take a real screen-free breather when you finish instead of dumping your baseline into feeds. What's the cleanest finish line for this block?`,
      analytical: `Strong focus paired with low urge intensity signals solid alignment between energy and environment. What specific setup or cue made it easiest to stay locked in today?`,
    });
  }
  // General grounded conversational reflection
  else {
    const guardrailRef = enabledGuardrail
      ? ` Keeping your own rule in mind ("${enabledGuardrail.label}"),`
      : '';
    reply = formatByTone(tone, {
      gentle: `I hear you.${guardrailRef} Let's keep it simple and honest: are you looking to learn something, steady your focus for a block, or talk through something that's pulling at your attention? Tell me what's actually going on and we'll tackle it together.`,
      direct: `Got you.${guardrailRef} Cut through the noise—separate what feels flashy or urgent from what actually moves your life forward today. What's one honest 25-minute move you can make next?`,
      analytical: `Understood.${guardrailRef} Before choosing the next step, it helps to check your baseline—mental energy, focus clarity, and urge pull. Which of those three needs attention first right now?`,
    });
  }

  return {
    reply,
    extractedCheckin,
    extractedTriggers: triggers,
    newMemories,
    suggestedTool,
  };
}
