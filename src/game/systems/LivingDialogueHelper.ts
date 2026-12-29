import livingDialogueRaw from '../data/livingDialogue.json';
import type { GameState, NpcExpression } from '../types';

export interface MicroChoiceOption {
  label: string;
  reply: string;
  replyExpression: NpcExpression;
  moodDelta: number;
  affinityDelta: number;
}

export interface MicroChoiceEntry {
  id: string;
  npcIds: string[];
  prompt: string;
  expression: NpcExpression;
  choices: MicroChoiceOption[];
}

interface ContextualCategory {
  default: string[];
  byNpc?: Record<string, string[]>;
}

interface LivingDialogueData {
  contextualBanter: Record<string, ContextualCategory>;
  microChoices: MicroChoiceEntry[];
  ambientBubbles: {
    byNpc: Record<string, string[]>;
    rain: string[];
    night: string[];
  };
}

const LIVING_DATA = livingDialogueRaw as LivingDialogueData;

function pickRandom<T>(arr: T[] | undefined): T | null {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickFromCategory(categoryKey: string, npcId: string): string | null {
  const cat = LIVING_DATA.contextualBanter[categoryKey];
  if (!cat) return null;
  const npcPool = cat.byNpc?.[npcId];
  if (npcPool && npcPool.length > 0 && (Math.random() < 0.7 || !cat.default?.length)) {
    return pickRandom(npcPool);
  }
  return pickRandom(cat.default) || pickRandom(npcPool);
}

/**
 * Picks a contextual daily banter line matching the player's current situation
 * in strict priority order.
 */
export function pickContextualBanter(
  npcId: string,
  state: GameState,
  isRaining: boolean,
  partnerDisplayName?: string
): string | null {
  const checks: { key: string; active: boolean }[] = [
    { key: 'partnerSelf', active: Boolean(state.partnerNpcId && state.partnerNpcId === npcId) },
    { key: 'hospitalDebt', active: (state.hospitalDebtRemaining ?? 0) > 0 },
    { key: 'academicWarning', active: (state.academicWarnings ?? 0) > 0 },
    { key: 'broke', active: state.money <= 25000 },
    { key: 'rain', active: isRaining },
    { key: 'lateNight', active: state.hour >= 21 || state.hour <= 4 },
    { key: 'tired', active: state.energy <= 25 },
    {
      key: 'ojolRumor',
      active: !state.storyFlags?.ojol_unlocked && Math.random() < 0.5,
    },
    {
      key: 'partnerTease',
      active: Boolean(state.partnerNpcId && state.partnerNpcId !== npcId),
    },
    {
      key: `major_${state.majorId || 'it'}`,
      active: true,
    },
  ];

  for (const check of checks) {
    if (!check.active) continue;
    const raw = pickFromCategory(check.key, npcId);
    if (!raw) continue;
    if (check.key === 'partnerTease') {
      return raw.replace(/\{partnerName\}/g, partnerDisplayName || 'pacarmu');
    }
    return raw;
  }

  return null;
}

/**
 * Picks a random daily micro-choice prompt eligible for the given NPC.
 */
export function pickMicroChoice(npcId: string): MicroChoiceEntry | null {
  const eligible = (LIVING_DATA.microChoices || []).filter((entry) =>
    entry.npcIds.includes(npcId)
  );
  return pickRandom(eligible);
}

/**
 * Picks a short ambient speech bubble for an NPC visible on the map.
 */
export function pickAmbientBubble(
  npcId: string,
  isRaining: boolean,
  hour: number
): string | null {
  if (isRaining && Math.random() < 0.3) {
    const line = pickRandom(LIVING_DATA.ambientBubbles.rain);
    if (line) return line;
  }
  if ((hour >= 20 || hour < 5) && Math.random() < 0.25) {
    const line = pickRandom(LIVING_DATA.ambientBubbles.night);
    if (line) return line;
  }
  return pickRandom(LIVING_DATA.ambientBubbles.byNpc?.[npcId]);
}
