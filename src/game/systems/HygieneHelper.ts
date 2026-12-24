import hygieneDialogueRaw from '../data/hygieneDialogue.json';

export type HygieneTier = 'fresh' | 'normal' | 'apek' | 'bau';

interface NpcHygieneLines {
  apek: string[];
  bau: string[];
}

interface HygieneDialogueData {
  bubbles_apek: string[];
  bubbles_bau: string[];
  npc_reactions: Record<string, NpcHygieneLines>;
  bathroom: {
    title: string;
    subtitle: string;
    mandi_label: string;
    mandi_detail: string;
    mandi_toast: string;
    cuci_muka_label: string;
    cuci_muka_detail: string;
    cuci_muka_toast: string;
    already_clean: string;
  };
}

const DATA = hygieneDialogueRaw as HygieneDialogueData;

export const HYGIENE_BATHROOM_TEXT = DATA.bathroom;

function normalizeNpcKey(raw: string): string {
  return raw.toLowerCase().replace(/[\s_]+/g, '');
}

const NORMALIZED_REACTIONS: Map<string, NpcHygieneLines> = new Map(
  Object.entries(DATA.npc_reactions).map(([k, v]) => [normalizeNpcKey(k), v])
);

export function getHygieneTier(hygiene: number): HygieneTier {
  if (hygiene >= 75) return 'fresh';
  if (hygiene >= 40) return 'normal';
  if (hygiene >= 15) return 'apek';
  return 'bau';
}

export function resolveNpcHygieneEntry(npcId: string, npcName?: string): NpcHygieneLines {
  const byId = NORMALIZED_REACTIONS.get(normalizeNpcKey(npcId));
  if (byId) return byId;
  if (npcName) {
    const byName = NORMALIZED_REACTIONS.get(normalizeNpcKey(npcName));
    if (byName) return byName;
  }
  return DATA.npc_reactions.default;
}

export function pickHygieneBubble(tier: 'apek' | 'bau'): string {
  const pool = tier === 'bau' ? DATA.bubbles_bau : DATA.bubbles_apek;
  if (!pool || pool.length === 0) return tier === 'bau' ? 'Waduh, bau banget!' : 'Hmm, agak apek nih.';
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickNpcHygieneReaction(
  npcId: string,
  tier: 'apek' | 'bau',
  npcName?: string
): string {
  const entry = resolveNpcHygieneEntry(npcId, npcName);
  const pool = entry[tier] && entry[tier].length > 0 ? entry[tier] : DATA.npc_reactions.default[tier];
  return pool[Math.floor(Math.random() * pool.length)];
}
