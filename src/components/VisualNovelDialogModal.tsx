import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  ChevronRight,
  Gift,
  GraduationCap,
  Heart,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { playCutscene } from '../game/cutscene/CutsceneController';
import { getPakBambangLateGreeting } from '../game/data/campusInterior';
import {
  DATE_SPOTS,
  DIALOGUE_TYPEWRITER_CPS,
  formatRupiah,
  formatTextForMajor,
  gameStore,
  getAcademicProgress,
  getAffinityLevel,
  getDialogueNode,
  getNpcById,
  hasIncludedElectricity,
  isNaturalRainActive,
  PROGRESSION,
  resolveGenderText,
} from '../game/state/GameStore';
import type {
  DialogueChoice,
  DialogueMood,
  DialogueNode,
  GameState,
  NpcExpression,
} from '../game/types';

interface Props {
  npcId?: string;
  initialNodeId?: string;
  state: GameState;
  onClose: () => void;
  onStartClassMiniGame?: () => void;
  onStartJobMiniGame?: (jobId: string) => void;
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

export function VisualNovelDialogModal({
  npcId,
  initialNodeId,
  state,
  onClose,
  onStartClassMiniGame,
  onStartJobMiniGame,
}: Props) {
  const npc = npcId ? getNpcById(npcId) : undefined;
  const shouldPlayIntro = Boolean(
    !initialNodeId &&
      npc &&
      npc.introNodeId &&
      !gameStore.hasMetNpc(npc.id) &&
      getDialogueNode(npc.introNodeId)
  );

  const startingNodeId = initialNodeId || (shouldPlayIntro ? npc?.introNodeId : undefined) || null;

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
  const [confirmBreakup, setConfirmBreakup] = useState(false);

  // Typewriter state
  const [visibleChars, setVisibleChars] = useState(0);
  // 0 = expression PNG, 1 = neutral PNG fallback, 2 = initials badge fallback
  const [portraitStage, setPortraitStage] = useState<0 | 1 | 2>(0);
  const [exprTick, setExprTick] = useState(0);

  // Initialize free-talk greeting on open
  useEffect(() => {
    setActiveNodeId(startingNodeId);
    setLineIdx(0);
    setRevealedName(false);
    setHiddenForCutscene(false);
    setShowGiftList(false);
    setShowDatePicker(false);
    setConfirmBreakup(false);
    setLastTalkLine(null);

    if (npc) {
      const isNight = state.hour >= 21 || state.hour < 5;
      let mood: DialogueMood = isNight ? 'tired' : 'normal';
      let greeting = `Halo, ${state.playerName}! Ada yang mau diobrolin?`;

      if (isNight && npc.dialogues.night && npc.dialogues.night.length > 0) {
        const entry = npc.dialogues.night[0];
        greeting = resolveGenderText(entry, state.appearance.gender);
        mood = typeof entry !== 'string' && entry.expression ? entry.expression : 'tired';
      } else if (
        state.partnerNpcId === npc.id &&
        npc.dialogues.pacaran &&
        npc.dialogues.pacaran.length > 0
      ) {
        const entry = npc.dialogues.pacaran[0];
        greeting = resolveGenderText(entry, state.appearance.gender);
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
      return activeNode.lines.map((line) => resolveGenderText(line, gender));
    }
    if (activeNode.text) return [resolveGenderText(activeNode.text, gender)];
    return ['...'];
  }, [activeNode, state.appearance.gender]);

  const rawFullText = activeNode ? (nodeLines[lineIdx] ?? nodeLines[0]) : freeText;
  const fullText = formatTextForMajor(rawFullText, state.majorId);

  // Typewriter effect driven by DIALOGUE_TYPEWRITER_CPS from dialogues.json
  useEffect(() => {
    setVisibleChars(0);
    if (!fullText) return;
    const msPerChar = Math.max(12, Math.round(1000 / DIALOGUE_TYPEWRITER_CPS));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, msPerChar);
    return () => window.clearInterval(timer);
  }, [fullText]);

  const isTyping = visibleChars < fullText.length;
  const displayedText = fullText.slice(0, visibleChars);

  const visibleChoices = useMemo(() => {
    if (!activeNode?.choices || activeNode.choices.length === 0) return [];
    return activeNode.choices.filter((c) => gameStore.checkDialogueCondition(c.conditions));
  }, [activeNode]);

  const isWaitingForChoice =
    Boolean(activeNode) &&
    !isTyping &&
    lineIdx >= nodeLines.length - 1 &&
    visibleChoices.length > 0;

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

  const handleBoxTap = useCallback(() => {
    if (hiddenForCutscene) return;
    if (isTyping) {
      setVisibleChars(fullText.length);
      return;
    }
    if (!activeNode) {
      // In free-talk mode, tapping the dialogue box cycles a new talk line if user wants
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
    transitionToNode(activeNode.nextNodeId, activeNode, activeNode.triggerCutsceneId);
  }, [
    hiddenForCutscene,
    isTyping,
    fullText.length,
    activeNode,
    isWaitingForChoice,
    lineIdx,
    nodeLines.length,
    transitionToNode,
  ]);

  const handleSelectChoice = (choice: DialogueChoice) => {
    soundFX.tap();
    if (choice.effects) {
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

  // Resolve speaker, portrait, and mood
  const speakerRaw = activeNode ? activeNode.speaker : npc?.name || 'NPC';
  const isPlayerOrNarrator =
    speakerRaw.toLowerCase() === 'player' ||
    speakerRaw.toLowerCase() === 'kamu' ||
    speakerRaw.toLowerCase() === 'narrator';
  const speakerDisplay =
    speakerRaw.toLowerCase() === 'player'
      ? state.playerName || 'Kamu'
      : speakerRaw.toLowerCase() === 'narrator'
        ? 'Narator'
        : activeNode?.isIntro && !revealedName && !activeNode.revealName
          ? speakerRaw
          : speakerRaw;

  const portraitNpcId = isPlayerOrNarrator ? null : activeNode?.npcId || npc?.id || null;
  const activeMood: DialogueMood = activeNode?.mood || freeMood;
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

  const handleTalk = () => {
    if (!npc) return;
    const res = gameStore.talkToNpc(npc.id, lastTalkLine);
    if (res.triggerNodeId) {
      setShowGiftList(false);
      window.dispatchEvent(
        new CustomEvent('sak-open-dialogue-node', {
          detail: { nodeId: res.triggerNodeId, npcId: npc.id },
        })
      );
      return;
    }
    setLastTalkLine(res.line);
    setFreeText(res.line);
    setFreeMood(res.expression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    setShowGiftList(false);
    if (res.bonusText) {
      gameStore.notify(res.bonusText, 'info');
    }
  };

  const handleGift = (itemId: string) => {
    if (!npc) return;
    const res = gameStore.giveGiftToNpc(npc.id, itemId);
    setFreeText(res.reaction.replace(/^"|"$/g, ''));
    setFreeMood(res.expression);
    setPortraitStage(0);
    setExprTick((t) => t + 1);
    setShowGiftList(false);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
      className="absolute inset-0 z-40 bg-[#1B120D]/55 backdrop-blur-[2px] flex flex-col justify-end p-3 select-none"
    >
      <div className="w-full max-w-[440px] mx-auto space-y-2">
        {/* Thumb-friendly Branching Choices above the dialogue box (extra bottom clearance for floating portrait) */}
        {isWaitingForChoice && (
          <div className={`space-y-2 ${portraitNpcId ? 'pb-[72px]' : 'pb-1.5'}`}>
            {visibleChoices.map((choice, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectChoice(choice)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#FAF3E6] hover:bg-[#FFF8EC] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#3B2314] text-xs sm:text-[13px] font-bold text-left shadow-lg flex items-center justify-between gap-2 transition-all"
              >
                <span className="leading-snug">
                  {formatTextForMajor(
                    resolveGenderText(choice.label, state.appearance.gender),
                    state.majorId
                  )}
                </span>
                <ChevronRight className="w-4 h-4 text-[#C96A2B] shrink-0" />
              </button>
            ))}
          </div>
        )}

        {/* Date Spot Picker Drawer (Partner mode only) */}
        {!activeNode && showDatePicker && npc && state.partnerNpcId === npc.id && (
          <div
            className={`bg-[#FBEFF2] border-2 border-[#C84B68] rounded-2xl p-2.5 space-y-1.5 shadow-xl ${
              portraitNpcId ? 'mb-[70px]' : ''
            }`}
          >
            <p className="text-[11px] font-bold text-[#8E2B44]">
              Pilih lokasi kencan bareng {npc.name}:
            </p>
            {DATE_SPOTS.map((spot) => {
              const cantAfford = spot.cost > 0 && state.money < spot.cost;
              return (
                <button
                  key={spot.id}
                  type="button"
                  disabled={cantAfford}
                  onClick={() => {
                    const res = gameStore.datePartner(npc.id, spot.id);
                    setFreeText(res.ok ? res.dialogueLine || res.message : res.message);
                    setFreeMood(res.ok ? 'happy' : 'normal');
                    setShowDatePicker(false);
                  }}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left border transition-colors ${
                    cantAfford
                      ? 'bg-[#F2E4E7] border-[#D8B8C0] text-[#9B757E] opacity-70'
                      : 'bg-[#FFFDF9] hover:bg-[#FCE4EA] border-[#D48A9D]/60 text-[#4A2630]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{spot.name}</div>
                    <div className="text-[10px] text-[#7A543E]">{spot.subtitle}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#C84B68] shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Gift Picker Drawer (Free-talk mode only) */}
        {!activeNode && showGiftList && (
          <div
            className={`bg-[#F5E8D3] border-2 border-[#4A2E1B] rounded-2xl p-2.5 space-y-1.5 max-h-40 overflow-y-auto cozy-scroll shadow-xl ${
              portraitNpcId ? 'mb-[70px]' : ''
            }`}
          >
            <p className="text-[11px] font-bold text-[#6D4832]">Pilih hadiah dari tas:</p>
            {giftItems.length === 0 ? (
              <p className="text-xs text-[#7A543E]">
                Tas hadiah kosong. Beli hadiah dulu di Warung Madura atau HP.
              </p>
            ) : (
              giftItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleGift(item.id)}
                  className="w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFDF9] hover:bg-[#FCEFD9] text-xs font-semibold text-left border border-[#C9B39A]/60"
                >
                  <span>{item.name}</span>
                  <span className="text-[#7A543E] tabular-nums">x{state.inventory[item.id]}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Visual Novel Bottom-Sheet Card */}
        <div className="relative rounded-3xl bg-[#FAF5EE] border-[2.5px] border-[#4A2E1B] shadow-[0_16px_40px_rgba(20,12,7,0.45)] overflow-visible text-[#3E2414]">
          {/* Floating Portrait Top-Left (NPC only — NO fixed face portrait for MC/Narrator!) */}
          {portraitNpcId && (
            <div className="absolute -top-16 left-3.5 w-[86px] sm:w-[96px] aspect-[3/4] rounded-2xl bg-[#F4E6CE] border-[2.5px] border-[#4A2E1B] shadow-lg overflow-hidden z-10">
              {portraitStage < 2 ? (
                <img
                  key={`${portraitNpcId}_${portraitExpr}_${portraitStage}_${exprTick}`}
                  src={portraitSrc}
                  alt={speakerDisplay}
                  draggable={false}
                  onError={() =>
                    setPortraitStage((prev) => (prev === 0 && portraitExpr !== 'neutral' ? 1 : 2))
                  }
                  className="w-full h-full object-cover object-top animate-portrait-pop"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#E9D4B5] text-[#4A2E1B] font-display font-bold text-2xl">
                  {getInitials(speakerDisplay)}
                </div>
              )}
            </div>
          )}

          {/* Header Bar */}
          <div
            className={`pt-3 pb-2 px-3.5 flex items-start justify-between gap-2 ${
              portraitNpcId ? 'pl-[112px] sm:pl-[124px]' : ''
            }`}
          >
            <div className="min-w-0">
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
                <div className="mt-1 flex items-center gap-2 text-[10.5px] font-bold text-[#7A543E]">
                  <span className="truncate max-w-[125px]">
                    {formatTextForMajor(npc.roleLabel || npc.role, state.majorId)}
                  </span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="inline-flex items-center gap-0.5 text-[#4A2E1B] shrink-0">
                    <Heart className="w-3 h-3 text-[#C95C4B] fill-[#C95C4B]" />
                    <span>{level}</span>
                    <span className="tabular-nums opacity-75">{score}</span>
                  </span>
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
          <div className="px-3.5 pb-3.5 space-y-2.5">
            <div
              onClick={handleBoxTap}
              className="relative min-h-[82px] max-h-[145px] overflow-y-auto cozy-scroll rounded-2xl bg-[#FFFDF9] border border-[#D8C2A6] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#3E2414] cursor-pointer"
            >
              <p className="whitespace-pre-line">{displayedText}</p>

              {/* Animated Continue Indicator */}
              {activeNode && !isWaitingForChoice && (
                <div className="mt-1.5 flex justify-end">
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#C96A2B] animate-pulse">
                    <span>{isTyping ? 'Ketuk cepat' : 'Lanjut'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}
            </div>

            {/* Free-Talk Action Buttons (only shown outside structured intro/story nodes) */}
            {!activeNode && npc && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleTalk}
                    className="min-h-[44px] py-2 px-3 rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] active:scale-[0.98] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    Ngobrol
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDatePicker(false);
                      setShowGiftList((v) => !v);
                    }}
                    className="min-h-[44px] py-2 px-3 rounded-xl bg-[#EFE3D2] hover:bg-[#E5D4BD] active:scale-[0.98] text-[#4A3123] border border-[#D4BEA0] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Gift className="w-4 h-4 shrink-0" />
                    Beri Hadiah
                  </button>
                </div>

                {npc.romanceable && (state.affinity[npc.id] || 0) >= 80 && !state.partnerNpcId && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = gameStore.confessToNpc(npc.id);
                      if (res.ok) {
                        setFreeText(
                          `Aku juga merasakan hal yang sama, ${state.playerName}... Mulai hari ini kita resmi pacaran ya!`
                        );
                        setFreeMood('happy');
                        setShowGiftList(false);
                      } else {
                        setFreeText(res.message);
                        setFreeMood('serious');
                      }
                    }}
                    className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#C84B68] hover:bg-[#B23D58] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Heart className="w-4 h-4 fill-white" />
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
                          setShowDatePicker((v) => !v);
                        }}
                        className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                          datedToday
                            ? 'bg-[#E6D6D9] text-[#8B626C]'
                            : 'bg-[#C84B68] hover:bg-[#B23D58] text-white shadow-sm'
                        }`}
                      >
                        <Heart className="w-4 h-4 fill-current" />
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
                                const res = gameStore.breakUpWithPartner();
                                setConfirmBreakup(false);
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
                    <Sparkles className="w-4 h-4" />
                    Ajak Hangout Bareng (Agenda Harian · 1 Jam)
                  </button>
                )}

                {(npc.id === 'pak_bambang' || npc.id === 'dimas') &&
                  !state.graduated &&
                  state.thesisStage &&
                  state.thesisStage !== 'locked' &&
                  state.thesisStage !== 'selesai' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.doThesisGuidance(
                          npc.id as 'pak_bambang' | 'dimas'
                        );
                        setFreeText(res.message);
                        setFreeMood(res.ok ? 'happy' : 'normal');
                        setShowGiftList(false);
                      }}
                      className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#6B4E8A] hover:bg-[#583E73] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <GraduationCap className="w-4 h-4" />
                      Bimbingan Skripsi (+15% Progres · 1 Jam)
                    </button>
                  )}

                {npc.id === 'pak_bambang' && !state.graduated && (() => {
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
                      <GraduationCap className="w-4 h-4" />
                      Ikut Kelas {state.majorId === 'manajemen' ? 'S1 Manajemen' : 'S1 TI'} ({acad.shortLabel}
                      {acad.isUas ? ' · UAS!' : ''})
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
                      <Briefcase className="w-4 h-4" />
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
                      <Briefcase className="w-4 h-4" />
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
  );
}
