import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Briefcase,
  ChefHat,
  ChevronRight,
  Gift,
  GraduationCap,
  Heart,
  MessageCircle,
  QrCode,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import type { ChefInterviewContext } from '../game/data/chefInterview';
import {
  getActiveClassroomConfig,
  getHealthPracticumModuleTitle,
  getMajorDef,
} from '../game/data/majors';
import { soundFX } from '../game/audio/SoundFX';
import { playCutscene } from '../game/cutscene/CutsceneController';
import { getPakBambangLateGreeting } from '../game/data/campusInterior';
import { getCommunityNpcGreeting } from '../game/data/communityDialogueConfig';
import { ItemThumb } from './ItemThumb';
import type { MicroChoiceEntry, MicroChoiceOption } from '../game/systems/LivingDialogueHelper';
import type {
  ResolvedConversationChoice,
  ResolvedNpcConversation,
} from '../game/systems/NpcConversationSystem';
import { getNpcConfessionNodeId, getNpcStoryProgress } from '../game/systems/NpcStorySystem';
import {
  DATE_SPOT_TELEPORT_CONFIG,
  DATE_SPOTS,
  datePaymentPreference,
  filterDialoguesForLocation,
  formatRupiah,
  formatTextForMajor,
  gameStore,
  getAcademicProgress,
  getAffinityLevel,
  getDialogueNode,
  getNpcAutoConfessScript,
  getNpcById,
  getWalletBalances,
  hasIncludedElectricity,
  isNaturalRainActive,
  PROGRESSION,
  resolveGenderText,
  resolveNpcIntroNodeId,
  type DatePayOption,
  type DateSpotId,
} from '../game/state/GameStore';
import type {
  DialogueChoice,
  DialogueMood,
  DialogueNode,
  GameState,
  NpcExpression,
  WalletSource,
} from '../game/types';

interface Props {
  npcId?: string;
  initialNodeId?: string;
  state: GameState;
  onClose: () => void;
  onStartClassMiniGame?: () => void;
  onStartJobMiniGame?: (jobId: string, venue?: 'kantin' | 'kafe' | 'remote') => void;
  onOpenChefInterview?: (context: ChefInterviewContext) => void;
  onOpenJobInterview?: (jobId: string) => void;
  onOpenNawaJobs?: () => void;
  onOpenHealthPracticumPanel?: () => void;
}

function moodToPortraitExpr(mood?: DialogueMood): NpcExpression {
  if (mood === 'happy') return 'happy';
  if (mood === 'serious' || mood === 'sad' || mood === 'tired') return 'tired';
  return 'neutral';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

interface EmphasisSegment {
  text: string;
  bold: boolean;
}

/**
 * Strips `**...**` markdown markers into clean plain text + bold ranges
 * so typewriter never leaks raw asterisks during typing.
 */
function parseEmphasis(input: string): { plain: string; segments: EmphasisSegment[] } {
  const segments: EmphasisSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let plain = '';

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const normal = input.slice(lastIndex, match.index);
      segments.push({ text: normal, bold: false });
      plain += normal;
    }
    const boldText = match[1];
    segments.push({ text: boldText, bold: true });
    plain += boldText;
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    const rest = input.slice(lastIndex);
    segments.push({ text: rest, bold: false });
    plain += rest;
  }

  if (segments.length === 0) {
    return { plain: input, segments: [{ text: input, bold: false }] };
  }
  return { plain, segments };
}

function renderEmphasisSlice(segments: EmphasisSegment[], limit: number) {
  let remaining = limit;
  return segments.map((seg, idx) => {
    if (remaining <= 0) return null;
    const chunk = seg.text.slice(0, remaining);
    remaining -= chunk.length;
    if (seg.bold) {
      return (
        <strong key={idx} className="font-extrabold text-[#9A4712]">
          {chunk}
        </strong>
      );
    }
    return <span key={idx}>{chunk}</span>;
  });
}

function getCharPauseMs(plain: string, index: number): number {
  const ch = plain[index];
  if (!ch) return 24;
  if (ch === ' ' || ch === '\n') return 16;
  if (ch === ',' || ch === ';' || ch === '—') return 130;
  if (ch === '.' || ch === '?' || ch === '!') {
    const isEllipsis = ch === '.' && (plain[index - 1] === '.' || plain[index + 1] === '.');
    return isEllipsis ? 120 : 210;
  }
  return 24;
}

function moodToEmoteAnim(mood: string, text?: string): 'hop' | 'shake' | null {
  const m = mood.toLowerCase();
  if (m === 'happy' || m === 'smile' || m === 'surprised' || m === 'excited') return 'hop';
  if (m === 'sad' || m === 'serious' || m === 'angry' || m === 'annoyed' || m === 'shock') {
    return 'shake';
  }
  if (text && /\b(bau|apek|mandi|lalat)\b/i.test(text)) return 'shake';
  return null;
}

function moodToEmoteIcon(mood: string): string | null {
  const m = mood.toLowerCase();
  if (m === 'happy' || m === 'smile' || m === 'excited') return '✨';
  if (m === 'surprised' || m === 'shock') return '❗';
  if (m === 'sad') return '💧';
  if (m === 'angry' || m === 'annoyed') return '💢';
  if (m === 'tired') return '💤';
  return null;
}

