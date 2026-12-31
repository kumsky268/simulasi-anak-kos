import npcConversationsRaw from '../data/npcConversations.json';
import type {
  DialogueAudience,
  GameState,
  Gender,
  GenderTextEntry,
  LocationId,
  NpcConfig,
  NpcConversationEntry,
  NpcDialogueChoice,
  NpcDialogueEntry,
  NpcDialogueType,
  NpcExpression,
} from '../types';

interface NpcConversationBankFile {
  byNpc: Record<string, NpcConversationEntry[]>;
}

const CONVERSATION_BANK = npcConversationsRaw as NpcConversationBankFile;
const MAX_SEEN_PER_NPC = 80;

export interface ResolvedConversationChoice {
  label: string;
  reply: string;
  replyExpression: NpcExpression;
  stance?: 'agree' | 'debate' | 'playful';
  affinityDelta: number;
  moodDelta: number;
  energyDelta: number;
}

export interface ResolvedNpcConversation {
  id: string;
  type: NpcDialogueType;
  audience: DialogueAudience;
  expression: NpcExpression;
  lines: string[];
  choices?: ResolvedConversationChoice[];
  isFromBank: boolean;
}

function isKnownGender(g: unknown): g is Gender {
  return g === 'cowok' || g === 'cewek';
}

function interpolatePlayerName(text: string, playerName?: string): string {
  if (!text) return '';
  if (!playerName) return text;
  const safeName = playerName.trim() || 'Kamu';
  return text.replace(/\{playerName\}|\[Nama\]/g, safeName);
}

export function resolveGenderTextEntry(
  entry: GenderTextEntry,
  gender?: Gender,
  playerName?: string
): string {
  let raw = '';
  if (typeof entry === 'string') {
    raw = entry;
  } else if (gender && entry.byGender?.[gender]) {
    raw = entry.byGender[gender]!;
  } else if (gender === 'cewek' && entry.cewek) {
    raw = entry.cewek;
  } else if (gender === 'cowok' && entry.cowok) {
    raw = entry.cowok;
  } else {
    raw = entry.text || entry.cowok || entry.cewek || '';
  }
  return interpolatePlayerName(raw, playerName);
}

/**
 * Compares MC gender vs NPC gender against an entry's audience tag.
 * If either gender is missing/unrecognized, safely falls back to 'any' only.
 */
export function matchesDialogueAudience(
  audience: DialogueAudience | undefined,
  playerGender: unknown,
  npcGender: unknown
): boolean {
  const normalized: DialogueAudience = audience || 'any';
  if (normalized === 'any') return true;
  if (!isKnownGender(playerGender) || !isKnownGender(npcGender)) {
    return false;
  }
  return normalized === 'same_gender'
    ? playerGender === npcGender
    : playerGender !== npcGender;
}

export function matchesDialogueLocation(
  entry: Pick<NpcConversationEntry, 'locations' | 'excludeLocations'>,
  location: LocationId
): boolean {
  if (entry.locations && entry.locations.length > 0 && !entry.locations.includes(location)) {
    return false;
  }
  if (entry.excludeLocations && entry.excludeLocations.includes(location)) {
    return false;
  }
  return true;
}

export function getConversationBankForNpc(npcId: string): NpcConversationEntry[] {
  const list = CONVERSATION_BANK.byNpc?.[npcId];
  return Array.isArray(list) ? list : [];
}

export function hasRichConversationBank(npcId: string): boolean {
  return getConversationBankForNpc(npcId).length > 0;
}

