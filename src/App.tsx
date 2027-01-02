import { CloudSaveService } from './services/cloudSave';
import { getActiveClassroomConfig } from './game/data/majors';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Banknote,
  Calendar,
  Clock,
  CreditCard,
  DoorOpen,
  Droplets,
  Gamepad2,
  Hand,
  Heart,
  Laptop,
  Map as MapIcon,
  MessageCircle,
  Moon,
  MousePointerClick,
  Package,
  Paintbrush,
  Pause,
  Smartphone,
  Smile,
  Utensils,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { ActivityMiniGames, type MiniGameRequest } from './components/ActivityMiniGames';
import { CgCutsceneViewer } from './components/CgCutsceneViewer';
import { CharacterCreator } from './components/CharacterCreator';
import { ChefInterviewModal } from './components/ChefInterviewModal';
import { JobInterviewModal } from './components/JobInterviewModal';
import { OfficeMiniGames } from './components/OfficeMiniGames';
import type { OfficeMiniGameEngineId } from './game/data/officeMiniGames';
import type { ChefInterviewContext } from './game/data/chefInterview';
import { CityMinimapModal } from './components/CityMinimapModal';
import { CreditsModal } from './components/CreditsModal';
import { MosquitoMiniGame, type MosquitoResult } from './components/MosquitoMiniGame';
import { MiniGameTutorialGate } from './components/MiniGameTutorialGate';
import {
  createRandomOjolOrder,
  OjolMiniGame,
  type OjolOrder,
} from './components/OjolMiniGame';
import { SuitMiniGame } from './components/SuitMiniGame';
import { PasarKagetModal } from './components/PasarKagetModal';
import { JoggingMiniGame } from './components/JoggingMiniGame';
import { AnimalInteractionModal, type AnimalId } from './components/AnimalInteractionModal';
import {
  DevCareerTesterModal,
  isDevModeEnabled,
  type DevCareerJumpConfig,
} from './components/DevCareerTesterModal';
import { DevMapEditorBar } from './components/DevMapEditorBar';
import { PassOutTransitionOverlay, type PassOutMode } from './components/PassOutTransitionOverlay';
import { StorageBoxModal } from './components/StorageBoxModal';
import { PauseMenuOverlay } from './components/PauseMenuOverlay';
import { TitleMenuOverlay } from './components/TitleMenuOverlay';
import { DailyChecklistWidget } from './components/DailyChecklistWidget';
import { BackpackModal } from './components/BackpackModal';
import { ObjectiveGuideBar, type GuideQuickAction } from './components/ObjectiveGuideBar';
import { HealthPracticumModal } from './components/HealthPracticumModal';
import { HealthPracticumRunnerModal } from './components/HealthPracticumRunnerModal';
import { InteractionModals, type ModalRequest } from './components/InteractionModals';
import { KosEventModal } from './components/KosEventModal';
import { PlayerBirthdayPromptModal } from './components/PlayerBirthdayPromptModal';
import {
  SeasonalEventModal,
  type SeasonalModalMode,
} from './components/SeasonalEventModal';
import {
  DURIAN_HUNT_DURATION_SECONDS,
  DURIAN_PRE_BRIEFING_CHAT,
  isDurianEventActiveTime,
  isHutNawasenaDiscountDay,
  isNewYearEveWindow,
  isPesta17Day,
} from './game/data/calendarEvents';
import { registerHealthPracticumLauncher } from './game/systems/HealthPracticumHook';
import { PhaserGameCanvas, type PhaserBridge } from './components/PhaserGameCanvas';
import {
  SmartphoneModal,
  type DompetSubTab,
  type KampusSubTab,
  type PhoneShopFilter,
  type PhoneTab,
  type WasapSubTab,
} from './components/SmartphoneModal';
import { FloatingJoystick } from './components/FloatingJoystick';
import {
  getCutsceneGroup,
  playCutscene,
  registerCutsceneHandler,
} from './game/cutscene/CutsceneController';
import type {
  ActiveInteraction,
  CgCutsceneGroup,
  HealthPracticumLaunchRequest,
  LocationId,
} from './game/types';
import {
  getClassroomBlackboardContent,
  getDimasLabContent,
  getTataBogaPopupContent,
  getSeniStudioPopupContent,
  getDosenDoorContent,
  getHallwayFotokopiContent,
  getHallwayMadingContent,
  getLabWhiteboardContent,
} from './game/data/campusInterior';
import { SaveManager, type ControlMode, type OrientationMode } from './utils/SaveManager';
import { isInAppBrowser } from './utils/browserEnv';
import { soundFX, type BgmDuckMode, type BgmMood } from './game/audio/SoundFX';
import {
  ACADEMIC_CONFIG,
  CLASS_ON_TIME_MINUTES,
  formatClock,
  getGameMinuteIntervalMs,
  formatCompactRupiah,
  formatRupiah,
  gameStore,
  getAcademicProgress,
  getCareerRank,
  getNpcById,
  getNpcsInLocation,
  getShopOpenStatus,
  getWalletBalances,
  hasFreeWifi,
  hasIncludedElectricity,
  isNaturalRainActive,
  LOCATIONS,
  PROGRESSION,
  type MiniGamePerformance,
} from './game/state/GameStore';