export function VisualNovelDialogModal({
  npcId,
  initialNodeId,
  state,
  onClose,
  onStartClassMiniGame,
  onStartJobMiniGame,
  onOpenChefInterview,
  onOpenJobInterview,
  onOpenNawaJobs,
  onOpenHealthPracticumPanel,
}: Props) {
  const npc = npcId ? getNpcById(npcId) : undefined;
  const resolvedIntroNodeId = resolveNpcIntroNodeId(npc, state.location);
  const shouldPlayIntro = Boolean(
    !initialNodeId &&
      npc &&
      resolvedIntroNodeId &&
      !gameStore.hasMetNpc(npc.id) &&
      getDialogueNode(resolvedIntroNodeId)
  );

  const startingNodeId = initialNodeId || (shouldPlayIntro ? resolvedIntroNodeId : undefined) || null;

  const [activeNodeId, setActiveNodeId] = useState<string | null>(startingNodeId);
  const [lineIdx, setLineIdx] = useState(0);
  const [revealedName, setRevealedName] = useState(false);
  const [hiddenForCutscene, setHiddenForCutscene] = useState(false);

  // Free-talk mode state (when not inside a structured node)
  const [freeText, setFreeText] = useState<string>('');
  const [lastTalkLine, setLastTalkLine] = useState<string | null>(null);
  const [freeMood, setFreeMood] = useState<DialogueMood>('normal');
  const [showGiftList, setShowGiftList] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDateSpotId, setSelectedDateSpotId] = useState<DateSpotId | null>(null);
  const [datePayWith, setDatePayWith] = useState<WalletSource>('cash');
  const [dateTeleportState, setDateTeleportState] = useState<{
    spotId: DateSpotId;
    label: string;
    partnerName: string;
    phase: 'start' | 'out' | 'in';
  } | null>(null);
  const dateTeleportTimersRef = useRef<number[]>([]);
  const npcIdRef = useRef<string | undefined>(npc?.id);
  npcIdRef.current = npc?.id;
  const [pendingNpcConfession, setPendingNpcConfession] = useState(false);
  const [confirmBreakup, setConfirmBreakup] = useState(false);
  const [activeMicroChoice, setActiveMicroChoice] = useState<MicroChoiceEntry | null>(null);
  const [activeConversation, setActiveConversation] = useState<ResolvedNpcConversation | null>(null);
  const [convLineIdx, setConvLineIdx] = useState(0);

  // Typewriter state
  const [visibleChars, setVisibleChars] = useState(0);
  const typewriterTimerRef = useRef<number | null>(null);
  const typewriterSkippedRef = useRef(false);
  const lastTapTsRef = useRef(0);
  const voiceSpeakerRef = useRef('narrator');
  const activeMoodRef = useRef<DialogueMood>('normal');
  // 0 = expression PNG, 1 = neutral PNG fallback, 2 = initials badge fallback
  const [portraitStage, setPortraitStage] = useState<0 | 1 | 2>(0);
  const [exprTick, setExprTick] = useState(0);
  // Dialog Juice: portrait emotion reaction & floating emote pop-up
  const [emoteAnim, setEmoteAnim] = useState<'hop' | 'shake' | null>(null);
  const [floatingEmote, setFloatingEmote] = useState<{ id: number; icon: string } | null>(null);
  const emoteSeqRef = useRef(0);
  const emoteTimerRef = useRef<number | null>(null);
  const emoteAnimTimerRef = useRef<number | null>(null);

  const spawnEmote = useCallback((icon: string) => {
    emoteSeqRef.current += 1;
    const id = emoteSeqRef.current;
    setFloatingEmote({ id, icon });
    if (emoteTimerRef.current !== null) window.clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = window.setTimeout(() => {
      setFloatingEmote((curr) => (curr && curr.id === id ? null : curr));
    }, 920);
  }, []);

  const triggerPortraitReaction = useCallback((anim: 'hop' | 'shake' | null) => {
    if (!anim) return;
    setEmoteAnim(null);
    if (emoteAnimTimerRef.current !== null) window.clearTimeout(emoteAnimTimerRef.current);
    window.requestAnimationFrame(() => {
      setEmoteAnim(anim);
      emoteAnimTimerRef.current = window.setTimeout(() => {
        setEmoteAnim(null);
      }, 360);
    });
  }, []);

  const clearDateTeleportTimers = useCallback(() => {
    dateTeleportTimersRef.current.forEach((id) => window.clearTimeout(id));
    dateTeleportTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current !== null) window.clearTimeout(emoteTimerRef.current);
      if (emoteAnimTimerRef.current !== null) window.clearTimeout(emoteAnimTimerRef.current);
      clearDateTeleportTimers();
      gameStore.finishDateDialogSession(npcIdRef.current);
    };
  }, [clearDateTeleportTimers]);

  // Initialize free-talk greeting on open
  useEffect(() => {
    setActiveNodeId(startingNodeId);
    setLineIdx(0);
    setRevealedName(false);
    setHiddenForCutscene(false);
    setShowGiftList(false);
    setShowDatePicker(false);
    setSelectedDateSpotId(null);
    setPendingNpcConfession(false);
    setConfirmBreakup(false);
    setActiveMicroChoice(null);
    setActiveConversation(null);
    setConvLineIdx(0);
    setLastTalkLine(null);

    if (npc) {
      // Khusus MC Cewek: jika affinity NPC cowok romansa sudah memenuhi syarat (belum pacaran & tidak cooldown), NPC cowok nembak duluan!
      if (!startingNodeId && gameStore.canNpcAutoConfessToPlayer(npc.id)) {
        const script = getNpcAutoConfessScript(npc.id);
        setPendingNpcConfession(true);
        setFreeMood('happy');
        setFreeText(script.getConfessLine(state.playerName));
        setPortraitStage(0);
        setExprTick((t) => t + 1);
        soundFX.setBgmMood('romantic');
        return;
      }

      const isNight = state.hour >= 21 || state.hour < 5;
      let mood: DialogueMood = isNight ? 'tired' : 'normal';
      let greeting = `Halo, ${state.playerName}! Ada yang mau diobrolin?`;

      const nightEntries = isNight
        ? filterDialoguesForLocation(npc.dialogues.night, state.location)
        : [];
      const partnerEntries =
        state.partnerNpcId === npc.id
          ? filterDialoguesForLocation(npc.dialogues.pacaran, state.location)
          : [];

      if (nightEntries.length > 0) {
        const entry = nightEntries[0];
        greeting = resolveGenderText(entry, state.appearance.gender, state.playerName);
        mood = typeof entry !== 'string' && entry.expression ? entry.expression : 'tired';
      } else if (partnerEntries.length > 0) {
        const entry = partnerEntries[0];
        greeting = resolveGenderText(entry, state.appearance.gender, state.playerName);
        mood = typeof entry !== 'string' && entry.expression ? entry.expression : 'happy';
      } else if (npc.id === 'pak_bambang' && !state.graduated) {
        const lateGreeting = getPakBambangLateGreeting(state);
        if (lateGreeting) {
          mood = 'serious';
          greeting = lateGreeting;
        }
      } else if (
        (npc.id === 'bu_retno' || npc.id === 'ci_popon') &&
        !hasIncludedElectricity(state.kosTier) &&
        state.electricityToken <= 20
      ) {
        mood = 'serious';
        greeting =
          npc.id === 'ci_popon'
            ? 'WiFi sih udah gratis, tapi token listrik tetap isi sendiri ya! Kalau bunyi tit-tit langsung diisi.'
            : state.electricityToken === 0
              ? 'Duh Nak, listrik kamarmu habis ya? Cepat isi token biar nggak gelap dan gerah.'
              : `Nak, token listrik kamarmu tinggal ${state.electricityToken}% lho. Jangan lupa diisi ya.`;
      } else if (npc.id === 'kang_igap' && isNight) {
        mood = 'tired';
        greeting = 'Hooam... udah lewat jam 21:00 nih, masih keluyuran aja? Hati-hati dan cepat pulang istirahat ya!';
      } else {
        const communityGreeting = getCommunityNpcGreeting({
          npcId: npc.id,
          gender: state.appearance.gender,
          playerName: state.playerName,
          hour: state.hour,
          daySeed: state.totalDaysPlayed,
          location: state.location,
        });
        if (communityGreeting) {
          greeting = communityGreeting.text;
          mood = communityGreeting.mood;
        }
      }

      setFreeMood(mood);
      setFreeText(greeting);
      setPortraitStage(0);
      setExprTick((t) => t + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npcId, initialNodeId]);

  const activeNode: DialogueNode | null = useMemo(
    () => (activeNodeId ? getDialogueNode(activeNodeId) : null),
    [activeNodeId]
  );

  // Track name reveal and node entry effects
  useEffect(() => {
    if (!activeNode) return;
    if (activeNode.revealName) setRevealedName(true);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    if (activeNode.effects) {
      gameStore.applyDialogueEffect(activeNode.effects, activeNode.npcId || npc?.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNode?.id]);

  const nodeLines = useMemo(() => {
    if (!activeNode) return [];
    const gender = state.appearance.gender;
    if (activeNode.lines && activeNode.lines.length > 0) {
      return activeNode.lines.map((line) => resolveGenderText(line, gender, state.playerName));
    }
    if (activeNode.text) return [resolveGenderText(activeNode.text, gender, state.playerName)];
    return ['...'];
  }, [activeNode, state.appearance.gender, state.playerName]);

  const rawFullText = activeNode ? (nodeLines[lineIdx] ?? nodeLines[0]) : freeText;
  const fullText = formatTextForMajor(rawFullText, state.majorId);
  const parsedText = useMemo(() => parseEmphasis(fullText), [fullText]);
  const plainText = parsedText.plain;

  // Resolve speaker, portrait, and mood early so typewriter voice blips use accurate profile
  const speakerRaw = activeNode ? activeNode.speaker : npc?.name || 'NPC';
  const isPlayerOrNarrator =
    speakerRaw.toLowerCase() === 'player' ||
    speakerRaw.toLowerCase() === 'kamu' ||
    speakerRaw.toLowerCase() === 'narrator' ||
    speakerRaw.toLowerCase() === 'narator' ||
    speakerRaw.toLowerCase() === 'narasi';
  const speakerDisplay =
    speakerRaw.toLowerCase() === 'player'
      ? state.playerName || 'Kamu'
      : speakerRaw.toLowerCase() === 'narrator' || speakerRaw.toLowerCase() === 'narasi'
        ? 'Narator'
        : activeNode?.isIntro && !revealedName && !activeNode.revealName
          ? speakerRaw
          : speakerRaw;

  const portraitNpcId = isPlayerOrNarrator ? null : activeNode?.npcId || npc?.id || null;
  const voiceSpeakerKey = isPlayerOrNarrator ? 'narrator' : portraitNpcId || speakerRaw;
  const activeMood: DialogueMood = activeNode?.mood || freeMood;

  // Trigger portrait emotion hop/shake & subtle emote pop-up when node or mood changes
  useEffect(() => {
    if (!portraitNpcId) return;
    const anim = moodToEmoteAnim(activeMood, plainText);
    if (anim) triggerPortraitReaction(anim);
    if (activeNode) {
      const icon = moodToEmoteIcon(activeMood);
      if (icon && activeMood !== 'normal' && activeMood !== 'neutral') {
        spawnEmote(icon);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNode?.id, exprTick]);

  voiceSpeakerRef.current = voiceSpeakerKey;
  activeMoodRef.current = activeMood;

  const stopTypewriter = useCallback(() => {
    if (typewriterTimerRef.current !== null) {
      window.clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
  }, []);

  const lineKey = `${activeNode?.id ?? 'free'}:${lineIdx}:${plainText}`;

  // Smart recursive typewriter with punctuation pauses & per-character voice blips
  useEffect(() => {
    stopTypewriter();
    typewriterSkippedRef.current = false;
    setVisibleChars(0);
    if (!plainText) return;

    let cancelled = false;
    let idx = 0;
    let letterCounter = 0;

    const tick = () => {
      if (cancelled || typewriterSkippedRef.current) {
        typewriterTimerRef.current = null;
        return;
      }
      if (idx >= plainText.length) {
        typewriterTimerRef.current = null;
        return;
      }

      const ch = plainText[idx];
      idx += 1;
      setVisibleChars(idx);

      if (/[a-zA-Z0-9]/.test(ch)) {
        letterCounter += 1;
        if (letterCounter % 2 === 1) {
          soundFX.playVoiceBlip(voiceSpeakerRef.current, activeMoodRef.current);
        }
      }

      if (idx < plainText.length && !cancelled && !typewriterSkippedRef.current) {
        const delay = getCharPauseMs(plainText, idx - 1);
        typewriterTimerRef.current = window.setTimeout(tick, delay);
      } else {
        typewriterTimerRef.current = null;
      }
    };

    typewriterTimerRef.current = window.setTimeout(tick, 18);
    return () => {
      cancelled = true;
      stopTypewriter();
    };
  }, [lineKey, plainText, stopTypewriter]);

  const isTyping = visibleChars < plainText.length;

  const visibleChoices = useMemo(() => {
    if (!activeNode?.choices || activeNode.choices.length === 0) return [];
    return activeNode.choices.filter((c) => gameStore.checkDialogueCondition(c.conditions));
  }, [activeNode]);

  const isWaitingForChoice =
    Boolean(activeNode) &&
    !isTyping &&
    lineIdx >= nodeLines.length - 1 &&
    visibleChoices.length > 0;

  const hasMoreConvLines = Boolean(
    !activeNode && activeConversation && convLineIdx + 1 < activeConversation.lines.length
  );
  const isWaitingForConversationChoice = Boolean(
    !activeNode &&
      activeConversation?.choices &&
      activeConversation.choices.length > 0 &&
      !hasMoreConvLines
  );

  const finishStructuredSequence = useCallback(
    (completedNode: DialogueNode | null) => {
      const introNpcId = completedNode?.npcId || npc?.id;
      if (completedNode?.isIntro && introNpcId) {
        gameStore.markNpcMet(introNpcId);
      }
      const action = completedNode?.triggerAction || completedNode?.effects?.triggerAction;
      if (!initialNodeId && !action && npc) {
        // Normal NPC first-meeting intro finished -> smoothly transition into free-talk menu!
        setActiveNodeId(null);
        setLineIdx(0);
        setPortraitStage(0);
        setExprTick((t) => t + 1);
        return;
      }
      onClose();
      if (action) {
        window.dispatchEvent(
          new CustomEvent('sak-story-action', {
            detail: { action, npcId: introNpcId },
          })
        );
      }
    },
    [initialNodeId, npc, onClose]
  );

  const transitionToNode = useCallback(
    (nextId: string | null | undefined, fromNode: DialogueNode | null, cutsceneId?: string) => {
      const proceed = () => {
        if (nextId && getDialogueNode(nextId)) {
          setActiveNodeId(nextId);
          setLineIdx(0);
        } else {
          finishStructuredSequence(fromNode);
        }
      };

      if (cutsceneId) {
        setHiddenForCutscene(true);
        const started = playCutscene(cutsceneId, () => {
          setHiddenForCutscene(false);
          proceed();
        });
        if (!started) {
          setHiddenForCutscene(false);
          proceed();
        }
      } else {
        proceed();
      }
    },
    [finishStructuredSequence]
  );

  const handleSkipTyping = useCallback(
    (e?: React.SyntheticEvent) => {
      if (e) e.stopPropagation();
      const now = Date.now();
      if (now - lastTapTsRef.current < 120) return;
      lastTapTsRef.current = now;
      typewriterSkippedRef.current = true;
      stopTypewriter();
      setVisibleChars(plainText.length);
    },
    [plainText.length, stopTypewriter]
  );

  const handleBoxTap = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (hiddenForCutscene) return;
      const now = Date.now();
      if (now - lastTapTsRef.current < 120) return;
      lastTapTsRef.current = now;
      if (isTyping) {
        typewriterSkippedRef.current = true;
        stopTypewriter();
        setVisibleChars(plainText.length);
        return;
      }
      if (!activeNode) {
        if (activeConversation && convLineIdx + 1 < activeConversation.lines.length) {
          soundFX.tap();
          const nextIdx = convLineIdx + 1;
          setConvLineIdx(nextIdx);
          setFreeText(activeConversation.lines[nextIdx]);
          return;
        }
        return;
      }
      if (isWaitingForChoice) {
        return;
      }
      soundFX.tap();
      if (lineIdx + 1 < nodeLines.length) {
        setLineIdx((i) => i + 1);
        return;
      }
      const remindSuffix = getMajorDef(state.majorId).roomRemindNodeSuffix;
      const nextNodeId =
        activeNode.nextNodeId === 'bu_retno_room_remind_class' && remindSuffix
          ? `bu_retno_room_remind_class_${remindSuffix}`
          : activeNode.nextNodeId;
      transitionToNode(nextNodeId, activeNode, activeNode.triggerCutsceneId);
    },
    [
      hiddenForCutscene,
      isTyping,
      plainText.length,
      stopTypewriter,
      activeNode,
      activeConversation,
      convLineIdx,
      isWaitingForChoice,
      lineIdx,
      nodeLines.length,
      state.majorId,
      transitionToNode,
    ]
  );

  const handleSelectChoice = (choice: DialogueChoice) => {
    soundFX.tap();
    if (choice.effects) {
      if (typeof choice.effects.affinityDelta === 'number') {
        if (choice.effects.affinityDelta > 0) {
          spawnEmote('❤️');
          triggerPortraitReaction('hop');
        } else if (choice.effects.affinityDelta < 0) {
          spawnEmote('💧');
          triggerPortraitReaction('shake');
        }
      }
      gameStore.applyDialogueEffect(choice.effects, activeNode?.npcId || npc?.id);
      if (choice.effects.triggerAction) {
        window.dispatchEvent(
          new CustomEvent('sak-story-action', {
            detail: { action: choice.effects.triggerAction, npcId: activeNode?.npcId || npc?.id },
          })
        );
      }
    }
    transitionToNode(choice.nextNodeId, activeNode, choice.triggerCutsceneId);
  };

  if (hiddenForCutscene) return null;

  const portraitExpr = moodToPortraitExpr(activeMood);
  const portraitSrc =
    portraitNpcId && portraitStage === 0
      ? `/assets/characters/portraits/${portraitNpcId}_${portraitExpr}.png`
      : portraitNpcId
        ? `/assets/characters/portraits/${portraitNpcId}_neutral.png`
        : '';

  const showSkippableClose = !activeNode || activeNode.skippable === true;
  const score = npc ? state.affinity[npc.id] || 0 : 0;
  const level = getAffinityLevel(score);
  const giftItems = PROGRESSION.shopItems.filter(
    (item) => item.category === 'hadiah' && (state.inventory[item.id] || 0) > 0
  );
  const canArfiCollab = npc?.id === 'arfi' && state.phase >= 3 && score >= 70;
  const canGustavoCollab = npc?.id === 'gustavo' && state.phase >= 3 && score >= 70;
  const activeHangoutGoal = npc ? gameStore.getActiveHangoutGoalForNpc(npc.id) : null;

  // DEV listener: trigger Micro-Choice or Contextual Banter directly
  useEffect(() => {
    const onLivingDebug = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          npcId?: string;
          microChoice?: MicroChoiceEntry;
          banterLine?: string;
        }>
      ).detail;
      if (!detail || (npc && detail.npcId && detail.npcId !== npc.id)) return;
      setActiveNodeId(null);
      setShowGiftList(false);
      setShowDatePicker(false);
      setActiveConversation(null);
      setConvLineIdx(0);
      if (detail.microChoice) {
        setActiveMicroChoice(detail.microChoice);
        setFreeText(detail.microChoice.prompt);
        setFreeMood(detail.microChoice.expression);
        setPortraitStage(0);
        setExprTick((t) => t + 1);
      } else if (detail.banterLine) {
        setActiveMicroChoice(null);
        setFreeText(detail.banterLine);
        setFreeMood('normal');
        setPortraitStage(0);
        setExprTick((t) => t + 1);
      }
    };
    window.addEventListener('sak-living-dialogue-inject', onLivingDebug);
    return () => window.removeEventListener('sak-living-dialogue-inject', onLivingDebug);
  }, [npc]);

  const handleSelectMicroChoice = (opt: MicroChoiceOption) => {
    if (!npc) return;
    soundFX.tap();
    const out = gameStore.applyMicroChoiceOutcome(npc.id, opt);
    setActiveMicroChoice(null);
    setFreeText(opt.reply);
    setFreeMood(opt.replyExpression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    if (out.affinityApplied > 0 || opt.affinityDelta > 0) {
      spawnEmote('❤️');
      triggerPortraitReaction('hop');
    } else if (opt.affinityDelta < 0) {
      spawnEmote('💧');
      triggerPortraitReaction('shake');
    } else if (opt.replyExpression === 'happy') {
      spawnEmote('✨');
      triggerPortraitReaction('hop');
    }
  };

  const handleSelectConversationChoice = (choice: ResolvedConversationChoice) => {
    if (!npc) return;
    soundFX.tap();
    const out = gameStore.applyConversationChoiceOutcome(npc.id, choice);
    setActiveConversation(null);
    setConvLineIdx(0);
    setLastTalkLine(choice.reply);
    setFreeText(choice.reply);
    setFreeMood(choice.replyExpression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    if (out.affinityApplied > 0 || choice.affinityDelta > 0) {
      spawnEmote('❤️');
      triggerPortraitReaction('hop');
    } else if (choice.affinityDelta < 0) {
      spawnEmote('💧');
      triggerPortraitReaction('shake');
    } else if (choice.replyExpression === 'happy') {
      spawnEmote('✨');
      triggerPortraitReaction('hop');
    }
  };

  const handleTalk = () => {
    if (!npc) return;
    const res = gameStore.talkToNpc(npc.id, lastTalkLine);
    if (res.triggerNodeId) {
      setShowGiftList(false);
      setShowDatePicker(false);
      setActiveMicroChoice(null);
      setActiveConversation(null);
      setConvLineIdx(0);
      window.dispatchEvent(
        new CustomEvent('sak-open-dialogue-node', {
          detail: { nodeId: res.triggerNodeId, npcId: npc.id },
        })
      );
      return;
    }
    if (res.microChoice) {
      setShowGiftList(false);
      setShowDatePicker(false);
      setActiveConversation(null);
      setConvLineIdx(0);
      setActiveMicroChoice(res.microChoice);
      setFreeText(res.microChoice.prompt);
      setFreeMood(res.microChoice.expression);
      setPortraitStage(0);
      setExprTick((t) => t + 1);
      return;
    }
    if (
      res.conversation &&
      ((res.conversation.choices && res.conversation.choices.length > 0) ||
        res.conversation.lines.length > 1)
    ) {
      setShowGiftList(false);
      setShowDatePicker(false);
      setConfirmBreakup(false);
      setActiveMicroChoice(null);
      setActiveConversation(res.conversation);
      setConvLineIdx(0);
      setLastTalkLine(res.conversation.lines[0]);
      setFreeText(res.conversation.lines[0]);
      setFreeMood(res.conversation.expression);
      setPortraitStage(0);
      setExprTick((t) => t + 1);
      if (res.bonusText) {
        gameStore.notify(res.bonusText, 'info');
      }
      return;
    }
    setActiveMicroChoice(null);
    setActiveConversation(null);
    setConvLineIdx(0);
    setLastTalkLine(res.line);
    setFreeText(res.line);
    setFreeMood(res.expression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    setShowGiftList(false);
    if ((state.hygiene ?? 100) < 15 || /\b(bau|apek)\b/i.test(res.line)) {
      spawnEmote('💨');
      triggerPortraitReaction('shake');
    } else if (res.expression === 'happy') {
      spawnEmote('✨');
      triggerPortraitReaction('hop');
    }
    if (res.bonusText) {
      gameStore.notify(res.bonusText, 'info');
    }
  };

  const handleGift = (itemId: string) => {
    if (!npc) return;
    const res = gameStore.giveGiftToNpc(npc.id, itemId);
    setActiveConversation(null);
    setConvLineIdx(0);
    setFreeText(res.reaction.replace(/^"|"$/g, ''));
    setFreeMood(res.expression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    setShowGiftList(false);
    if (res.expression === 'happy') {
      spawnEmote('❤️');
      triggerPortraitReaction('hop');
    } else {
      spawnEmote('💧');
      triggerPortraitReaction('shake');
    }
  };

  const isDateTeleporting = dateTeleportState !== null;

  return (
    <>
      {dateTeleportState && (
        <div
          aria-live="polite"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className={`fixed inset-0 z-[80] bg-[#1B120D] flex items-center justify-center p-4 select-none transition-opacity duration-300 ease-out ${
            dateTeleportState.phase === 'out' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="max-w-[320px] text-center space-y-2 px-5 py-4 rounded-2xl bg-[#2B1C14]/85 border border-[#C84B68]/45 shadow-2xl">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#C84B68]/20 border border-[#E58AA0]/40 text-[#F8B4C4] mx-auto">
              <Heart className="w-4 h-4 fill-current animate-pulse" />
            </div>
            <p className="font-display font-bold text-sm sm:text-base text-[#FAF5EE] leading-snug">
              Berangkat ke {dateTeleportState.label}
            </p>
            <p className="text-[11px] sm:text-xs text-[#E5C9B6]">
              Menuju lokasi kencan bareng {dateTeleportState.partnerName}...
            </p>
          </div>
        </div>
      )}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
        className={`sak-vn-overlay absolute inset-0 z-40 bg-[#1B120D]/55 backdrop-blur-[2px] flex flex-col justify-end p-3 select-none transition-opacity duration-200 ${
          isDateTeleporting ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div className="sak-vn-card w-full max-w-[440px] mx-auto space-y-2 max-h-[96%] flex flex-col justify-end">
        {/* Thumb-friendly Branching Choices above the dialogue box (extra bottom clearance for floating portrait) */}
        {isWaitingForChoice && (
          <div className={`sak-vn-choices space-y-2 overflow-y-auto cozy-scroll ${portraitNpcId ? 'pb-[72px] sak-vn-choices-portrait' : 'pb-1.5'}`}>
            {visibleChoices.map((choice, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectChoice(choice)}
                className="sak-vn-choice-btn w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#FAF3E6] hover:bg-[#FFF8EC] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#3B2314] text-xs sm:text-[13px] font-bold text-left shadow-lg flex items-center justify-between gap-2 transition-all"
              >
                <span className="leading-snug">
                  {formatTextForMajor(
                    resolveGenderText(choice.label, state.appearance.gender, state.playerName),
                    state.majorId
                  )}
                </span>
                <ChevronRight className="w-4 h-4 text-[#C96A2B] shrink-0" />
              </button>
            ))}
          </div>
        )}

        {/* Date Spot Picker & Payment Drawer (Partner mode only) */}
        {!activeNode && showDatePicker && npc && state.partnerNpcId === npc.id && (() => {
          const { cash, bankBalance } = getWalletBalances(state);
          const activeBal = datePayWith === 'cash' ? cash : bankBalance;
          const selectedSpot = selectedDateSpotId
            ? DATE_SPOTS.find((d) => d.id === selectedDateSpotId) || null
            : null;
          const isPlayerFemale = state.appearance.gender === 'cewek';
          const pref = datePaymentPreference[npc.id];

          const executeDate = (spotId: DateSpotId, payOption?: DatePayOption) => {
            const res = gameStore.datePartner(npc.id, spotId, datePayWith, payOption);
            setFreeText(res.ok ? res.dialogueLine || res.message : res.message);
            const nextMood: DialogueMood = res.ok
              ? res.reactionMood || 'happy'
              : 'serious';
            setFreeMood(nextMood);
            setPortraitStage(0);
            setExprTick((t) => t + 1);
            if (res.ok) {
              if (nextMood === 'sad') {
                spawnEmote('💧');
                triggerPortraitReaction('shake');
              } else if (nextMood === 'happy') {
                spawnEmote('❤️');
                triggerPortraitReaction('hop');
              } else {
                spawnEmote('✨');
                triggerPortraitReaction('hop');
              }
              setSelectedDateSpotId(null);
              setShowDatePicker(false);
            }
          };

          if (selectedSpot) {
            const halfCost = Math.round(selectedSpot.cost / 2);
            const offerLine =
              isPlayerFemale && pref?.initiativeOfferLine
                ? pref.initiativeOfferLine(state.playerName, selectedSpot.name)
                : isPlayerFemale
                  ? `Biar aku yang bayar tagihan di ${selectedSpot.name} ya, ${state.playerName}.`
                  : null;

            const paymentButtons: Array<{
              option: DatePayOption;
              title: string;
              sub: string;
              cost: number;
              tone: string;
            }> = isPlayerFemale
              ? [
                  {
                    option: 'partner_pays_all',
                    title: 'Ditraktir',
                    sub: 'Terima traktiran dengan senang hati',
                    cost: 0,
                    tone: 'bg-[#FFF5F7] hover:bg-[#FCE4EA] border-[#C84B68]/50 text-[#5C1F30]',
                  },
                  {
                    option: 'split_bill',
                    title: 'Split Bill (50%)',
                    sub: `Bagi dua • ${datePayWith === 'cash' ? 'Cash' : 'NawaPay'}`,
                    cost: halfCost,
                    tone: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] border-[#C9A77F]/60 text-[#4A2E1B]',
                  },
                  {
                    option: 'mc_pays_all',
                    title: 'Aku yang Traktir (100%)',
                    sub: `Bayar penuh • ${datePayWith === 'cash' ? 'Cash' : 'NawaPay'}`,
                    cost: selectedSpot.cost,
                    tone: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] border-[#C9A77F]/60 text-[#4A2E1B]',
                  },
                ]
              : [
                  {
                    option: 'mc_pays_all',
                    title: 'Aku yang Traktir (100%)',
                    sub: `Bayar penuh • ${datePayWith === 'cash' ? 'Cash' : 'NawaPay'}`,
                    cost: selectedSpot.cost,
                    tone: 'bg-[#FFF5F7] hover:bg-[#FCE4EA] border-[#C84B68]/50 text-[#5C1F30]',
                  },
                  {
                    option: 'split_bill',
                    title: 'Split Bill (50%)',
                    sub: `Bagi dua • ${datePayWith === 'cash' ? 'Cash' : 'NawaPay'}`,
                    cost: halfCost,
                    tone: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] border-[#C9A77F]/60 text-[#4A2E1B]',
                  },
                  {
                    option: 'partner_pays_all',
                    title: 'Minta Ditraktir (0%)',
                    sub: `Biar ${npc.name} yang bayar kali ini`,
                    cost: 0,
                    tone: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] border-[#C9A77F]/60 text-[#4A2E1B]',
                  },
                ];

            return (
              <div
                className={`sak-vn-drawer bg-[#FBEFF2] border-2 border-[#C84B68] rounded-2xl p-2.5 space-y-2 max-h-[48dvh] overflow-y-auto cozy-scroll shadow-xl ${
                  portraitNpcId ? 'mb-[70px]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-[#8E2B44] truncate">
                      Tagihan · {selectedSpot.name}
                    </p>
                    <p className="text-[10px] text-[#7A543E]">
                      Total {formatRupiah(selectedSpot.cost)} · Pilih metode & cara bayar
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setSelectedDateSpotId(null);
                    }}
                    className="px-2 py-1 rounded-lg bg-white border border-[#D48A9D]/60 text-[10px] font-bold text-[#8E2B44] shrink-0"
                  >
                    ← Lokasi
                  </button>
                </div>

                {/* Inisiatif Pacar Cowok saat MC Cewek */}
                {offerLine && (
                  <div className="px-2.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#D48A9D]/55 text-[11px] text-[#4A2630] leading-snug">
                    <span className="font-extrabold text-[#8E2B44]">{npc.name}: </span>
                    <span>&ldquo;{offerLine}&rdquo;</span>
                  </div>
                )}

                {/* Wallet selector: Cash vs Scan QR / NawaPay */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setDatePayWith('cash');
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[10.5px] font-bold flex items-center justify-between gap-1 transition-colors ${
                      datePayWith === 'cash'
                        ? 'bg-[#2E6E54] border-[#1F4F3C] text-[#FFFDF9] shadow-xs'
                        : 'bg-[#FFFDF9] border-[#D48A9D]/55 text-[#4A2630] hover:bg-[#FCE4EA]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Banknote className="w-3.5 h-3.5 shrink-0" />
                      Cash
                    </span>
                    <span className="tabular-nums text-[10px] opacity-90">
                      {formatRupiah(cash)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setDatePayWith('bank');
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[10.5px] font-bold flex items-center justify-between gap-1 transition-colors ${
                      datePayWith === 'bank'
                        ? 'bg-[#2D5E7E] border-[#1E435B] text-[#FFFDF9] shadow-xs'
                        : 'bg-[#FFFDF9] border-[#D48A9D]/55 text-[#4A2630] hover:bg-[#FCE4EA]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">NawaPay</span>
                    </span>
                    <span className="tabular-nums text-[10px] opacity-90 shrink-0">
                      {formatRupiah(bankBalance)}
                    </span>
                  </button>
                </div>

                {/* 3 Payment Response Options */}
                <div className="space-y-1.5">
                  {paymentButtons.map((btn) => {
                    const short = btn.cost > 0 && activeBal < btn.cost;
                    return (
                      <button
                        key={btn.option}
                        type="button"
                        onClick={() => executeDate(selectedSpot.id, btn.option)}
                        className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left border transition-colors active:scale-[0.99] ${
                          short
                            ? 'bg-[#F2E4E7] border-[#D8B8C0] text-[#8E5F6A]'
                            : btn.tone
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{btn.title}</div>
                          <div className="text-[10px] opacity-80 truncate">
                            {short
                              ? `Saldo ${datePayWith === 'cash' ? 'Cash' : 'ATM'} kurang`
                              : btn.sub}
                          </div>
                        </div>
                        <span className="text-xs font-extrabold tabular-nums shrink-0">
                          {btn.cost === 0 ? 'Rp0' : formatRupiah(btn.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          const startDateTeleport = (spot: (typeof DATE_SPOTS)[number]) => {
            if (isDateTeleporting) return;
            soundFX.tap();
            if (state.lastDateDay === state.totalDaysPlayed) {
              setFreeText('Kita sudah kencan hari ini! Besok lagi ya.');
              setFreeMood('serious');
              setShowDatePicker(false);
              setSelectedDateSpotId(null);
              return;
            }
            const tpCfg = DATE_SPOT_TELEPORT_CONFIG[spot.id];
            clearDateTeleportTimers();
            setShowGiftList(false);
            setConfirmBreakup(false);
            setDateTeleportState({
              spotId: spot.id,
              label: tpCfg.transitionLabel,
              partnerName: npc.name,
              phase: 'start',
            });

            // Frame berikutnya mulai fade-out halus ke layar gelap hangat
            const tFadeOut = window.setTimeout(() => {
              setDateTeleportState((curr) => (curr ? { ...curr, phase: 'out' } : null));
            }, 20);

            // Saat layar tertutup penuh, pindahkan MC & pasangan bersama ke lokasi kencan
            const tTeleport = window.setTimeout(() => {
              const tpRes = gameStore.startDateSession(npc.id, spot.id);
              if (!tpRes.ok) {
                clearDateTeleportTimers();
                setDateTeleportState(null);
                setFreeText(tpRes.message || 'Gagal berangkat ke lokasi kencan.');
                setFreeMood('serious');
                return;
              }
              soundFX.setBgmMood('romantic');

              // Mulai fade-in untuk menampakkan MC & pasangan sudah berdiri berhadapan di lokasi kencan
              const tFadeIn = window.setTimeout(() => {
                setDateTeleportState((curr) => (curr ? { ...curr, phase: 'in' } : null));
              }, 110);

              // Setelah fade-in selesai, jalankan dialog & tahap pembayaran kencan
              const tReveal = window.setTimeout(() => {
                setDateTeleportState(null);
                if (spot.cost === 0) {
                  executeDate(spot.id, 'partner_pays_all');
                } else {
                  setSelectedDateSpotId(spot.id);
                  setShowDatePicker(true);
                  const arrivalLine = isPlayerFemale
                    ? pref?.initiativeOfferLine
                      ? pref.initiativeOfferLine(state.playerName, spot.name)
                      : `Sudah sampai di ${spot.name}! Biar aku yang bayar tagihan kita kali ini ya, ${state.playerName}.`
                    : `Sudah sampai di ${spot.name}! Suasananya nyaman banget buat ngobrol santai berdua, ${state.playerName}.`;
                  setFreeText(arrivalLine);
                  setFreeMood('happy');
                  setPortraitStage(0);
                  setExprTick((t) => t + 1);
                  spawnEmote('✨');
                  triggerPortraitReaction('hop');
                }
              }, 430);

              dateTeleportTimersRef.current.push(tFadeIn, tReveal);
            }, 320);

            dateTeleportTimersRef.current.push(tFadeOut, tTeleport);
          };

          return (
            <div
              className={`sak-vn-drawer bg-[#FBEFF2] border-2 border-[#C84B68] rounded-2xl p-2.5 space-y-2 max-h-[48dvh] overflow-y-auto cozy-scroll shadow-xl ${
                portraitNpcId ? 'mb-[70px]' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="text-[11px] font-bold text-[#8E2B44]">
                  Pilih lokasi kencan bareng {npc.name}:
                </p>
                <span className="text-[10px] font-extrabold text-[#8E2B44]/80">
                  Pindah lokasi bareng · Cash / NawaPay
                </span>
              </div>

              <div className="sak-vn-drawer-grid space-y-1.5">
                {DATE_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    disabled={isDateTeleporting}
                    onClick={() => startDateTeleport(spot)}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left border transition-colors bg-[#FFFDF9] hover:bg-[#FCE4EA] border-[#D48A9D]/60 text-[#4A2630] disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{spot.name}</div>
                      <div className="text-[10px] text-[#7A543E]">{spot.subtitle}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#C84B68] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Gift Picker Drawer (Free-talk mode only) */}
        {!activeNode && showGiftList && (
          <div
            className={`sak-vn-drawer bg-[#F5E8D3] border-2 border-[#4A2E1B] rounded-2xl p-2.5 space-y-1.5 max-h-40 overflow-y-auto cozy-scroll shadow-xl ${
              portraitNpcId ? 'mb-[70px]' : ''
            }`}
          >
            <p className="text-[11px] font-bold text-[#6D4832]">Pilih hadiah dari tas:</p>
            {giftItems.length === 0 ? (
              <p className="text-xs text-[#7A543E]">
                Tas hadiah kosong. Beli hadiah di Warkop, Warung Madura, Kafe, Ruko Fotokopi, atau Pasar!
              </p>
            ) : (
              <div className="sak-vn-drawer-grid space-y-1.5">
                {giftItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleGift(item.id)}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#FFFDF9] hover:bg-[#FCEFD9] text-xs font-semibold text-left border border-[#C9B39A]/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ItemThumb
                        itemId={item.id}
                        name={item.name}
                        imageUrl={item.imageUrl}
                        category="hadiah"
                        sizeClass="w-8 h-8"
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    <span className="text-[#7A543E] font-bold tabular-nums shrink-0">
                      ×{state.inventory[item.id]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Visual Novel Bottom-Sheet Card */}
        <div className="sak-vn-sheet relative rounded-3xl bg-[#FAF5EE] border-[2.5px] border-[#4A2E1B] shadow-[0_16px_40px_rgba(20,12,7,0.45)] overflow-visible text-[#3E2414]">
          {/* Floating Portrait Top-Left (NPC only — NO fixed face portrait for MC/Narrator!) */}
          {portraitNpcId && (
            <div
              key={`portrait_frame_${portraitNpcId}`}
              className="sak-vn-portrait absolute -top-16 left-3.5 w-[86px] sm:w-[96px] aspect-[3/4] z-10 animate-vn-portrait-enter"
            >
              {/* Floating Emote Pop-up Badge */}
              {floatingEmote && (
                <div
                  key={floatingEmote.id}
                  aria-hidden="true"
                  className="sak-vn-emote pointer-events-none absolute -top-4 -right-3 z-20 text-xl sm:text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] animate-vn-emote-float"
                >
                  {floatingEmote.icon}
                </div>
              )}

              <div
                className={`w-full h-full rounded-2xl bg-[#F4E6CE] border-[2.5px] border-[#4A2E1B] shadow-lg overflow-hidden ${
                  emoteAnim === 'hop'
                    ? 'animate-vn-emote-hop'
                    : emoteAnim === 'shake'
                      ? 'animate-vn-emote-shake'
                      : isTyping
                        ? 'animate-vn-talk-bob'
                        : 'animate-vn-idle-breathe'
                }`}
              >
                {portraitStage < 2 ? (
                  <img
                    key={`${portraitNpcId}_${portraitExpr}_${portraitStage}_${exprTick}`}
                    src={portraitSrc}
                    alt={speakerDisplay}
                    draggable={false}
                    onError={() =>
                      setPortraitStage((prev) => (prev === 0 && portraitExpr !== 'neutral' ? 1 : 2))
                    }
                    decoding="sync"
                    style={{
                      imageRendering: 'auto',
                      backfaceVisibility: 'hidden',
                      transform: 'translateZ(0)',
                    }}
                    className="w-full h-full object-cover object-top animate-portrait-pop"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#E9D4B5] text-[#4A2E1B] font-display font-bold text-2xl">
                    {getInitials(speakerDisplay)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Right-column wrapper in landscape (neutral block container in portrait) */}
          <div className="sak-vn-main">
            {/* Header Bar */}
            <div
              className={`sak-vn-header pt-3 pb-2 px-3.5 flex items-start justify-between gap-2 ${
                portraitNpcId ? 'sak-vn-header-portrait pl-[112px] sm:pl-[124px]' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display font-bold text-base leading-tight text-[#3B2314] truncate">
                    {formatTextForMajor(speakerDisplay, state.majorId)}
                  </span>
                  {activeNode?.isIntro && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F5A623]/25 border border-[#C96A2B]/50 text-[#9A4712] text-[9.5px] font-extrabold uppercase tracking-wide shrink-0">
                      Kenalan Baru
                    </span>
                  )}
                  {!isPlayerOrNarrator && npc && state.partnerNpcId === npc.id && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FCE3EA] border border-[#D46A8A]/50 text-[#B83B5E] text-[9.5px] font-extrabold tracking-wide shrink-0">
                      ♥ Pasangan
                    </span>
                  )}
                </div>

                {!isPlayerOrNarrator && npc && (
                  <div className="sak-vn-meta-row mt-1 flex items-center gap-2 text-[10.5px] font-bold text-[#7A543E]">
                    <span className="sak-vn-role truncate max-w-[125px]">
                      {formatTextForMajor(npc.roleLabel || npc.role, state.majorId)}
                    </span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="inline-flex items-center gap-0.5 text-[#4A2E1B] shrink-0">
                    <Heart className="w-3 h-3 text-[#C95C4B] fill-[#C95C4B]" />
                    <span>{level}</span>
                    <span className="tabular-nums opacity-75">{score}</span>
                  </span>
                  {(() => {
                    const prog = getNpcStoryProgress(npc.id, state);
                    if (prog.total === 0) return null;
                    return (
                      <>
                        <span aria-hidden="true">&middot;</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold shrink-0 ${
                            prog.readyEvent
                              ? 'bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/50 animate-pulse'
                              : prog.completed >= prog.total
                                ? 'bg-[#DCFCE7] text-[#166534]'
                                : 'bg-[#EFE3D2] text-[#6D4832]'
                          }`}
                        >
                          📖 Bab {prog.completed}/{prog.total}
                        </span>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            {showSkippableClose && (
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onClose();
                }}
                className="w-8 h-8 rounded-full bg-[#EFE3D2] hover:bg-[#E4D3BC] border border-[#C9B39A] text-[#4A2E1B] flex items-center justify-center shrink-0 transition-colors"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Dialogue Text Box (Tap to complete typing / advance) */}
          <div className="sak-vn-body px-3.5 pb-3.5 space-y-2.5">
            <div
              onClick={handleBoxTap}
              className="sak-vn-textbox relative min-h-[82px] max-h-[145px] overflow-y-auto cozy-scroll rounded-2xl bg-[#FFFDF9] border border-[#D8C2A6] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#3E2414] cursor-pointer"
            >
              <p className="whitespace-pre-line">{renderEmphasisSlice(parsedText.segments, visibleChars)}</p>

              {/* Animated Continue / Skip Indicator */}
              {((activeNode && !isWaitingForChoice) || hasMoreConvLines) && (
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isTyping) {
                        handleSkipTyping(e);
                      } else {
                        handleBoxTap(e);
                      }
                    }}
                    className={`inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#C96A2B] px-1.5 py-0.5 rounded-md hover:bg-[#C96A2B]/10 active:scale-95 transition-colors cursor-pointer ${
                      isTyping ? '' : 'animate-pulse'
                    }`}
                  >
                    <span>{isTyping ? 'Ketuk cepat' : 'Lanjut'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {!activeNode && !hasMoreConvLines && !isTyping && (
                <div className="mt-1 flex justify-end pointer-events-none" aria-hidden="true">
                  <span className="w-2 h-2 rounded-full bg-[#C96A2B]/75 animate-pulse" />
                </div>
              )}
            </div>

            {/* Interactive Question / Debate Choices (3 opsi balasan MC, aman di portrait & landscape) */}
            {!activeNode &&
              isWaitingForConversationChoice &&
              activeConversation?.choices &&
              !isTyping && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE3D2] border border-[#D4BEA0] px-2 py-0.5 text-[10px] font-bold text-[#6E472B]">
                      {activeConversation.type === 'debate' ? '⚡ Topik Debat' : '💬 Pertanyaan'}
                    </span>
                    <span className="text-[10px] font-semibold text-[#8A674D]">
                      Pilih balasanmu
                    </span>
                  </div>
                  <div className="sak-vn-micro-choices space-y-1.5 pb-0.5 max-h-[36dvh] overflow-y-auto cozy-scroll pr-0.5">
                    {activeConversation.choices.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectConversationChoice(opt)}
                        className="sak-vn-choice-btn w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[#FAF3E6] hover:bg-[#FFF8EC] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#3B2314] text-xs sm:text-[13px] font-bold text-left shadow-sm flex items-center justify-between gap-2 transition-all"
                      >
                        <span className="min-w-0 flex-1 break-words leading-snug">
                          {formatTextForMajor(opt.label, state.majorId)}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#C96A2B] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {/* Micro-Choice Harian (2 tombol pilihan dinamis Lapis 2) */}
            {!activeNode && activeMicroChoice && !isTyping && (
              <div className="sak-vn-micro-choices space-y-2 pb-0.5">
                {activeMicroChoice.choices.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectMicroChoice(opt)}
                    className="sak-vn-choice-btn w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#FAF3E6] hover:bg-[#FFF8EC] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#3B2314] text-xs sm:text-[13px] font-bold text-left shadow-lg flex items-center justify-between gap-2 transition-all"
                  >
                    <span className="min-w-0 flex-1 break-words leading-snug">
                      {formatTextForMajor(opt.label, state.majorId)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#C96A2B] shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {/* NPC Cowok Nembak Duluan (Khusus MC Cewek) */}
            {!activeNode && npc && pendingNpcConfession && !isTyping && (
              <div className="sak-vn-micro-choices space-y-2 pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = gameStore.respondToNpcConfession(npc.id, true);
                    setPendingNpcConfession(false);
                    if (res.ok && res.accepted) {
                      spawnEmote('❤️');
                      triggerPortraitReaction('hop');
                      const confessNodeId = getNpcConfessionNodeId(npc.id);
                      if (confessNodeId && getDialogueNode(confessNodeId)) {
                        soundFX.setBgmMood('romantic');
                        setActiveNodeId(confessNodeId);
                        setLineIdx(0);
                      } else {
                        setFreeText(res.dialogueLine);
                        setFreeMood('happy');
                      }
                    }
                  }}
                  className="sak-vn-choice-btn w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#C84B68] hover:bg-[#B23D58] active:scale-[0.98] border-2 border-[#7E243B] text-white text-xs sm:text-[13px] font-extrabold text-left shadow-lg flex items-center justify-between gap-2 transition-all"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="w-4 h-4 fill-white shrink-0" />
                    Terima Langsung
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = gameStore.respondToNpcConfession(npc.id, false);
                    setPendingNpcConfession(false);
                    setFreeText(res.dialogueLine || res.message);
                    setFreeMood('normal');
                    triggerPortraitReaction('hop');
                  }}
                  className="sak-vn-choice-btn w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#FAF3E6] hover:bg-[#FFF8EC] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#3B2314] text-xs sm:text-[13px] font-bold text-left shadow-md flex items-center justify-between gap-2 transition-all"
                >
                  <span>Dipikir-pikir Dulu</span>
                  <ChevronRight className="w-4 h-4 text-[#C96A2B] shrink-0" />
                </button>
              </div>
            )}

            {/* Free-Talk Action Buttons (only shown outside structured intro/story nodes) */}
            {!activeNode &&
              npc &&
              !pendingNpcConfession &&
              !activeMicroChoice &&
              !isWaitingForConversationChoice &&
              !hasMoreConvLines && (
              <div className="sak-vn-actions space-y-2">
                <div className="sak-vn-primary-row grid grid-cols-2 gap-2">
                  {(() => {
                    const prog = getNpcStoryProgress(npc.id, state);
                    const hasNewStory = Boolean(prog.readyEvent);
                    return (
                      <button
                        type="button"
                        onClick={handleTalk}
                        className={`min-h-[44px] py-2 px-3 rounded-xl active:scale-[0.98] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all ${
                          hasNewStory
                            ? 'bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] ring-2 ring-[#FDE68A]'
                            : 'bg-[#C96A2B] hover:bg-[#B45C22]'
                        }`}
                      >
                        {hasNewStory ? (
                          <Sparkles className="w-4 h-4 shrink-0 text-[#FEF3C7]" />
                        ) : (
                          <MessageCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{hasNewStory ? `Cerita Bab ${prog.readyEvent!.chapter}` : 'Ngobrol'}</span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDatePicker(false);
                      setSelectedDateSpotId(null);
                      setShowGiftList((v) => !v);
                    }}
                    className="min-h-[44px] py-2 px-3 rounded-xl bg-[#EFE3D2] hover:bg-[#E5D4BD] active:scale-[0.98] text-[#4A3123] border border-[#D4BEA0] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Gift className="w-4 h-4 shrink-0" />
                    Beri Hadiah
                  </button>
                </div>

                {/* Tombol Konfesi manual: khusus MC Cowok ke NPC Cewek (MC Cewek ditembak duluan oleh NPC Cowok) */}
                {npc.romanceable &&
                  (state.affinity[npc.id] || 0) >= 80 &&
                  !state.partnerNpcId &&
                  state.appearance.gender === 'cowok' &&
                  npc.appearance.gender === 'cewek' && (
                  <button
                    type="button"
                      onClick={() => {
                        const res = gameStore.confessToNpc(npc.id);
                        if (res.ok) {
                          setShowGiftList(false);
                          spawnEmote('❤️');
                          triggerPortraitReaction('hop');
                          const confessNodeId = getNpcConfessionNodeId(npc.id);
                          if (confessNodeId && getDialogueNode(confessNodeId)) {
                            soundFX.setBgmMood('romantic');
                            setActiveNodeId(confessNodeId);
                            setLineIdx(0);
                          } else {
                            setFreeText(
                              `Aku juga merasakan hal yang sama, ${state.playerName}... Mulai hari ini kita resmi pacaran ya!`
                            );
                            setFreeMood('happy');
                          }
                        } else {
                          setFreeText(res.message);
                          setFreeMood('serious');
                        }
                      }}
                    className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#C84B68] hover:bg-[#B23D58] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Heart className="w-4 h-4 fill-white shrink-0" />
                    Ajak Pacaran (Konfesi)
                  </button>
                )}

                {state.partnerNpcId === npc.id && (() => {
                  const datedToday = state.lastDateDay === state.totalDaysPlayed;
                  return (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        disabled={datedToday}
                        onClick={() => {
                          setShowGiftList(false);
                          setSelectedDateSpotId(null);
                          setShowDatePicker((v) => !v);
                        }}
                        className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                          datedToday
                            ? 'bg-[#E6D6D9] text-[#8B626C]'
                            : 'bg-[#C84B68] hover:bg-[#B23D58] text-white shadow-sm'
                        }`}
                      >
                        <Heart className="w-4 h-4 fill-current shrink-0" />
                        {datedToday
                          ? `Sudah Kencan Hari Ini (Hari ke-${state.datingDays || 1})`
                          : showDatePicker
                            ? 'Tutup Pilihan Lokasi Kencan'
                            : `Pilih Lokasi Kencan bareng ${npc.name}`}
                      </button>
                      {!confirmBreakup ? (
                        <button
                          type="button"
                          onClick={() => setConfirmBreakup(true)}
                          className="w-full py-1 text-[10.5px] font-semibold text-[#8C6D62] hover:text-[#B84A39] transition-colors"
                        >
                          Akhiri hubungan (Putus)
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#FCECE9] border border-[#D98276]/40 text-[11px]">
                          <span className="font-semibold text-[#7A352A]">Yakin mau putus?</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmBreakup(false)}
                              className="px-2 py-1 rounded-lg bg-white text-[#5C3D2B] font-bold"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                gameStore.clearDateSession(true);
                                const res = gameStore.breakUpWithPartner();
                                setConfirmBreakup(false);
                                setShowDatePicker(false);
                                setSelectedDateSpotId(null);
                                setFreeText(res.message);
                                setFreeMood('sad');
                              }}
                              className="px-2 py-1 rounded-lg bg-[#B84A39] text-white font-bold"
                            >
                              Ya, Putus
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {activeHangoutGoal && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = gameStore.hangoutWithNpc(npc.id);
                      setFreeText(
                        `${res.line}\n(Agenda Hangout selesai! +${res.affinityGain} Afinitas · Mood +14)`
                      );
                      setFreeMood('happy');
                      setShowGiftList(false);
                    }}
                    className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#D9822B] hover:bg-[#C27121] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    Ajak Hangout Bareng (Agenda Harian · 1 Jam)
                  </button>
                )}

                {(npc.id === getActiveClassroomConfig(state.majorId).lecturerNpcId ||
                  npc.id === 'pak_bambang' ||
                  npc.id === 'dimas') &&
                  !state.graduated &&
                  state.thesisStage &&
                  state.thesisStage !== 'locked' &&
                  state.thesisStage !== 'selesai' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.doThesisGuidance(
                          npc.id as 'pak_bambang' | 'dimas' | 'endang' | 'gunawan'
                        );
                        setFreeText(res.message);
                        setFreeMood(res.ok ? 'happy' : 'normal');
                        setShowGiftList(false);
                      }}
                      className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#6B4E8A] hover:bg-[#583E73] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <GraduationCap className="w-4 h-4 shrink-0" />
                      Bimbingan Skripsi (+15% Progres · 1 Jam)
                    </button>
                  )}

                {(() => {
                  const activeCls = getActiveClassroomConfig(state.majorId, state.dayOfWeek);
                  if (npc.id !== activeCls.lecturerNpcId || activeCls.roomId === 'klinik' || state.graduated) {
                    return null;
                  }
                  const acad = getAcademicProgress(state.classesAttended);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const check = gameStore.canAttendClass();
                        if (!check.ok) {
                          setFreeText(check.message);
                          setFreeMood('serious');
                          return;
                        }
                        if (onStartClassMiniGame) {
                          onStartClassMiniGame();
                        } else {
                          const res = gameStore.attendClass();
                          setFreeText(res.message);
                          setFreeMood('happy');
                        }
                      }}
                      className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 ${
                        acad.isUas
                          ? 'bg-[#B84A39] hover:bg-[#9E3D2E]'
                          : 'bg-[#4E7A5B] hover:bg-[#3F654B]'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4 shrink-0" />
                      Ikut Kelas {formatTextForMajor('S1 TI', state.majorId)} ({acad.shortLabel}
                      {acad.isUas ? ' · UAS!' : ''})
                    </button>
                  );
                })()}

                {npc &&
                  npc.id === 'karin' &&
                  state.majorId === 'kesehatan' &&
                  state.location === 'klinik' &&
                  !state.graduated && (() => {
                    const access = gameStore.getHealthPracticumAccessStatus();
                    const session = gameStore.getHealthPracticumSessionInfo();
                    const acad = getAcademicProgress(state.classesAttended);
                    const todayTitle = session.todayScheduledMode
                      ? getHealthPracticumModuleTitle(session.todayScheduledMode)
                      : null;
                    const weekText = `Selasa: **${getHealthPracticumModuleTitle(session.weekSchedule.selasa)}**, Rabu: **${getHealthPracticumModuleTitle(session.weekSchedule.rabu)}**, Kamis: **${getHealthPracticumModuleTitle(session.weekSchedule.kamis)}**`;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setShowGiftList(false);
                          if (!session.isMandatoryClassWindow) {
                            setFreeText(
                              `${session.closedReason} Jadwal praktikum pekan ini — ${weekText}.`
                            );
                            setFreeMood('happy');
                            triggerPortraitReaction('hop');
                            return;
                          }
                          if (!access.unlocked && access.canUseSoftLockFallback) {
                            gameStore.completeHealthPracticumBriefing('karin_fallback', false);
                          }
                          gameStore.markVisitedHealthPracticumPanel();
                          onClose();
                          onOpenHealthPracticumPanel?.();
                        }}
                        className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors ${
                          session.isMandatoryClassWindow
                            ? acad.isUas
                              ? 'bg-[#B84A39] hover:bg-[#9E3D2E] text-white'
                              : 'bg-[#2D7A5E] hover:bg-[#23634B] text-white'
                            : 'bg-[#E9F3EE] hover:bg-[#DCECE4] text-[#1F463B] border border-[#3F7D6A]/60'
                        }`}
                      >
                        <Stethoscope className="w-4 h-4 shrink-0" />
                        <span>
                          {session.isMandatoryClassWindow && todayTitle
                            ? `Praktikum Wajib: ${todayTitle} (${acad.shortLabel}${acad.isUas ? ' · UAS!' : ''})`
                            : 'Jadwal Praktikum Klinik (Sel–Kam 07:00–12:59)'}
                        </span>
                      </button>
                    );
                  })()}

                {npc && npc.id === 'ferry' && Boolean(state.joggingUnlocked) && (() => {
                  const mins = state.hour * 60 + state.minute;
                  const inMorningWindow = mins >= 360 && mins <= 510; // 06:00–08:30
                  if (!inMorningWindow) return null;
                  const curHyg = typeof state.hygiene === 'number' ? state.hygiene : 100;
                  const canJog = !state.joggedToday && state.energy >= 15 && curHyg >= 15;
                  const canQuick = canJog && (state.joggingPlaysCount || 0) >= 3;
                  return (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={!canJog}
                        onClick={() => {
                          if (!canJog) return;
                          soundFX.tap();
                          onClose();
                          window.dispatchEvent(new CustomEvent('sak-start-jogging'));
                        }}
                        className={`flex-1 min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                          canJog
                            ? 'bg-[#2E6E54] hover:bg-[#235843] active:scale-[0.98] text-white shadow-sm'
                            : 'bg-[#C9B8A3] text-[#6E5C4E] cursor-not-allowed'
                        }`}
                      >
                        <span>🏃</span>
                        <span>
                          {state.joggedToday
                            ? 'Sudah jogging hari ini'
                            : curHyg < 15
                              ? 'Jogging (Mandi dulu!)'
                              : state.energy < 15
                                ? 'Jogging (Energi < 15)'
                                : 'Ajak Jogging Pagi'}
                        </span>
                      </button>
                      {canQuick && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            const res = gameStore.completeJogging('quick');
                            setFreeText(res.message);
                            setFreeMood('happy');
                            spawnEmote('✨');
                            triggerPortraitReaction('hop');
                          }}
                          className="px-2.5 min-h-[42px] rounded-xl bg-[#D9822B] hover:bg-[#C27121] text-white text-[11px] font-bold shrink-0"
                        >
                          ⚡ Cepat
                        </button>
                      )}
                    </div>
                  );
                })()}

                {npc && ['rendi', 'ferry', 'gustavo', 'bang_den'].includes(npc.id) && (() => {
                  const curHyg = typeof state.hygiene === 'number' ? state.hygiene : 100;
                  const canSuit = !state.suitPlayedToday && curHyg >= 15 && state.energy >= 8;
                  return (
                    <button
                      type="button"
                      disabled={!canSuit}
                      onClick={() => {
                        if (!canSuit) return;
                        soundFX.tap();
                        onClose();
                        window.dispatchEvent(
                          new CustomEvent('sak-start-suit-game', { detail: { npcId: npc.id } })
                        );
                      }}
                      className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        canSuit
                          ? 'bg-[#D97724] hover:bg-[#C0651B] active:scale-[0.98] text-white shadow-sm'
                          : 'bg-[#C9B8A3] text-[#6E5C4E] cursor-not-allowed'
                      }`}
                    >
                      <span>✊</span>
                      <span>
                        {state.suitPlayedToday
                          ? 'Sudah Adu Suit Hari Ini'
                          : curHyg < 15
                            ? 'Adu Suit Jawa (Mandi dulu!)'
                            : state.energy < 8
                              ? 'Adu Suit Jawa (Energi < 8)'
                              : 'Adu Suit Jawa (3 Ronde · 20 mnt)'}
                      </span>
                    </button>
                  );
                })()}

                {npc &&
                  !state.graduated &&
                  state.phase < 3 &&
                  ['lia', 'dinda', 'tania', 'arfi'].includes(npc.id) && (() => {
                  const curHyg = typeof state.hygiene === 'number' ? state.hygiene : 100;
                  const inHours = state.hour >= 7 && state.hour < 21;
                  const canStudy =
                    !state.studyHangoutToday && inHours && curHyg >= 15 && state.energy >= 15;
                  return (
                    <button
                      type="button"
                      disabled={!canStudy}
                      onClick={() => {
                        const res = gameStore.studyWithNpc(npc.id);
                        setFreeText(res.message);
                        setFreeMood(res.ok ? 'happy' : 'tired');
                        setShowGiftList(false);
                        if (res.ok) {
                          spawnEmote('✨');
                          triggerPortraitReaction('hop');
                        }
                      }}
                      className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        canStudy
                          ? 'bg-[#3B6D96] hover:bg-[#2F5A7E] active:scale-[0.98] text-white shadow-sm'
                          : 'bg-[#C9B8A3] text-[#6E5C4E] cursor-not-allowed'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4 shrink-0" />
                      <span>
                        {state.studyHangoutToday
                          ? 'Sudah Belajar Bareng Hari Ini'
                          : !inHours
                            ? 'Belajar Bareng (07:00–21:00)'
                            : curHyg < 15
                              ? 'Belajar Bareng (Mandi dulu!)'
                              : state.energy < 15
                                ? 'Belajar Bareng (Energi < 15)'
                                : 'Belajar Bareng (+18% Tugas · 45 mnt)'}
                      </span>
                    </button>
                  );
                })()}

                {npc?.id === 'kang_epat' && Boolean(state.storyFlags?.ojol_unlocked) && (() => {
                  const check = gameStore.canStartOjolShift();
                  const raining = isNaturalRainActive(state);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (!check.ok) {
                          setFreeText(check.reason || 'Belum bisa narik sekarang.');
                          setFreeMood('tired');
                          return;
                        }
                        onClose();
                        window.dispatchEvent(new CustomEvent('sak-start-ojol-shift'));
                      }}
                      className={`w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-transform ${
                        check.ok
                          ? 'bg-[#1F8A4C] hover:bg-[#19743F] active:scale-[0.98] text-white shadow-sm'
                          : 'bg-[#C9B8A3] text-[#6E5C4E]'
                      }`}
                    >
                      <span>🛵</span>
                      <span>
                        Pinjam Motor (Narik Sanajek) · {check.remaining}/3
                      </span>
                      {raining && check.ok && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#2E5E7E] text-[9.5px] font-extrabold">
                          +30% Hujan
                        </span>
                      )}
                    </button>
                  );
                })()}

                {(npc?.id === 'hendra' || npc?.id === 'jessyln') &&
                  state.majorId === 'seni_desain' &&
                  (state.phase >= 3 || state.graduated) && (() => {
                    const listingId =
                      npc.id === 'hendra' ? 'seni_desainer_grafis' : 'seni_ilustrator_stylist';
                    const roleLabel =
                      npc.id === 'hendra'
                        ? 'Desainer Grafis (Nawa Corp)'
                        : 'Ilustrator & Visual Stylist (Kafe)';
                    const app = gameStore.getJobApplicationByListing(listingId);
                    if (!app) return null;
                    if (app.status === 'interview_ready') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenJobInterview?.(listingId);
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform bg-[#C96B36] hover:bg-[#B25A28] active:scale-[0.98] text-white"
                        >
                          <span>💼</span>
                          <span>Mulai Interview {roleLabel}</span>
                        </button>
                      );
                    }
                    if (app.status === 'applied') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setFreeText(
                              npc.id === 'hendra'
                                ? 'CV kamu untuk posisi Desainer Grafis sudah masuk di meja saya. Besok jadwal interview dibuka—cek NawaJobs & Wasap ya.'
                                : 'CV & portofolio kamu udah aku terima buat Ilustrator & Visual Stylist! Besok kita interview ya, cek NawaJobs & Wasap!'
                            );
                            setFreeMood('happy');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F0FA] text-[#1E4F7A] border border-[#3B73A8]/35"
                        >
                          <span>CV Terkirim · Interview Besok</span>
                        </button>
                      );
                    }
                    if (app.status === 'hired_pending') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setFreeText(
                              npc.id === 'hendra'
                                ? 'Selamat, kamu lolos seleksi Desainer Grafis Nawa Corp! Hari pertama kerja dimulai besok pukul 08:00.'
                                : 'Yay, selamat lolos! Besok mulai hari pertama kolaborasi Ilustrator & Visual Stylist kita di Kafe Kopi Senja ya!'
                            );
                            setFreeMood('happy');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F4E9] text-[#2F6842] border border-[#4E7A5B]/35"
                        >
                          <span>Lolos! Hari Pertama Kerja Mulai Besok</span>
                        </button>
                      );
                    }
                    return null;
                  })()}

                {npc?.id === 'hendra' &&
                  state.majorId !== 'tata_boga' &&
                  state.majorId !== 'seni_desain' &&
                  (state.phase >= 3 || state.graduated) && (() => {
                    const app = gameStore.getJobApplicationByListing('kantor_junior_specialist');
                    if (!app) return null;
                    if (app.status === 'interview_ready') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenJobInterview?.('kantor_junior_specialist');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform bg-[#C96B36] hover:bg-[#B25A28] active:scale-[0.98] text-white"
                        >
                          <span>💼</span>
                          <span>Mulai Interview Junior Specialist (Nawa Corp)</span>
                        </button>
                      );
                    }
                    if (app.status === 'applied') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setFreeText(
                              'CV kamu untuk posisi Junior Specialist Nawa Corp sudah saya terima. Jadwal interview dibuka besok—cek NawaJobs & Wasap ya.'
                            );
                            setFreeMood('happy');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F0FA] text-[#1E4F7A] border border-[#3B73A8]/35"
                        >
                          <span>CV Terkirim · Interview Besok</span>
                        </button>
                      );
                    }
                    if (app.status === 'hired_pending') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setFreeText(
                              'Selamat, kamu lolos seleksi Junior Specialist Nawa Corp! Hari pertama kerja dimulai besok pukul 08:00.'
                            );
                            setFreeMood('happy');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F4E9] text-[#2F6842] border border-[#4E7A5B]/35"
                        >
                          <span>Lolos! Hari Pertama Kerja Mulai Besok</span>
                        </button>
                      );
                    }
                    return null;
                  })()}

                {npc?.id === 'tegar' &&
                  state.majorId === 'tata_boga' &&
                  (state.phase >= 3 || state.graduated) && (() => {
                    const isAtKantin = state.location === 'area_kantor';
                    const venue: 'kantin' | 'kafe' = isAtKantin ? 'kantin' : 'kafe';
                    const venueLabel = isAtKantin ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
                    const jobApp = gameStore.getJobApplication();
                    const hiredHere = gameStore.isChefInterviewPassed(venue);

                    if (!hiredHere) {
                      if (jobApp?.status === 'interview_ready' && jobApp.location === venue) {
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenChefInterview?.(venue);
                            }}
                            className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform bg-[#C96B36] hover:bg-[#B25A28] active:scale-[0.98] text-white"
                          >
                            <ChefHat className="w-4 h-4 shrink-0" />
                            <span>Interview {venue === 'kantin' ? 'Head Chef' : 'Pastry & Line Cook'} ({venueLabel})</span>
                          </button>
                        );
                      }
                      if (jobApp?.status === 'hired_pending' && jobApp.location === venue) {
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setFreeText(
                                `Mantap, kamu sudah lolos buat ${venueLabel}! Istirahat dulu hari ini, besok pagi baru hari pertama shift kamu.`
                              );
                              setFreeMood('happy');
                            }}
                            className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F4E9] text-[#2F6842] border border-[#4E7A5B]/35"
                          >
                            <ChefHat className="w-4 h-4 shrink-0" />
                            <span>Lolos! Hari Pertama Kerja Mulai Besok</span>
                          </button>
                        );
                      }
                      if (jobApp?.status === 'applied' && jobApp.location === venue) {
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setFreeText(
                                `CV kamu buat ${venueLabel} sudah masuk di meja gue. Besok cek NawaJobs ya, kita langsung ngobrol interview!`
                              );
                              setFreeMood('happy');
                            }}
                            className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#E5F0FA] text-[#1E4F7A] border border-[#3B73A8]/35"
                          >
                            <ChefHat className="w-4 h-4 shrink-0" />
                            <span>CV Terkirim · Interview Besok</span>
                          </button>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenNawaJobs) {
                              onOpenNawaJobs();
                            } else {
                              setFreeText(
                                'Kalau mau melamar Head Chef (Kantin Nawa Corp) atau Pastry & Line Cook (Kafe Kopi Senja), kirim CV dulu lewat aplikasi NawaJobs di HP kamu ya!'
                              );
                              setFreeMood('neutral');
                            }
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform bg-[#1E4F7A] hover:bg-[#173E61] active:scale-[0.98] text-white"
                        >
                          <ChefHat className="w-4 h-4 shrink-0" />
                          <span>Lamar {venue === 'kantin' ? 'Head Chef' : 'Pastry & Line Cook'} via NawaJobs (HP)</span>
                        </button>
                      );
                    }

                    const workedChef = gameStore.hasWorkedJobToday('boga_head_chef');
                    const shiftCheck = gameStore.canPerformJob('boga_head_chef', { venue });
                    const roleLabel = venue === 'kantin' ? 'Head Chef' : 'Pastry & Line Cook';
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          if (!shiftCheck.ok) {
                            setFreeText(shiftCheck.message);
                            setFreeMood('serious');
                            return;
                          }
                          if (onStartJobMiniGame) {
                            onStartJobMiniGame('boga_head_chef', venue);
                          } else {
                            const res = gameStore.performJob('boga_head_chef', undefined, { venue });
                            setFreeText(res.message);
                            setFreeMood('happy');
                          }
                        }}
                        className={`w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform ${
                          workedChef || !shiftCheck.ok
                            ? 'bg-[#C9B8A3] text-[#6E5C4E]'
                            : 'bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.98] text-white'
                        }`}
                      >
                        <ChefHat className="w-4 h-4 shrink-0" />
                        <span>
                          {workedChef
                            ? `Shift ${roleLabel} Sudah Selesai Hari Ini`
                            : `Mulai Shift ${roleLabel} ${venueLabel} (+Rp180.000)`}
                        </span>
                      </button>
                    );
                  })()}

                {canArfiCollab && (() => {
                  const arfiJob = PROGRESSION.jobs.find((j) => j.id === 'proyek_arfi');
                  const arfiPay = arfiJob ? formatRupiah(arfiJob.pay) : 'Rp320.000';
                  const workedArfi = gameStore.hasWorkedJobToday('proyek_arfi');
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const check = gameStore.canPerformJob('proyek_arfi');
                        if (!check.ok) {
                          setFreeText(check.message);
                          setFreeMood('serious');
                          return;
                        }
                        if (onStartJobMiniGame) {
                          onStartJobMiniGame('proyek_arfi');
                        } else {
                          const res = gameStore.performJob('proyek_arfi');
                          setFreeText(res.message);
                          setFreeMood('happy');
                        }
                      }}
                      className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        workedArfi
                          ? 'bg-[#C9B8A3] text-[#6E5C4E]'
                          : 'bg-[#3D6582] hover:bg-[#30536C] text-white'
                      }`}
                    >
                      <Briefcase className="w-4 h-4 shrink-0" />
                      {workedArfi
                        ? 'Proyek Arfi Sudah Selesai Hari Ini'
                        : `Jalankan Proyek Sampingan (+${arfiPay})`}
                    </button>
                  );
                })()}

                {canGustavoCollab && (() => {
                  const gustavoJob = PROGRESSION.jobs.find((j) => j.id === 'bisnis_gustavo');
                  const gustavoPay = gustavoJob ? formatRupiah(gustavoJob.pay) : 'Rp400.000';
                  const workedGustavo = gameStore.hasWorkedJobToday('bisnis_gustavo');
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const check = gameStore.canPerformJob('bisnis_gustavo');
                        if (!check.ok) {
                          setFreeText(check.message);
                          setFreeMood('serious');
                          return;
                        }
                        if (onStartJobMiniGame) {
                          onStartJobMiniGame('bisnis_gustavo');
                        } else {
                          const res = gameStore.performJob('bisnis_gustavo');
                          setFreeText(res.message);
                          setFreeMood('happy');
                        }
                      }}
                      className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        workedGustavo
                          ? 'bg-[#C9B8A3] text-[#6E5C4E]'
                          : 'bg-[#3D6582] hover:bg-[#30536C] text-white'
                      }`}
                    >
                      <Briefcase className="w-4 h-4 shrink-0" />
                      {workedGustavo
                        ? 'Bisnis Gustavo Sudah Selesai Hari Ini'
                        : `Kemitraan Bisnis & Investasi (+${gustavoPay})`}
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