export function normalizeLegacyDialogueEntry(
  npcId: string,
  tier: string,
  index: number,
  entry: NpcDialogueEntry
): NpcConversationEntry {
  if (typeof entry === 'string') {
    return {
      id: `legacy:${npcId}:${tier}:${index}`,
      audience: 'any',
      type: 'chat',
      lines: [entry],
    };
  }
  const lines: GenderTextEntry[] =
    Array.isArray(entry.lines) && entry.lines.length > 0
      ? entry.lines
      : [
          {
            text: entry.text,
            byGender: entry.byGender,
            cowok: entry.cowok,
            cewek: entry.cewek,
          },
        ];
  return {
    id: entry.id || `legacy:${npcId}:${tier}:${index}`,
    audience: entry.audience || 'any',
    type: entry.type || 'chat',
    locations: entry.locations,
    excludeLocations: entry.excludeLocations,
    minAffinity: entry.minAffinity,
    expression: entry.expression,
    lines,
    choices: entry.choices,
  };
}

function resolveChoice(
  choice: NpcDialogueChoice,
  playerGender?: Gender,
  playerName?: string
): ResolvedConversationChoice {
  return {
    label: resolveGenderTextEntry(choice.label, playerGender, playerName),
    reply: resolveGenderTextEntry(choice.reply, playerGender, playerName),
    replyExpression: choice.replyExpression || 'happy',
    stance: choice.stance,
    affinityDelta: choice.effects?.affinityDelta ?? choice.affinityDelta ?? 0,
    moodDelta: choice.effects?.moodDelta ?? choice.moodDelta ?? 0,
    energyDelta: choice.effects?.energyDelta ?? choice.energyDelta ?? 0,
  };
}

function resolveEntry(
  entry: NpcConversationEntry,
  playerGender: Gender | undefined,
  defaultExpression: NpcExpression,
  isFromBank: boolean,
  playerName?: string
): ResolvedNpcConversation {
  const lines = entry.lines
    .map((line) => resolveGenderTextEntry(line, playerGender, playerName).trim())
    .filter((line) => line.length > 0);
  const resolvedChoices =
    Array.isArray(entry.choices) && entry.choices.length > 0
      ? entry.choices.map((c) => resolveChoice(c, playerGender, playerName))
      : undefined;
  return {
    id: entry.id,
    type: entry.type || 'chat',
    audience: entry.audience || 'any',
    expression: entry.expression || defaultExpression,
    lines: lines.length > 0 ? lines : ['Halo!'],
    choices: resolvedChoices,
    isFromBank,
  };
}

/**
 * Selects the next NPC conversation entry with:
 * - Location filtering (`locations` / `excludeLocations`)
 * - Minimum affinity filtering (`minAffinity`)
 * - MC-vs-NPC gender audience matching (`same_gender` / `opposite_gender` / `any`)
 * - Persistent anti-repeat tracking (`seenDialogueIds[npcId]`), resetting only when
 *   all currently eligible entries have been seen.
 */