export default function App() {
  const [, setTick] = useState(0);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneInitial, setPhoneInitial] = useState<{
    tab?: PhoneTab;
    shopFilter?: PhoneShopFilter;
    wasapSubTab?: WasapSubTab;
    dompetSubTab?: DompetSubTab;
    kampusSubTab?: KampusSubTab;
    chatNpc?: string | null;
  }>({});
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [storageBoxOpen, setStorageBoxOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [passOutSeq, setPassOutSeq] = useState<{
    mode: PassOutMode;
    dialogueNodeId: string;
    npcId: string;
  } | null>(null);
  const passOutSeqRef = useRef(passOutSeq);
  passOutSeqRef.current = passOutSeq;
  const [activeModal, setActiveModal] = useState<ModalRequest>(null);
  const prevWasDialogueNodeRef = useRef(false);
  useEffect(() => {
    const isDialogueNode = activeModal?.type === 'dialogue_node';
    if (prevWasDialogueNodeRef.current && !isDialogueNode) {
      window.dispatchEvent(
        new CustomEvent('sak-story-action', { detail: { action: 'story_scene_ended' } })
      );
    }
    prevWasDialogueNodeRef.current = isDialogueNode;
  }, [activeModal]);
  const [miniGame, setMiniGame] = useState<MiniGameRequest>(null);
  const [chefInterviewCtx, setChefInterviewCtx] = useState<ChefInterviewContext | null>(null);
  const [jobInterviewId, setJobInterviewId] = useState<string | null>(null);
  const [devOfficeEngineId, setDevOfficeEngineId] = useState<OfficeMiniGameEngineId | null>(null);
  const [devOfficePackId, setDevOfficePackId] = useState<
    'it' | 'manajemen' | 'ilkom' | 'desain_grafis'
  >('manajemen');
  const [dismissedEventId, setDismissedEventId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [screenMode, setScreenMode] = useState<'title' | 'create' | 'play'>('title');
  const [isPaused, setIsPaused] = useState(false);
  const [worldLoading, setWorldLoading] = useState(false);
  const [worldLoadProgress, setWorldLoadProgress] = useState(0);
  const [worldLoadSlow, setWorldLoadSlow] = useState(false);
  const [inAppBannerVisible, setInAppBannerVisible] = useState(
    () => isInAppBrowser() && !SaveManager.isInAppBannerDismissed()
  );
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [showControlPicker, setShowControlPicker] = useState(false);
  const [controlMode, setControlMode] = useState<ControlMode>(() => SaveManager.getControlMode());
  const [orientationMode, setOrientationMode] = useState<OrientationMode>(() =>
    SaveManager.getOrientationMode()
  );
  const [canShowSidebar, setCanShowSidebar] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth >= 1024 &&
      window.innerWidth > window.innerHeight &&
      window.matchMedia('(orientation: landscape) and (min-width: 1024px)').matches
    );
  });
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem('sak_sidebar_open_v1');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // ignore storage errors
    }
    const isCoarseOrTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      (navigator.maxTouchPoints || 0) > 0;
    return !isCoarseOrTouch;
  });
  const [activeCutscene, setActiveCutscene] = useState<{
    group: CgCutsceneGroup;
    onComplete?: () => void;
  } | null>(null);
  const [endingPreviewId, setEndingPreviewId] = useState<string | null>(null);
  const [showerOverlay, setShowerOverlay] = useState(false);
  const [mosquitoGame, setMosquitoGame] = useState<{
    targetCount: number;
    debugOnly?: boolean;
  } | null>(null);
  const [ojolOrder, setOjolOrder] = useState<{ order: OjolOrder; debugOnly?: boolean } | null>(
    null
  );
  const [suitNpc, setSuitNpc] = useState<{ id: string; name: string } | null>(null);
  const [pasarKagetOpen, setPasarKagetOpen] = useState(false);
  const [activeAnimalId, setActiveAnimalId] = useState<AnimalId | null>(null);
  const [joggingOpen, setJoggingOpen] = useState(false);
  const [healthPracticumOpen, setHealthPracticumOpen] = useState(false);
  const [activeHealthPracticum, setActiveHealthPracticum] =
    useState<HealthPracticumLaunchRequest | null>(null);
  const joggingReturnRef = useRef<{
    locationId: LocationId;
    pos: { x: number; y: number } | null;
  } | null>(null);
  const [sanajekTransition, setSanajekTransition] = useState<string | null>(null);
  const [activityBanner, setActivityBanner] = useState<{
    kind: 'sleep' | 'study';
    title: string;
    subtitle: string;
  } | null>(null);
  const [devCareerTesterOpen, setDevCareerTesterOpen] = useState(false);
  const [birthdayPromptDismissed, setBirthdayPromptDismissed] = useState(false);
  const [seasonalModalMode, setSeasonalModalMode] = useState<SeasonalModalMode | null>(null);
  const [seasonalEventNpcId, setSeasonalEventNpcId] = useState<string | null>(null);
  const [durianTimeLeft, setDurianTimeLeft] = useState<number>(DURIAN_HUNT_DURATION_SECONDS);
  const [nearbyDurianSpot, setNearbyDurianSpot] = useState<{ id: string; label: string } | null>(null);
  const bridgeRef = useRef<PhaserBridge | null>(null);
  const screenModeRef = useRef(screenMode);
  screenModeRef.current = screenMode;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const handleDevCareerJump = useCallback((opts: Partial<DevCareerJumpConfig>) => {
    gameStore.debugJumpToCareerStage(opts);
    setDevCareerTesterOpen(false);
    setPhoneOpen(false);
    setBagOpen(false);
    setGuideOpen(false);
    setStorageBoxOpen(false);
    setWardrobeOpen(false);
    setActiveModal(null);
    setMiniGame(null);
    setChefInterviewCtx(null);
    setJobInterviewId(null);

    if (screenModeRef.current !== 'play') {
      SaveManager.markPlayingSession(true);
      setScreenMode('play');
      setIsPaused(false);
      bridgeRef.current?.startGameplay();
    } else if (isPausedRef.current) {
      bridgeRef.current?.resumeGame();
      setIsPaused(false);
    }

    if (opts.playGraduationCg) {
      window.setTimeout(() => {
        playCutscene('cg4a', () => {
          gameStore.markGraduationCgSeen();
        });
      }, 280);
    }
  }, []);

  useEffect(() => {
    CloudSaveService.init();
    gameStore.setDayRolloverSyncHandler((slotId, nextState) => {
      const snap = CloudSaveService.getSnapshot();
      if (snap.user && snap.isSupporter) {
        void CloudSaveService.uploadSlot(slotId, nextState);
      }
    });
    return () => {
      gameStore.setDayRolloverSyncHandler(null);
    };
  }, []);

  useEffect(() => {
    return gameStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    return SaveManager.subscribeControlMode((mode) => {
      setControlMode(mode);
      bridgeRef.current?.setJoystickVector({ x: 0, y: 0 });
    });
  }, []);

  // Re-evaluate whether the desktop side panel has enough landscape width
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(orientation: landscape) and (min-width: 1024px)');
    const update = () => {
      setCanShowSidebar(
        window.innerWidth >= 1024 &&
          window.innerWidth > window.innerHeight &&
          mq.matches
      );
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    if (mq.addEventListener) mq.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mq.removeEventListener) mq.removeEventListener('change', update);
    };
  }, []);

  // Ensure Phaser canvas immediately re-syncs when sidebar opens/closes or toggles eligibility
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    const timerId = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 120);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [sidebarOpen, canShowSidebar, screenMode]);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('sak_sidebar_open_v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return SaveManager.subscribeOrientationMode((mode) => {
      setOrientationMode(mode);
    });
  }, []);

  // Aggressive auto-save before iOS / in-app WebViews can background, freeze, or silently reload the page
  useEffect(() => {
    const flushSaveNow = () => {
      if (gameStore.state.started) {
        SaveManager.saveGame(gameStore.state);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushSaveNow);
    window.addEventListener('beforeunload', flushSaveNow);
    window.addEventListener('freeze', flushSaveNow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushSaveNow);
      window.removeEventListener('beforeunload', flushSaveNow);
      window.removeEventListener('freeze', flushSaveNow);
    };
  }, []);

  // Explicitly auto-save whenever player enters a new location/room during active gameplay
  const currentLocationId = gameStore.state.location;
  useEffect(() => {
    if (screenMode === 'play' && gameStore.state.started) {
      SaveManager.saveGame(gameStore.state);
    }
  }, [screenMode, currentLocationId]);

  // Register global playCutscene(groupId, onComplete?) API + DevTools console helper & Alt+1..6 debug shortcuts
  useEffect(() => {
    registerCutsceneHandler((groupId, onComplete) => {
      const group = getCutsceneGroup(groupId);
      if (!group) return false;
      bridgeRef.current?.setJoystickVector({ x: 0, y: 0 });
      setActiveCutscene({ group, onComplete });
      return true;
    });
    if (import.meta.env.DEV) {
      (window as unknown as {
        playCutscene?: typeof playCutscene;
        sakDebug?: Record<string, unknown>;
        __setHygiene?: (val: number) => void;
      }).playCutscene = playCutscene;
      (window as unknown as {
        __setHygiene?: (val: number) => void;
      }).__setHygiene = (val: number) => gameStore.setHygieneForDebug(val);
      (window as unknown as {
        sakDebug?: Record<string, unknown>;
      }).sakDebug = {
        playDialogCg3: () => setActiveModal({ type: 'dialogue_node', nodeId: 'debug_cg3_story' }),
        resetPhoneTutorial: () => gameStore.resetPhoneTutorialForDebug(),
        resetMetNpcs: () => gameStore.resetMetNpcsForDebug(),
        triggerFamilyArc: (id: 'cg2' | 'cg3' | 'cg5') => gameStore.triggerFamilyArcForDebug(id),
        resetFamilyArc: () => gameStore.resetFamilyArcForDebug(),
        forceMonthlyCycle: () => gameStore.forceMonthlyCycleForDebug(),
        setLaptopLevel: (n: 0 | 1 | 2 | 3) => gameStore.debugSetLaptopLevel(n),
        setTime: (h: number, m = 0) => gameStore.debugSetTime(h, m),
        setWeeklyAssignmentProgress: (n: number) => gameStore.debugSetWeeklyAssignmentProgress(n),
        billNextUkt: () => gameStore.debugBillNextUkt(),
        setAcademicWarnings: (n: number) => gameStore.debugSetAcademicWarnings(n),
        triggerThesisCg4b: () => {
          playCutscene('cg4b', () => {
            gameStore.completeThesisCg4b();
            setActiveModal({ type: 'dialogue_node', nodeId: 'thesis_cg4b_monologue' });
          });
        },
        triggerEndingPreview: (endingId?: string) => {
          setEndingPreviewId(endingId || gameStore.computeEndingId());
        },
        triggerRendiMieNight: () => gameStore.debugTriggerRendiMieNight(),
        testRecipeGift: (npcId: string) => gameStore.debugTestRecipeGift(npcId),
        triggerMosquitoGame: (count = 3) =>
          setMosquitoGame({ targetCount: Math.max(1, Math.min(5, count)), debugOnly: true }),
        testOjolUnlock: () => gameStore.debugTestOjolUnlock(),
        triggerOjolGame: (isRaining = false) =>
          setOjolOrder({ order: createRandomOjolOrder(Boolean(isRaining)), debugOnly: true }),
        setBgmMood: (mood: BgmMood) => soundFX.setBgmMood(mood),
        setBgmDuck: (mode: BgmDuckMode) => soundFX.setBgmDuck(mode),
        testMicroChoice: (npcId = 'rendi') => {
          const microChoice = gameStore.getMicroChoiceForDebug(npcId);
          if (!microChoice) return;
          setActiveModal({ type: 'npc', npcId });
          window.setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent('sak-living-dialogue-inject', {
                detail: { npcId, microChoice },
              })
            );
          }, 80);
        },
        testContextualBanter: (npcId = 'bang_den') => {
          const banterLine = gameStore.getContextualBanterForDebug(npcId);
          if (!banterLine) return;
          setActiveModal({ type: 'npc', npcId });
          window.setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent('sak-living-dialogue-inject', {
                detail: { npcId, banterLine },
              })
            );
          }, 80);
        },
        triggerAmbientBubble: () => {
          window.dispatchEvent(new CustomEvent('sak-debug-ambient-bubble'));
        },
        triggerSuitGame: (npcId = 'rendi') => {
          const found = getNpcById(npcId);
          setSuitNpc({ id: found?.id || npcId, name: found?.name || 'Rendi' });
        },
        openPasarKaget: () => setPasarKagetOpen(true),
        setCatBond: (level = 3) => gameStore.debugSetCatBond(level),
        triggerLateNightPassOut: () => gameStore.triggerLateNightPassOut({ advanceDayIfBeforeMidnight: true }),
        triggerJoggingGame: () => setJoggingOpen(true),
        triggerFerryJoggingIntro: () => gameStore.debugTriggerFerryJoggingIntro(),
        triggerNpcStory: (npcId = 'bu_retno', chapter = 1) => {
          const prefix = npcId === 'bu_retno' ? 'retno' : npcId;
          setActiveModal({ type: 'dialogue_node', nodeId: `${prefix}_story_${chapter}_1` });
        },
        triggerConfess: (npcId = 'rendi') =>
          setActiveModal({ type: 'dialogue_node', nodeId: `${npcId}_confess_1` }),
        triggerRetnoCare: () =>
          setActiveModal({ type: 'dialogue_node', nodeId: 'retno_care_broke_1' }),
        giveCupang: () => gameStore.debugGiveCupang(),
        setAnimalBonds: (oyen = 5, misty = 3) => gameStore.debugSetAnimalBonds(oyen, misty),
        openCareerTester: () => setDevCareerTesterOpen(true),
        jumpToCareer: (opts?: Partial<DevCareerJumpConfig>) => handleDevCareerJump(opts || {}),
      };
    }

    const onCampusCurfew22 = () => {
      setMiniGame(null);
      setActiveModal({ type: 'dialogue_node', nodeId: 'kang_igap_curfew_22', npcId: 'kang_igap' });
    };
    const onTriggerThesisCg4b = () => {
      setActiveModal(null);
      setMiniGame(null);
      playCutscene('cg4b', () => {
        gameStore.completeThesisCg4b();
        setActiveModal({ type: 'dialogue_node', nodeId: 'thesis_cg4b_monologue' });
      });
    };
    const onOpenDialogueNode = (ev: Event) => {
      const detail = (ev as CustomEvent<{ nodeId?: string; npcId?: string }>).detail;
      if (!detail?.nodeId) return;
      setActiveModal({
        type: 'dialogue_node',
        nodeId: detail.nodeId,
        npcId: detail.npcId,
      });
    };
    const onStoryActionCurfew = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action?: string }>).detail;
      if (detail?.action === 'campus_curfew_exit') {
        gameStore.travelTo('area_kampus', { x: 689, y: 398 });
      } else if (detail?.action === 'complete_rendi_mie_night') {
        gameStore.completeRendiMieNight();
        window.dispatchEvent(
          new CustomEvent('sak-story-action', { detail: { action: 'rendi_day1_night_leave' } })
        );
      } else if (detail?.action === 'unlock_ojol_kang_epat') {
        gameStore.completeOjolUnlock();
      } else if (detail?.action === 'complete_bang_den_passout') {
        gameStore.completeBangDenPassOut();
      } else if (detail?.action === 'start_jogging_from_intro') {
        if (gameStore.state.energy >= 15 && !gameStore.state.joggedToday) {
          joggingReturnRef.current = {
            locationId: gameStore.state.location,
            pos: bridgeRef.current?.getPlayerPosition() ?? null,
          };
          gameStore.worldInputLocked = true;
          bridgeRef.current?.setJoystickVector({ x: 0, y: 0 });
          setActiveModal(null);
          setJoggingOpen(true);
        } else {
          gameStore.notify(
            'Energi kurang buat jogging sekarang—istirahat dulu, besok pagi temui Ferry lagi!',
            'warning'
          );
        }
      } else if (detail?.action && detail.action.startsWith('unlock_recipe_')) {
        const npcId = detail.action.replace('unlock_recipe_', '');
        gameStore.completeRecipeGift(npcId);
      }
    };
    const onStartOjolShift = () => {
      const check = gameStore.canStartOjolShift();
      if (!check.ok) {
        gameStore.notify(check.reason || 'Belum bisa narik sekarang.', 'warning');
        return;
      }
      soundFX.playOjolOrderBell();
      setOjolOrder({ order: createRandomOjolOrder(isNaturalRainActive(gameStore.state)) });
    };
    const onStartSuitGame = (ev: Event) => {
      const npcId = (ev as CustomEvent<{ npcId?: string }>).detail?.npcId || 'rendi';
      const found = getNpcById(npcId);
      setActiveModal(null);
      setSuitNpc({ id: found?.id || npcId, name: found?.name || 'Rendi' });
    };
    const onStartJogging = () => {
      joggingReturnRef.current = {
        locationId: gameStore.state.location,
        pos: bridgeRef.current?.getPlayerPosition() ?? null,
      };
      gameStore.worldInputLocked = true;
      bridgeRef.current?.setJoystickVector({ x: 0, y: 0 });
      setActiveModal(null);
      setJoggingOpen(true);
    };
    const onOpenAnimal = (ev: Event) => {
      const id = (ev as CustomEvent<{ animalId?: AnimalId }>).detail?.animalId;
      if (id) setActiveAnimalId(id);
    };
    window.addEventListener('sak-open-animal', onOpenAnimal);
    window.addEventListener('sak-start-jogging', onStartJogging);
    window.addEventListener('sak-start-suit-game', onStartSuitGame);
    window.addEventListener('sak-campus-curfew-22', onCampusCurfew22);
    window.addEventListener('sak-trigger-thesis-cg4b', onTriggerThesisCg4b);
    window.addEventListener('sak-story-action', onStoryActionCurfew);
    window.addEventListener('sak-open-dialogue-node', onOpenDialogueNode);
    window.addEventListener('sak-start-ojol-shift', onStartOjolShift);

    const onDebugCutsceneKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const map: Record<string, string> = {
        Digit1: 'cg1',
        Digit2: 'cg2',
        Digit3: 'cg3',
        Digit4: 'cg4a',
        Digit5: 'cg4b',
        Digit6: 'cg5',
      };
      const targetGroup = map[e.code];
      if (targetGroup) {
        e.preventDefault();
        playCutscene(targetGroup);
      }
    };
    if (import.meta.env.DEV) {
      window.addEventListener('keydown', onDebugCutsceneKey);
    }
    return () => {
      registerCutsceneHandler(null);
      if (import.meta.env.DEV) {
        window.removeEventListener('keydown', onDebugCutsceneKey);
      }
      window.removeEventListener('sak-open-animal', onOpenAnimal);
      window.removeEventListener('sak-start-jogging', onStartJogging);
      window.removeEventListener('sak-start-suit-game', onStartSuitGame);
      window.removeEventListener('sak-campus-curfew-22', onCampusCurfew22);
      window.removeEventListener('sak-trigger-thesis-cg4b', onTriggerThesisCg4b);
      window.removeEventListener('sak-story-action', onStoryActionCurfew);
      window.removeEventListener('sak-open-dialogue-node', onOpenDialogueNode);
      window.removeEventListener('sak-start-ojol-shift', onStartOjolShift);
    };
  }, []);

  const state = gameStore.state;
  const activeInteraction = gameStore.activeInteraction;
  const secondaryInteraction = gameStore.secondaryInteraction;
  const decorMode = gameStore.decorMode;
  const storyBusy = gameStore.storyBusy;
  const currentLoc = LOCATIONS[state.location] || LOCATIONS.gang_kos;
  const unreadMessages = state.messages.filter((m) => m.unread).length;
  const npcsHere = getNpcsInLocation(state.location, state.hour, state.dayOfWeek, state);
  // Pop-up kegiatan/kejadian mendadak dinonaktifkan agar eksplorasi tetap mulus
  const showingKosEvent = false;

  const phoneTutorialActive =
    screenMode === 'play' &&
    state.started &&
    state.hasSeenIntro &&
    !state.hasCompletedPhoneTutorial &&
    !activeCutscene;

  // Dynamic 10-mood BGM sync across Menu, Character Creator, Mini-Games, Story/Confessions, Locations & Time of Day
  useEffect(() => {
    const isAnyActiveMiniGame =
      Boolean(miniGame) ||
      Boolean(ojolOrder) ||
      Boolean(suitNpc) ||
      joggingOpen ||
      Boolean(activeHealthPracticum);
    const activeNodeId =
      activeModal?.type === 'dialogue_node' ? activeModal.nodeId : '';
    const cutsceneId = activeCutscene?.group.id || '';
    const isRomanticMoment =
      /_story_|_confess_|retno_care_/.test(activeNodeId) ||
      cutsceneId === 'cg2' ||
      cutsceneId === 'cg3' ||
      cutsceneId === 'cg5';
    const isTenseMoment =
      Boolean(passOutSeq) ||
      state.location === 'klinik' ||
      /klinik_collapse|bang_den_passout/.test(activeNodeId);
    const isPasarMoment =
      pasarKagetOpen || (state.location === 'area_pasar' && state.hour >= 6 && state.hour < 17);
    const isCafeMoment =
      state.location === 'kafe' || state.location === 'warkop' || state.location === 'warteg';

    const targetMood: BgmMood =
      screenMode === 'title'
        ? 'title'
        : screenMode === 'create'
          ? 'create'
          : isAnyActiveMiniGame
            ? 'minigame'
            : isTenseMoment
              ? 'tense'
              : isRomanticMoment
                ? 'romantic'
                : isPasarMoment
                  ? 'pasar'
                  : isCafeMoment
                    ? 'cafe'
                    : state.hour >= 5 && state.hour < 16
                      ? 'day'
                      : state.hour >= 16 && state.hour < 19
                        ? 'evening'
                        : 'night';
    soundFX.setBgmMood(targetMood);
  }, [
    screenMode,
    miniGame,
    ojolOrder,
    suitNpc,
    joggingOpen,
    activeHealthPracticum,
    pasarKagetOpen,
    passOutSeq,
    activeModal,
    activeCutscene,
    state.location,
    state.hour,
  ]);

  // Smooth BGM auto-ducking ('silent' for Mosquito buzz & CPR rhythm, 'ducked' for VN dialogue/CG, 'normal' otherwise)
  useEffect(() => {
    const isDialogOpen =
      activeModal?.type === 'npc' ||
      activeModal?.type === 'dialogue_node' ||
      Boolean(chefInterviewCtx) ||
      Boolean(jobInterviewId);
    const duckMode: BgmDuckMode =
      mosquitoGame || activeHealthPracticum?.mode === 'cpr'
        ? 'silent'
        : isDialogOpen || Boolean(activeCutscene)
          ? 'ducked'
          : 'normal';
    soundFX.setBgmDuck(duckMode);
  }, [
    mosquitoGame,
    activeHealthPracticum?.mode,
    activeModal,
    activeCutscene,
    chefInterviewCtx,
    jobInterviewId,
  ]);

  useEffect(() => {
    if (!worldLoading || screenMode !== 'play') {
      setWorldLoadSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setWorldLoadSlow(true), 6000);
    return () => window.clearTimeout(timer);
  }, [worldLoading, screenMode]);

  const isManualPaused = isPaused;
  const isBaseAutoPaused =
    screenMode !== 'play' ||
    worldLoading ||
    minimapOpen ||
    showControlPicker ||
    storyBusy ||
    Boolean(activeCutscene) ||
    Boolean(mosquitoGame) ||
    Boolean(ojolOrder) ||
    Boolean(suitNpc) ||
    joggingOpen ||
    healthPracticumOpen ||
    Boolean(activeHealthPracticum) ||
    pasarKagetOpen ||
    Boolean(activeAnimalId) ||
    Boolean(sanajekTransition) ||
    showerOverlay ||
    phoneTutorialActive ||
    !state.started ||
    decorMode ||
    storageBoxOpen ||
    bagOpen ||
    guideOpen ||
    Boolean(passOutSeq) ||
    phoneOpen ||
    wardrobeOpen ||
    creditsOpen ||
    devCareerTesterOpen ||
    Boolean(activeModal) ||
    Boolean(chefInterviewCtx) ||
    Boolean(jobInterviewId) ||
    Boolean(devOfficeEngineId) ||
    Boolean(miniGame) ||
    Boolean(activityBanner) ||
    Boolean(seasonalModalMode) ||
    showingKosEvent;
  const shouldShowBirthdayPrompt =
    !isBaseAutoPaused &&
    state.started &&
    state.hasSeenIntro &&
    !state.droppedOut &&
    state.playerBirthday == null &&
    !birthdayPromptDismissed;
  const isAutoPaused = isBaseAutoPaused || shouldShowBirthdayPrompt;
  const isWorldTimePaused = isManualPaused || isAutoPaused;

  // Keep GameStore runtime pause flags synced (never persisted to localStorage / Supabase)
  useEffect(() => {
    gameStore.setRuntimePauseFlags({
      manualPaused: isManualPaused,
      autoPaused: isAutoPaused,
    });
    return () => {
      gameStore.setRuntimePauseFlags({ autoPaused: false });
    };
  }, [isManualPaused, isAutoPaused]);

  // Reset 90-second timer when a new Hari Duren hunt starts
  useEffect(() => {
    if (state.durianHuntActive) {
      setDurianTimeLeft(DURIAN_HUNT_DURATION_SECONDS);
    }
  }, [state.durianHuntActive]);

  // Tick 90-second timer while actively searching (auto-finishes to Pasar leaderboard at 00:00)
  useEffect(() => {
    if (!state.durianHuntActive || isAutoPaused || isManualPaused) return;
    const id = window.setInterval(() => {
      setDurianTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          gameStore.notify('⏱️ Waktu habis! Kembali ke Toko Duren Pasar untuk pengumuman juara!', 'info');
          if (gameStore.state.location !== 'area_pasar') {
            gameStore.travelTo('area_pasar');
          }
          setSeasonalModalMode('durian_leaderboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.durianHuntActive, isAutoPaused, isManualPaused]);

  // Listen to nearest physical durian pickup within 80px and Pak Joko click from IsoWorldScene
  useEffect(() => {
    const onNearby = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string; label: string } | null>).detail ?? null;
      setNearbyDurianSpot(detail);
    };
    const onOpenConfirm = () => {
      setSeasonalModalMode('durian_confirm');
    };
    window.addEventListener('sak-nearby-durian', onNearby);
    window.addEventListener('sak-open-durian-confirm', onOpenConfirm);
    return () => {
      window.removeEventListener('sak-nearby-durian', onNearby);
      window.removeEventListener('sak-open-durian-confirm', onOpenConfirm);
    };
  }, []);

  // Keep Phaser world input cleanly locked during overlays, cutscenes, story walks, or mandatory phone tutorial
  const isWorldInputLocked =
    screenMode !== 'play' ||
    worldLoading ||
    minimapOpen ||
    showControlPicker ||
    isManualPaused ||
    storyBusy ||
    Boolean(activeCutscene) ||
    Boolean(passOutSeq) ||
    phoneTutorialActive ||
    phoneOpen ||
    bagOpen ||
    guideOpen ||
    storageBoxOpen ||
    wardrobeOpen ||
    creditsOpen ||
    devCareerTesterOpen ||
    Boolean(activeModal) ||
    Boolean(chefInterviewCtx) ||
    Boolean(jobInterviewId) ||
    Boolean(devOfficeEngineId) ||
    Boolean(miniGame) ||
    Boolean(mosquitoGame) ||
    Boolean(ojolOrder) ||
    Boolean(suitNpc) ||
    joggingOpen ||
    healthPracticumOpen ||
    Boolean(activeHealthPracticum) ||
    pasarKagetOpen ||
    Boolean(activeAnimalId) ||
    Boolean(sanajekTransition) ||
    Boolean(activityBanner) ||
    showingKosEvent;

  useEffect(() => {
    gameStore.worldInputLocked = isWorldInputLocked;
    if (!isWorldInputLocked) {
      gameStore.inputCooldownUntilMs = Date.now() + 220;
    } else {
      bridgeRef.current?.setJoystickVector({ x: 0, y: 0 });
    }
  }, [isWorldInputLocked]);

  // Listen for choreographed Phaser story dialogue triggers (Bu Retno, Rendi/Lia opening sequence)
  // and Family Story Arc choice actions (CG3 & CG5 decisions)
  useEffect(() => {
    const onOpenDialogue = (ev: Event) => {
      const detail = (ev as CustomEvent<{ nodeId?: string; npcId?: string }>).detail;
      if (!detail?.nodeId) return;
      setActiveModal({
        type: 'dialogue_node',
        nodeId: detail.nodeId,
        npcId: detail.npcId,
      });
    };
    const onStoryAction = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action?: string }>).detail;
      if (!detail?.action) return;
      switch (detail.action) {
        case 'family_cg3_send_help':
          gameStore.resolveFamilyCg3Choice('send_help');
          break;
        case 'family_cg3_temp_help':
          gameStore.resolveFamilyCg3Choice('temp_help');
          break;
        case 'family_cg3_self_reliant':
          gameStore.resolveFamilyCg3Choice('self_reliant');
          break;
        case 'family_cg5_pay_full':
          gameStore.resolveFamilyCg5Choice('pay_full');
          break;
        case 'family_cg5_installment':
          gameStore.resolveFamilyCg5Choice('installment');
          break;
        case 'family_cg5_partial':
          gameStore.resolveFamilyCg5Choice('partial');
          break;
        case 'complete_health_practicum_briefing':
          gameStore.completeHealthPracticumBriefing('pak_bambang');
          break;
      }
    };
    const unregisterHealthLauncher = registerHealthPracticumLauncher((mode, difficulty) => {
      setHealthPracticumOpen(false);
      setActiveHealthPracticum({ mode, difficulty });
    });
    window.addEventListener('sak-open-dialogue', onOpenDialogue);
    window.addEventListener('sak-story-action', onStoryAction);
    return () => {
      unregisterHealthLauncher();
      window.removeEventListener('sak-open-dialogue', onOpenDialogue);
      window.removeEventListener('sak-story-action', onStoryAction);
    };
  }, []);

  // Safely consume queued Family Story Arc events (cg2, cg3, cg5) ONLY when player is in free-roam
  useEffect(() => {
    const queued = state.pendingStoryEventId;
    if (!queued) return;
    const isFreeRoam =
      screenMode === 'play' &&
      state.started &&
      !isPaused &&
      !storyBusy &&
      !activeCutscene &&
      !phoneTutorialActive &&
      !phoneOpen &&
      !bagOpen &&
      !guideOpen &&
      !wardrobeOpen &&
      !activeModal &&
      !miniGame &&
      !healthPracticumOpen &&
      !activeHealthPracticum &&
      !activityBanner &&
      !showingKosEvent;
    if (!isFreeRoam) return;

    if (queued === 'cg2') {
      gameStore.clearPendingStoryEvent();
      playCutscene('cg2', () => {
        gameStore.completeFamilyCg2();
      });
    } else if (queued === 'cg3') {
      gameStore.prepareFamilyCg3();
      playCutscene('cg3', () => {
        setActiveModal({ type: 'dialogue_node', nodeId: 'family_cg3_reflection' });
      });
    } else if (queued === 'cg5') {
      gameStore.prepareFamilyCg5();
      playCutscene('cg5', () => {
        setActiveModal({ type: 'dialogue_node', nodeId: 'family_cg5_decision' });
      });
    }
  }, [
    state.pendingStoryEventId,
    state.started,
    screenMode,
    isPaused,
    storyBusy,
    activeCutscene,
    phoneTutorialActive,
    phoneOpen,
    bagOpen,
    guideOpen,
    wardrobeOpen,
    activeModal,
    miniGame,
    healthPracticumOpen,
    activeHealthPracticum,
    activityBanner,
    showingKosEvent,
  ]);

  // Safe Android/Capacitor hardware Back button handler (never force-closes mandatory cutscene or phone tutorial)
  useEffect(() => {
    const onAndroidBack = () => {
      if (activeCutscene || storyBusy || mosquitoGame || ojolOrder || sanajekTransition || showerOverlay) return;
      if (creditsOpen) {
        setCreditsOpen(false);
        return;
      }
      if (screenMode === 'create') {
        bridgeRef.current?.returnToTitle();
        setScreenMode('title');
        return;
      }
      if (phoneTutorialActive && !phoneOpen) return;
      if (miniGame) return;
      if (phoneOpen) {
        setPhoneOpen(false);
        if (phoneTutorialActive) {
          gameStore.completePhoneTutorial();
        } else {
          gameStore.onPhoneClosed();
        }
        return;
      }
      if (guideOpen) {
        setGuideOpen(false);
        return;
      }
      if (bagOpen) {
        setBagOpen(false);
        return;
      }
      if (wardrobeOpen) {
        setWardrobeOpen(false);
        return;
      }
      if (activeHealthPracticum) {
        setActiveHealthPracticum(null);
        return;
      }
      if (healthPracticumOpen) {
        setHealthPracticumOpen(false);
        return;
      }
      if (activeModal) {
        const isFirstIntro =
          activeModal.type === 'npc' && !gameStore.hasMetNpc(activeModal.npcId);
        if (activeModal.type !== 'dialogue_node' && !isFirstIntro) {
          setActiveModal(null);
        }
        return;
      }
      if (screenMode === 'play') {
        if (isPaused) {
          bridgeRef.current?.resumeGame();
        } else {
          bridgeRef.current?.pauseGame();
        }
      }
    };
    window.addEventListener('sak-android-back', onAndroidBack);
    return () => window.removeEventListener('sak-android-back', onAndroidBack);
  }, [activeCutscene, storyBusy, mosquitoGame, ojolOrder, sanajekTransition, showerOverlay, creditsOpen, phoneTutorialActive, miniGame, phoneOpen, guideOpen, bagOpen, wardrobeOpen, activeHealthPracticum, healthPracticumOpen, activeModal, screenMode, isPaused]);

  // Auto-advancing in-game clock (Hari 1–2: 0.75x / 1400ms per menit game, Hari 3+: 1.0x / 1050ms)
  // with gradual Energy, Hunger & Mood decay while exploring; pauses cleanly in manual pause or auto-pause modals
  const clockIntervalMs = getGameMinuteIntervalMs(state.totalDaysPlayed);
  useEffect(() => {
    if (isWorldTimePaused) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      gameStore.tickRealTime(1);
    }, clockIntervalMs);
    return () => window.clearInterval(timer);
  }, [isWorldTimePaused, clockIntervalMs]);

  // Pre-class reminder toast (30 in-game minutes before 08:00 on class days)
  const classReminderDayRef = useRef<string>('');
  useEffect(() => {
    if (
      screenMode !== 'play' ||
      !state.started ||
      state.graduated ||
      state.attendedClassToday ||
      phoneTutorialActive ||
      isWorldTimePaused
    ) {
      return;
    }
    if (!PROGRESSION.classDays.includes(state.dayOfWeek)) return;
    const nowMinutes = state.hour * 60 + state.minute;
    if (nowMinutes < 7 * 60 + 30 || nowMinutes > CLASS_ON_TIME_MINUTES) return;
    const activeClassNow = getActiveClassroomConfig(state.majorId, state.dayOfWeek);
    if (state.location === activeClassNow.roomId) return;
    const dayKey = `${state.month}_${state.totalDaysPlayed}`;
    if (classReminderDayRef.current === dayKey) return;
    classReminderDayRef.current = dayKey;
    soundFX.morningChime();
    const isClinicPracticum = activeClassNow.roomId === 'klinik';
    const graceText =
      state.classesAttended === 0
        ? `Hari pertama bebas penalti telat — yuk ke ${activeClassNow.roomName}!`
        : isClinicPracticum
          ? 'Praktikum Wajib di Klinik 24 Jam bersama dr. Karin (≤ 08:15 bebas telat)!'
          : 'Tiba sebelum 08:15 bebas penalti telat!';
    gameStore.notify(
      nowMinutes < 8 * 60
        ? `⏰ ${isClinicPracticum ? 'Praktikum Wajib' : 'Kelas'} dimulai pukul 08:00! ${graceText}`
        : `⏰ ${isClinicPracticum ? 'Praktikum Wajib di Klinik' : 'Kelas'} sudah dimulai! Masuk sebelum 08:15 agar nilai tetap aman.`,
      'info'
    );
  }, [
    screenMode,
    state.started,
    state.graduated,
    state.attendedClassToday,
    state.dayOfWeek,
    state.hour,
    state.minute,
    state.location,
    state.month,
    state.totalDaysPlayed,
    state.classesAttended,
    phoneTutorialActive,
    isWorldTimePaused,
  ]);

  // Auto-trigger scripted scene: Day 1+ Night (19:00–23:59) inside Kos Bu Retno -> Rendi visits & gifts Mie Instan recipe
  useEffect(() => {
    if (
      screenMode !== 'play' ||
      !state.started ||
      isPaused ||
      storyBusy ||
      phoneTutorialActive ||
      phoneOpen ||
      wardrobeOpen ||
      activeModal ||
      miniGame ||
      activeCutscene ||
      activityBanner ||
      mosquitoGame ||
      showerOverlay ||
      showingKosEvent
    ) {
      return;
    }
    const inKosTier1 =
      state.location === 'kos_tier1_common' || state.location === 'kos_tier1';
    const isNightWindow = state.hour >= 19 && state.hour <= 23;
    const alreadyDone = Boolean(state.storyFlags?.rendi_mie_night_done);
    const hasMieRecipe = (state.unlockedRecipes || []).includes('mie_instan');
    if (state.totalDaysPlayed >= 1 && inKosTier1 && isNightWindow && !alreadyDone && !hasMieRecipe) {
      const timer = window.setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('sak-story-action', { detail: { action: 'rendi_day1_night_mie' } })
        );
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [
    screenMode,
    state.started,
    state.totalDaysPlayed,
    state.location,
    state.hour,
    state.storyFlags,
    state.unlockedRecipes,
    isPaused,
    storyBusy,
    phoneTutorialActive,
    phoneOpen,
    wardrobeOpen,
    activeModal,
    miniGame,
    activeCutscene,
    activityBanner,
    mosquitoGame,
    showerOverlay,
    showingKosEvent,
  ]);

  // Subtle meteran listrik beep every 12s when electricityToken <= 20 inside kos_tier1 / kos_tier2
  const inMeteredKosRoom =
    state.location === 'kos_tier1' || state.location === 'kos_tier2';
  const isTokenLowInRoom =
    screenMode === 'play' &&
    !isPaused &&
    state.started &&
    inMeteredKosRoom &&
    !hasIncludedElectricity(state.kosTier) &&
    state.electricityToken <= 20;

  useEffect(() => {
    if (!isTokenLowInRoom) return;
    const beepTimer = window.setInterval(() => {
      if (document.hidden || soundFX.muted) return;
      soundFX.tokenBeep();
    }, 12000);
    return () => window.clearInterval(beepTimer);
  }, [isTokenLowInRoom]);

  // Tutup modal/HP/mini-game lalu jalankan transisi dramatis 3 fase (Klinik 24 Jam / Warkop Bang Den)
  useEffect(() => {
    const startPassOut = (mode: PassOutMode, dialogueNodeId: string, npcId: string) => {
      // Anti-double-trigger: prioritaskan 'clinic' jika sudah berjalan bersamaan
      if (passOutSeqRef.current?.mode === 'clinic') return;
      if (passOutSeqRef.current?.mode === mode) return;
      setPhoneOpen(false);
      setBagOpen(false);
      setGuideOpen(false);
      setWardrobeOpen(false);
      setStorageBoxOpen(false);
      setMiniGame(null);
      setActivityBanner(null);
      setMosquitoGame(null);
      setActiveModal(null);
      setPassOutSeq({ mode, dialogueNodeId, npcId });
    };

    const onEmergencyKlinik = (evt: Event) => {
      const detail = (evt as CustomEvent<{ dialogueNodeId?: string }>).detail;
      const nodeId = detail?.dialogueNodeId || 'klinik_collapse_karin_kenalan';
      startPassOut('clinic', nodeId, 'karin');
    };
    const onLateNightPassOut = () => {
      startPassOut('warkop', 'bang_den_passout_1', 'bang_den');
    };
    window.addEventListener('sak-emergency-klinik', onEmergencyKlinik);
    window.addEventListener('sak-late-night-passout', onLateNightPassOut);
    return () => {
      window.removeEventListener('sak-emergency-klinik', onEmergencyKlinik);
      window.removeEventListener('sak-late-night-passout', onLateNightPassOut);
    };
  }, []);

  const startClassMiniGame = useCallback(() => {
    if (activityBanner || miniGame) return;
    const check = gameStore.canAttendClass();
    if (!check.ok) {
      gameStore.notify(check.message, 'warning');
      return;
    }
    setActiveModal(null);
    setMiniGame({ kind: 'class' });
  }, [activityBanner, miniGame]);

  const startRemedialMiniGame = useCallback(
    (slotIndex: number) => {
      if (activityBanner || miniGame) return;
      const check = gameStore.canRemedialSlot(slotIndex);
      if (!check.ok) {
        gameStore.notify(check.message, 'warning');
        return;
      }
      setPhoneOpen(false);
      setActiveModal(null);
      setMiniGame({ kind: 'remedial', slotIndex });
    },
    [activityBanner, miniGame]
  );

  const openChefInterview = useCallback((context: ChefInterviewContext) => {
    const requestedVenue =
      context === 'kantin' || context === 'kafe' ? context : undefined;
    const check = gameStore.canStartChefInterview(requestedVenue);
    if (!check.ok) {
      gameStore.notify(check.reason || 'Belum bisa mulai interview saat ini.', 'warning');
      return;
    }
    setActiveModal(null);
    setPhoneOpen(false);
    const nextCtx: ChefInterviewContext =
      check.location === 'kantin' || check.location === 'kafe' ? check.location : context;
    setChefInterviewCtx(nextCtx);
  }, []);

  const openJobInterview = useCallback((jobId: string) => {
    const check = gameStore.canStartJobInterview(jobId);
    if (!check.ok) {
      gameStore.notify(check.reason || 'Belum bisa mulai interview saat ini.', 'warning');
      return;
    }
    setActiveModal(null);
    setPhoneOpen(false);
    if (jobId === 'boga_kantin_head_chef' || jobId === 'boga_kafe_pastry_cook') {
      setChefInterviewCtx(jobId === 'boga_kantin_head_chef' ? 'kantin' : 'kafe');
      return;
    }
    setJobInterviewId(jobId);
  }, []);

  const openNawaJobs = useCallback(() => {
    setActiveModal(null);
    setPhoneInitial({ tab: 'nawajobs' });
    setPhoneOpen(true);
  }, []);

  const startJobMiniGame = useCallback(
    (jobId: string, venue?: 'kantin' | 'kafe' | 'remote') => {
      if (activityBanner || miniGame) return;
      const check = gameStore.canPerformJob(jobId, { venue });
      if (!check.ok) {
        if (check.needsInterview) {
          if (jobId === 'boga_head_chef') {
            const ctx: ChefInterviewContext =
              venue === 'kantin' ? 'kantin' : venue === 'kafe' ? 'kafe' : 'phone';
            openChefInterview(ctx);
          } else if (jobId === 'karir_profesional') {
            openJobInterview('kantor_junior_specialist');
          } else {
            openJobInterview(jobId);
          }
          return;
        }
        gameStore.notify(check.message, 'warning');
        return;
      }
      const job = PROGRESSION.jobs.find((j) => j.id === jobId);
      if (!job) return;
      setActiveModal(null);
      setMiniGame({ kind: 'work', job, venue });
    },
    [activityBanner, miniGame, openChefInterview, openJobInterview]
  );

  const handleMiniGameComplete = useCallback(
    (perf: MiniGamePerformance) => {
      const req = miniGame;
      setMiniGame(null);
      if (!req) return;

      if (req.kind === 'remedial') {
        const res = gameStore.completeRemedial(req.slotIndex, perf);
        gameStore.saveToStorage();
        if (!res.ok) gameStore.notify(res.message, 'warning');
        return;
      }

      if (req.kind === 'class') {
        const res = gameStore.attendClass(perf);
        gameStore.saveToStorage();
        if (!res.ok) {
          gameStore.notify(res.message, 'warning');
          return;
        }
        if (res.justGraduated && !gameStore.state.storyFlags?.seen_cg4a_graduation) {
          playCutscene('cg4a', () => {
            gameStore.markGraduationCgSeen();
            gameStore.saveToStorage();
          });
        }
        return;
      }

      if (req.kind === 'study') {
        setActivityBanner({
          kind: 'study',
          title: `Menyelesaikan Tugas (Nilai ${perf.grade})...`,
          subtitle: `Memakai ${req.laptopName} (2 jam)`,
        });
        if (bridgeRef.current) {
          bridgeRef.current.playStudyAnimation(() => {
            const res = gameStore.studyAtDesk(perf);
            gameStore.saveToStorage();
            setActivityBanner(null);
            if (!res.ok) {
              gameStore.notify(res.message, 'warning');
              return 'Capek banget...';
            }
            return res.earned ? `Nilai ${perf.grade}! +${formatRupiah(res.earned)}` : `Tugas Nilai ${perf.grade}!`;
          });
        } else {
          const res = gameStore.studyAtDesk(perf);
          gameStore.saveToStorage();
          setActivityBanner(null);
          if (!res.ok) gameStore.notify(res.message, 'warning');
        }
        return;
      }

      if (req.kind === 'work') {
        const useDeskAnim =
          (req.job.type === 'full_time' || req.job.type === 'business') &&
          Boolean(LOCATIONS[gameStore.state.location]?.isEditable) &&
          Boolean(bridgeRef.current);

        if (useDeskAnim && bridgeRef.current) {
          setActivityBanner({
            kind: 'study',
            title: `Menuntaskan ${req.job.name}...`,
            subtitle: `Performa Nilai ${perf.grade}`,
          });
          bridgeRef.current.playStudyAnimation(() => {
            const res = gameStore.performJob(req.job.id, perf, { venue: req.venue });
            gameStore.saveToStorage();
            setActivityBanner(null);
            if (!res.ok) {
              gameStore.notify(res.message, 'warning');
              return 'Energi kurang!';
            }
            return `Nilai ${perf.grade}! Beres!`;
          });
        } else {
          const res = gameStore.performJob(req.job.id, perf, { venue: req.venue });
          gameStore.saveToStorage();
          if (!res.ok) gameStore.notify(res.message, 'warning');
        }
      }
    },
    [miniGame]
  );

  const runActualSleep = useCallback((mosquitoOutcome?: MosquitoResult) => {
    const bedCfg = gameStore.getActiveBedUpgrade();
    const wakeInfo = gameStore.getSleepWakeTime();
    setActivityBanner({
      kind: 'sleep',
      title: `Tidur di ${bedCfg.name}...`,
      subtitle: wakeInfo.isLate
        ? `Begadang lewat 23:00 — bangun pukul ${wakeInfo.label}`
        : `Memulihkan energi sampai pagi pukul ${wakeInfo.label}`,
    });
    if (bridgeRef.current) {
      bridgeRef.current.playSleepAnimation(
        () => {
          const res = gameStore.sleepInKos();
          if (mosquitoOutcome) {
            gameStore.applyMosquitoSleepOutcome(mosquitoOutcome);
          }
          const finalEnergy = gameStore.state.energy;
          const mosquitoMoodDelta =
            mosquitoOutcome === 'won' ? 6 : mosquitoOutcome === 'lost' ? -4 : 0;
          const finalMoodDelta = res.moodGained + mosquitoMoodDelta;
          const moodLabel = finalMoodDelta >= 0 ? `+${finalMoodDelta}` : `${finalMoodDelta}`;
          setActivityBanner({
            kind: 'sleep',
            title: res.powerOut
              ? 'Tidur Gerah (Listrik Habis)'
              : res.wokeUpLate
                ? `Kesiangan (${res.wakeLabel})!`
                : 'Selamat Pagi!',
            subtitle: res.powerOut
              ? `Tidur gerah tanpa kipas/AC karena token habis. Energi ${finalEnergy} · Mood ${moodLabel}`
              : `Energi pulih ke ${finalEnergy} · Mood ${moodLabel}`,
          });
        },
        () => {
          setActivityBanner(null);
        }
      );
    } else {
      gameStore.sleepInKos();
      if (mosquitoOutcome) {
        gameStore.applyMosquitoSleepOutcome(mosquitoOutcome);
      }
      setActivityBanner(null);
    }
  }, []);

  const executeInteraction = useCallback(
    (target: ActiveInteraction | null) => {
      const activeInteraction = target;
      if (!activeInteraction || miniGame) return;
      soundFX.tap();

    if (activeInteraction.kind === 'npc') {
      const calNow = gameStore.getCalendarToday(state);
      const isDurianPreBriefing =
        state.location === 'area_pasar' &&
        isDurianEventActiveTime(state.totalDaysPlayed || 1, state.hour) &&
        !state.durianHuntActive &&
        state.durianEventCompletedYear !== calNow.calendarYear &&
        state.durianHuntClaimedYear !== calNow.calendarYear;
      if (isDurianPreBriefing) {
        if (activeInteraction.targetId === 'pak_joko') {
          setSeasonalModalMode('durian_confirm');
          return;
        }
        if (DURIAN_PRE_BRIEFING_CHAT[activeInteraction.targetId]) {
          setSeasonalEventNpcId(activeInteraction.targetId);
          setSeasonalModalMode('durian_npc_chat');
          return;
        }
      }
      setActiveModal({ type: 'npc', npcId: activeInteraction.targetId });
      return;
    }

    if (activeInteraction.kind === 'animal') {
      setActiveAnimalId(activeInteraction.targetId as AnimalId);
      return;
    }

    if (activeInteraction.kind === 'portal') {
      const portal = currentLoc.portals.find((p) => p.id === activeInteraction.targetId);
      if (!portal) return;

      // Enforce opening hours for shops & warung
      const shopStatus = getShopOpenStatus(portal.target, state.hour);
      if (!shopStatus.isOpen) {
        soundFX.errorBuzz();
        gameStore.notify(shopStatus.message || 'Toko sedang tutup!', 'warning');
        return;
      }

      if (portal.target === 'ojol_menu') {
        setActiveModal({ type: 'ojol' });
      } else if (portal.target === 'toko_serba_ada') {
        setActiveModal({ type: 'toko_serba_ada' });
      } else if (portal.target === 'klinik_24_jam') {
        setActiveModal({ type: 'klinik_24_jam' });
      } else if (portal.target === 'taman_santai') {
        gameStore.relaxAtTaman();
      } else if (portal.target === 'coworking_hub') {
        setActiveModal({ type: 'office_work', source: 'coworking' });
      } else if (portal.target === 'kantin_kantor') {
        setActiveModal({ type: 'vendor', vendor: 'kantin' });
      } else if (portal.target === 'bank_atm') {
        setActiveModal({ type: 'bank_atm' });
      } else if (portal.target === 'ruko_fotokopi') {
        setActiveModal({ type: 'ruko_fotokopi' });
      } else if (portal.target === 'campus_dosen_door') {
        setActiveModal({ type: 'campus_popup', content: getDosenDoorContent(state) });
      } else if (portal.target === 'kos_ci_popon_portal') {
        // Semua pemain bisa masuk melihat Ruang Tamu Kos Ci Popon; pintu kamar terbuka setelah pindah ke Tier 2
        gameStore.travelTo('kos_tier2_common');
      } else if (portal.target === 'kos_tier2_room_door') {
        if (state.kosTier === 2) {
          gameStore.travelTo('kos_tier2', { x: 392, y: 585 });
        } else if (state.kosTier === 3) {
          gameStore.notify(
            'Kamu sudah tinggal di Cave Studio (Tier 3). Ruang ini khusus penghuni Kos Ci Popon.',
            'info'
          );
        } else {
          gameStore.notify(
            'Kamar Kos Ci Popon terbuka setelah kamu pindah sewa ke Tier 2 lewat menu Karier & Kos di HP!',
            'info'
          );
        }
      } else if (portal.target === 'kos_mewah_portal') {
        // Semua pemain bisa masuk melihat Lobby & Ruang Tamu Cave (24 jam); lift ke Studio terbuka setelah pindah Tier 3
        gameStore.travelTo('kos_tier3_common');
      } else if (portal.target === 'kos_tier3_room_door') {
        if (state.kosTier === 3) {
          gameStore.travelTo('kos_tier3', { x: 465, y: 668 });
        } else {
          gameStore.notify(
            'Lift ke Studio Cave (Tier 3) terbuka setelah kamu lulus kuliah & pindah sewa lewat menu Karier & Kos di HP!',
            'info'
          );
        }
      } else if (portal.target === 'pasar_duren') {
        setSeasonalModalMode('shop');
      } else if (
        portal.target === 'pasar_sayur' ||
        portal.target === 'pasar_ayam_ikan' ||
        portal.target === 'pasar_sembako' ||
        portal.target === 'pasar_nasgor' ||
        portal.target === 'pasar_loak' ||
        portal.target === 'pasar_baju' ||
        portal.target === 'pasar_perabot' ||
        portal.target === 'pasar_cupang'
      ) {
        setActiveModal({ type: 'pasar_stall', stall: portal.target });
      } else if (portal.target === 'active_kos' && state.kosTier !== 1) {
        const currentKosLabel =
          state.kosTier === 2
            ? 'Kos Ci Popon (Jalan Kafe & Taman)'
            : 'Cave (Jalan Kafe & Taman)';
        gameStore.notify(
          `Kamarmu sekarang di ${currentKosLabel}! Masuk lewat gerbang di Jalan Kafe atau naik Ojol.`,
          'info'
        );
      } else {
        const spawn =
          portal.spawnX !== undefined && portal.spawnY !== undefined
            ? { x: portal.spawnX, y: portal.spawnY }
            : undefined;
        gameStore.travelTo(portal.target, spawn);
      }
      return;
    }

    if (activeInteraction.kind === 'furniture') {
      switch (activeInteraction.action) {
        case 'sleep': {
          if (activityBanner || mosquitoGame) return;
          const canTriggerMosquito =
            !state.pendingStoryEventId && !showingKosEvent && !storyBusy;
          if (canTriggerMosquito) {
            const tier = state.kosTier;
            const hasFan = Boolean(state.hasMiniFan);
            const chance =
              tier === 1 ? (hasFan ? 0.15 : 0.45) : tier === 2 ? (hasFan ? 0 : 0.15) : 0;
            if (chance > 0 && Math.random() < chance) {
              setMosquitoGame({ targetCount: tier === 1 ? 3 : 2 });
              break;
            }
          }
          runActualSleep();
          break;
        }
        case 'wardrobe':
          setWardrobeOpen(true);
          break;
        case 'study': {
          if (activityBanner) return;
          setActiveModal({ type: 'study_desk' });
          break;
        }
        case 'attend_class': {
          const activeClass = getActiveClassroomConfig(state.majorId, state.dayOfWeek);
          const isCampusRoom =
            state.location === 'campus_classroom' ||
            state.location === 'campus_tata_boga' ||
            state.location === 'campus_seni';
          if (isCampusRoom && state.location !== activeClass.roomId) {
            gameStore.notify(
              activeClass.roomId === 'klinik'
                ? `Jadwal Selasa–Kamis ${state.major} adalah Praktikum Wajib di Klinik 24 Jam bersama dr. Karin!`
                : `Kelas ${state.major} ada di ${activeClass.roomName} bersama ${activeClass.lecturerName}!`,
              'warning'
            );
            break;
          }
          startClassMiniGame();
          break;
        }
        case 'campus_mading': {
          setActiveModal({ type: 'campus_popup', content: getHallwayMadingContent(state) });
          break;
        }
        case 'campus_fotokopi': {
          setActiveModal({ type: 'campus_popup', content: getHallwayFotokopiContent(state) });
          break;
        }
        case 'campus_classroom_board':
        case 'campus_blackboard': {
          setActiveModal({ type: 'campus_popup', content: getClassroomBlackboardContent(state) });
          break;
        }
        case 'campus_lab_whiteboard': {
          setActiveModal({ type: 'campus_popup', content: getLabWhiteboardContent(gameStore.state) });
          break;
        }
        case 'campus_lab_pc': {
          setActiveModal({ type: 'campus_popup', content: getDimasLabContent(state) });
          break;
        }
        case 'campus_boga_board': {
          setActiveModal({ type: 'campus_popup', content: getTataBogaPopupContent('board', state) });
          break;
        }
        case 'campus_boga_pantry': {
          setActiveModal({ type: 'campus_popup', content: getTataBogaPopupContent('pantry', state) });
          break;
        }
        case 'campus_boga_cook': {
          setActiveModal({ type: 'campus_popup', content: getTataBogaPopupContent('cook', state) });
          break;
        }
        case 'campus_seni_gallery': {
          setActiveModal({ type: 'campus_popup', content: getSeniStudioPopupContent('gallery', state) });
          break;
        }
        case 'campus_seni_sink': {
          setActiveModal({ type: 'campus_popup', content: getSeniStudioPopupContent('sink', state) });
          break;
        }
        case 'campus_seni_paint': {
          setActiveModal({ type: 'campus_popup', content: getSeniStudioPopupContent('paint', state) });
          break;
        }
        case 'warteg_order':
          setActiveModal({ type: 'vendor', vendor: 'warteg' });
          break;
        case 'warkop_order':
          setActiveModal({ type: 'vendor', vendor: 'warkop' });
          break;
        case 'cafe_counter':
          setActiveModal({ type: 'vendor', vendor: 'kafe' });
          break;
        case 'pray':
          gameStore.prayAtMasjid();
          break;
        case 'masjid_sleep': {
          const res = gameStore.sleepEmergency('masjid');
          if (!res.ok) gameStore.notify(res.message, 'warning');
          break;
        }
        case 'remote_work':
          setActiveModal({ type: 'remote_work' });
          break;
        case 'office_work':
          setActiveModal({ type: 'office_work', source: 'kantor' });
          break;
        case 'office_coffee':
          gameStore.drinkOfficeCoffee();
          break;
        case 'nawa_reception': {
          if (state.phase < 3) {
            gameStore.notify(
              'Resepsionis Nawa Corp: "Selamat datang! Area Ruang Kerja & Ruangan Bos khusus karyawan mulai Fase 3 (Pasca-Lulus). Sebelum lulus, kamu bisa mampir di Lobby atau cari proyek di Co-Working!"',
              'info'
            );
          } else {
            gameStore.notify(
              'Resepsionis Nawa Corp: "Selamat datang di Nawa Corp! Pintu kiri menuju Ruang Kerja & Pantry, pintu kanan menuju Ruangan Bos Pak Hendra (jam kantor Sen–Jum 08:00–17:00)."',
              'info'
            );
          }
          break;
        }
        case 'nawa_boss_desk': {
          const kpi = Math.round(state.careerKpiAvg ?? 75);
          const lvl = state.careerLevel ?? 1;
          gameStore.notify(
            `Meja Direksi Nawa Corp • Level Karier ${lvl} | Rata-rata KPI: ${kpi}/100. Jaga disiplin jam kerja & ngobrol dengan Pak Hendra untuk bonus evaluasi!`,
            'info'
          );
          break;
        }
        case 'klinik_24_jam':
          setActiveModal({ type: 'klinik_24_jam' });
          break;
        case 'bathroom':
          setActiveModal({ type: 'bathroom' });
          break;
        case 'fridge':
          setActiveModal({ type: 'fridge' });
          break;
        case 'stove':
          setActiveModal({ type: 'stove' });
          break;
        case 'toggle_fan':
          gameStore.toggleRoomFan();
          break;
        case 'toggle_lamp':
          gameStore.toggleRoomLamp();
          break;
        case 'water_plant':
          gameStore.waterRoomPlant();
          break;
        case 'check_clock': {
          const hh = String(state.hour).padStart(2, '0');
          const mm = String(state.minute).padStart(2, '0');
          const curfew =
            state.kosTier === 1 ? 'Jam malam 22:00' : state.kosTier === 2 ? 'Jam malam 23:00' : 'Akses 24 jam';
          gameStore.notify(`🕒 Sekarang pukul ${hh}:${mm} (${curfew}).`, 'info');
          break;
        }
        case 'check_calendar': {
          const dayNames = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
          const dName = dayNames[state.dayOfWeek] || 'Hari ini';
          const rentLeft = Math.max(0, 14 - ((state.totalDaysPlayed - 1) % 14));
          gameStore.notify(
            `📅 ${dName}, Bulan ${state.month} • Tagihan kos berikutnya ±${rentLeft} hari lagi.`,
            'info'
          );
          break;
        }
        case 'sit':
          if (activeInteraction.label === 'Berdiri') {
            bridgeRef.current?.standUp();
          } else {
            bridgeRef.current?.sitOnFurniture(activeInteraction.targetId);
          }
          break;
      }
    }
  }, [activityBanner, currentLoc, miniGame, startClassMiniGame, state]);

  const handleActionPress = useCallback(() => {
    executeInteraction(activeInteraction);
  }, [activeInteraction, executeInteraction]);

  const formatActionShortLabel = useCallback((item: ActiveInteraction): string => {
    if (item.kind === 'portal') {
      const portal = currentLoc.portals.find((p) => p.id === item.targetId);
      const byTarget: Record<string, string> = {
        active_kos: 'Masuk Kos',
        kos_tier1: 'Masuk Kamar',
        kos_tier1_common: 'Ke R. Bersama',
        kos_tier2_common: 'Ke R. Tamu',
        kos_tier2_room_door: 'Masuk Kamar',
        kos_tier3_common: 'Ke Lobby Cave',
        kos_tier3_room_door: 'Naik Lift',
        kos_ci_popon_portal: 'Masuk Kos T2',
        kos_mewah_portal: 'Masuk Cave',
        warteg: 'Masuk Warteg',
        warkop: 'Masuk Warkop',
        toko_serba_ada: 'Warung',
        ojol_menu: 'Naik Ojol',
        pasar_duren: 'Toko Duren',
        kafe: 'Masuk Kafe',
        taman_santai: 'Gazebo',
        campus_hallway: 'Masuk Kampus',
        campus_classroom: 'Masuk R. Teori',
        campus_lab: 'Masuk Lab',
        campus_tata_boga: 'Lab Dapur',
        campus_seni: 'Studio Seni & Desain',
        campus_dosen_door: 'R. Dosen',
        ruko_fotokopi: 'Fotokopi',
        klinik: 'Masuk Klinik',
        masjid: 'Masuk Masjid',
        kantor: 'Masuk Kantor',
        coworking_hub: 'Co-Working',
        kantin_kantor: 'Kantin',
        bank_atm: 'Bank / ATM',
        gang_kos: 'Ke Gang Kos',
        area_kafe: 'Ke Jl. Kafe',
        area_kampus: 'Ke Kampus',
        area_pasar: 'Ke Pasar',
        area_kantor: 'Ke Kantor',
      };
      if (portal && byTarget[portal.target]) return byTarget[portal.target];
      return item.label.replace(/^[←→\s]+|[←→\s]+$/g, '').slice(0, 18);
    }
    if (item.kind === 'npc') {
      const cleanName = item.label.replace(/^Ngobrol:\s*/i, '').trim();
      return cleanName.length <= 12 ? `Ngobrol ${cleanName}` : cleanName.slice(0, 16);
    }
    if (item.kind === 'animal') {
      const shortAnimal: Record<string, string> = {
        oyen: 'Elus Oyen',
        misty: 'Elus Misty',
        jago: 'Si Jago',
        cupang: 'Ikan Cupang',
        lovebird: 'Lovebird',
      };
      return shortAnimal[item.targetId] || 'Interaksi';
    }
    if (item.label === 'Berdiri') return 'Berdiri';
    if (/tidur|kasur/i.test(item.label)) return 'Tidur';
    if (/belajar|meja/i.test(item.label)) return 'Belajar';
    if (/lemari|baju/i.test(item.label)) return 'Lemari';
    if (/mandi|kamar mandi/i.test(item.label)) return 'Mandi';
    if (/masak|kompor|dapur/i.test(item.label)) return 'Masak';
    if (/duduk|kursi|sofa|bangku/i.test(item.label)) return 'Duduk';
    return item.label.slice(0, 16);
  }, [currentLoc]);

  // Desktop keyboard shortcuts: E / Space for Action, H for Smartphone, ESC / P for Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenMode !== 'play' || !state.started || activeCutscene || storyBusy) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (miniGame) {
        if (e.key === 'Escape') setMiniGame(null);
        return;
      }
      if (activeHealthPracticum) {
        if (e.key === 'Escape') setActiveHealthPracticum(null);
        return;
      }
      if (healthPracticumOpen) {
        if (e.key === 'Escape') setHealthPracticumOpen(false);
        return;
      }
      if (
        joggingOpen ||
        Boolean(ojolOrder) ||
        Boolean(suitNpc) ||
        Boolean(mosquitoGame) ||
        pasarKagetOpen ||
        Boolean(activeAnimalId) ||
        Boolean(sanajekTransition)
      ) {
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        if (!phoneOpen && !wardrobeOpen && !activeModal && !phoneTutorialActive) {
          e.preventDefault();
          soundFX.tap();
          if (isPaused) {
            bridgeRef.current?.resumeGame();
          } else {
            bridgeRef.current?.pauseGame();
          }
        }
        return;
      }
      if (e.key === 'Escape') {
        if (phoneOpen) {
          setPhoneOpen(false);
          if (phoneTutorialActive) {
            gameStore.completePhoneTutorial();
          } else {
            gameStore.onPhoneClosed();
          }
          return;
        }
        if (guideOpen) {
          setGuideOpen(false);
          return;
        }
        if (bagOpen) {
          setBagOpen(false);
          return;
        }
        if (wardrobeOpen) {
          setWardrobeOpen(false);
          return;
        }
        if (activeModal) {
          const isFirstIntro =
            activeModal.type === 'npc' && !gameStore.hasMetNpc(activeModal.npcId);
          if (activeModal.type !== 'dialogue_node' && !isFirstIntro) {
            setActiveModal(null);
          }
          return;
        }
        if (phoneTutorialActive) return;
        e.preventDefault();
        soundFX.tap();
        if (isPaused) {
          bridgeRef.current?.resumeGame();
        } else {
          bridgeRef.current?.pauseGame();
        }
        return;
      }
      if (isPaused) return;
      if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        if (!phoneOpen && !bagOpen && !guideOpen && !wardrobeOpen && !activeModal && !phoneTutorialActive) {
          e.preventDefault();
          handleActionPress();
        }
      } else if (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I') {
        if (activeModal || phoneTutorialActive) return;
        e.preventDefault();
        soundFX.tap();
        setPhoneOpen(false);
        setGuideOpen(false);
        setWardrobeOpen(false);
        setBagOpen((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        if (activeModal) return;
        setBagOpen(false);
        setGuideOpen(false);
        setWardrobeOpen(false);
        if (phoneOpen) {
          setPhoneOpen(false);
          if (phoneTutorialActive) {
            gameStore.completePhoneTutorial();
          } else {
            gameStore.onPhoneClosed();
          }
        } else {
          setPhoneInitial(
            phoneTutorialActive ? { tab: 'wasap', chatNpc: 'ayah' } : {}
          );
          setPhoneOpen(true);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        if (activeModal || phoneTutorialActive) return;
        e.preventDefault();
        setBagOpen(false);
        setGuideOpen(false);
        setWardrobeOpen(false);
        if (phoneOpen && phoneInitial.tab === 'peta') {
          setPhoneOpen(false);
          gameStore.onPhoneClosed();
        } else {
          setPhoneInitial({ tab: 'peta' });
          setPhoneOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenMode, isPaused, activeCutscene, storyBusy, phoneTutorialActive, state.started, phoneOpen, bagOpen, guideOpen, phoneInitial.tab, wardrobeOpen, activeModal, miniGame, joggingOpen, activeHealthPracticum, healthPracticumOpen, ojolOrder, suitNpc, mosquitoGame, pasarKagetOpen, activeAnimalId, sanajekTransition, handleActionPress]);

  const toggleMute = () => {
    const nextMuted = !muted;
    soundFX.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      soundFX.unlockAudio();
      soundFX.tap();
    }
  };

  const MiniStat = ({
    label,
    value,
    icon,
    color,
    pulse,
    overrideBarColor,
  }: {
    label: string;
    value: number;
    icon: React.ReactNode;
    color: string;
    pulse?: boolean;
    overrideBarColor?: boolean;
  }) => (
    <div
      className={`flex items-center gap-1 text-[10px] font-bold text-[#FFF7E8] ${pulse ? 'animate-pulse' : ''}`}
      title={`${label}: ${value}/100`}
    >
      <span className="shrink-0">{icon}</span>
      <div className="w-5 sm:w-8 h-1.5 rounded-full bg-[#2B1B13]/85 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${value}%`,
            backgroundColor: overrideBarColor ? color : value < 25 ? '#E05A47' : color,
          }}
        />
      </div>
      <span className="tabular-nums text-[9.5px] text-[#F2DEC2]">{value}</span>
    </div>
  );

  const showDesktopSidebar = canShowSidebar && state.started && screenMode === 'play' && sidebarOpen;
  const showSidebarToggleFab =
    canShowSidebar && state.started && screenMode === 'play' && !sidebarOpen;

  return (
    <div className="w-full h-[100dvh] bg-[#231914] flex items-center justify-center overflow-hidden overscroll-none relative">
      {showSidebarToggleFab && (
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Tampilkan panel samping"
          title="Tampilkan panel samping"
          className="fixed left-2 top-1/2 -translate-y-1/2 z-40 px-2 py-2.5 rounded-r-xl rounded-l-md bg-[#2E211B]/95 hover:bg-[#3F2E26] border border-[#5D4334] text-[#FFF5E4] text-[11px] font-bold shadow-lg flex flex-col items-center gap-1 transition-colors cursor-pointer"
        >
          <span>▶</span>
          <span className="[writing-mode:vertical-rl] tracking-wide text-[10px]">Panel</span>
        </button>
      )}
      <div
        className={`w-full h-full flex items-center justify-center max-w-full ${
          showDesktopSidebar ? 'gap-3 pl-3 pr-0' : 'gap-0 px-0'
        }`}
      >
        {/* Desktop Cozy Side Guide Panel (landscape >=1024px, active gameplay, toggleable) */}
        {showDesktopSidebar && (
        <aside className="sak-desktop-sidebar flex flex-col w-[300px] max-h-[820px] h-[94dvh] rounded-3xl bg-[#2E211B] border border-[#5D4334] p-5 text-[#F5E6D0] justify-between shrink-0 overflow-y-auto cozy-scroll">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold text-[#FFF5E4] leading-tight">Simulasi Anak Kos</h1>
                <p className="text-xs text-[#CBB295] mt-1">
                  2.5D Isometric Cozy Life Simulation
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Sembunyikan panel samping"
                title="Sembunyikan panel (Full layar)"
                className="shrink-0 px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10.5px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>◀</span>
                <span>Full</span>
              </button>
            </div>

            {state.started ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#3A2A22] border border-[#5D4334]/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#F0B462]">
                      {PROGRESSION.phases[state.phase - 1].title}
                    </p>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-[#4E382C] text-[#FFE0A3] shrink-0">
                      {state.graduated
                        ? `Thn ${state.careerYear} · Q${state.careerQuarter}`
                        : getAcademicProgress(state.classesAttended).shortLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#E5D3BC] leading-relaxed">
                    {PROGRESSION.phases[state.phase - 1].goal}
                  </p>
                  {state.graduated && (
                    <p className="text-[11px] font-semibold text-[#A9DFB4] pt-0.5 tabular-nums">
                      {getCareerRank(state.careerLevel).title} &middot; Slip Jumat: {formatRupiah(state.weeklyPendingSalary)}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-xs">
                  <p className="font-bold text-[#FFF5E4]">Lokasi Saat Ini</p>
                  <p className="text-[#D9C2A7]">
                    {currentLoc.name} · {currentLoc.subtitle}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-bold text-[#FFF5E4]">
                    Warga di Sekitar ({npcsHere.length})
                  </p>
                  {npcsHere.length === 0 ? (
                    <p className="text-[#A89077]">Tidak ada NPC di lokasi ini jam sekarang.</p>
                  ) : (
                    <ul className="space-y-1 text-[#D9C2A7]">
                      {npcsHere.map(({ npc, slot }) => (
                        <li key={npc.id} className="truncate">
                          <span className="font-semibold text-[#FFF5E4]">{npc.name}</span> —{' '}
                          {slot.activity}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#D9C2A7] leading-relaxed">
                Rancang karakter mahasiswa perantau pilihanmu, kelola tabungan Rp600.000, hadiri
                kelas reguler, bangun relasi dengan 13 NPC, hingga lulus dan wujudkan kemitraan
                bisnis!
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#5D4334]/70 space-y-2 text-xs text-[#CBB295]">
            <p className="font-bold text-[#FFF5E4]">Kontrol Desktop</p>
            <div className="grid grid-cols-2 gap-y-1">
              <span>WASD / Panah</span>
              <span className="text-right text-[#FFF5E4]">Jalan 4 Arah</span>
              <span>E / Spasi</span>
              <span className="text-right text-[#FFF5E4]">Tombol Aksi</span>
              <span>H</span>
              <span className="text-right text-[#FFF5E4]">Buka HP</span>
            </div>

            {isDevModeEnabled() && (
              <div className="pt-3 border-t border-[#5D4334]/60 space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#F0B462]">
                  Dev Tester Karier
                </p>
                <button
                  type="button"
                  onClick={() => setDevCareerTesterOpen(true)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#274159] hover:bg-[#31506E] border border-[#7EB2DD] text-[#FFF5E4] text-[11px] font-bold text-left transition-colors cursor-pointer"
                >
                  🚀 Langsung Kerja (Atur IPK &amp; Jurusan)
                </button>

                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#F0B462] pt-1">
                  Dev Preview CG
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {(['cg1', 'cg2', 'cg3', 'cg4a', 'cg4b', 'cg5'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => playCutscene(id)}
                      className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10.5px] font-bold uppercase transition-colors"
                    >
                      {id}
                    </button>
                  ))}
                </div>

                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#F0B462] pt-1">
                  Dev Story &amp; Dialog
                </p>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveModal({ type: 'dialogue_node', nodeId: 'debug_cg3_story' })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10.5px] font-bold text-left transition-colors"
                  >
                    Tes Dialog → CG3
                  </button>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => gameStore.resetPhoneTutorialForDebug()}
                      className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10px] font-bold transition-colors"
                    >
                      Reset HP Tut
                    </button>
                    <button
                      type="button"
                      onClick={() => gameStore.resetMetNpcsForDebug()}
                      className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10px] font-bold transition-colors"
                    >
                      Reset Kenalan
                    </button>
                  </div>

                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#F0B462] pt-1">
                    Dev Family Arc
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['cg2', 'cg3', 'cg5'] as const).map((arcId) => (
                      <button
                        key={arcId}
                        type="button"
                        onClick={() => gameStore.triggerFamilyArcForDebug(arcId)}
                        className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10px] font-bold uppercase transition-colors"
                      >
                        Arc {arcId}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => gameStore.forceMonthlyCycleForDebug()}
                      className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10px] font-bold transition-colors"
                    >
                      +1 Siklus Bln
                    </button>
                    <button
                      type="button"
                      onClick={() => gameStore.resetFamilyArcForDebug()}
                      className="px-2 py-1 rounded-lg bg-[#3A2A22] hover:bg-[#4D382D] border border-[#6E5140] text-[#FFF5E4] text-[10px] font-bold transition-colors"
                    >
                      Reset Arc
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
        )}

        {/* Primary Responsive Game Viewport (Portrait & Landscape) */}
        <main
          data-orientation-mode={orientationMode}
          className="sak-game-shell relative w-full h-[100dvh] sm:w-auto sm:h-[96dvh] sm:aspect-[9/16] sm:max-h-[860px] sm:rounded-[30px] sm:border-4 sm:border-[#5D4334] sm:shadow-2xl overflow-hidden bg-[#2B201A]"
        >
          {/* Dismissible warning banner for Threads / Instagram / Facebook / Line in-app WebViews */}
          {inAppBannerVisible && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute left-2.5 right-2.5 z-50 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#3D2518]/95 border border-[#E5A95E]/70 text-[#FFF5E4] shadow-lg backdrop-blur-xs"
              style={{ top: 'max(env(safe-area-inset-top, 0px), 8px)' }}
            >
              <p className="text-[11px] leading-snug font-medium">
                Biar nggak sering ke-reset di HP, buka link ini langsung di{' '}
                <span className="font-bold text-[#FFD98E]">Safari / Chrome</span> ya!
              </p>
              <button
                type="button"
                aria-label="Tutup peringatan browser"
                onClick={() => {
                  SaveManager.dismissInAppBanner();
                  setInAppBannerVisible(false);
                }}
                className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center text-xs font-bold text-[#FFE8C2] shrink-0 cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}

          {/* Always-mounted Phaser Canvas (boots into TitleScene first!) */}
          <PhaserGameCanvas
            onBridgeReady={(bridge) => {
              bridgeRef.current = bridge;
            }}
            onTitleContinue={() => {
              gameStore.continueSavedGame();
              SaveManager.markPlayingSession(true);
              setScreenMode('play');
              setIsPaused(false);
              bridgeRef.current?.startGameplay();
            }}
            onTitleStartNew={() => {
              bridgeRef.current?.openCharacterCreator();
              setScreenMode('create');
              setIsPaused(false);
            }}
            onAudioToggle={(nextMuted) => setMuted(nextMuted)}
            onPauseChange={(paused) => setIsPaused(paused)}
            onOpenCredits={() => setCreditsOpen(true)}
            onWorldLoadChange={(loading, progress) => {
              setWorldLoading(loading);
              setWorldLoadProgress(progress);
            }}
            onReturnToTitle={() => {
              if (gameStore.state.started) {
                gameStore.saveToStorage();
              }
              SaveManager.markPlayingSession(false);
              setPhoneOpen(false);
              setWardrobeOpen(false);
              setCreditsOpen(false);
              setActiveModal(null);
              setMiniGame(null);
              setIsPaused(false);
              setWorldLoading(false);
              gameStore.resetToTitle();
              setScreenMode('title');
            }}
          />

          {/* Cozy loading overlay while Phaser finishes loading active map assets (never shows bare brown void) */}
          {screenMode === 'play' && worldLoading && !activeCutscene && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 bg-[#2B201A]/95 text-[#FFF8EC] backdrop-blur-xs">
              <div className="w-full max-w-[260px] rounded-2xl bg-[#3D2B20]/95 border border-[#C9A77F]/50 px-5 py-5 shadow-xl text-center">
                <div className="font-display font-bold text-base tracking-wide text-[#FFE9B8] mb-1">
                  Menyiapkan Kota Nawasena...
                </div>
                <p className="text-[11px] text-[#E6D3BC]/90 mb-3.5">
                  Memuat peta &amp; karakter di sekitar kos
                </p>
                <div className="w-full h-2.5 rounded-full bg-[#241913] border border-[#8E6A4E]/50 overflow-hidden mb-1.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#E69A4C] to-[#F9D276] transition-all duration-200"
                    style={{ width: `${Math.max(8, Math.min(100, Math.round(worldLoadProgress * 100)))}%` }}
                  />
                </div>
                <div className="text-[11px] font-semibold tabular-nums text-[#F8D38C]">
                  {Math.max(8, Math.min(100, Math.round(worldLoadProgress * 100)))}%
                </div>
                {worldLoadSlow && (
                  <div className="mt-3 pt-3 border-t border-[#C9A77F]/25 space-y-2">
                    <p className="text-[10px] leading-relaxed text-[#E6D3BC]/85">
                      Koneksi agak lambat atau dibatasi in-app browser. Coba tunggu sebentar, atau buka di Chrome/Safari jika macet.
                    </p>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="px-3.5 py-1.5 rounded-xl bg-[#D97736] hover:bg-[#E58645] active:scale-95 text-xs font-bold text-[#FFF8EC] shadow transition"
                    >
                      Muat Ulang
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Crisp HiDPI React Title Menu Overlay (sits over Phaser animated logo + backdrop) */}
          {screenMode === 'title' && (
            <TitleMenuOverlay
              onContinue={() => {
                gameStore.continueSavedGame();
                SaveManager.markPlayingSession(true);
                setScreenMode('play');
                setIsPaused(false);
                bridgeRef.current?.startGameplay();
              }}
              onStartNew={() => {
                bridgeRef.current?.openCharacterCreator();
                setScreenMode('create');
                setIsPaused(false);
              }}
              onAudioToggle={(nextMuted) => setMuted(nextMuted)}
              onControlModeChange={(mode) => setControlMode(mode)}
              onOpenCredits={() => setCreditsOpen(true)}
              onOpenDevCareerTester={
                isDevModeEnabled() ? () => setDevCareerTesterOpen(true) : undefined
              }
            />
          )}

          {/* Crisp HiDPI React Pause Menu Overlay */}
          <PauseMenuOverlay
            open={screenMode === 'play' && isPaused}
            onResume={() => {
              bridgeRef.current?.resumeGame();
              setIsPaused(false);
            }}
            onReturnToTitle={() => {
              if (gameStore.state.started) {
                gameStore.saveToStorage();
              }
              SaveManager.markPlayingSession(false);
              bridgeRef.current?.returnToTitle();
              setPhoneOpen(false);
              setBagOpen(false);
              setGuideOpen(false);
              setStorageBoxOpen(false);
              setWardrobeOpen(false);
              setCreditsOpen(false);
              setActiveModal(null);
              setMiniGame(null);
              setIsPaused(false);
              gameStore.resetToTitle();
              setScreenMode('title');
            }}
            onOpenCredits={() => setCreditsOpen(true)}
            onControlModeChange={(mode) => setControlMode(mode)}
            onOpenDevCareerTester={
              isDevModeEnabled() ? () => setDevCareerTesterOpen(true) : undefined
            }
          />

          {/* Character Creator overlay when starting a New Game */}
          {screenMode === 'create' && (
            <div className="absolute inset-0 z-40">
              <CharacterCreator
                mode="create"
                initialName={state.playerName}
                initialAppearance={state.appearance}
                ownedOutfits={state.ownedOutfits}
                hasSavedGame={gameStore.hasSavedGame()}
                onContinueSaved={() => {
                  gameStore.continueSavedGame();
                  SaveManager.markPlayingSession(true);
                  setScreenMode('play');
                  setIsPaused(false);
                  bridgeRef.current?.startGameplay();
                }}
                onBackToTitle={() => {
                  bridgeRef.current?.returnToTitle();
                  setScreenMode('title');
                  setIsPaused(false);
                }}
                onConfirm={(name, appearance, majorId, playerBirthday) => {
                  gameStore.startNewGame(name, appearance, majorId, playerBirthday);
                  SaveManager.markPlayingSession(true);
                  gameStore.saveToStorage();
                  setScreenMode('play');
                  setIsPaused(false);
                  bridgeRef.current?.startGameplay();
                  playCutscene('cg1', () => {
                    gameStore.markIntroSeen();
                    gameStore.saveToStorage();
                    if (!SaveManager.hasSeenControlChoice()) {
                      setShowControlPicker(true);
                    }
                  });
                }}
              />
            </div>
          )}

          {screenMode === 'play' && state.started && (
            <>
              {/* STREAMLINED 2-ROW TOP HUD + INTERACTIVE OBJECTIVE COMPASS */}
              <div
                style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 10px)' }}
                className={`sak-hud-top sak-hud-top-stack hud-safe-top pointer-events-none absolute top-0 left-0 right-0 z-20 px-2.5 pb-1.5 flex flex-col gap-1 transition-opacity ${isPaused ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
              >
                {/* Row 1: Clock + +1j + Inline Area Name + Audio & Pause */}
                <div className="sak-hud-bar-main pointer-events-auto flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-[#5B3D2A]/92 border border-[#C9A77F]/65 shadow-md backdrop-blur-xs text-[#FFF8EC]">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <Calendar className="w-3.5 h-3.5 text-[#F8D38C] shrink-0" />
                    <span className="font-display font-semibold text-xs tracking-wide tabular-nums whitespace-nowrap">
                      {formatClock(state)}
                    </span>
                    {isAutoPaused && !isManualPaused && (
                      <span
                        className="px-1 py-0.5 rounded bg-black/25 text-[#F8D38C] text-[9px] font-bold leading-none whitespace-nowrap shrink-0"
                        title="Jam dunia dijeda otomatis selama menu/dialog terbuka"
                      >
                        Jeda
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={storyBusy || phoneTutorialActive}
                      onClick={() => {
                        if (storyBusy || phoneTutorialActive) return;
                        soundFX.tap();
                        gameStore.advanceTime(1);
                      }}
                      className={`h-6 px-2 rounded-md text-[#3B2314] text-[10px] font-extrabold whitespace-nowrap flex items-center gap-0.5 shrink-0 transition-transform ${
                        storyBusy || phoneTutorialActive
                          ? 'bg-[#A68362]/60 opacity-50 cursor-not-allowed'
                          : 'bg-[#E59843] hover:bg-[#D18331] active:scale-95'
                      }`}
                      title="Majukan waktu 1 jam"
                    >
                      <Clock className="w-2.5 h-2.5" />
                      +1j
                    </button>
                    <span className="text-[#C9A77F]/60 text-[10px] select-none shrink-0" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className="text-[11px] font-semibold text-[#F6E5CC] truncate min-w-0"
                      title={currentLoc.name}
                    >
                      {currentLoc.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="w-9 h-9 rounded-lg bg-[#4A3123]/85 hover:bg-[#3B251A] active:scale-95 text-[#F2DEC2] flex items-center justify-center transition-all"
                      aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
                      title={muted ? 'Nyalakan suara' : 'Matikan suara'}
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        bridgeRef.current?.pauseGame();
                      }}
                      className="w-9 h-9 rounded-lg bg-[#C96A2B] hover:bg-[#B45C22] active:scale-95 text-white flex items-center justify-center shadow-xs transition-all"
                      aria-label="Jeda game"
                      title="Pause (ESC / P)"
                    >
                      <Pause className="w-4 h-4 fill-white" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Compact Vitals (Energi/Lapar/Mood/Kebersihan) + Period & Unified Kuota/Token Utility Button */}
                <div className="sak-hud-bar-stats flex flex-wrap items-center justify-between gap-x-1 gap-y-1 px-0.5">
                  <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-1 rounded-lg bg-[#4A3123]/85 border border-[#C9A77F]/45 backdrop-blur-xs shadow-sm max-w-full">
                    <MiniStat
                      label="Energi"
                      value={state.energy}
                      color="#98C964"
                      pulse={state.energy < 20}
                      icon={<Zap className="w-3 h-3 text-[#F6D365] fill-[#F6D365]" />}
                    />
                    <MiniStat
                      label="Lapar"
                      value={state.hunger}
                      color="#A6CF6B"
                      pulse={state.hunger < 20}
                      icon={<Utensils className="w-3 h-3 text-[#E8EEF2]" />}
                    />
                    <MiniStat
                      label="Mood"
                      value={state.mood}
                      color="#8EC76E"
                      icon={<Smile className="w-3 h-3 text-[#FAD16B]" />}
                    />
                    {(() => {
                      const hy = typeof state.hygiene === 'number' ? state.hygiene : 100;
                      const hyColor =
                        hy >= 75
                          ? '#38BDF8'
                          : hy >= 40
                            ? '#8EC76E'
                            : hy >= 15
                              ? '#F59E0B'
                              : '#E05A47';
                      return (
                        <MiniStat
                          label="Kebersihan"
                          value={hy}
                          color={hyColor}
                          overrideBarColor
                          pulse={hy < 15}
                          icon={
                            <Droplets
                              className="w-3 h-3"
                              style={{ color: hyColor }}
                            />
                          }
                        />
                      );
                    })()}
                  </div>

                  {/* Right Status Cluster: Dual Wallet (Cash | ATM) + Unified Kuota & Token + Semester/Period */}
                  <div className="pointer-events-auto flex items-center gap-1 shrink-0">
                    {(() => {
                      const { cash, bankBalance } = getWalletBalances(state);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setPhoneInitial({ tab: 'dompet', dompetSubTab: 'keuangan' });
                            setPhoneOpen(true);
                          }}
                          title={`Cash: ${formatRupiah(cash)} · ATM: ${formatRupiah(bankBalance)} (Ketuk untuk buka Dompet & Tarik Tunai)`}
                          aria-label="Saldo Cash dan ATM"
                          className="min-h-[28px] px-2 py-0.5 rounded-lg border bg-[#4A3123]/88 border-[#C9A77F]/50 hover:bg-[#5A3D2C] text-[#F6E5CC] text-[9.5px] font-extrabold tabular-nums shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
                        >
                          <span className="inline-flex items-center gap-0.5 text-[#A7E3B8]">
                            <Banknote className="w-3 h-3 shrink-0" />
                            <span>{formatCompactRupiah(cash)}</span>
                          </span>
                          <span className="opacity-45" aria-hidden="true">|</span>
                          <span className="inline-flex items-center gap-0.5 text-[#9BD4F5]">
                            <CreditCard className="w-3 h-3 shrink-0" />
                            <span>{formatCompactRupiah(bankBalance)}</span>
                          </span>
                        </button>
                      );
                    })()}

                    {(() => {
                      const onFreeWifi = hasFreeWifi(state.location, state.kosTier);
                      const elecIncluded = hasIncludedElectricity(state.kosTier);
                      const lowQuota = !onFreeWifi && state.internetQuota <= 20;
                      const zeroQuota = !onFreeWifi && state.internetQuota === 0;
                      const lowToken = !elecIncluded && state.electricityToken <= 20;
                      const zeroToken = !elecIncluded && state.electricityToken === 0;
                      const anyZero = zeroQuota || zeroToken;
                      const anyLow = lowQuota || lowToken || isTokenLowInRoom;

                      return (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setPhoneInitial({ tab: 'dompet', dompetSubTab: 'kuota' });
                            setPhoneOpen(true);
                          }}
                          title={`Kuota: ${onFreeWifi ? 'WiFi Gratis' : `${state.internetQuota}%`} · Listrik: ${elecIncluded ? 'Included' : `${state.electricityToken}%`} (Ketuk untuk isi ulang)`}
                          aria-label="Status Kuota Internet dan Token Listrik"
                          className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[9.5px] font-extrabold tabular-nums shadow-sm flex items-center gap-1.5 active:scale-95 transition-all ${
                            anyZero
                              ? 'bg-[#A62E22]/95 border-[#FFB4A9] text-white animate-pulse'
                              : anyLow
                                ? 'bg-[#C45E1A]/92 border-[#FFD2A6] text-[#FFF8F0] animate-pulse'
                                : 'bg-[#4A3123]/85 border-[#C9A77F]/45 text-[#F6E5CC] hover:bg-[#5A3D2C]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-0.5">
                            {zeroQuota ? (
                              <WifiOff className="w-3 h-3 shrink-0" />
                            ) : (
                              <Wifi
                                className={`w-3 h-3 shrink-0 ${onFreeWifi ? 'text-[#8BD9A8]' : ''}`}
                              />
                            )}
                            <span>{onFreeWifi ? 'WiFi' : `${state.internetQuota}%`}</span>
                          </span>
                          <span className="opacity-45" aria-hidden="true">|</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Zap className="w-3 h-3 shrink-0 text-[#FAD16B] fill-[#FAD16B]" />
                            <span>{elecIncluded ? '∞' : `${state.electricityToken}%`}</span>
                          </span>
                        </button>
                      );
                    })()}

                    {(() => {
                      const acad = getAcademicProgress(state.classesAttended);
                      const periodLabel = state.graduated
                        ? `Thn ${state.careerYear}·Q${state.careerQuarter}`
                        : `${acad.shortLabel.replace(' · ', '·')}${acad.isUas ? ' UAS' : ''}`;
                      return (
                        <div
                          className={`hidden min-[390px]:flex items-center min-h-[28px] px-2 py-0.5 rounded-lg border text-[9.5px] font-extrabold whitespace-nowrap shadow-sm shrink-0 ${
                            state.graduated
                              ? 'bg-[#2C4C66]/88 border-[#8AC0E8]/55 text-[#E8F5FF]'
                              : acad.isUas
                                ? 'bg-[#8F3224]/92 border-[#F5B09E]/60 text-[#FFF4F0]'
                                : 'bg-[#634029]/88 border-[#E3BE8D]/55 text-[#FFE5B4]'
                          }`}
                        >
                          {periodLabel}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Row 3: Collapsible Interactive Objective Compass & New-Player Guide */}
                <ObjectiveGuideBar
                  state={state}
                  phoneTutorialActive={phoneTutorialActive}
                  open={guideOpen}
                  onOpenChange={setGuideOpen}
                  onQuickAction={(action: GuideQuickAction) => {
                    if (action === 'open_bag') {
                      setBagOpen(true);
                    } else if (action === 'open_peta') {
                      setPhoneInitial({ tab: 'peta' });
                      setPhoneOpen(true);
                    } else if (action === 'open_sanajek') {
                      setPhoneInitial({ tab: 'sanajek' });
                      setPhoneOpen(true);
                    } else if (action === 'open_wasap') {
                      setPhoneInitial({
                        tab: 'wasap',
                        chatNpc: phoneTutorialActive ? 'ayah' : null,
                      });
                      setPhoneOpen(true);
                    } else if (action === 'open_dompet') {
                      setPhoneInitial({ tab: 'dompet', dompetSubTab: 'keuangan' });
                      setPhoneOpen(true);
                    } else if (action === 'open_dompet_kuota') {
                      setPhoneInitial({ tab: 'dompet', dompetSubTab: 'kuota' });
                      setPhoneOpen(true);
                    } else if (action === 'open_kampus_ukt') {
                      setPhoneInitial({ tab: 'kampus', kampusSubTab: 'ukt' });
                      setPhoneOpen(true);
                    }
                  }}
                />
              </div>

              {/* Floating Toast Notifications (positioned cleanly right below compact HUD) */}
              {gameStore.toasts.length > 0 && (
                <div
                  style={{ top: 'calc(env(safe-area-inset-top, 0px) + 124px)' }}
                  className="sak-toast-stack pointer-events-none absolute left-3 right-3 z-[70] flex flex-col items-center gap-1.5"
                >
                  {gameStore.toasts.map((t) => (
                    <div
                      key={t.id}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg border text-center max-w-[92%] ${
                        t.tone === 'success'
                          ? 'bg-[#3D744E]/95 border-[#B7E3C3] text-white'
                          : t.tone === 'warning'
                            ? 'bg-[#B84A39]/95 border-[#F7C5B8] text-white'
                            : 'bg-[#5D3F2E]/95 border-[#DFC09C] text-[#FFF8EC]'
                      }`}
                    >
                      {t.text}
                    </div>
                  ))}
                </div>
              )}

              {/* Cozy Live Activity Caption (Sleep / Study) */}
              {activityBanner && (
                <div className="pointer-events-none absolute bottom-28 left-4 right-4 z-30 flex justify-center">
                  <div className="w-full max-w-[330px] px-4 py-3 rounded-2xl bg-[#4A3123]/92 border-2 border-[#E3C196] text-[#FFF8EC] shadow-2xl backdrop-blur-xs space-y-1.5">
                    <div className="flex items-center gap-2">
                      {activityBanner.kind === 'sleep' ? (
                        <Moon className="w-4 h-4 text-[#FCE277] shrink-0" />
                      ) : (
                        <Laptop className="w-4 h-4 text-[#9BD9FF] shrink-0" />
                      )}
                      <span className="font-display font-bold text-sm">{activityBanner.title}</span>
                    </div>
                    <p className="text-[11px] text-[#EED9BD]">{activityBanner.subtitle}</p>
                    <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                      <div className="h-full w-full origin-left bg-[#FCE277] rounded-full animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              {/* Floating Joystick Layer (only active in 'floating' control mode; sits at z-10 under HUD/dock z-20) */}
              {controlMode === 'floating' && !isPaused && !activeCutscene && !phoneTutorialActive && !storyBusy && (
                <FloatingJoystick
                  disabled={
                    decorMode ||
                    storyBusy ||
                    Boolean(activityBanner) ||
                    Boolean(miniGame) ||
                    showingKosEvent ||
                    phoneOpen ||
                    bagOpen ||
                    guideOpen ||
                    storageBoxOpen ||
                    wardrobeOpen ||
                    Boolean(activeModal)
                  }
                  onMove={(vec) => bridgeRef.current?.setJoystickVector(vec)}
                />
              )}

              {/* Contextual Morning & Weekend Pills (Kamar Kos & Gang Kos — positioned safely above 44px dock) */}
              {!isPaused &&
                !storyBusy &&
                !activityBanner &&
                !miniGame &&
                !phoneOpen &&
                !bagOpen &&
                !guideOpen &&
                !storageBoxOpen &&
                !wardrobeOpen &&
                !activeModal &&
                !suitNpc &&
                !pasarKagetOpen &&
                !activeAnimalId && (
                  <div
                    style={{ bottom: 'calc(max(env(safe-area-inset-bottom, 0px), 10px) + 56px)' }}
                    className="sak-morning-pills pointer-events-auto absolute left-3 z-20 flex flex-wrap gap-1.5 max-w-[68%]"
                  >
                    {(state.location === 'kos_tier1' ||
                      state.location === 'kos_tier2' ||
                      state.location === 'kos_tier3') &&
                      !state.tidiedRoomToday &&
                      state.hour >= 6 &&
                      state.hour < 9 && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            const res = gameStore.tidyRoomMorning();
                            if (!res.ok) gameStore.notify(res.message, 'warning');
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#4E7A5B]/95 hover:bg-[#3F654B] border border-[#CFEBD7] text-white text-[11px] font-extrabold shadow-lg active:scale-95 transition-all"
                        >
                          🧹 Beresin Kamar (+6 Mood)
                        </button>
                      )}

                    {state.location === 'gang_kos' && gameStore.isPasarKagetOpen() && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setPasarKagetOpen(true);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#C96B36] to-[#E59B38] border-2 border-[#FFF0C2] text-white text-[11px] font-extrabold shadow-lg animate-pulse active:scale-95 transition-all"
                      >
                        🎪 Pasar Kaget Minggu Pagi
                      </button>
                    )}
                  </div>
                )}

              {/* BOTTOM CONTROLS: Thumb-Zone Action Buttons (Right) + 44px Single-Row Utility Dock (Bottom) */}
              <div
                style={{ bottom: 'max(env(safe-area-inset-bottom, 0px), 10px)' }}
                className={`sak-bottom-bar pointer-events-none absolute left-2.5 right-2.5 z-20 flex flex-col gap-2 transition-opacity ${isPaused || storyBusy ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
              >
                {/* Right-Aligned Context Action Buttons (full screen width available, never clipped) */}
                {!decorMode && !activityBanner && !miniGame && !joggingOpen && !activeHealthPracticum && !ojolOrder && !suitNpc && !mosquitoGame && !showingKosEvent && (activeInteraction || secondaryInteraction) && (
                  <div className="sak-action-stack pointer-events-none w-full flex flex-col items-end gap-1.5">
                    {/* Secondary Interaction Button when both a doorway & NPC/animal/furniture are in range */}
                    {secondaryInteraction && (() => {
                      const secPortal =
                        secondaryInteraction.kind === 'portal'
                          ? currentLoc.portals.find((p) => p.id === secondaryInteraction.targetId)
                          : null;
                      const secShop = secPortal ? getShopOpenStatus(secPortal.target, state.hour) : null;
                      const secClosed = Boolean(secShop && !secShop.isOpen);
                      const secLabel = formatActionShortLabel(secondaryInteraction);
                      return (
                        <button
                          type="button"
                          onClick={() => executeInteraction(secondaryInteraction)}
                          aria-label={secondaryInteraction.label}
                          className={`pointer-events-auto min-h-[44px] px-3.5 py-2 rounded-2xl border-2 shadow-lg flex items-center gap-1.5 text-xs font-display font-bold active:scale-95 transition-all cursor-pointer max-w-[min(280px,calc(100vw-24px))] ${
                            secClosed
                              ? 'bg-[#FCE2DD] border-[#B84A39] text-[#8F2A1E]'
                              : secondaryInteraction.kind === 'portal'
                                ? 'bg-[#3F7A53] hover:bg-[#356947] border-[#DDF6E4] text-white'
                                : 'bg-[#FFF5DF] hover:bg-[#FCEAC4] border-[#7A5138] text-[#4A2E1B]'
                          }`}
                        >
                          {secondaryInteraction.kind === 'portal' ? (
                            <DoorOpen className="w-4 h-4 shrink-0" />
                          ) : secondaryInteraction.kind === 'npc' ? (
                            <MessageCircle className="w-4 h-4 shrink-0" />
                          ) : secondaryInteraction.kind === 'animal' ? (
                            <Heart className="w-4 h-4 shrink-0 text-[#D95B5B]" />
                          ) : (
                            <Hand className="w-4 h-4 shrink-0" />
                          )}
                          <span className="truncate">
                            {secClosed && secShop?.label ? `Tutup (${secShop.label})` : secLabel}
                          </span>
                        </button>
                      );
                    })()}

                    {/* Floating Shop Hours Hint (only when shop is closed or has explicit opening hours) */}
                    {activeInteraction && !secondaryInteraction && (() => {
                      const portal =
                        activeInteraction.kind === 'portal'
                          ? currentLoc.portals.find((p) => p.id === activeInteraction.targetId)
                          : null;
                      const shopStatus = portal ? getShopOpenStatus(portal.target, state.hour) : null;
                      if (!shopStatus?.label) return null;
                      const isClosed = !shopStatus.isOpen;
                      return (
                        <div
                          className={`pointer-events-none px-2.5 py-1 rounded-xl border-2 text-[11px] font-bold shadow-md max-w-[244px] whitespace-nowrap truncate ${
                            isClosed
                              ? 'bg-[#FCE2DD] border-[#B84A39] text-[#8F2A1E]'
                              : 'bg-[#FCE277] border-[#6D4832] text-[#4A3123]'
                          }`}
                        >
                          {isClosed ? `Tutup · Buka ${shopStatus.label}` : `Buka ${shopStatus.label}`}
                        </div>
                      );
                    })()}

                    {/* Primary Context-Specific Action Button (dual Desk + Berdiri when seated near a desk) */}
                    {activeInteraction && (() => {
                      const isSeatedWithDesk =
                        activeInteraction.label === 'Berdiri' &&
                        Boolean(activeInteraction.seatedDeskTarget);
                      if (isSeatedWithDesk && activeInteraction.seatedDeskTarget) {
                        const deskTarget = activeInteraction.seatedDeskTarget;
                        const deskShort =
                          deskTarget.action === 'office_work'
                            ? 'Kerja'
                            : deskTarget.action === 'campus_lab_pc'
                              ? 'PC Lab'
                              : deskTarget.action === 'remote_work' ||
                                  state.phase >= 3 ||
                                  Boolean(state.graduated)
                                ? 'Meja Kerja'
                                : 'Meja Belajar';
                        return (
                          <div className="pointer-events-auto flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => executeInteraction(deskTarget)}
                              aria-label={deskTarget.label}
                              className="min-h-[46px] h-[50px] px-3.5 gap-1.5 rounded-2xl border-[3px] shadow-xl flex items-center justify-center transition-all active:scale-95 bg-gradient-to-b from-[#F5A34C] to-[#DE7B2C] border-[#FFF3DA] text-[#FFFDF8] ring-4 ring-[#FCE277]/45 cursor-pointer"
                            >
                              <Hand className="w-4 h-4 shrink-0" />
                              <span className="font-display font-bold text-xs leading-tight whitespace-nowrap">
                                {deskShort}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={handleActionPress}
                              aria-label="Berdiri"
                              className="min-h-[46px] h-[50px] px-3 rounded-2xl border-[2.5px] shadow-lg flex items-center justify-center transition-all active:scale-95 bg-[#FBF4E7] hover:bg-[#F3E5CE] border-[#6D4832] text-[#4A3123] cursor-pointer"
                            >
                              <span className="font-display font-bold text-xs leading-tight whitespace-nowrap">
                                Berdiri
                              </span>
                            </button>
                          </div>
                        );
                      }

                      const portal =
                        activeInteraction.kind === 'portal'
                          ? currentLoc.portals.find((p) => p.id === activeInteraction.targetId)
                          : null;
                      const shopStatus = portal ? getShopOpenStatus(portal.target, state.hour) : null;
                      const isClosed = Boolean(shopStatus && !shopStatus.isOpen);
                      const primaryText = formatActionShortLabel(activeInteraction);
                      return (
                        <button
                          type="button"
                          onClick={handleActionPress}
                          aria-label={activeInteraction.label}
                          className={`pointer-events-auto shadow-xl flex items-center justify-center transition-all active:scale-95 max-w-[248px] ${
                            isClosed
                              ? 'min-w-[120px] h-[50px] px-3.5 gap-2 rounded-2xl border-[3px] bg-[#FCE2DD] border-[#B84A39] text-[#8F2A1E] cursor-pointer'
                              : activeInteraction.kind === 'portal'
                                ? 'min-w-[126px] h-[52px] px-4 gap-2 rounded-2xl border-[3px] bg-gradient-to-b from-[#498B5F] to-[#366B48] border-[#E7FBE9] text-white ring-4 ring-[#A9E5BC]/45 cursor-pointer'
                                : 'min-w-[122px] h-[52px] px-4 gap-2 rounded-2xl border-[3px] bg-gradient-to-b from-[#F5A34C] to-[#DE7B2C] border-[#FFF3DA] text-[#FFFDF8] ring-4 ring-[#FCE277]/45 cursor-pointer'
                          }`}
                        >
                          {activeInteraction.kind === 'portal' ? (
                            <DoorOpen className="w-5 h-5 shrink-0" />
                          ) : activeInteraction.kind === 'npc' ? (
                            <MessageCircle className="w-5 h-5 shrink-0" />
                          ) : activeInteraction.kind === 'animal' ? (
                            <Heart className="w-5 h-5 shrink-0" />
                          ) : (
                            <Hand className="w-5 h-5 shrink-0" />
                          )}
                          <span className="font-display font-bold text-xs leading-tight truncate">
                            {primaryText}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                )}

                {/* Bottom Row: Single-Line 44px Quick Utility Dock (HP, Tas, Misi, Kontrol, Dekor/Kardus) */}
                {!activityBanner && !miniGame && !joggingOpen && !activeHealthPracticum && !ojolOrder && !suitNpc && !mosquitoGame && (
                  <div className="sak-utility-dock pointer-events-auto relative flex items-center gap-1.5 flex-nowrap max-w-full">
                    {/* Opening Phone Tutorial Coach-Mark Tooltip */}
                    {phoneTutorialActive && !phoneOpen && (
                      <div className="pointer-events-none absolute -top-16 left-0 z-30 w-[236px] px-3 py-2 rounded-2xl bg-[#FFF7E3] border-2 border-[#C96A2B] text-[#3B2314] text-[11px] font-bold shadow-xl animate-bounce">
                        Ada pesan baru! Ketuk ikon HP untuk membukanya.
                        <div className="absolute -bottom-1.5 left-5 w-3 h-3 bg-[#FFF7E3] border-r-2 border-b-2 border-[#C96A2B] rotate-45" />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        if (phoneTutorialActive) {
                          setPhoneInitial({ tab: 'wasap', chatNpc: 'ayah' });
                        } else {
                          setPhoneInitial({});
                        }
                        setPhoneOpen(true);
                      }}
                      title="Buka HP (H)"
                      aria-label="Buka HP"
                      className={`relative h-11 min-w-[44px] px-2.5 sm:px-3 rounded-xl border text-[#FFF8EC] text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all shrink-0 ${
                        phoneTutorialActive && !phoneOpen
                          ? 'bg-[#C96A2B] border-[#FFE29A] ring-4 ring-[#FCE277]/70 animate-pulse'
                          : 'bg-[#5B3D2A]/90 hover:bg-[#4E3424] border-[#D8B994]/65'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-[#F8D38C] shrink-0" />
                      <span className={currentLoc.isEditable ? 'hidden min-[390px]:inline' : ''}>
                        HP
                      </span>
                      {unreadMessages > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4E9A57] text-white text-[9.5px] font-extrabold flex items-center justify-center shadow">
                          {unreadMessages}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setBagOpen(true);
                      }}
                      title="Buka Tas (B)"
                      aria-label="Buka Tas"
                      className="relative h-11 min-w-[44px] px-2.5 sm:px-3 rounded-xl border bg-[#5B3D2A]/90 hover:bg-[#4E3424] border-[#D8B994]/65 text-[#FFF8EC] text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg active:scale-95 transition-all shrink-0"
                    >
                      <Backpack className="w-4 h-4 text-[#F6C87A] shrink-0" />
                      <span className={currentLoc.isEditable ? 'hidden min-[410px]:inline' : 'hidden min-[360px]:inline'}>
                        Tas
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums ${
                          gameStore.isBagFull(0) && gameStore.getBagUsedCount() >= gameStore.getBagCapacity()
                            ? 'bg-[#D95C4C] text-white'
                            : 'bg-[#3A2418]/80 text-[#F8E2BF]'
                        }`}
                      >
                        {gameStore.getBagUsedCount()}/{gameStore.getBagCapacity()}
                      </span>
                    </button>

                    <DailyChecklistWidget
                      state={state}
                      onOpenPendingEvent={() => setDismissedEventId(null)}
                    />

                    {/* Toggle Cepat Dual-Control (Tap-to-Move <-> Joystick) */}
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next: ControlMode = controlMode === 'tap' ? 'floating' : 'tap';
                        SaveManager.setControlMode(next);
                        SaveManager.markControlChoiceSeen();
                        setControlMode(next);
                        gameStore.notify(
                          next === 'tap'
                            ? '👆 Mode Tap-to-Move aktif (ketuk layar untuk jalan)'
                            : '🕹️ Mode Joystick Mengambang aktif',
                          'info'
                        );
                      }}
                      title={
                        controlMode === 'tap'
                          ? 'Kontrol: Tap-to-Move (Ketuk untuk ganti ke Joystick)'
                          : 'Kontrol: Joystick (Ketuk untuk ganti ke Tap-to-Move)'
                      }
                      aria-label={
                        controlMode === 'tap'
                          ? 'Ganti ke Kontrol Joystick'
                          : 'Ganti ke Kontrol Tap-to-Move'
                      }
                      className={`h-11 w-11 rounded-xl border flex items-center justify-center shadow-lg active:scale-95 transition-all cursor-pointer shrink-0 ${
                        controlMode === 'floating'
                          ? 'bg-[#365775]/95 border-[#A9D0F5]/80 text-[#EBF6FF]'
                          : 'bg-[#5B3D2A]/90 hover:bg-[#4E3424] border-[#D8B994]/65 text-[#F8D38C]'
                      }`}
                    >
                      {controlMode === 'floating' ? (
                        <Gamepad2 className="w-4 h-4" />
                      ) : (
                        <MousePointerClick className="w-4 h-4" />
                      )}
                    </button>

                    {currentLoc.isEditable && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            gameStore.setDecorMode(!decorMode);
                          }}
                          title={decorMode ? 'Selesai Dekor' : 'Mode Dekor Kamar'}
                          aria-label={decorMode ? 'Selesai Dekor' : 'Dekor Kamar'}
                          className={`h-11 w-11 rounded-xl border flex items-center justify-center shadow-lg active:scale-95 transition-all shrink-0 ${
                            decorMode
                              ? 'bg-[#D97736] border-[#FCE4B3] text-white'
                              : 'bg-[#5B3D2A]/90 border-[#D8B994]/65 text-[#FFF8EC]'
                          }`}
                        >
                          <Paintbrush className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setStorageBoxOpen(true);
                          }}
                          title="Kardus Penyimpanan Perabotan"
                          aria-label="Kardus Penyimpanan"
                          className={`relative h-11 w-11 rounded-xl border flex items-center justify-center shadow-lg active:scale-95 transition-all shrink-0 ${
                            storageBoxOpen
                              ? 'bg-[#D97736] border-[#FCE4B3] text-white'
                              : 'bg-[#5B3D2A]/90 border-[#D8B994]/65 text-[#F8D38C]'
                          }`}
                        >
                          <Package className="w-4 h-4" />
                          {(state.storedFurniture?.length || 0) > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D97736] text-white text-[9.5px] font-extrabold flex items-center justify-center shadow">
                              {state.storedFurniture?.length}
                            </span>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Lightweight City & Local Area Minimap Modal */}
              <CityMinimapModal
                open={minimapOpen}
                onClose={() => setMinimapOpen(false)}
                currentLoc={currentLoc}
                getPlayerPosition={() => bridgeRef.current?.getPlayerPosition() ?? null}
              />

              {/* First-Time Control Mode Picker Modal (shown once on first New Game entry) */}
              {showControlPicker && !activeCutscene && !worldLoading && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="sak-modal-backdrop absolute inset-0 z-50 bg-[#160F0B]/75 backdrop-blur-[2px] flex items-center justify-center p-4 select-none"
                >
                  <div className="sak-modal-card-md w-full max-w-[332px] rounded-[24px] bg-[#FBF4E7] border-[3px] border-[#6D4832] p-5 shadow-2xl text-[#3E2414]">
                    <h2 className="font-display font-bold text-[19px] text-center text-[#4A2E1B]">
                      Pilih Gaya Kontrolmu
                    </h2>
                    <p className="text-[11.5px] text-[#6D4832] text-center mt-1 leading-relaxed">
                      Kamu bisa menggantinya kapan saja lewat tombol kontrol di bawah layar.
                    </p>
                    <div className="sak-modal-grid-2 grid grid-cols-1 gap-2.5 mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          SaveManager.setControlMode('tap');
                          SaveManager.markControlChoiceSeen();
                          setControlMode('tap');
                          setShowControlPicker(false);
                        }}
                        className="w-full p-3 rounded-2xl bg-[#FFFDF8] hover:bg-[#FFF2DA] active:scale-[0.98] border-2 border-[#C96A2B] text-left flex items-center gap-3 shadow-sm cursor-pointer transition-transform"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#FCE2B3] border border-[#C96A2B]/60 flex items-center justify-center text-[#8F4616] shrink-0">
                          <MousePointerClick className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#4A2E1B]">
                            Tap-to-Move (Santai 1 Tangan)
                          </div>
                          <p className="text-[10.5px] text-[#7A543E] leading-snug">
                            Ketuk jalan, pintu, atau NPC — karakter otomatis berjalan ke sana.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          SaveManager.setControlMode('floating');
                          SaveManager.markControlChoiceSeen();
                          setControlMode('floating');
                          setShowControlPicker(false);
                        }}
                        className="w-full p-3 rounded-2xl bg-[#FFFDF8] hover:bg-[#EAF4FD] active:scale-[0.98] border-2 border-[#365775] text-left flex items-center gap-3 shadow-sm cursor-pointer transition-transform"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#D9EBFA] border border-[#365775]/60 flex items-center justify-center text-[#253E54] shrink-0">
                          <Gamepad2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#253E54]">
                            Joystick Mengambang
                          </div>
                          <p className="text-[10.5px] text-[#516A80] leading-snug">
                            Sentuh &amp; geser di area kiri layar seperti analog kontrol bebas.
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modals Overlay */}
              <InteractionModals
                modal={activeModal}
                state={state}
                onClose={() => {
                  setActiveModal(null);
                  if (gameStore.state.started) {
                    gameStore.saveToStorage();
                  }
                }}
                onStartClassMiniGame={startClassMiniGame}
                onStartJobMiniGame={startJobMiniGame}
                onOpenChefInterview={openChefInterview}
                onOpenJobInterview={openJobInterview}
                onOpenNawaJobs={openNawaJobs}
                onRunRemoteJob={(jobId) => startJobMiniGame(jobId, 'remote')}
                onTakeFullShower={() => {
                  setActiveModal(null);
                  setShowerOverlay(true);
                  soundFX.playShowerWater(1500);
                  window.setTimeout(() => {
                    gameStore.takeFullShower();
                  }, 650);
                  window.setTimeout(() => {
                    setShowerOverlay(false);
                  }, 1450);
                }}
                onStartLabStudy={() => {
                  if (activityBanner || miniGame) return;
                  const canStudy = gameStore.canStudyAtDesk();
                  if (!canStudy.ok) {
                    gameStore.notify(canStudy.message, 'warning');
                    return;
                  }
                  setMiniGame({ kind: 'study', laptopName: 'PC Lab Komputer' });
                }}
                onOpenHealthPracticumPanel={() => {
                  gameStore.markVisitedHealthPracticumPanel();
                  setHealthPracticumOpen(true);
                }}
              />

              <HealthPracticumModal
                open={healthPracticumOpen}
                state={state}
                onClose={() => setHealthPracticumOpen(false)}
              />

              <HealthPracticumRunnerModal
                request={activeHealthPracticum}
                state={state}
                onCloseToClinic={() => setActiveHealthPracticum(null)}
                onChangeDifficulty={() => {
                  setActiveHealthPracticum(null);
                  setHealthPracticumOpen(true);
                }}
              />

              <ActivityMiniGames
                request={miniGame}
                state={state}
                onComplete={handleMiniGameComplete}
                onCancel={() => setMiniGame(null)}
              />

              <ChefInterviewModal
                open={Boolean(chefInterviewCtx)}
                context={chefInterviewCtx || 'kafe'}
                state={state}
                onClose={() => setChefInterviewCtx(null)}
                onComplete={(result) => {
                  gameStore.completeChefInterview(result);
                  gameStore.saveToStorage();
                  setChefInterviewCtx(null);
                }}
              />

              <JobInterviewModal
                open={Boolean(jobInterviewId)}
                jobId={jobInterviewId || 'seni_desainer_grafis'}
                state={state}
                onClose={() => setJobInterviewId(null)}
                onComplete={(result) => {
                  if (jobInterviewId) {
                    gameStore.completeJobInterview(jobInterviewId, {
                      passed: result.passed,
                      totalScore: result.totalScore,
                      interviewScore: result.interviewScore,
                      ipkScore: result.ipkScore,
                    });
                    gameStore.saveToStorage();
                  }
                  setJobInterviewId(null);
                }}
              />

              <KosEventModal
                eventId={showingKosEvent ? state.pendingKosEventId : null}
                playerMoney={state.money}
                onDismissTemporarily={() => setDismissedEventId(state.pendingKosEventId)}
                onResolved={() => setDismissedEventId(null)}
              />

              <SmartphoneModal
                open={phoneOpen}
                state={state}
                currentLoc={currentLoc}
                getPlayerPosition={() => bridgeRef.current?.getPlayerPosition() ?? null}
                initialTab={phoneInitial.tab}
                initialShopFilter={phoneInitial.shopFilter}
                initialWasapSubTab={phoneInitial.wasapSubTab}
                initialDompetSubTab={phoneInitial.dompetSubTab}
                initialKampusSubTab={phoneInitial.kampusSubTab}
                initialChatNpc={phoneInitial.chatNpc}
                onStartRemedial={startRemedialMiniGame}
                onOpenChefInterview={openChefInterview}
                onOpenJobInterview={openJobInterview}
                onClose={() => {
                  setPhoneOpen(false);
                  if (phoneTutorialActive) {
                    gameStore.completePhoneTutorial();
                  } else {
                    gameStore.onPhoneClosed();
                  }
                }}
                onBookSanajek={(destId, destName) => {
                  if (activeCutscene || miniGame || storyBusy || ojolOrder) {
                    gameStore.notify('Selesaikan aktivitas saat ini dulu sebelum pesan Sanajek.', 'warning');
                    return;
                  }
                  setPhoneOpen(false);
                  setSanajekTransition(destName);
                  window.setTimeout(() => {
                    const res = gameStore.bookSanajekRide(destId);
                    if (!res.ok) gameStore.notify(res.message, 'warning');
                    window.setTimeout(() => setSanajekTransition(null), 260);
                  }, 380);
                }}
              />

              <BackpackModal
                open={bagOpen}
                state={state}
                onClose={() => setBagOpen(false)}
                onOpenUpgradeBag={() => {
                  setBagOpen(false);
                  setPhoneInitial({ tab: 'toko', shopFilter: 'upgrade' });
                  setPhoneOpen(true);
                }}
              />

              {wardrobeOpen && (
                <div className="absolute inset-0 z-50">
                  <CharacterCreator
                    mode="wardrobe"
                    initialName={state.playerName}
                    initialAppearance={state.appearance}
                    ownedOutfits={state.ownedOutfits}
                    onConfirm={(_name, appearance) => {
                      gameStore.updateAppearance(appearance);
                      setWardrobeOpen(false);
                    }}
                    onClose={() => setWardrobeOpen(false)}
                    onOpenShop={() => {
                      setWardrobeOpen(false);
                      setPhoneInitial({ tab: 'toko', shopFilter: 'outfit' });
                      setPhoneOpen(true);
                    }}
                  />
                </div>
              )}

              {shouldShowBirthdayPrompt && (
                <PlayerBirthdayPromptModal
                  playerName={state.playerName}
                  onSave={(birthday) => {
                    gameStore.setPlayerBirthday(birthday);
                  }}
                  onDismiss={() => {
                    setBirthdayPromptDismissed(true);
                  }}
                />
              )}

              {/* HUD Durian Hunt Tracker & Single Contextual Proximity Button */}
              {screenMode === 'play' && state.started && !isAutoPaused && state.durianHuntActive && (() => {
                const collected = state.durianHuntCollectedIds || [];
                const mm = String(Math.floor(Math.max(0, durianTimeLeft) / 60)).padStart(2, '0');
                const ss = String(Math.max(0, durianTimeLeft) % 60).padStart(2, '0');
                return (
                  <div className="pointer-events-none fixed left-2 right-2 bottom-[84px] sm:bottom-[92px] z-[26] flex flex-col items-center gap-1.5">
                    <div className="pointer-events-auto px-3 py-1 rounded-full bg-emerald-900/92 border border-amber-300/70 text-[#FFF8EC] text-[11px] font-extrabold shadow-lg flex items-center gap-2 tabular-nums">
                      <span>🍈 Duren Diambil: {collected.length}</span>
                      <span className="opacity-50">|</span>
                      <span className={durianTimeLeft <= 15 ? 'text-rose-300' : 'text-amber-300'}>
                        ⏱️ {mm}:{ss}
                      </span>
                      {state.location === 'area_pasar' && (
                        <button
                          type="button"
                          onClick={() => setSeasonalModalMode('durian_leaderboard')}
                          className="px-2 py-0.5 rounded-full bg-amber-400 text-[#2A1B12] text-[10px] font-black"
                        >
                          Lapor
                        </button>
                      )}
                    </div>
                    {nearbyDurianSpot && (
                      <button
                        type="button"
                        onClick={() => {
                          gameStore.collectDurianSpot(nearbyDurianSpot.id);
                          setNearbyDurianSpot(null);
                        }}
                        className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 text-[#2A1B12] text-[11px] font-extrabold shadow-md border border-[#6D4832]/40 transition-transform flex items-center gap-1.5"
                      >
                        <img
                          src="/assets/sprites/durian_pickup.png"
                          alt=""
                          className="w-4 h-4 object-contain"
                        />
                        🍈 Ambil Duren
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Contextual Seasonal Event Quick Trigger Pill */}
              {screenMode === 'play' && state.started && !isAutoPaused && !state.durianHuntActive && (() => {
                const days = state.totalDaysPlayed || 1;
                const calNow = gameStore.getCalendarToday(state);
                let pill: { label: string; mode: SeasonalModalMode; cls: string } | null = null;
                if (isNewYearEveWindow(days, state.hour) && state.lastNewYearCelebratedYear !== calNow.calendarYear) {
                  pill = { label: '🎆 Rayakan Malam Tahun Baru', mode: 'new_year', cls: 'bg-indigo-700 border-amber-300/70' };
                } else if (isPesta17Day(days) && state.pesta17ClaimedYear !== calNow.calendarYear) {
                  pill = { label: '🇮🇩 Lomba 17-an Gang Kos', mode: 'pesta_17', cls: 'bg-rose-600 border-white/60' };
                } else if (isHutNawasenaDiscountDay(days) && state.hutQuizClaimedYear !== calNow.calendarYear) {
                  pill = { label: '🎊 Kuis HUT Nawasena (Diskon 20%!)', mode: 'hut_quiz', cls: 'bg-amber-600 border-amber-200/80' };
                } else if (
                  state.location !== 'area_pasar' &&
                  isDurianEventActiveTime(days, state.hour) &&
                  state.durianEventCompletedYear !== calNow.calendarYear &&
                  state.durianHuntClaimedYear !== calNow.calendarYear
                ) {
                  pill = { label: '🍈 Hari Duren di Pasar!', mode: 'durian_confirm', cls: 'bg-emerald-700 border-amber-300/70' };
                }
                if (!pill) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (pill!.label.includes('di Pasar')) {
                        gameStore.travelTo('area_pasar');
                      } else {
                        setSeasonalModalMode(pill!.mode);
                      }
                    }}
                    className={`fixed left-1/2 -translate-x-1/2 bottom-[84px] sm:bottom-[92px] z-[26] px-3.5 py-1.5 rounded-full border text-white text-[11px] font-extrabold shadow-lg active:scale-95 transition-transform whitespace-nowrap ${pill.cls}`}
                  >
                    {pill.label}
                  </button>
                );
              })()}

              {seasonalModalMode && (
                <SeasonalEventModal
                  mode={seasonalModalMode}
                  state={state}
                  eventNpcId={seasonalEventNpcId}
                  onClose={() => {
                    setSeasonalModalMode(null);
                    setSeasonalEventNpcId(null);
                  }}
                  onSwitchMode={(next) => setSeasonalModalMode(next)}
                />
              )}

              {/* Modal Evaluasi Drop Out (SP 3/3 — protected from Back button) */}
              {state.droppedOut && !state.nonDegreeTrack && !activeCutscene && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="sak-modal-backdrop absolute inset-0 z-[60] bg-[#1A120E]/80 backdrop-blur-xs flex items-center justify-center p-4"
                >
                  <div className="sak-modal-card-md w-full max-w-[380px] bg-[#FBF4E7] border-2 border-[#B84A39] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
                    <div className="sak-modal-header px-4 py-3 bg-[#B84A39] text-white">
                      <h2 className="font-display font-bold text-base">
                        Evaluasi Drop Out (SP 3/3)
                      </h2>
                      <p className="text-[11px] text-[#FFE0DA]">
                        {state.academicWarningReason || 'Batas peringatan akademik tercapai.'}
                      </p>
                    </div>
                    <div className="sak-modal-body sak-modal-split-center p-4 space-y-2.5 text-xs">
                      <p className="leading-relaxed text-[#5C3D2B]">
                        Status kuliahmu di Nawasena University dihentikan sementara karena peringatan akademik mencapai SP 3. Kamu tetap bisa memilih langkah berikutnya:
                      </p>
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => {
                            gameStore.reloadLastSave();
                            bridgeRef.current?.startGameplay();
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#3D6582] hover:bg-[#30536C] text-white font-bold"
                        >
                          Muat Save Terakhir
                        </button>
                        <button
                          type="button"
                          onClick={() => gameStore.chooseNonDegreeTrack()}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white font-bold"
                        >
                          Lanjut Jalur Non-Sarjana (Kerja &amp; Bisnis)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setScreenMode('create');
                          }}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#EFE3D2] hover:bg-[#E2D0B7] text-[#4A3123] border border-[#D4BEA0] font-bold"
                        >
                          Mulai Baru
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Ending 8 Tahun (112 Hari) & Opsi Endless Mode */}
              {(() => {
                const canAutoTriggerEnding =
                  !state.endlessMode &&
                  state.totalDaysPlayed >= ACADEMIC_CONFIG.calendar.targetTotalDays &&
                  !activeModal &&
                  !miniGame &&
                  !activeCutscene &&
                  !phoneOpen &&
                  !isPaused;
                const activeEndingId =
                  endingPreviewId || (canAutoTriggerEnding ? gameStore.computeEndingId(state) : null);
                if (!activeEndingId) return null;

                const endingMap = ACADEMIC_CONFIG.endings as Record<
                  string,
                  { title: string; badge: string; description: string }
                >;
                const endingCfg = endingMap[activeEndingId] || endingMap.stabil_bertahan;
                const akrabCount = Object.values(state.affinity || {}).filter((v) => v >= 70).length;

                return (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="sak-modal-backdrop absolute inset-0 z-[65] bg-[#1A120E]/82 backdrop-blur-xs flex items-center justify-center p-4"
                  >
                    <div className="sak-modal-card w-full max-w-[390px] bg-[#FBF4E7] border-2 border-[#C96B36] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
                      <div className="sak-modal-header px-4 py-3.5 bg-gradient-to-r from-[#6D4832] to-[#9E5225] text-[#FFF8EC]">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                          {endingCfg.badge} · 8 Tahun ({state.totalDaysPlayed} Hari)
                        </span>
                        <h2 className="font-display font-bold text-lg mt-1">{endingCfg.title}</h2>
                      </div>
                      <div className="sak-modal-body sak-modal-split-center p-4 space-y-3 text-xs">
                        <div className="space-y-2.5">
                          <p className="leading-relaxed text-[#5C3D2B]">{endingCfg.description}</p>
                          <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 text-[11px]">
                            <div>
                              <span className="text-[#8B6A53] block">Status Akademik</span>
                              <strong>
                                {state.graduated
                                  ? `Lulus (IPK ${state.ipk.toFixed(2)})`
                                  : state.nonDegreeTrack
                                    ? 'Jalur Non-Sarjana'
                                    : `IPK ${state.ipk.toFixed(2)}`}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#8B6A53] block">Saldo Akhir</span>
                              <strong>{formatRupiah(state.money)}</strong>
                            </div>
                            <div>
                              <span className="text-[#8B6A53] block">Hunian Kos</span>
                              <strong>Tier {state.kosTier}</strong>
                            </div>
                            <div>
                              <span className="text-[#8B6A53] block">Teman Akrab</span>
                              <strong>{akrabCount} NPC</strong>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEndingPreviewId(null);
                              gameStore.enterEndlessMode();
                            }}
                            className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white font-bold"
                          >
                            Lanjut Main (Endless Mode)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEndingPreviewId(null);
                              setScreenMode('create');
                            }}
                            className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#EFE3D2] hover:bg-[#E2D0B7] text-[#4A3123] border border-[#D4BEA0] font-bold"
                          >
                            Mulai Baru
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
          {/* Fullscreen 9:16 CG Cutscene Viewer Overlay */}
          {activeCutscene && (
            <CgCutsceneViewer
              group={activeCutscene.group}
              onComplete={() => {
                const cb = activeCutscene.onComplete;
                setActiveCutscene(null);
                cb?.();
              }}
            />
          )}

          {/* Non-paywall Credits & Special Thanks Modal */}
          <CreditsModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />

          {/* Transisi Dramatis 3 Fase: Pingsan Klinik & Ketiduran Warkop Bang Den */}
          {passOutSeq && (
            <PassOutTransitionOverlay
              mode={passOutSeq.mode}
              onExecuteTeleport={() => {
                gameStore.flushPassOutSceneReload();
              }}
              onComplete={() => {
                const { dialogueNodeId, npcId } = passOutSeq;
                setPassOutSeq(null);
                setActiveModal({ type: 'dialogue_node', nodeId: dialogueNodeId, npcId });
              }}
            />
          )}

          {/* DEV-only interactive map collision, portal & building editor */}
          <DevMapEditorBar visible={screenMode === 'play'} />

          {/* DEV-only Post-Graduation Career & IPK Tester Modal */}
          {isDevModeEnabled() && (
            <DevCareerTesterModal
              open={devCareerTesterOpen}
              initialMajorId={state.majorId || 'it'}
              initialIpk={state.ipk}
              initialCareerLevel={state.careerLevel}
              onClose={() => setDevCareerTesterOpen(false)}
              onApply={handleDevCareerJump}
              onTestOfficeEngine={(engineId, contentPack) => {
                setDevCareerTesterOpen(false);
                setDevOfficePackId(contentPack);
                setDevOfficeEngineId(engineId);
              }}
            />
          )}

          {devOfficeEngineId && (
            <OfficeMiniGames
              engineId={devOfficeEngineId}
              contentPack={devOfficePackId}
              careerLevel={Math.max(1, state.careerLevel || 1)}
              sessionLabel="DEV Test"
              jobTitle="Nawa Corp"
              seed={(state.totalDaysPlayed || 1) * 19 + state.minute}
              onFinish={(perf) => {
                setDevOfficeEngineId(null);
                gameStore.notify(
                  `[DEV] ${perf.scoreLabel} (Grade ${perf.grade})`,
                  'success'
                );
              }}
              onCancel={() => setDevOfficeEngineId(null)}
            />
          )}

          {/* Kardus Penyimpanan Perabotan Kamar Kos */}
          {storageBoxOpen && currentLoc.isEditable && (
            <StorageBoxModal
              roomKey={currentLoc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3'}
              roomItems={
                state.roomFurniture[currentLoc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3'] || []
              }
              storedItems={state.storedFurniture || []}
              onClose={() => setStorageBoxOpen(false)}
            />
          )}

          {/* Brief Shower Fade Transition Overlay */}
          {showerOverlay && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-[70] bg-[#16100C]/88 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 text-[#FFF8EC] transition-opacity duration-300 select-none"
            >
              <Droplets className="w-9 h-9 text-[#7DD3FC] animate-bounce" />
              <p className="font-display font-bold text-lg tracking-wide">Sedang mandi...</p>
              <p className="text-xs text-[#E5D3BC]">Menyegarkan badan &amp; ganti baju bersih</p>
            </div>
          )}

          {/* Tepuk Nyamuk Kosan Mini-Game Overlay before sleep */}
          {mosquitoGame && (
            <MosquitoMiniGame
              targetCount={mosquitoGame.targetCount}
              onFinish={(outcome) => {
                const isDebugOnly = Boolean(mosquitoGame.debugOnly);
                setMosquitoGame(null);
                if (isDebugOnly) {
                  gameStore.applyMosquitoSleepOutcome(outcome);
                } else {
                  runActualSleep(outcome);
                }
                gameStore.saveToStorage();
              }}
            />
          )}

          {/* Sanajek Narik Ojol 3-Lane Mini-Game with standard MiniGameTutorialGate */}
          {ojolOrder && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              className="sak-mg-overlay absolute inset-0 z-[65] bg-[#140F0B]/88 backdrop-blur-xs flex items-center justify-center p-3 select-none touch-none"
            >
              <div className="sak-minigame-card sak-mg-ojol-card w-full max-w-[380px] rounded-3xl border-[3px] border-[#1F6E43] bg-[#FBF4E7] text-[#3B2618] shadow-2xl overflow-hidden flex flex-col">
                <MiniGameTutorialGate
                  tutorialId="ojol"
                  tipsClassName="sak-mg-tips-top top-2.5 right-11"
                  onCancel={() => setOjolOrder(null)}
                >
                  <OjolMiniGame
                    embedded
                    order={ojolOrder.order}
                    onCancel={() => setOjolOrder(null)}
                    onFinish={(result) => {
                      const current = ojolOrder;
                      setOjolOrder(null);
                      gameStore.completeOjolShift(current.order, result);
                      gameStore.saveToStorage();
                    }}
                  />
                </MiniGameTutorialGate>
              </div>
            </div>
          )}

          {/* Adu Suit Jawa 3-Round Mini-Game */}
          {suitNpc && (
            <SuitMiniGame
              npc={suitNpc}
              onCancel={() => setSuitNpc(null)}
              onFinish={(res) => {
                const target = suitNpc;
                setSuitNpc(null);
                gameStore.completeSuitGame(target.id, res.outcome);
                gameStore.saveToStorage();
              }}
            />
          )}

          {/* Jogging Pagi Bareng Ferry Side-Scrolling Mini-Game */}
          {joggingOpen && (
            <JoggingMiniGame
              playerAppearance={state.appearance}
              onCancel={() => {
                const ret = joggingReturnRef.current;
                joggingReturnRef.current = null;
                gameStore.inputCooldownUntilMs = Date.now() + 320;
                setJoggingOpen(false);
                if (ret?.locationId && ret.locationId !== gameStore.state.location) {
                  gameStore.travelTo(ret.locationId, ret.pos || undefined);
                } else if (ret?.pos) {
                  bridgeRef.current?.syncAfterJogging(ret.pos, false);
                }
              }}
              onFinish={(res) => {
                const ret = joggingReturnRef.current;
                joggingReturnRef.current = null;
                gameStore.inputCooldownUntilMs = Date.now() + 360;
                setJoggingOpen(false);
                gameStore.completeJogging(
                  res.outcome,
                  ret ? { location: ret.locationId, spawn: ret.pos } : undefined
                );
                window.setTimeout(() => {
                  bridgeRef.current?.syncAfterJogging(ret?.pos, true, res.outcome);
                }, 40);
              }}
            />
          )}

          {/* Pasar Kaget Minggu Pagi Modal */}
          <PasarKagetModal
            open={pasarKagetOpen}
            state={state}
            onClose={() => setPasarKagetOpen(false)}
          />

          {/* Interactive Animal Modal (Oyen, Misty, Si Jago, Ikan Cupang, Lovebird) */}
          <AnimalInteractionModal
            key={activeAnimalId || 'none'}
            animalId={activeAnimalId}
            state={state}
            onClose={() => setActiveAnimalId(null)}
          />

          {/* Sanajek Fast Travel Fade Overlay */}
          {sanajekTransition && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-[72] bg-[#0F2418]/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white select-none"
            >
              <span className="text-4xl animate-bounce">🛵</span>
              <p className="font-display font-bold text-base tracking-wide">
                Menuju {sanajekTransition} naik Sanajek...
              </p>
              <p className="text-[11px] text-[#C8F0D8]">+5 menit • Hemat energi di jalan</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