export function pickNextNpcConversation(params: {
  npc: NpcConfig;
  state: GameState;
  affinityScore: number;
  affinityLevel: 'Kenalan' | 'Teman' | 'Akrab';
  isNight: boolean;
  isPartner: boolean;
  defaultExpression: NpcExpression;
  lastLine?: string;
}): {
  conversation: ResolvedNpcConversation;
  nextSeenForNpc: string[];
} {
  const {
    npc,
    state,
    affinityScore,
    affinityLevel,
    isNight,
    isPartner,
    defaultExpression,
    lastLine,
  } = params;
  const playerGender = isKnownGender(state.appearance?.gender) ? state.appearance.gender : undefined;
  const npcGender = isKnownGender(npc.appearance?.gender) ? npc.appearance.gender : undefined;

  // 1. Collect rich bank entries for this NPC
  const bankEntries: Array<{ entry: NpcConversationEntry; isFromBank: boolean }> =
    getConversationBankForNpc(npc.id).map((entry) => ({ entry, isFromBank: true }));

  // 2. Collect legacy npcs.json entries for active affinity tier (+ night when applicable)
  const activeTierKey =
    isPartner && npc.dialogues.pacaran && npc.dialogues.pacaran.length > 0
      ? 'pacaran'
      : affinityLevel === 'Akrab'
        ? 'akrab'
        : affinityLevel === 'Teman'
          ? 'teman'
          : 'kenalan';
  const rawLegacyTier: NpcDialogueEntry[] =
    activeTierKey === 'pacaran'
      ? npc.dialogues.pacaran || []
      : activeTierKey === 'akrab'
        ? npc.dialogues.akrab
        : activeTierKey === 'teman'
          ? npc.dialogues.teman
          : npc.dialogues.kenalan;

  const legacyEntries: Array<{ entry: NpcConversationEntry; isFromBank: boolean }> =
    rawLegacyTier.map((raw, idx) => ({
      entry: normalizeLegacyDialogueEntry(npc.id, activeTierKey, idx, raw),
      isFromBank: false,
    }));

  if (isNight && npc.dialogues.night && npc.dialogues.night.length > 0) {
    npc.dialogues.night.forEach((raw, idx) => {
      legacyEntries.push({
        entry: normalizeLegacyDialogueEntry(npc.id, 'night', idx, raw),
        isFromBank: false,
      });
    });
  }

  const allCandidates = [...bankEntries, ...legacyEntries];

  // 3. Filter by location + minAffinity + audience (with safe fallback to 'any' and raw legacy)
  const locationAndAffinityFiltered = allCandidates.filter(
    ({ entry }) =>
      matchesDialogueLocation(entry, state.location) &&
      (entry.minAffinity === undefined || affinityScore >= entry.minAffinity)
  );
  const baseCandidates =
    locationAndAffinityFiltered.length > 0 ? locationAndAffinityFiltered : legacyEntries;

  const audienceFiltered = baseCandidates.filter(({ entry }) =>
    matchesDialogueAudience(entry.audience, playerGender, npcGender)
  );
  const eligible =
    audienceFiltered.length > 0
      ? audienceFiltered
      : baseCandidates.filter(({ entry }) => (entry.audience || 'any') === 'any');
  const finalEligible = eligible.length > 0 ? eligible : baseCandidates;

  // 4. Persistent anti-repeat queue per NPC
  const prevSeenRaw = state.seenDialogueIds?.[npc.id];
  const prevSeen = Array.isArray(prevSeenRaw) ? prevSeenRaw : [];
  const seenSet = new Set(prevSeen);

  let unseen = finalEligible.filter(({ entry }) => !seenSet.has(entry.id));
  let didResetEligible = false;

  if (unseen.length === 0) {
    // Only reset once all matching entries have been seen
    didResetEligible = true;
    unseen = finalEligible;
  }

  // Avoid immediately repeating the exact previous bubble line right after a reset
  const normalizedLast = lastLine ? lastLine.replace(/^"|"$/g, '').trim() : '';
  const withoutImmediateRepeat =
    normalizedLast && unseen.length > 1
      ? unseen.filter(
          ({ entry }) =>
            resolveGenderTextEntry(entry.lines[0] || '', playerGender, state.playerName).trim() !==
            normalizedLast
        )
      : unseen;
  const pickSource = withoutImmediateRepeat.length > 0 ? withoutImmediateRepeat : unseen;

  // Prefer unseen rich bank entries (gender-aware chats / questions / debates) ~75% of the time
  // while still cycling cleanly through the entire eligible pool without repetition
  const bankPickSource = pickSource.filter((item) => item.isFromBank);
  const chosenPool =
    bankPickSource.length > 0 && (bankPickSource.length === pickSource.length || Math.random() < 0.75)
      ? bankPickSource
      : pickSource;

  const picked = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  const conversation = resolveEntry(
    picked.entry,
    playerGender,
    defaultExpression,
    picked.isFromBank,
    state.playerName
  );

  const eligibleIds = new Set(finalEligible.map(({ entry }) => entry.id));
  const retainedSeen = didResetEligible
    ? prevSeen.filter((id) => !eligibleIds.has(id))
    : prevSeen.filter((id) => id !== picked.entry.id);
  const nextSeenForNpc = [...retainedSeen, picked.entry.id].slice(-MAX_SEEN_PER_NPC);

  return { conversation, nextSeenForNpc };
}
