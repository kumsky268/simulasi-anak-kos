import { getActiveClassroomConfig, getMajorDef } from '../data/majors';
import Phaser from 'phaser';
import {
  ensureLocationInteriorBgs,
  ensureLocationMapAssets,
  getInteriorBgDef,
  getSpriteBaseOriginX,
  pruneUnusedInteriorBgTextures,
} from '../art/CustomAssetLoader';
import { shouldCapDprToOne } from '../../utils/browserEnv';
import {
  ensureCustomWalksheets,
  getNpcSpritesheetDef,
  getNpcWalkAnimKey,
  hasCustomWalksheet,
  hasNpcSpritesheet,
  NPC_SPRITESHEET_LIST,
  NPC_WALK_ANIM_FPS,
} from '../art/WalksheetLoader';
import { preloadAppearanceSprites } from '../art/PaperDollSprites';
import { bakeCampusInteriorPlaceholder } from '../art/CampusInteriorBaker';
import {
  bakeAllFurnitureTextures,
  bakeInteriorRoomTexture,
  bakeOutdoorGangTexture,
} from '../art/WorldArtBaker';
import {
  CAMPUS_INTERIOR_CONFIG,
  isCampusDioramaLocation,
} from '../data/campusInteriorConfig';
import { soundFX } from '../audio/SoundFX';
import { getPendingStorySceneForLocation } from '../systems/NpcStorySystem';
import {
  DURIAN_BRIEFING_PARTICIPANT_IDS,
  DURIAN_HUNT_SPOTS,
  DURIAN_PASAR_MINGLING_SPOTS,
  DURIAN_PRE_BRIEFING_CHAT,
  DURIAN_SCATTER_NPC_SPOTS,
  DURIAN_SEARCH_BUBBLES,
  isDurianEventActiveTime,
} from '../data/calendarEvents';
import {
  DATE_SPOT_TELEPORT_CONFIG,
  gameStore,
  getNpcById,
  getNpcsInLocation,
  hasIncludedElectricity,
  isNaturalRainActive,
  isSaturday,
  LOCATIONS,
} from '../state/GameStore';
import { getEffectiveDpr, SaveManager } from '../../utils/SaveManager';
import { InteriorAtmosphere } from '../systems/InteriorAtmosphere';
import { pickHygieneBubble } from '../systems/HygieneHelper';
import { pickAmbientBubble } from '../systems/LivingDialogueHelper';
import { PlayerHygieneVisual } from '../systems/PlayerHygieneVisual';
import type {
  ActiveInteraction,
  Direction,
  LocationConfig,
  MapSpritePlacement,
  PlacedFurniture,
  Point2D,
} from '../types';
import { LayeredCharacter } from './LayeredCharacter';

export interface JoystickVector {
  x: number;
  y: number;
}

export interface IsoWorldSceneCallbacks {
  onLoadProgress?: (progress: number) => void;
  onSceneReady?: () => void;
}

function pointInPolygon(x: number, y: number, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInWalkArea(x: number, y: number, loc: LocationConfig): boolean {
  if (loc.walkPolygons && loc.walkPolygons.length > 0) {
    return loc.walkPolygons.some((poly) => pointInPolygon(x, y, poly));
  }
  return pointInPolygon(x, y, loc.walkPolygon);
}

interface RenderedFurnitureItem {
  data: PlacedFurniture;
  sprite?: Phaser.GameObjects.Image;
  backSprite?: Phaser.GameObjects.Image; // For 3-layer sandwich chairs!
  shadow?: Phaser.GameObjects.Ellipse;
  highlight?: Phaser.GameObjects.Graphics;
}

interface RenderedCustomSprite {
  data: MapSpritePlacement;
  sprite: Phaser.GameObjects.Image;
  shadows?: Phaser.GameObjects.GameObject[];
  nightGlow?: Phaser.GameObjects.Arc;
}

interface RenderedNpc {
  id: string;
  name: string;
  char: LayeredCharacter;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  targetX: number | null;
  targetY: number | null;
  pauseTimerMs: number;
  walkSpeed: number;
  storyLocked?: boolean;
}

interface AmbientMote {
  node: Phaser.GameObjects.Arc | Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
  isRain: boolean;
}

interface RenderedAnimal {
  id: 'oyen' | 'misty' | 'jago' | 'cupang' | 'lovebird';
  sprite: Phaser.GameObjects.Sprite;
  kind: 'walk' | 'loop';
  anchorX: number;
  anchorY: number;
  wanderRadius: number;
  targetX: number | null;
  targetY: number | null;
  pauseTimerMs: number;
  walkSpeed: number;
  bubbleTimerMs: number;
  facingRow: number; // 0=down, 1=left, 2=right, 3=up
  chasing?: boolean;
}

const ANIMAL_ASSETS: Array<{
  id: 'oyen' | 'misty' | 'jago' | 'cupang' | 'lovebird';
  url: string;
  cols: number;
  rows: number;
  kind: 'walk' | 'loop';
}> = [
  { id: 'oyen', url: '/assets/animal/oyen/oyen_walk.png', cols: 3, rows: 4, kind: 'walk' },
  { id: 'misty', url: '/assets/animal/misty/misty_walk.png', cols: 3, rows: 4, kind: 'walk' },
  { id: 'jago', url: '/assets/animal/jago/jago_walk.png', cols: 3, rows: 4, kind: 'walk' },
  { id: 'cupang', url: '/assets/animal/cupang/cupang_anim.png', cols: 2, rows: 2, kind: 'loop' },
  { id: 'lovebird', url: '/assets/animal/lovebird/lovebird_anim.png', cols: 2, rows: 2, kind: 'loop' },
];

interface MapOverlayDef {
  key: string;
  url: string;
  x: number;
  y: number;
  w: number;
  h: number;
  depthY: number;
  originX?: number;
  originY?: number;
}

const MAP_OVERLAYS: Record<string, MapOverlayDef[]> = {};

const ROOM_DECOR_GRIDS: Record<
  'kos_tier1' | 'kos_tier2' | 'kos_tier3',
  {
    topX: number;
    topY: number;
    rightX: number;
    rightY: number;
    leftX: number;
    leftY: number;
    cols: number;
    rows: number;
    wallHeight: number;
  }
> = {
  kos_tier1: { topX: 290, topY: 276, rightX: 526, rightY: 428, leftX: 56, leftY: 428, cols: 8, rows: 8, wallHeight: 165 },
  kos_tier2: { topX: 340, topY: 326, rightX: 618, rightY: 502, leftX: 64, leftY: 502, cols: 10, rows: 10, wallHeight: 195 },
  kos_tier3: { topX: 390, topY: 370, rightX: 708, rightY: 574, leftX: 72, leftY: 574, cols: 12, rows: 12, wallHeight: 225 },
};

export class IsoWorldScene extends Phaser.Scene {
  private player!: LayeredCharacter;
  private currentLoc!: LocationConfig;
  private bgImage: Phaser.GameObjects.Image | null = null;
  private nightOverlay: Phaser.GameObjects.Rectangle | null = null;
  private interiorAtmosphere: InteriorAtmosphere | null = null;
  private hygieneVisual: PlayerHygieneVisual | null = null;
  private hygieneCheckAccumMs = 0;
  private npcHygieneCooldown = new Map<string, number>();
  private hygieneBubbles: Phaser.GameObjects.Container[] = [];
  private ambientBubbleTimerMs = 8000;
  private lastAmbientNpcId: string | null = null;
  private activeAmbientBubble: Phaser.GameObjects.Container | null = null;
  private debugAmbientListener: (() => void) | null = null;
  private bathroomMarkers: Phaser.GameObjects.Container[] = [];
  private activeSleepVeil: Phaser.GameObjects.Rectangle | null = null;
  private activeSleepGlow: Phaser.GameObjects.Arc | null = null;
  private lastTintHour = -1;
  private decorHintText: Phaser.GameObjects.Text | null = null;
  private decorGridGraphics: Phaser.GameObjects.Graphics | null = null;
  private mapEditorActive = false;
  private mapEditorMode: 'sprites' | 'walk' | 'blocked' | 'portals' = 'sprites';
  private mapEditorSelectedUid: string | null = null;
  private mapEditorSelectedPolyIdx = 0;
  private mapEditorSelectedVertexIdx = 0;
  private mapEditorSelectedBlockedIdx = 0;
  private mapEditorSelectedPortalId: string | null = null;
  private mapEditorOverlayGfx: Phaser.GameObjects.Graphics | null = null;
  private mapEditorHandles: Phaser.GameObjects.GameObject[] = [];
  private mapEditorOriginals = new Map<string, string>();
  private renderedFurniture: RenderedFurnitureItem[] = [];
  private renderedCustomSprites: RenderedCustomSprite[] = [];
  private renderedUpgradeSprites: Phaser.GameObjects.Image[] = [];
  private decorEffectObjects: Phaser.GameObjects.GameObject[] = [];
  private decorEffectTweens: Phaser.Tweens.Tween[] = [];
  private renderedNpcs: RenderedNpc[] = [];
  private renderedPasarCrowd: RenderedNpc[] = [];
  private lastPasarCrowdKey = '';
  private renderedDurianPickups: Phaser.GameObjects.GameObject[] = [];
  private renderedDurianEventNpcs: RenderedNpc[] = [];
  private durianBubbleTimer: Phaser.Time.TimerEvent | null = null;
  private durianBubbleObj: Phaser.GameObjects.Container | null = null;
  private durianBubbleNpc: RenderedNpc | null = null;
  private durianBubbleOffsetY = 104;
  private lastNearbyDurianId: string | null = null;
  private lastDurianSyncKey = '';
  private renderedAnimals: RenderedAnimal[] = [];
  private activeAnimalBubbles = new Set<Phaser.GameObjects.Container>();
  private activeAnimalBubbleTimers = new Set<Phaser.Time.TimerEvent>();
  private renderedMapOverlays: Phaser.GameObjects.Image[] = [];
  private animalReactListener: ((ev: Event) => void) | null = null;
  private renderedSigns: Phaser.GameObjects.Container[] = [];
  private portalSignEntries: Array<{
    container: Phaser.GameObjects.Container;
    x: number;
    y: number;
    isRoadSign: boolean;
  }> = [];
  private ambientMotes: AmbientMote[] = [];
  private outdoorPuddles: Phaser.GameObjects.GameObject[] = [];
  private outdoorPuddleTweens: Phaser.Tweens.Tween[] = [];
  private outdoorPuddleKey = '';
  private ambientModeKey = '';
  private customWalksheetsReady = false;
  private activityBusy = false;
  private storyApproachRunning = false;
  private storyApproachTimer: Phaser.Time.TimerEvent | null = null;
  private storyFlagsAttempted = new Set<string>();
  private hiddenForStoryScene = false;
  private callbacks: IsoWorldSceneCallbacks;
  private inFlightNpcSheetLoads = new Map<string, Promise<void>>();
  private inFlightAnimalLoads = new Map<string, Promise<void>>();

  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
  };

  private joystickVec: JoystickVector = { x: 0, y: 0 };
  private stepAudioTimer = 0;
  private seatedChair: RenderedFurnitureItem | null = null;
  private seatedBackOverlay: Phaser.GameObjects.Image | null = null;
  private unsubscribeStore: (() => void) | null = null;
  private unsubscribeControlMode: (() => void) | null = null;
  private unsubscribeGraphics: (() => void) | null = null;
  private isLowGraphics = SaveManager.getGraphicsQuality() === 'low';
  private tapTarget: { x: number; y: number; stopRadius: number } | null = null;
  private tapStuckMs = 0;
  private tapLastDist = Infinity;
  private tapMarker: Phaser.GameObjects.Container | null = null;
  private pendingStoryArrival: 'kos_room_briefing' | 'campus_arrived' | null = null;
  private storyActionListener: ((ev: Event) => void) | null = null;
  private scriptedWalkingChars = new Set<LayeredCharacter>();
  private rendiMieSceneRunning = false;
  private ferryJoggingSceneRunning = false;

  constructor(callbacks: IsoWorldSceneCallbacks = {}) {
    super({ key: 'IsoWorldScene' });
    this.callbacks = callbacks;
  }

  private isInCameraView(x: number, y: number, pad = 96): boolean {
    const cam = this.cameras?.main;
    if (!cam) return true;
    const view = cam.worldView;
    if (!view || view.width <= 0 || view.height <= 0) return true;
    return (
      x >= view.x - pad &&
      x <= view.right + pad &&
      y >= view.y - pad &&
      y <= view.bottom + pad
    );
  }

  private getAnimalsNeededForLocation(
    locId: LocationConfig['id'],
    presentNpcIds: Set<string>
  ): Array<RenderedAnimal['id']> {
    const needed = new Set<RenderedAnimal['id']>();
    if (locId === 'gang_kos') {
      needed.add('oyen');
      needed.add('jago');
      needed.add('lovebird');
    } else if (locId === 'kos_tier1_common') {
      needed.add('oyen');
    } else if (locId === 'kos_tier1' || locId === 'kos_tier2' || locId === 'kos_tier3') {
      if (gameStore.state.hasCupang) needed.add('cupang');
    }
    if (presentNpcIds.has('jessyln')) {
      needed.add('misty');
    }
    return Array.from(needed);
  }

  private getNpcIdsNeededForLocation(locId: LocationConfig['id']): string[] {
    const { hour, dayOfWeek } = gameStore.state;
    const present = getNpcsInLocation(locId, hour, dayOfWeek, gameStore.state);
    const ids = new Set<string>(present.map((p) => p.npc.id));
    if (locId === 'area_pasar') {
      for (const def of NPC_SPRITESHEET_LIST) {
        if (def.id.startsWith('pasar_')) ids.add(def.id);
      }
    }
    return Array.from(ids);
  }

  private loadRawImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }

  private async ensureNpcSpritesheetsByIds(ids: Iterable<string>): Promise<boolean> {
    const tasks: Promise<boolean>[] = [];
    for (const id of ids) {
      const def = getNpcSpritesheetDef(id);
      if (!def || this.textures.exists(def.textureKey)) continue;
      tasks.push(
        (async () => {
          let pending = this.inFlightNpcSheetLoads.get(def.textureKey);
          if (!pending) {
            pending = (async () => {
              try {
                const img = await this.loadRawImage(def.url);
                if (this.sys && !this.textures.exists(def.textureKey)) {
                  this.textures.addSpriteSheet(def.textureKey, img, {
                    frameWidth: def.frameWidth,
                    frameHeight: def.frameHeight,
                  });
                }
              } catch (err) {
                console.warn(`Gagal memuat spritesheet NPC (${def.textureKey}):`, err);
              } finally {
                this.inFlightNpcSheetLoads.delete(def.textureKey);
              }
            })();
            this.inFlightNpcSheetLoads.set(def.textureKey, pending);
          }
          await pending;
          return this.textures.exists(def.textureKey);
        })()
      );
    }
    if (tasks.length === 0) return false;
    const results = await Promise.all(tasks);
    return results.some(Boolean);
  }

  private async ensureAnimalAssetsByIds(ids: Iterable<RenderedAnimal['id']>): Promise<boolean> {
    const tasks: Promise<boolean>[] = [];
    for (const id of ids) {
      const cfg = ANIMAL_ASSETS.find((a) => a.id === id);
      if (!cfg) continue;
      const rawKey = `animal_raw_${cfg.id}`;
      const sheetKey = `animal_sheet_${cfg.id}`;
      if (this.textures.exists(sheetKey) || this.textures.exists(rawKey)) continue;
      tasks.push(
        (async () => {
          let pending = this.inFlightAnimalLoads.get(rawKey);
          if (!pending) {
            pending = (async () => {
              try {
                const img = await this.loadRawImage(cfg.url);
                if (this.sys && !this.textures.exists(rawKey)) {
                  this.textures.addImage(rawKey, img);
                }
              } catch (err) {
                console.warn(`Gagal memuat aset hewan (${rawKey}):`, err);
              } finally {
                this.inFlightAnimalLoads.delete(rawKey);
              }
            })();
            this.inFlightAnimalLoads.set(rawKey, pending);
          }
          await pending;
          return this.textures.exists(rawKey);
        })()
      );
    }
    if (tasks.length === 0) return false;
    const results = await Promise.all(tasks);
    return results.some(Boolean);
  }

  private applyCameraLayout(loc: LocationConfig, isInitialLoad = false) {
    const cam = this.cameras?.main;
    if (!cam) return;
    const viewW = Math.max(320, Math.round(this.scale.width));
    const viewH = Math.max(320, Math.round(this.scale.height));
    cam.setViewport(0, 0, viewW, viewH);

    const isOutdoor = loc.theme === 'outdoor_gang';
    const campusCfg =
      CAMPUS_INTERIOR_CONFIG[loc.id as keyof typeof CAMPUS_INTERIOR_CONFIG] ?? null;
    const isLandscape = viewW > viewH;

    if (isOutdoor) {
      cam.setBounds(0, 0, loc.width, loc.height);
      if (this.player) cam.startFollow(this.player, true, 0.12, 0.12);
      // Ensure outdoor street fills full viewport width in landscape without dark side bars
      const minFillZoom = Math.max(viewW / Math.max(1, loc.width), viewH / Math.max(1, loc.height));
      const desiredZoom = isLandscape
        ? Math.min(1.12, Math.max(0.88, viewH / 430))
        : 1.08;
      cam.setZoom(Math.max(desiredZoom, minFillZoom));
    } else if (campusCfg) {
      const baseZoom = campusCfg.cameraZoom;
      const zoom = isLandscape
        ? Math.min(baseZoom, Math.max(0.72, (viewH * 0.94) / campusCfg.worldHeight))
        : baseZoom;
      const pad = campusCfg.boundsPadding;
      const renderedW = campusCfg.worldWidth * zoom;
      const renderedH = campusCfg.worldHeight * zoom;
      const fitsInSingleViewport =
        renderedW <= viewW && renderedH <= viewH - (isLandscape ? 72 : 140);

      cam.setZoom(zoom);
      if (fitsInSingleViewport) {
        cam.stopFollow();
        cam.removeBounds();
        cam.centerOn(
          campusCfg.floorOffset.x + campusCfg.worldWidth / 2,
          campusCfg.floorOffset.y + campusCfg.worldHeight / 2
        );
      } else {
        const extraWorldX = Math.max(0, (viewW / zoom - campusCfg.worldWidth) / 2);
        const boundLeft = campusCfg.floorOffset.x - Math.max(pad.left, extraWorldX);
        const boundWidth = campusCfg.worldWidth + Math.max(pad.left + pad.right, extraWorldX * 2);
        cam.setBounds(
          boundLeft,
          campusCfg.floorOffset.y - (isLandscape ? Math.max(36, pad.top - 36) : pad.top),
          boundWidth,
          campusCfg.worldHeight + pad.top + pad.bottom
        );
        if (this.player) cam.startFollow(this.player, true, 0.08, 0.08);
      }
      if (isInitialLoad) cam.fadeIn(220, 27, 18, 13);
    } else if (loc.bgTextureKey) {
      const zoom =
        loc.width > 640
          ? isLandscape
            ? Math.min(0.9, Math.max(0.72, viewH / 500))
            : 0.86
          : isLandscape
            ? Math.min(0.95, Math.max(0.74, (viewH * 0.94) / Math.max(420, loc.height)))
            : Math.min(0.95, Math.max(0.76, (viewW * 1.06) / loc.width));
      cam.setZoom(zoom);
      const renderedW = loc.width * zoom;
      const renderedH = loc.height * zoom;
      if (renderedW <= viewW && renderedH <= viewH - (isLandscape ? 56 : 120)) {
        cam.stopFollow();
        cam.removeBounds();
        cam.centerOn(loc.width / 2, loc.height / 2);
      } else {
        const basePadX = loc.width > 640 ? 30 : 20;
        const basePadY = loc.width > 640 ? 110 : 90;
        const extraWorldX = Math.max(0, (viewW / zoom - loc.width) / 2);
        const padX = Math.max(basePadX, extraWorldX);
        cam.setBounds(-padX, -basePadY, loc.width + padX * 2, loc.height + basePadY * 2);
        if (this.player) cam.startFollow(this.player, true, 0.1, 0.1);
      }
    } else {
      const roomZoom = isLandscape
        ? Math.min(0.92, Math.max(0.72, (viewH * 0.92) / Math.max(440, loc.height)))
        : Math.min(0.92, Math.max(0.74, (viewW * 1.15) / loc.width));
      cam.setZoom(roomZoom);
      const renderedW = loc.width * roomZoom;
      const renderedH = loc.height * roomZoom;
      if (renderedW <= viewW && renderedH <= viewH - (isLandscape ? 56 : 120)) {
        cam.stopFollow();
        cam.removeBounds();
        cam.centerOn(loc.width / 2, loc.height / 2);
      } else {
        const extraWorldX = Math.max(0, (viewW / roomZoom - loc.width) / 2);
        const padX = Math.max(30, extraWorldX);
        cam.setBounds(-padX, -40, loc.width + padX * 2, loc.height + 80);
        if (this.player) cam.startFollow(this.player, true, 0.12, 0.12);
      }
    }

    if (this.nightOverlay?.active) {
      this.nightOverlay.setPosition(cam.width / 2, cam.height / 2);
      this.nightOverlay.setSize(Math.max(2400, cam.width * 2), Math.max(2400, cam.height * 2));
    }
  }

  private hydrateLocationAssets(loc: LocationConfig) {
    const targetLocId = loc.id;
    const roomFurniture = loc.isEditable
      ? gameStore.state.roomFurniture[loc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3'] ||
        loc.defaultFurniture
      : loc.defaultFurniture;

    const neededMapKeys = new Set<string>();
    for (const item of roomFurniture) {
      if (item.spriteKey) neededMapKeys.add(item.spriteKey);
    }
    for (const cs of loc.customSprites || []) {
      if (cs.textureKey) neededMapKeys.add(cs.textureKey);
    }

    ensureLocationInteriorBgs(this, loc.id, loc.bgTextureKey).then(() => {
      if (this.scene && this.sys?.isActive() && this.currentLoc?.id === targetLocId) {
        this.applyIllustratedBgIfAvailable();
      }
    });

    ensureLocationMapAssets(this, neededMapKeys, Boolean(loc.isEditable)).then(() => {
      if (this.scene && this.sys?.isActive() && this.currentLoc?.id === targetLocId) {
        this.rebuildFurniture();
        this.rebuildCustomSprites();
        this.rebuildRoomUpgrades();
        this.updateDayNightTint();
      }
    });
  }

  private hydrateCurrentNpcsAndAnimals() {
    if (!this.currentLoc) return;
    const targetLocId = this.currentLoc.id;
    const npcIds = this.getNpcIdsNeededForLocation(targetLocId);
    const animalIds = this.getAnimalsNeededForLocation(targetLocId, new Set(npcIds));

    this.ensureNpcSpritesheetsByIds(npcIds).then((loadedAny) => {
      if (!loadedAny || !this.scene || !this.sys?.isActive() || this.currentLoc?.id !== targetLocId) {
        return;
      }
      this.registerNpcSpritesheetAnimations();
      this.renderedNpcs.forEach((npc) => {
        if (hasNpcSpritesheet(npc.id)) {
          npc.char.setWalksheet(npc.id);
        }
      });
      if (targetLocId === 'area_pasar') {
        this.lastPasarCrowdKey = '';
        this.syncPasarCrowd();
      }
    });

    this.ensureAnimalAssetsByIds(animalIds).then((loadedAny) => {
      if (!loadedAny || !this.scene || !this.sys?.isActive() || this.currentLoc?.id !== targetLocId) {
        return;
      }
      this.syncAnimals();
    });
  }

  preload() {
    this.isLowGraphics = SaveManager.getGraphicsQuality() === 'low';
    this.callbacks.onLoadProgress?.(0.08);

    // Safe fallback listener: missing/broken spritesheet paths will never crash the scene
    const onFileLoadError = (file: Phaser.Loader.File) => {
      console.warn(`Gagal memuat aset spritesheet (${file.key}): ${file.url}`);
    };
    const onLoadProgress = (value: number) => {
      this.callbacks.onLoadProgress?.(Math.max(0.08, value));
    };
    const cleanupLoadListeners = () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
      this.load.off(Phaser.Loader.Events.PROGRESS, onLoadProgress);
    };
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
    this.load.on(Phaser.Loader.Events.PROGRESS, onLoadProgress);
    this.load.once(Phaser.Loader.Events.COMPLETE, cleanupLoadListeners);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanupLoadListeners);

    // Load ONLY the starting location's background, NPCs, and animals in preload()
    // so mobile / slow WebView connections render the world in ~1s instead of blocking on all 29+ assets!
    const state = gameStore.state;
    const startLoc = LOCATIONS[state.location] || LOCATIONS.gang_kos;

    if (startLoc.bgTextureKey && !this.textures.exists(startLoc.bgTextureKey)) {
      const bgDef = getInteriorBgDef(startLoc.bgTextureKey);
      if (bgDef) {
        this.load.image(bgDef.key, bgDef.url);
      }
    }

    const startNpcIds = this.getNpcIdsNeededForLocation(startLoc.id);
    for (const npcId of startNpcIds) {
      const def = getNpcSpritesheetDef(npcId);
      if (def && !this.textures.exists(def.textureKey)) {
        this.load.spritesheet(def.textureKey, def.url, {
          frameWidth: def.frameWidth,
          frameHeight: def.frameHeight,
        });
      }
    }

    const startAnimalIds = this.getAnimalsNeededForLocation(startLoc.id, new Set(startNpcIds));
    for (const animalId of startAnimalIds) {
      const animal = ANIMAL_ASSETS.find((a) => a.id === animalId);
      if (!animal) continue;
      const rawKey = `animal_raw_${animal.id}`;
      if (!this.textures.exists(rawKey)) {
        this.load.image(rawKey, animal.url);
      }
    }

    // Load 2.5D foreground building/roof overlays for depth-sorted occlusion
    for (const list of Object.values(MAP_OVERLAYS)) {
      if (!list) continue;
      for (const ov of list) {
        if (!this.textures.exists(ov.key)) {
          this.load.image(ov.key, ov.url);
        }
      }
    }

    // Preload Hari Duren pickup sprite so it never falls back to a placeholder
    if (!this.textures.exists('durian_pickup')) {
      this.load.image('durian_pickup', '/assets/sprites/durian_pickup.png');
    }
  }

  private registerNpcSpritesheetAnimations() {
    const dirConfigs: Array<{ dir: 'down' | 'right' | 'up'; frames: number[] }> = [
      { dir: 'down', frames: [0, 1, 2, 3] },
      { dir: 'right', frames: [4, 5, 6, 7] },
      { dir: 'up', frames: [8, 9, 10, 11] },
    ];

    for (const def of NPC_SPRITESHEET_LIST) {
      if (!this.textures.exists(def.textureKey)) continue;
      const tex = this.textures.get(def.textureKey);
      if (!tex || tex.frameTotal < 12) continue;

      for (const cfg of dirConfigs) {
        const animKey = getNpcWalkAnimKey(def.textureKey, cfg.dir);
        if (this.anims.exists(animKey)) continue;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(def.textureKey, { frames: cfg.frames }),
          frameRate: NPC_WALK_ANIM_FPS,
          repeat: -1,
        });
      }
    }
  }

  private setActivityBusy(busy: boolean) {
    this.activityBusy = busy;
    gameStore.setStoryBusy(busy);
  }

  public setJoystickVector(vec: JoystickVector) {
    this.joystickVec = vec;
  }

  public getPlayerPosition(): { x: number; y: number } | null {
    if (!this.player || !this.player.active) return null;
    return { x: this.player.x, y: this.player.y };
  }

  public syncAfterJogging(
    pos?: { x: number; y: number } | null,
    keepFerry = false,
    outcome?: 'win' | 'lose' | 'tie'
  ) {
    this.clearTapTarget();
    this.joystickVec = { x: 0, y: 0 };
    if (!this.sys?.isActive() || !this.player?.active) return;

    if (pos) {
      let targetX = pos.x;
      let targetY = pos.y;
      if (!this.canMoveTo(targetX, targetY)) {
        let resolved = false;
        for (let r = 14; r <= 120 && !resolved; r += 14) {
          for (let a = 0; a < 12; a++) {
            const rad = (a * Math.PI * 2) / 12;
            const nx = Math.round(pos.x + Math.cos(rad) * r);
            const ny = Math.round(pos.y + Math.sin(rad) * r);
            if (this.canMoveTo(nx, ny)) {
              targetX = nx;
              targetY = ny;
              resolved = true;
              break;
            }
          }
        }
      }
      if (Math.hypot(this.player.x - targetX, this.player.y - targetY) > 6) {
        this.player.setPosition(targetX, targetY);
        this.player.setDepth(targetY);
      }
    }

    if (keepFerry) {
      let ferry = this.renderedNpcs.find((n) => n.id === 'ferry') || null;
      if (!ferry) {
        let fx = this.player.x + 56;
        let fy = this.player.y + 8;
        if (!this.canMoveTo(fx, fy)) {
          for (const [ox, oy] of [
            [56, 8],
            [-56, 8],
            [0, 56],
            [0, -56],
            [44, 44],
            [-44, 44],
          ]) {
            if (this.canMoveTo(this.player.x + ox, this.player.y + oy)) {
              fx = this.player.x + ox;
              fy = this.player.y + oy;
              break;
            }
          }
        }
        ferry = this.ensureStoryNpc('ferry', fx, fy, 'down_left');
        if (ferry) {
          ferry.storyLocked = false;
        }
      }
      if (ferry) {
        ferry.char.setFacingFromVector(this.player.x - ferry.x, this.player.y - ferry.y);
        if (outcome) {
          const postBubble =
            outcome === 'win'
              ? 'Gila, napas lu kuat banget bro!'
              : outcome === 'tie'
                ? 'Wih foto finish tipis banget!'
                : 'Mantap larinya, besok rematch lagi ya!';
          ferry.char.showBubble(postBubble, 2800);
        }
      }
    }
  }

  private clearTapTarget() {
    this.tapTarget = null;
    this.tapStuckMs = 0;
    this.tapLastDist = Infinity;
    if (this.tapMarker) {
      this.tapMarker.destroy();
      this.tapMarker = null;
    }
  }

  private clearSeatedBackOverlay() {
    if (this.seatedBackOverlay) {
      this.seatedBackOverlay.destroy();
      this.seatedBackOverlay = null;
    }
  }

  public sitOnFurniture(furnitureUid: string) {
    const item = this.renderedFurniture.find((f) => f.data.uid === furnitureUid);
    if (!item || !this.player) return;
    this.clearSeatedBackOverlay();
    this.seatedChair = item;

    const isKosDeskChair = item.data.type.startsWith('kos_chair_');
    const isSofa = item.data.type === 'sofa_cozy';
    const isIllustratedChair = item.data.layer === 'hotspot' && item.data.type === 'chair_wood';
    const isIllustratedBench = item.data.layer === 'hotspot' && item.data.type === 'wood_bench';

    const flipSeatDir = (d: Direction): Direction =>
      d === 'up_right'
        ? 'up_left'
        : d === 'up_left'
          ? 'up_right'
          : d === 'down_right'
            ? 'down_left'
            : 'down_right';

    const SPRITE_BASE_SEAT_DIR: Record<string, Direction> = {
      kos1_chair: 'up_right',
      kos2_chair: 'up_right',
      kos3_chair: 'up_right',
      kos3_sofa: 'down_left',
      prop_nawa_sofa: 'down_right',
      prop_nawa_bosschair: 'down_left',
    };

    const dir: Direction =
      !item.data.movable && item.data.seatDir
        ? item.data.seatDir
        : (() => {
            const baseDir: Direction =
              (item.data.spriteKey && SPRITE_BASE_SEAT_DIR[item.data.spriteKey]) ||
              item.data.seatDir ||
              'up_right';
            return item.data.flipX ? flipSeatDir(baseDir) : baseDir;
          })();

    // Align hips cleanly onto the isometric seat cushion or wooden bench top
    let offsetX = item.data.seatOffsetX ?? 0;
    let offsetY = item.data.seatOffsetY ?? -2;
    if (item.data.seatOffsetX === undefined && item.data.seatOffsetY === undefined) {
      if (isKosDeskChair) {
        if (item.data.spriteKey === 'kos1_chair') {
          offsetX = dir === 'up_left' ? -3 : 3;
          offsetY = -4;
        } else {
          offsetX = dir === 'up_left' || dir === 'down_left' ? -2 : 2;
          offsetY = -6;
        }
      } else if (isSofa) {
        offsetX = dir === 'down_left' ? -4 : 4;
        offsetY = -16;
      } else if (isIllustratedChair) {
        offsetX = dir === 'up_left' ? -2 : dir === 'down_right' ? 2 : 0;
        offsetY = -10;
      } else if (isIllustratedBench) {
        offsetX = 0;
        offsetY = -6;
      }
    }

    this.player.setPosition(item.data.x + offsetX, item.data.y + offsetY);
    this.player.setSitting(true, dir);

    // 3-Layer Sandwich depth enforcement:
    // seat base = baseDepth, seated character = baseDepth + 2, chair backrest = baseDepth + 7
    const baseDepth = item.data.y + (item.data.depthOffset || 0);
    if (item.sprite) {
      item.sprite.setDepth(baseDepth);
    }
    this.player.setDepth(baseDepth + 2);
    if (item.backSprite) {
      item.backSprite.setDepth(baseDepth + 7);
    } else if (
      (item.data.spriteKey === 'kos1_chair' ||
        item.data.spriteKey === 'kos2_chair' ||
        item.data.spriteKey === 'kos3_chair') &&
      item.sprite &&
      this.textures.exists(item.data.spriteKey)
    ) {
      const chairKey = item.data.spriteKey;
      const backrestKey = `${chairKey}_backrest`;
      // Build a full-size transparent backrest-only texture once so flipX aligns 100% pixel-perfectly
      if (!this.textures.exists(backrestKey)) {
        const src = this.textures.get(chairKey).getSourceImage() as HTMLCanvasElement | HTMLImageElement;
        const w = src.width || (src as HTMLImageElement).naturalWidth || 0;
        const h = src.height || (src as HTMLImageElement).naturalHeight || 0;
        if (w > 0 && h > 0) {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(src, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const d = imgData.data;
            const maxX = chairKey === 'kos2_chair' ? 0.53 : chairKey === 'kos3_chair' ? 0.54 : 0.56;
            const baseY = chairKey === 'kos2_chair' ? 0.5 : chairKey === 'kos3_chair' ? 0.54 : 0.43;
            const slopeY = chairKey === 'kos2_chair' ? 0.22 : chairKey === 'kos3_chair' ? 0.18 : 0.28;
            for (let py = 0; py < h; py++) {
              const ny = py / h;
              for (let px = 0; px < w; px++) {
                const nx = px / w;
                // Keep ONLY the backrest portion on the top-left of unflipped rear-facing chair;
                // erase the seat pan & legs below the isometric seat-top line
                const seatLineY = baseY + (nx - 0.1) * slopeY;
                const keepBackrest = nx <= maxX && ny <= seatLineY;
                if (!keepBackrest) {
                  d[(py * w + px) * 4 + 3] = 0;
                }
              }
            }
            ctx.putImageData(imgData, 0, 0);
            this.textures.addCanvas(backrestKey, canvas);
          }
        }
      }
      if (this.textures.exists(backrestKey)) {
        this.seatedBackOverlay = this.add
          .image(item.data.x, item.data.y, backrestKey)
          .setOrigin(0.5, 1)
          .setScale(item.sprite.scaleX, item.sprite.scaleY)
          .setFlipX(Boolean(item.data.flipX))
          .setDepth(baseDepth + 7);
      }
    } else if (isIllustratedChair && (dir === 'up_left' || dir === 'up_right')) {
      const overlayKey =
        dir === 'up_left' ? 'furn_chair_overlay_back_ul' : 'furn_chair_overlay_back_ur';
      if (this.textures.exists(overlayKey)) {
        this.seatedBackOverlay = this.add
          .image(item.data.x, item.data.y + 10, overlayKey)
          .setOrigin(0.5, 1)
          .setDepth(baseDepth + 7);
      }
    }
    soundFX.tap();
  }

  public standUp() {
    if (!this.seatedChair || !this.player) return;
    const chair = this.seatedChair;
    const chairX = chair.data.x + (chair.data.seatOffsetX ?? 0);
    const chairY = chair.data.y + (chair.data.seatOffsetY ?? 0);
    // Restore chair sandwich depths cleanly
    const baseDepth = chair.data.y + (chair.data.depthOffset || 0);
    chair.sprite?.setDepth(baseDepth);
    chair.backSprite?.setDepth(baseDepth + 4);
    this.clearSeatedBackOverlay();
    this.player.setSitting(false);

    // Find a clean non-colliding floor tile around the chair so player never gets stuck inside its footprint
    const cx = this.currentLoc.width / 2;
    const cy = this.currentLoc.height / 2 + 40;
    const baseAngle = Math.atan2(cy - chairY, cx - chairX);
    const angleOffsets = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.2, -2.2, 2.7, -2.7, Math.PI];
    const radii = [36, 46, 56, 68, 80];

    let placed = false;
    for (const r of radii) {
      for (const ao of angleOffsets) {
        const a = baseAngle + ao;
        const nx = chairX + Math.cos(a) * r;
        const ny = chairY + Math.sin(a) * r;
        if (this.canMoveTo(nx, ny)) {
          this.player.setPosition(nx, ny);
          this.player.setDepth(ny);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      this.player.setPosition(this.currentLoc.spawn.x, this.currentLoc.spawn.y);
      this.player.setDepth(this.currentLoc.spawn.y);
    }
    this.seatedChair = null;
  }

  /**
   * Plays a cozy in-room sleeping sequence: character hops onto the bed, reclines
   * with breathing motion + floating Zzz particles while lighting dims to starry night
   * and gently warms back into golden morning sunlight.
   */
  public playSleepAnimation(onMidpoint: () => void, onComplete: () => void) {
    if (this.activityBusy || !this.player || !this.currentLoc) {
      onMidpoint();
      onComplete();
      return;
    }

    this.activityBusy = true;
    this.seatedChair = null;
    gameStore.setActiveInteraction(null);

    const actor = this.player;
    const prevX = actor.x;
    const prevY = actor.y;
    const locId = this.currentLoc.id;
    const bedLv = gameStore.state.bedLevel;

    // Exact bed sleep anchor & rotation angle (head onto pillow!)
    // Follow the actual placed bed furniture (including custom drag position & flipX orientation)
    const bedItem = this.renderedFurniture.find((f) => f.data.action === 'sleep');
    let bedSpec: { x: number; y: number; angle: number; headDx: number; headDy: number };
    let bedBaseDepth: number;

    if (bedItem) {
      const flipped = Boolean(bedItem.data.flipX);
      const fp = bedItem.data.footprint;
      const extraFp = bedItem.data.extraFootprints?.[0];
      const spriteH = bedItem.sprite ? bedItem.sprite.displayHeight : 160;
      const spriteW = bedItem.sprite ? bedItem.sprite.displayWidth : 200;

      // Floor midpoint between footboard and headboard footprints (mirrored when flipped)
      const rawCenterDx = fp && extraFp ? ((fp.offsetX ?? 0) + (extraFp.offsetX ?? 0)) / 2 : 0;
      const rawCenterDy = fp && extraFp ? ((fp.offsetY ?? 0) + (extraFp.offsetY ?? 0)) / 2 : -42;
      const centerDx = flipped ? -rawCenterDx : rawCenterDx;

      // Lift anchor from the floor plane up onto the mattress surface
      const mattressLift = Math.round(Math.min(48, Math.max(30, spriteH * 0.22)));
      const headOffsetX = Math.round(Math.min(44, Math.max(32, spriteW * 0.19)));

      bedSpec = {
        x: Math.round(bedItem.data.x + centerDx),
        y: Math.round(bedItem.data.y + rawCenterDy - mattressLift),
        angle: flipped ? -56 : 56,
        headDx: flipped ? -headOffsetX : headOffsetX,
        headDy: -30,
      };
      bedBaseDepth = bedItem.sprite
        ? bedItem.sprite.depth
        : bedItem.data.y + (bedItem.data.depthOffset || 0);
    } else {
      // Fallback if no sleep furniture is currently placed in the room
      bedSpec =
        locId === 'kos_tier1'
          ? bedLv >= 2
            ? {
                x: 192,
                y: 356,
                angle: 56,
                headDx: 40,
                headDy: -30,
              }
            : {
                x: 186,
                y: 368,
                angle: 56,
                headDx: 40,
                headDy: -30,
              }
          : locId === 'kos_tier2'
            ? {
                x: 212,
                y: 414,
                angle: 56,
                headDx: 40,
                headDy: -30,
              }
            : {
                x: 212,
                y: 386,
                angle: -56,
                headDx: -40,
                headDy: -30,
              };
      bedBaseDepth = bedSpec.y;
    }

    const sleepPlayerDepth = Math.max(bedSpec.y, bedBaseDepth) + 60;

    // Bersihkan sisa sleepVeil/sleepGlow jika ada sebelum mulai animasi tidur baru
    this.clearSleepVeil();

    // Night fade veil directly above room art & character
    const sleepVeil = this.add
      .rectangle(this.cameras.main.width / 2, this.cameras.main.height / 2, 2400, 2400, 0x11152b, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(9200);
    this.activeSleepVeil = sleepVeil;

    // Subtle soft cozy moon/star glow over the sleeper
    const sleepGlow = this.add
      .circle(bedSpec.x, bedSpec.y - 8, 72, 0xffe6a3, 0)
      .setDepth(sleepPlayerDepth - 8)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.activeSleepGlow = sleepGlow;

    soundFX.sleep();

    // Step 1: Hop smoothly onto bed & recline
    this.tweens.add({
      targets: this.player,
      x: bedSpec.x,
      y: bedSpec.y,
      duration: 280,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.player?.active) return;
        this.player.setSleeping(true, bedSpec.angle);
        this.player.setDepth(sleepPlayerDepth);
      },
    });

    // Dreamy night veil fade in
    this.tweens.add({
      targets: sleepVeil,
      fillAlpha: 0.56,
      duration: 950,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: sleepGlow,
      alpha: 0.14,
      duration: 800,
      ease: 'Sine.easeInOut',
    });

    // Spawn rising floating "Zzz" particles directly above the sleeper's head on the pillow!
    const zChars = ['Z', 'z', 'Z', 'z', 'Z'];
    const zTimer = this.time.addEvent({
      delay: 340,
      repeat: 4,
      callback: () => {
        if (!this.sys?.isActive()) return;
        const idx = 4 - zTimer.getRepeatCount();
        const ch = zChars[idx % zChars.length];
        const zText = this.add
          .text(
            bedSpec.x + bedSpec.headDx + (Math.random() * 14 - 7),
            bedSpec.y + bedSpec.headDy - 12,
            ch,
            {
              fontFamily: '"Fredoka", sans-serif',
              fontSize: idx % 2 === 0 ? '20px' : '15px',
              fontStyle: 'bold',
              color: '#FFF6D1',
              stroke: '#4A3123',
              strokeThickness: 4,
            }
          )
          .setOrigin(0.5, 0.5)
          .setDepth(9300)
          .setAlpha(0);

        this.tweens.add({
          targets: zText,
          y: zText.y - 54,
          x: zText.x + (bedSpec.angle > 0 ? 16 : -16),
          alpha: { from: 0.95, to: 0 },
          scale: { from: 0.75, to: 1.25 },
          duration: 1050,
          ease: 'Sine.easeOut',
          onComplete: () => zText.destroy(),
        });
      },
    });

    // Step 2: Midpoint — advance clock to 07:00 & restore stats, warm sunrise transition
    this.time.delayedCall(1280, () => {
      if (!this.sys?.isActive()) {
        this.clearSleepVeil();
        return;
      }
      onMidpoint();
      soundFX.morningChime();
      if (sleepVeil.active) {
        sleepVeil.setFillStyle(0xffe19c, 0.28);
        this.tweens.add({
          targets: sleepVeil,
          fillAlpha: 0,
          duration: 850,
          ease: 'Sine.easeOut',
        });
      }
      if (sleepGlow.active) {
        this.tweens.add({
          targets: sleepGlow,
          alpha: 0,
          duration: 600,
        });
      }
    });

    // Step 3: Wake up, hop back beside the bed & unlock movement
    this.time.delayedCall(2250, () => {
      this.clearSleepVeil();
      if (!actor.active || this.player !== actor) {
        this.activityBusy = false;
        onComplete();
        return;
      }
      actor.setSleeping(false);
      this.tweens.add({
        targets: actor,
        x: prevX,
        y: prevY,
        duration: 240,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (actor.active && this.player === actor) {
            actor.setDepth(actor.y);
            const wakeMsg =
              gameStore.state.bedLevel >= 3
                ? 'Pulas banget di Springbed!'
                : gameStore.state.bedLevel === 2
                  ? 'Enak banget tidur di dipan baru!'
                  : 'Pagi! Segar lagi!';
            actor.showBubble(wakeMsg, 2400);
          }
          this.activityBusy = false;
          onComplete();
        },
      });
    });
  }

  /**
   * Plays a lively in-room studying / typing sequence: character hops to the chair facing
   * the laptop, types rhythmically with pulsing screen glow, floating study icons, and
   * gentle keyboard clicks before celebrating completion.
   */
  public playStudyAnimation(onComplete: () => string | void) {
    if (this.activityBusy || !this.player || !this.currentLoc) {
      onComplete();
      return;
    }

    this.activityBusy = true;
    this.seatedChair = null;
    gameStore.setActiveInteraction(null);

    const actor = this.player;
    const prevX = actor.x;
    const prevY = actor.y;
    const locId = this.currentLoc.id;

    // Locate the room's desk chair (kos_chair_* in Kos rooms, or nearest PC chair in Lab Komputer)
    const isLab = locId === 'campus_lab';
    const roomChair = isLab
      ? this.renderedFurniture
          .filter((f) => f.data.type === 'chair_campus_ul')
          .sort(
            (a, b) =>
              Math.hypot(a.data.x - prevX, a.data.y - prevY) -
              Math.hypot(b.data.x - prevX, b.data.y - prevY)
          )[0]
      : this.renderedFurniture.find((f) => f.data.type.startsWith('kos_chair_'));

    const studyDir: Direction = isLab ? 'up_left' : 'up_right';
    const deskChairAnchor = roomChair
      ? isLab
        ? {
            x: roomChair.data.x + (roomChair.data.seatOffsetX ?? -2),
            y: roomChair.data.y + (roomChair.data.seatOffsetY ?? -16),
          }
        : { x: roomChair.data.x + 2, y: roomChair.data.y - 5 }
      : isLab
        ? { x: 278, y: 562 }
        : locId === 'kos_tier1'
          ? { x: 416, y: 437 }
          : locId === 'kos_tier2'
            ? { x: 398, y: 471 }
            : { x: 422, y: 483 };

    const laptopLv = gameStore.state.laptopLevel;
    const glowColor = isLab
      ? 0x9bdcff
      : laptopLv >= 3
        ? 0x7ef2e2
        : laptopLv === 2
          ? 0x9bdcff
          : 0xffd584;

    const screenGlow = this.add
      .circle(
        deskChairAnchor.x + (isLab ? -34 : 34),
        deskChairAnchor.y - (isLab ? 44 : 54),
        42,
        glowColor,
        0
      )
      .setDepth(deskChairAnchor.y + 30)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Hop smoothly into the separated desk chair (seat < player < backrest!)
    this.tweens.add({
      targets: this.player,
      x: deskChairAnchor.x,
      y: deskChairAnchor.y,
      duration: 230,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.player?.active) return;
        this.player.setStudying(true, studyDir);
        if (roomChair) {
          roomChair.sprite?.setDepth(roomChair.data.y);
          this.player.setDepth(roomChair.data.y + 1);
          roomChair.backSprite?.setDepth(roomChair.data.y + 6);
        } else {
          this.player.setDepth(deskChairAnchor.y + 1);
        }
      },
    });

    // Pulsing laptop screen glow
    const glowTween = this.tweens.add({
      targets: screenGlow,
      alpha: { from: 0.12, to: 0.32 },
      scale: { from: 0.92, to: 1.12 },
      duration: 420,
      yoyo: true,
      repeat: -1,
    });

    // Floating study/typing icons + soft key clicks
    const tokens = laptopLv >= 3 ? ['{ }', '⌨', '📊', '💡', '✓', '⚡'] : ['⌨', '📝', '💡', '✓', '📚'];
    const typeTimer = this.time.addEvent({
      delay: 310,
      repeat: 5,
      callback: () => {
        if (!this.sys?.isActive()) return;
        soundFX.typeKey();
        const idx = 5 - typeTimer.getRepeatCount();
        const tok = tokens[idx % tokens.length];
        const chip = this.add
          .text(
            deskChairAnchor.x + 14 + (Math.random() * 26 - 13),
            deskChairAnchor.y - 68,
            tok,
            {
              fontFamily: '"Fredoka", sans-serif',
              fontSize: '16px',
              fontStyle: 'bold',
              color: '#FFFDF5',
              stroke: '#4A3123',
              strokeThickness: 3.5,
            }
          )
          .setOrigin(0.5, 0.5)
          .setDepth(9300);

        this.tweens.add({
          targets: chip,
          y: chip.y - 46,
          x: chip.x + (Math.random() * 20 - 10),
          alpha: { from: 1, to: 0 },
          duration: 880,
          ease: 'Cubic.easeOut',
          onComplete: () => chip.destroy(),
        });
      },
    });

    // Finish studying & apply reward
    this.time.delayedCall(2200, () => {
      glowTween.stop();
      screenGlow.destroy();
      const bubbleOverride = onComplete();

      if (!actor.active || this.player !== actor) {
        this.activityBusy = false;
        return;
      }

      actor.setStudying(false);
      this.tweens.add({
        targets: actor,
        x: prevX,
        y: prevY,
        duration: 220,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (actor.active && this.player === actor) {
            actor.setDepth(actor.y);
            actor.showBubble(
              typeof bubbleOverride === 'string' && bubbleOverride
                ? bubbleOverride
                : 'Tugas beres!',
              2400
            );
          }
          this.activityBusy = false;
        },
      });
    });
  }

  create() {
    bakeAllFurnitureTextures(this);
    this.registerNpcSpritesheetAnimations();

    if (this.input.keyboard) {
      this.keys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        UP: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        DOWN: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        LEFT: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        RIGHT: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      };
    }

    // Listen for dramatic pass-out camera shake / bubble FX
    const onPassOutFx = (evt: Event) => {
      const mode = (evt as CustomEvent<{ mode?: 'clinic' | 'warkop' }>).detail?.mode || 'clinic';
      this.tapTarget = null;
      if (!this.player) return;
      this.player.updateWalk(16, false);
      if (mode === 'clinic') {
        this.player.showBubble('Aduh... pusing banget... pandanganku gelap...', 1400);
        this.cameras.main.shake(950, 0.0085);
      } else {
        this.player.showBubble('Hoaaam... mata udah nggak kuat... gelap...', 1400);
        this.tweens.add({
          targets: this.cameras.main,
          zoom: this.cameras.main.zoom * 1.04,
          duration: 950,
          yoyo: true,
          ease: 'Sine.easeInOut',
        });
      }
    };
    window.addEventListener('sak-passout-fx', onPassOutFx);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('sak-passout-fx', onPassOutFx);
    });

    // Expose lightweight DEV-only map editor hooks on window.sakMapEditor
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).sakMapEditor = {
        toggle: (on?: boolean) => this.setMapEditorActive(on ?? !this.mapEditorActive),
        setMode: (mode: 'sprites' | 'walk' | 'blocked' | 'portals') => this.setMapEditorMode(mode),
        select: (uid: string) => this.selectMapSprite(uid),
        nudge: (patch: Parameters<IsoWorldScene['updateSelectedMapSprite']>[0]) =>
          this.updateSelectedMapSprite(patch),
        selectWalkPoly: (idx: number) => this.selectWalkPolygon(idx),
        selectWalkVertex: (idx: number) => this.selectWalkVertex(idx),
        nudgeWalkVertex: (dx: number, dy: number) => this.nudgeWalkVertex(dx, dy),
        addWalkVertex: () => this.addWalkVertex(),
        deleteWalkVertex: () => this.deleteWalkVertex(),
        addWalkPolygon: () => this.addWalkPolygon(),
        deleteWalkPolygon: () => this.deleteWalkPolygon(),
        selectBlocked: (idx: number) => this.selectBlockedZone(idx),
        nudgeBlocked: (patch: { dx?: number; dy?: number; drx?: number; dry?: number }) =>
          this.nudgeBlockedZone(patch),
        addBlocked: () => this.addBlockedZone(),
        deleteBlocked: () => this.deleteBlockedZone(),
        selectPortal: (id: string) => this.selectPortal(id),
        nudgePortal: (patch: { dx?: number; dy?: number; dr?: number }) => this.nudgePortal(patch),
        resetLocation: () => this.resetMapEditorLocation(),
        copyJson: (scope: 'all' | 'active' = 'all') => {
          const json = this.getMapEditorExportJson(scope);
          console.log(`[sakMapEditor ${this.currentLoc?.id} (${scope}) JSON]\n` + json);
          navigator.clipboard?.writeText(json).catch(() => {});
          gameStore.notify(
            scope === 'all'
              ? `JSON map ${this.currentLoc?.id} disalin ke clipboard! 📋`
              : `JSON ${this.mapEditorMode} disalin ke clipboard! 📋`,
            'success'
          );
          return json;
        },
      };
    }

    // Drag-and-drop + tap-to-flip furniture handling in Kos rooms
    const dragStartPos = new WeakMap<Phaser.GameObjects.Image, { x: number; y: number }>();
    const didDragSprite = new WeakSet<Phaser.GameObjects.Image>();

    const applyFurnitureFlip = (obj: Phaser.GameObjects.Image) => {
      const item = this.renderedFurniture.find((f) => f.sprite === obj);
      if (!item || !item.data.movable) return;
      const roomKey = this.currentLoc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3';
      const nextFlip = !item.data.flipX;
      item.data.flipX = nextFlip;
      const isUpgradedBed =
        (this.currentLoc.id === 'kos_tier1' &&
          item.data.uid === 'k1_bed' &&
          gameStore.state.bedLevel >= 2) ||
        (this.currentLoc.id === 'kos_tier2' &&
          item.data.uid === 'k2_bed' &&
          gameStore.state.bedLevel === 3);
      obj.setFlipX(nextFlip !== isUpgradedBed);
      if (item.highlight) {
        this.drawFurnitureIsoHighlight(item.highlight, item.data, 0xf5b041, 0.24);
      }
      gameStore.flipRoomFurniture(roomKey, item.data.uid, nextFlip);
      this.rebuildRoomUpgrades();
      soundFX.tap();
    };

    const selectFromEditorHandle = (obj: Phaser.GameObjects.GameObject): boolean => {
      const meta = obj.getData('editorHandle') as
        | { kind: 'walkVertex'; polyIdx: number; vIdx: number }
        | { kind: 'blocked' | 'blockedRx' | 'blockedRy'; idx: number }
        | { kind: 'portal' | 'portalRadius'; id: string }
        | undefined;
      if (!meta) return false;
      if (meta.kind === 'walkVertex') {
        const changedPoly = this.mapEditorSelectedPolyIdx !== meta.polyIdx;
        this.mapEditorSelectedPolyIdx = meta.polyIdx;
        this.mapEditorSelectedVertexIdx = meta.vIdx;
        if (changedPoly) {
          this.rebuildMapEditorHandles();
        } else {
          this.syncMapEditorHandleStyles();
        }
        this.drawMapEditorGraphics();
        this.emitMapEditorState();
        return true;
      }
      if (meta.kind === 'blocked' || meta.kind === 'blockedRx' || meta.kind === 'blockedRy') {
        const changed = this.mapEditorSelectedBlockedIdx !== meta.idx;
        this.mapEditorSelectedBlockedIdx = meta.idx;
        if (changed) {
          this.rebuildMapEditorHandles();
        } else {
          this.syncMapEditorHandleStyles();
        }
        this.drawMapEditorGraphics();
        this.emitMapEditorState();
        return true;
      }
      if (meta.kind === 'portal' || meta.kind === 'portalRadius') {
        const changed = this.mapEditorSelectedPortalId !== meta.id;
        this.mapEditorSelectedPortalId = meta.id;
        if (changed) {
          this.rebuildMapEditorHandles();
        } else {
          this.syncMapEditorHandleStyles();
        }
        this.drawMapEditorGraphics();
        this.emitMapEditorState();
        return true;
      }
      return false;
    };

    this.input.on('gameobjectdown', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
      if (!this.mapEditorActive) return;
      if (selectFromEditorHandle(obj)) return;
      if (this.mapEditorMode === 'sprites') {
        const cs = this.renderedCustomSprites.find((c) => c.sprite === obj);
        if (cs) {
          this.mapEditorSelectedUid = cs.data.uid;
          this.drawMapEditorGraphics();
          this.emitMapEditorState();
        }
      }
    });

    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
      if (this.mapEditorActive) {
        if (selectFromEditorHandle(obj)) return;
        if (this.mapEditorMode === 'sprites') {
          const cs = this.renderedCustomSprites.find((c) => c.sprite === obj);
          if (cs) {
            this.mapEditorSelectedUid = cs.data.uid;
            this.drawMapEditorGraphics();
            this.emitMapEditorState();
          }
        }
        return;
      }
      if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
      if (!(obj instanceof Phaser.GameObjects.Image)) return;
      dragStartPos.set(obj, { x: obj.x, y: obj.y });
      didDragSprite.delete(obj);
      const item = this.renderedFurniture.find((f) => f.sprite === obj);
      if (item) {
        this.renderDecorGrid(item.data.layer === 'wall');
      }
    });

    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
        if (this.mapEditorActive) {
          const meta = obj.getData('editorHandle') as
            | { kind: 'walkVertex'; polyIdx: number; vIdx: number }
            | { kind: 'blocked' | 'blockedRx' | 'blockedRy'; idx: number }
            | { kind: 'portal' | 'portalRadius'; id: string }
            | undefined;

          if (meta) {
            const rx = Math.round(Phaser.Math.Clamp(dragX, 0, this.currentLoc.width));
            const ry = Math.round(Phaser.Math.Clamp(dragY, 0, this.currentLoc.height));
            if (meta.kind === 'walkVertex') {
              const polys = this.ensureWalkPolygons();
              const poly = polys[meta.polyIdx];
              if (poly && poly[meta.vIdx]) {
                poly[meta.vIdx].x = rx;
                poly[meta.vIdx].y = ry;
                this.syncPrimaryWalkPolygon();
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(rx, ry);
                const lbl = obj.getData('editorLabel') as Phaser.GameObjects.Text | undefined;
                if (lbl) lbl.setPosition(rx, ry - 15);
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
            if (meta.kind === 'blocked') {
              const z = this.currentLoc.blockedZones?.[meta.idx];
              if (z) {
                z.x = rx;
                z.y = ry;
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(rx, ry);
                this.syncActiveAuxiliaryHandles();
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
            if (meta.kind === 'blockedRx') {
              const z = this.currentLoc.blockedZones?.[meta.idx];
              if (z) {
                z.rx = Math.max(10, Math.round(Math.abs(rx - z.x)));
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(z.x + z.rx, z.y);
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
            if (meta.kind === 'blockedRy') {
              const z = this.currentLoc.blockedZones?.[meta.idx];
              if (z) {
                z.ry = Math.max(8, Math.round(Math.abs(ry - z.y)));
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(z.x, z.y + z.ry);
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
            if (meta.kind === 'portal') {
              const portal = this.currentLoc.portals.find((p) => p.id === meta.id);
              if (portal) {
                portal.x = rx;
                portal.y = ry;
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(rx, ry);
                const lbl = obj.getData('editorLabel') as Phaser.GameObjects.Text | undefined;
                if (lbl) lbl.setPosition(rx, ry - 18);
                this.syncActiveAuxiliaryHandles();
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
            if (meta.kind === 'portalRadius') {
              const portal = this.currentLoc.portals.find((p) => p.id === meta.id);
              if (portal) {
                portal.radius = Math.max(18, Math.round(Math.hypot(rx - portal.x, ry - portal.y)));
                if (obj instanceof Phaser.GameObjects.Arc) obj.setPosition(portal.x + portal.radius, portal.y);
                this.drawMapEditorGraphics();
                this.saveMapEditorOverride();
                this.emitMapEditorState();
              }
              return;
            }
          }

          if (this.mapEditorMode === 'sprites') {
            const cs = this.renderedCustomSprites.find((c) => c.sprite === obj);
            if (!cs) return;
            cs.data.x = Math.round(dragX);
            cs.data.y = Math.round(dragY);
            if (obj instanceof Phaser.GameObjects.Image) {
              obj.setPosition(cs.data.x, cs.data.y);
              obj.setDepth(cs.data.y + (cs.data.depthOffset || 0));
            }
            this.drawMapEditorGraphics();
            this.saveMapEditorOverride();
            this.emitMapEditorState();
          }
          return;
        }
        if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
        if (!(obj instanceof Phaser.GameObjects.Image)) return;
        const item = this.renderedFurniture.find((f) => f.sprite === obj);
        if (!item || !item.data.movable) return;

        const start = dragStartPos.get(obj);
        if (start && Math.hypot(dragX - start.x, dragY - start.y) >= 6) {
          didDragSprite.add(obj);
        }

        // Wall-mounted items snap strictly to back-left or back-right wall plane
        if (item.data.layer === 'wall') {
          const snappedWall = this.snapWallToGrid(dragX, dragY);
          if (snappedWall) {
            obj.setPosition(snappedWall.x, snappedWall.y);
            obj.setFlipX(snappedWall.flipX);
            obj.setDepth(1.2);
            item.data.x = snappedWall.x;
            item.data.y = snappedWall.y;
            item.data.flipX = snappedWall.flipX;
            if (item.highlight) {
              this.drawFurnitureIsoHighlight(item.highlight, item.data, 0x38bdf8, 0.3);
            }
          }
          return;
        }

        // Floor & rug items snap to the isometric floor grid and check full isometric bounds against walls
        const snapped = this.snapFloorToGrid(dragX, dragY, item.data);
        const valid = this.canPlaceFloorFurniture(item, snapped.x, snapped.y);
        if (valid) {
          obj.setPosition(snapped.x, snapped.y);
          item.data.x = snapped.x;
          item.data.y = snapped.y;
          const depthVal = item.data.layer === 'rug' ? 0.5 : snapped.y + (item.data.depthOffset || 0);
          obj.setDepth(depthVal);
          if (item.shadow) {
            item.shadow.setPosition(snapped.x, snapped.y + (item.data.depthOffset || -12) + 4);
          }
          if (item.backSprite) {
            item.backSprite.setPosition(snapped.x, snapped.y);
            item.backSprite.setDepth(snapped.y + 2);
          }
          if (item.highlight) {
            this.drawFurnitureIsoHighlight(item.highlight, item.data, 0x22c55e, 0.28);
          }
        } else if (item.highlight) {
          this.drawFurnitureIsoHighlight(item.highlight, item.data, 0xef4444, 0.34, snapped.x, snapped.y);
        }
      }
    );

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
      if (this.mapEditorActive) {
        const meta = obj.getData('editorHandle') as { kind?: string } | undefined;
        if (meta && (meta.kind === 'portal' || meta.kind === 'portalRadius')) {
          this.rebuildZoneSigns();
        }
        return;
      }
      if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
      if (!(obj instanceof Phaser.GameObjects.Image)) return;
      const item = this.renderedFurniture.find((f) => f.sprite === obj);
      if (!item) return;
      const roomKey = this.currentLoc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3';
      if (didDragSprite.has(obj)) {
        gameStore.moveRoomFurniture(roomKey, item.data.uid, item.data.x, item.data.y);
        if (item.data.layer === 'wall') {
          gameStore.flipRoomFurniture(roomKey, item.data.uid, Boolean(item.data.flipX));
        }
        this.rebuildRoomUpgrades();
        soundFX.tap();
      } else if (item.data.layer !== 'wall') {
        applyFurnitureFlip(obj);
      }
      this.renderDecorGrid(false);
      if (item.highlight) {
        this.drawFurnitureIsoHighlight(
          item.highlight,
          item.data,
          item.data.layer === 'wall' ? 0x38bdf8 : 0xf5b041,
          0.22
        );
      }
    });

    // Also handle crisp stationary taps (when pointer doesn't move enough to trigger dragstart)
    this.input.on('gameobjectup', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
      if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
      if (!(obj instanceof Phaser.GameObjects.Image)) return;
      if (dragStartPos.has(obj)) {
        dragStartPos.delete(obj);
        return; // already handled in dragend
      }
      const item = this.renderedFurniture.find((f) => f.sprite === obj);
      if (!item || !item.data.movable) return;
      applyFurnitureFlip(obj);
    });

    // Direct tap-to-sit on nearby chair/bench, plus Tap-to-Move when controlMode === 'tap'
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (
        this.mapEditorActive ||
        gameStore.decorMode ||
        gameStore.worldInputLocked ||
        Date.now() < gameStore.inputCooldownUntilMs ||
        this.activityBusy ||
        !this.player ||
        !gameStore.state.started
      ) {
        return;
      }
      // Ignore taps that originated on React UI overlays (HUD, HP, Agenda, Aksi, Modals)
      if (pointer.event && pointer.event.target !== this.game.canvas) {
        return;
      }
      const wx = pointer.worldX;
      const wy = pointer.worldY;
      let tappedChair: RenderedFurnitureItem | null = null;
      let bestTapDist = 44;
      for (const item of this.renderedFurniture) {
        if (item.data.action !== 'sit') continue;
        const sx = item.data.x + (item.data.seatOffsetX ?? 0);
        const sy = item.data.y + (item.data.seatOffsetY ?? -12);
        const dTap = Math.hypot(wx - sx, wy - sy);
        if (dTap < bestTapDist) {
          bestTapDist = dTap;
          tappedChair = item;
        }
      }
      if (tappedChair) {
        if (this.seatedChair?.data.uid === tappedChair.data.uid) {
          this.standUp();
          return;
        }
        const seatX = tappedChair.data.x + (tappedChair.data.seatOffsetX ?? 0);
        const seatY = tappedChair.data.y + (tappedChair.data.seatOffsetY ?? 0);
        const dPlayer = Math.hypot(this.player.x - seatX, this.player.y - seatY);
        if (dPlayer <= 185) {
          this.tapTarget = null;
          this.sitOnFurniture(tappedChair.data.uid);
          return;
        }
      }

      if (SaveManager.getControlMode() !== 'tap') {
        return;
      }

      // 0) Direct tap right on a doorway/portal? Prioritize door over nearby NPCs/cats!
      let goalX = wx;
      let goalY = wy;
      let stopRadius = 10;
      let isInteractTarget = false;

      let bestDirectPortalDist = 54;
      for (const portal of this.currentLoc.portals) {
        const d = Math.hypot(wx - portal.x, wy - portal.y);
        if (d < Math.min(bestDirectPortalDist, portal.radius * 0.78)) {
          bestDirectPortalDist = d;
          goalX = portal.x;
          goalY = portal.y;
          stopRadius = Math.min(44, portal.radius * 0.5);
          isInteractTarget = true;
        }
      }

      // 1) Tapped on an NPC? Walk close enough to trigger interaction prompt
      if (!isInteractTarget) {
        let bestNpcDist = 46;
        for (const npc of this.renderedNpcs) {
          const d = Math.hypot(wx - npc.x, wy - (npc.y - 26));
          if (d < bestNpcDist) {
            bestNpcDist = d;
            goalX = npc.x;
            goalY = npc.y;
            stopRadius = 56;
            isInteractTarget = true;
          }
        }
      }

      // 2) Tapped on interactive furniture (desk, bed, wardrobe, podium, distant chair)?
      if (!isInteractTarget) {
        let bestFurnDist = 50;
        for (const item of this.renderedFurniture) {
          if (!item.data.action) continue;
          const d = Math.hypot(wx - item.data.x, wy - item.data.y);
          if (d < bestFurnDist) {
            bestFurnDist = d;
            goalX = item.data.x;
            goalY = item.data.y;
            stopRadius = 48;
            isInteractTarget = true;
          }
        }
      }

      // 3) Wider portal halo tap fallback
      if (!isInteractTarget) {
        let bestPortalDist = 72;
        for (const portal of this.currentLoc.portals) {
          const d = Math.hypot(wx - portal.x, wy - portal.y);
          if (d < Math.min(bestPortalDist, portal.radius * 0.95)) {
            bestPortalDist = d;
            goalX = portal.x;
            goalY = portal.y;
            stopRadius = Math.min(46, portal.radius * 0.55);
            isInteractTarget = true;
          }
        }
      }

      this.clearTapTarget();
      this.tapTarget = { x: goalX, y: goalY, stopRadius };
      this.tapStuckMs = 0;
      this.tapLastDist = Math.hypot(goalX - this.player.x, goalY - this.player.y);
      this.spawnTapRipple(goalX, goalY, isInteractTarget);
      this.showTapDestinationMarker(goalX, goalY, isInteractTarget);
    });

    this.interiorAtmosphere = new InteriorAtmosphere(this, () => {
      if (this.currentLoc) {
        this.updateDayNightTint(true);
      }
    });
    this.loadCurrentLocation();

    // Lazy-load ONLY the 3 active player Paper Doll PNG layers at startup (wardrobe loads extras on demand)
    preloadAppearanceSprites(gameStore.state.appearance);

    // Load legacy custom 4x3 NPC walksheets (e.g., Bu Retno) asynchronously and upgrade NPCs in-place
    ensureCustomWalksheets(this).then(() => {
      this.customWalksheetsReady = true;
      if (this.scene && this.sys && this.sys.isActive()) {
        this.applyLoadedWalksheets();
      }
    });

    this.unsubscribeStore = gameStore.subscribeScene((reason) => {
      if (!this.scene || !this.sys || !this.sys.isActive()) return;
      if (reason === 'location' || reason === 'full_reload') {
        this.loadCurrentLocation();
      } else if (reason === 'appearance') {
        if (this.player) {
          this.player.rebuildAppearance(gameStore.state.appearance);
        }
      } else if (reason === 'time') {
        this.rebuildNpcs();
        this.updateDayNightTint();
        if (
          this.currentLoc?.id === 'campus_classroom' ||
          this.currentLoc?.id === 'campus_tata_boga' ||
          this.currentLoc?.id === 'campus_seni'
        ) {
          this.rebuildZoneSigns();
        }
      } else if (reason === 'date_session') {
        const session = gameStore.activeDateSession;
        for (const n of this.renderedNpcs) {
          if (session && session.locationId === this.currentLoc?.id && n.id === session.npcId) {
            n.storyLocked = session.inDialog;
            if (this.player) {
              n.char.setFacingFromVector(this.player.x - n.x, this.player.y - n.y);
            }
          }
        }
      } else if (reason === 'state') {
        this.syncHealthNpcMarkers();
      } else if (reason === 'furniture' || reason === 'decor_mode') {
        this.rebuildFurniture();
        this.rebuildRoomUpgrades();
        this.syncAnimals();
        this.updateDecorBanner();
        // If exiting decorMode while standing inside a newly moved furniture collision box, nudge player to nearest free spot
        if (!gameStore.decorMode && this.player && this.currentLoc.isEditable && !this.canMoveTo(this.player.x, this.player.y)) {
          let nudged = false;
          for (let r = 16; r <= 120 && !nudged; r += 16) {
            for (let a = 0; a < 12; a++) {
              const rad = (a * Math.PI * 2) / 12;
              const nx = this.player.x + Math.cos(rad) * r;
              const ny = this.player.y + Math.sin(rad) * r;
              if (this.canMoveTo(nx, ny)) {
                this.player.setPosition(nx, ny);
                this.player.setDepth(ny);
                nudged = true;
                break;
              }
            }
          }
          if (!nudged) {
            this.player.setPosition(this.currentLoc.spawn.x, this.currentLoc.spawn.y);
            this.player.setDepth(this.currentLoc.spawn.y);
          }
        }
      }
    });

    this.unsubscribeControlMode = SaveManager.subscribeControlMode((mode) => {
      if (mode !== 'tap') {
        this.tapTarget = null;
        this.tapStuckMs = 0;
      } else {
        this.joystickVec = { x: 0, y: 0 };
      }
    });

    this.storyActionListener = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action?: string; npcId?: string }>).detail;
      if (!detail?.action || !this.sys?.isActive()) return;
      this.handleStoryAction(detail.action, detail.npcId);
    };
    window.addEventListener('sak-story-action', this.storyActionListener);
    this.debugAmbientListener = () => {
      this.trySpawnAmbientBubble(true);
    };
    window.addEventListener('sak-debug-ambient-bubble', this.debugAmbientListener);
    this.animalReactListener = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ animalId?: string; bubble?: string; chase?: boolean }>
      ).detail;
      if (!detail?.animalId) return;
      const found = this.renderedAnimals.find((a) => a.id === detail.animalId);
      if (!found || !found.sprite.active) return;
      if (detail.bubble) {
        this.spawnAnimalBubble(found.sprite.x, found.sprite.y - found.sprite.displayHeight - 8, detail.bubble);
      }
      if (detail.chase && this.player?.active) {
        found.chasing = true;
        const dx = this.player.x - found.sprite.x;
        const dy = this.player.y - found.sprite.y;
        const dist = Math.hypot(dx, dy) || 1;
        const stepDist = Math.min(64, Math.max(0, dist - 48));
        if (stepDist <= 4) {
          found.chasing = false;
          return;
        }
        const tx = found.sprite.x + (dx / dist) * stepDist;
        const ty = found.sprite.y + (dy / dist) * stepDist;
        this.tweens.add({
          targets: found.sprite,
          x: tx,
          y: ty,
          duration: 420,
          ease: 'Quad.easeOut',
          yoyo: true,
          onComplete: () => {
            found.chasing = false;
          },
        });
      }
    };
    window.addEventListener('sak-animal-react', this.animalReactListener);

    this.isLowGraphics = SaveManager.getGraphicsQuality() === 'low';
    this.unsubscribeGraphics = SaveManager.subscribeGraphicsQuality((quality) => {
      const nextLow = quality === 'low';
      if (this.isLowGraphics === nextLow) return;
      this.isLowGraphics = nextLow;
      if (!this.scene || !this.sys?.isActive() || !this.currentLoc) return;
      this.cameras.main.roundPixels = nextLow;
      if (nextLow) {
        this.clearOutdoorRainPuddles();
        if (this.hygieneVisual) {
          this.hygieneVisual.destroy();
          this.hygieneVisual = null;
        }
      } else {
        // Restore visibility of any NPCs/crowd/animals that were culled off-screen in Low mode
        this.renderedNpcs.forEach((n) => n.char.setVisible(true));
        this.renderedPasarCrowd.forEach((n) => n.char.setVisible(true));
        this.renderedAnimals.forEach((a) => a.sprite.setVisible(true));
      }
      this.ambientModeKey = '';
      this.outdoorPuddleKey = '';
      this.rebuildFurniture();
      this.updateDayNightTint(true);
    });

    const onSceneResume = () => {
      if (this.currentLoc && this.sys?.isActive()) {
        this.applyCameraLayout(this.currentLoc);
        this.updateDayNightTint(true);
      }
    };
    this.events.on(Phaser.Scenes.Events.RESUME, onSceneResume);

    const onScaleResize = () => {
      if (this.currentLoc && this.cameras?.main) {
        this.applyCameraLayout(this.currentLoc);
      }
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onScaleResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onSceneResume);
      this.scale.off(Phaser.Scale.Events.RESIZE, onScaleResize);
      this.input.removeAllListeners();
      this.input.keyboard?.removeAllListeners();
      this.input.keyboard?.removeAllKeys(true);
      if (this.unsubscribeStore) {
        this.unsubscribeStore();
        this.unsubscribeStore = null;
      }
      if (this.unsubscribeControlMode) {
        this.unsubscribeControlMode();
        this.unsubscribeControlMode = null;
      }
      if (this.unsubscribeGraphics) {
        this.unsubscribeGraphics();
        this.unsubscribeGraphics = null;
      }
      if (this.storyActionListener) {
        window.removeEventListener('sak-story-action', this.storyActionListener);
        this.storyActionListener = null;
      }
      if (this.debugAmbientListener) {
        window.removeEventListener('sak-debug-ambient-bubble', this.debugAmbientListener);
        this.debugAmbientListener = null;
      }
      if (this.animalReactListener) {
        window.removeEventListener('sak-animal-react', this.animalReactListener);
        this.animalReactListener = null;
      }
      this.clearSleepVeil();
      this.clearWorld();
      this.clearAnimals();
      this.clearPasarCrowd();
      this.clearMapOverlays();
      this.clearAmbientBubble();
      if (this.interiorAtmosphere) {
        this.interiorAtmosphere.destroy();
        this.interiorAtmosphere = null;
      }
      if (this.hygieneVisual) {
        this.hygieneVisual.destroy();
        this.hygieneVisual = null;
      }
      this.clearHygieneBubbles();
      this.clearBathroomMarkers();
      this.npcHygieneCooldown.clear();
      this.scriptedWalkingChars.clear();
      this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
      this.clearOutdoorRainPuddles();
      this.time.removeAllEvents();
      this.tweens.killAll();
      if (shouldCapDprToOne()) {
        pruneUnusedInteriorBgTextures(this, ['title_bg_gang_kos']);
      }
      soundFX.setRainAmbience(false, false);
      this.setActivityBusy(false);
      this.clearTapTarget();
    });

    this.callbacks.onLoadProgress?.(1);
    this.callbacks.onSceneReady?.();
  }

  private showTapDestinationMarker(x: number, y: number, highlight = false) {
    if (this.tapMarker) {
      this.tapMarker.destroy();
      this.tapMarker = null;
    }
    const color = highlight ? 0xfce277 : 0xfff3d6;
    const container = this.add.container(x, y).setDepth(Math.max(y + 8, 3995));
    const outer = this.add.ellipse(0, 0, 22, 11, color, 0.22).setStrokeStyle(2, color, 0.85);
    const center = this.add.circle(0, 0, 3, color, 0.95);
    container.add([outer, center]);
    if (!this.isLowGraphics) {
      this.tweens.add({
        targets: outer,
        scaleX: { from: 0.92, to: 1.18 },
        scaleY: { from: 0.92, to: 1.18 },
        alpha: { from: 0.88, to: 0.45 },
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.tapMarker = container;
  }

  private spawnTapRipple(x: number, y: number, highlight = false) {
    const color = highlight ? 0xfce277 : 0xfff3d6;
    const ring = this.add
      .circle(x, y, 6, color, 0.22)
      .setStrokeStyle(2.5, color, 0.9)
      .setDepth(Math.max(y + 10, 4000));

    const dot = this.add
      .circle(x, y, 3, color, 0.95)
      .setDepth(Math.max(y + 11, 4001));

    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.tweens.add({
      targets: dot,
      scale: 0.4,
      alpha: 0,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => dot.destroy(),
    });
  }

  private applyLoadedWalksheets() {
    this.renderedNpcs.forEach((npc) => {
      if (!hasNpcSpritesheet(npc.id) && hasCustomWalksheet(npc.id)) {
        npc.char.setWalksheet(npc.id);
      }
    });
  }

  private clearSleepVeil() {
    if (this.activeSleepVeil) {
      this.activeSleepVeil.destroy();
      this.activeSleepVeil = null;
    }
    if (this.activeSleepGlow) {
      this.activeSleepGlow.destroy();
      this.activeSleepGlow = null;
    }
  }

  private clearOutdoorRainPuddles() {
    for (const tw of this.outdoorPuddleTweens) {
      tw.stop();
    }
    this.outdoorPuddleTweens = [];
    for (const obj of this.outdoorPuddles) {
      obj.destroy();
    }
    this.outdoorPuddles = [];
    this.outdoorPuddleKey = '';
  }

  private ensureOrganicPuddleTextures() {
    const shapes: { key: string; lobes: [number, number, number, number][] }[] = [
      {
        key: 'rain_puddle_0',
        lobes: [
          [64, 34, 44, 17],
          [42, 30, 26, 13],
          [88, 36, 24, 12],
          [60, 42, 28, 11],
        ],
      },
      {
        key: 'rain_puddle_1',
        lobes: [
          [62, 33, 42, 16],
          [86, 29, 25, 12],
          [38, 37, 22, 11],
          [68, 41, 26, 11],
        ],
      },
    ];

    for (const def of shapes) {
      if (this.textures.exists(def.key)) continue;
      const cw = 128;
      const ch = 64;
      const canvasTex = this.textures.createCanvas(def.key, cw, ch);
      if (!canvasTex) continue;
      const ctx = canvasTex.getContext();
      ctx.clearRect(0, 0, cw, ch);

      // 1. Soft dark wet-pavement halo around the puddle edge
      ctx.save();
      ctx.fillStyle = 'rgba(20, 32, 48, 0.24)';
      for (const [cx, cy, rx, ry] of def.lobes) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 5, ry + 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Main organic translucent water body with subtle gradient reflection
      ctx.save();
      const waterGrad = ctx.createLinearGradient(18, 14, 110, 52);
      waterGrad.addColorStop(0, 'rgba(180, 212, 240, 0.52)');
      waterGrad.addColorStop(0.5, 'rgba(130, 172, 212, 0.42)');
      waterGrad.addColorStop(1, 'rgba(92, 132, 176, 0.48)');
      ctx.fillStyle = waterGrad;
      for (const [cx, cy, rx, ry] of def.lobes) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Soft diagonal specular sky-sheen streak inside the puddle
      ctx.save();
      const sheenGrad = ctx.createRadialGradient(54, 29, 2, 58, 31, 32);
      sheenGrad.addColorStop(0, 'rgba(235, 246, 255, 0.42)');
      sheenGrad.addColorStop(0.55, 'rgba(210, 232, 252, 0.14)');
      sheenGrad.addColorStop(1, 'rgba(210, 232, 252, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.beginPath();
      ctx.ellipse(58, 31, 32, 11, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      canvasTex.refresh();
    }
  }

  private rebuildOutdoorRainPuddles(isRaining: boolean, isNight: boolean) {
    const nextKey = `${this.currentLoc.id}|${isRaining ? 1 : 0}|${isNight ? 1 : 0}|${this.isLowGraphics ? 'l' : 'n'}`;
    if (nextKey === this.outdoorPuddleKey) return;
    this.clearOutdoorRainPuddles();
    this.outdoorPuddleKey = nextKey;

    if (this.isLowGraphics || !isRaining || this.currentLoc.theme !== 'outdoor_gang') return;
    this.ensureOrganicPuddleTextures();

    const spotMap: Record<string, { x: number; y: number; sx: number; sy: number }[]> = {
      gang_kos: [
        { x: 435, y: 465, sx: 0.72, sy: 0.66 },
        { x: 560, y: 545, sx: 0.58, sy: 0.54 },
        { x: 350, y: 585, sx: 0.64, sy: 0.58 },
        { x: 510, y: 365, sx: 0.54, sy: 0.5 },
        { x: 645, y: 450, sx: 0.6, sy: 0.54 },
        { x: 325, y: 745, sx: 0.68, sy: 0.6 },
      ],
      area_kafe: [
        { x: 390, y: 360, sx: 0.7, sy: 0.62 },
        { x: 540, y: 430, sx: 0.58, sy: 0.52 },
        { x: 445, y: 550, sx: 0.66, sy: 0.58 },
        { x: 645, y: 520, sx: 0.56, sy: 0.5 },
        { x: 315, y: 650, sx: 0.62, sy: 0.56 },
      ],
      area_kampus: [
        { x: 758, y: 455, sx: 0.72, sy: 0.64 },
        { x: 868, y: 520, sx: 0.6, sy: 0.54 },
        { x: 673, y: 565, sx: 0.56, sy: 0.52 },
        { x: 818, y: 665, sx: 0.66, sy: 0.6 },
        { x: 908, y: 390, sx: 0.54, sy: 0.5 },
      ],
      area_kantor: [
        { x: 420, y: 455, sx: 0.7, sy: 0.62 },
        { x: 545, y: 390, sx: 0.6, sy: 0.54 },
        { x: 495, y: 575, sx: 0.66, sy: 0.58 },
        { x: 645, y: 515, sx: 0.58, sy: 0.52 },
        { x: 345, y: 635, sx: 0.56, sy: 0.52 },
      ],
    };

    const spots = spotMap[this.currentLoc.id] || [];
    const puddleTint = isNight ? 0x6f8db8 : 0xd8ecff;
    const rippleColor = isNight ? 0xc2defa : 0xf0f8ff;

    spots.forEach((pt, idx) => {
      if (!this.canMoveTo(pt.x, pt.y)) return;

      const texKey = idx % 2 === 0 ? 'rain_puddle_0' : 'rain_puddle_1';
      const puddle = this.add
        .image(pt.x, pt.y, texKey)
        .setOrigin(0.5, 0.5)
        .setScale(pt.sx, pt.sy)
        .setFlipX(idx % 3 === 1)
        .setTint(puddleTint)
        .setAlpha(isNight ? 0.78 : 0.72)
        .setDepth(0.86);

      const ripple = this.add
        .ellipse(pt.x + (idx % 2 === 0 ? 5 : -6), pt.y + 1, 20 * pt.sx, 9 * pt.sy, 0x000000, 0)
        .setStrokeStyle(1.3, rippleColor, 0.62)
        .setDepth(0.9)
        .setScale(0.3)
        .setAlpha(0.75);

      const tw = this.tweens.add({
        targets: ripple,
        scale: 1.75,
        alpha: 0,
        duration: 1050 + (idx % 3) * 240,
        delay: idx * 260,
        repeat: -1,
        repeatDelay: 350 + (idx % 2) * 320,
        ease: 'Quad.easeOut',
      });

      this.outdoorPuddles.push(puddle, ripple);
      this.outdoorPuddleTweens.push(tw);
    });
  }

  private clearWorld() {
    this.activityBusy = false;
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.clearSleepVeil();
    this.clearOutdoorRainPuddles();
    this.interiorAtmosphere?.clearLampGlows();
    this.interiorAtmosphere?.clearWindowLayer();
    this.scriptedWalkingChars.clear();
    this.clearSeatedBackOverlay();
    this.seatedChair = null;
    if (this.bgImage) {
      this.bgImage.destroy();
      this.bgImage = null;
    }
    if (this.nightOverlay) {
      this.nightOverlay.destroy();
      this.nightOverlay = null;
    }
    if (this.decorHintText) {
      this.decorHintText.destroy();
      this.decorHintText = null;
    }
    if (this.player) {
      this.player.destroy();
    }
    this.decorEffectTweens.forEach((t) => t.stop());
    this.decorEffectTweens = [];
    this.decorEffectObjects.forEach((o) => o.destroy());
    this.decorEffectObjects = [];
    this.renderedFurniture.forEach((f) => {
      f.sprite?.destroy();
      f.backSprite?.destroy();
      f.shadow?.destroy();
      f.highlight?.destroy();
    });
    this.renderedFurniture = [];
    this.renderedCustomSprites.forEach((c) => {
      c.sprite.destroy();
      c.shadows?.forEach((sh) => sh.destroy());
      c.nightGlow?.destroy();
    });
    this.renderedCustomSprites = [];
    this.renderedUpgradeSprites.forEach((s) => s.destroy());
    this.renderedUpgradeSprites = [];
    this.renderedNpcs.forEach((n) => n.char.destroy());
    this.renderedNpcs = [];
    this.clearPasarCrowd();
    this.clearAnimals();
    this.clearMapOverlays();
    this.renderedSigns.forEach((s) => s.destroy());
    this.renderedSigns = [];
    this.portalSignEntries = [];
    this.clearHygieneBubbles();
    this.clearAmbientBubble();
    this.clearBathroomMarkers();
    this.npcHygieneCooldown.clear();
    this.ambientMotes.forEach((m) => m.node.destroy());
    this.ambientMotes = [];
    this.ambientModeKey = '';
    this.clearMapEditorOverlay();
  }

  private getEffectiveBgKey(loc: LocationConfig): string | undefined {
    return loc.bgTextureKey;
  }

  private applyIllustratedBgIfAvailable() {
    const loc = this.currentLoc;
    if (!loc) return;
    const effectiveKey = this.getEffectiveBgKey(loc);
    if (!effectiveKey || !this.textures.exists(effectiveKey)) return;
    if (this.bgImage && this.bgImage.texture.key === effectiveKey) {
      if (loc.theme !== 'outdoor_gang') {
        this.interiorAtmosphere?.applyRoomWindowLayer(
          loc.id,
          this.bgImage.displayWidth,
          this.bgImage.displayHeight,
          this.bgImage.x,
          this.bgImage.y
        );
        this.updateDayNightTint(true);
      }
      return;
    }
    if (this.bgImage) {
      this.bgImage.destroy();
      this.bgImage = null;
    }
    if (isCampusDioramaLocation(loc.id)) {
      const cfg = CAMPUS_INTERIOR_CONFIG[loc.id];
      const img = this.add.image(cfg.floorOffset.x, cfg.floorOffset.y, effectiveKey).setOrigin(0, 0).setDepth(0);
      // Preserve native aspect ratio — never stretch baseRoom to force-fit phone width
      const uniformScale = Math.min(
        cfg.worldWidth / Math.max(1, img.width),
        cfg.worldHeight / Math.max(1, img.height)
      );
      img.setScale(uniformScale);
      const drawW = img.width * uniformScale;
      const drawH = img.height * uniformScale;
      img.setPosition(
        cfg.floorOffset.x + (cfg.worldWidth - drawW) / 2,
        cfg.floorOffset.y + (cfg.worldHeight - drawH) / 2
      );
      this.bgImage = img;
      this.interiorAtmosphere?.applyRoomWindowLayer(loc.id, drawW, drawH, img.x, img.y);
      this.updateDayNightTint(true);
      return;
    }
    this.bgImage = this.add
      .image(0, 0, effectiveKey)
      .setOrigin(0, 0)
      .setDisplaySize(loc.width, loc.height)
      .setDepth(0);
    if (loc.theme !== 'outdoor_gang') {
      this.interiorAtmosphere?.applyRoomWindowLayer(loc.id, loc.width, loc.height, 0, 0);
      this.updateDayNightTint(true);
    }
  }

  private loadCurrentLocation() {
    this.clearWorld();
    this.clearTapTarget();
    const state = gameStore.state;
    const loc = LOCATIONS[state.location] || LOCATIONS.gang_kos;
    const prevLocId = this.currentLoc?.id;
    this.currentLoc = loc;
    if (import.meta.env.DEV) {
      this.captureMapEditorOriginal(loc);
      this.applyMapEditorOverrideIfAny(loc);
    }

    // On iOS / in-app WebViews, release previously visited room background canvases
    // so WebKit's strict canvas backing-store RAM limit never triggers a silent page reload.
    if (shouldCapDprToOne()) {
      const keepKeys = [
        loc.bgTextureKey,
        `window_view_${loc.id}`,
        'title_bg_gang_kos',
      ].filter((k): k is string => Boolean(k));
      pruneUnusedInteriorBgTextures(this, keepKeys);
    }

    // Auto-trigger Saturday morning Ferry jogging intro when exiting kos into gang_kos
    const exitedKos =
      prevLocId === 'kos_tier1' ||
      prevLocId === 'kos_tier1_common' ||
      prevLocId === 'kos_tier2' ||
      prevLocId === 'kos_tier3';
    if (
      exitedKos &&
      loc.id === 'gang_kos' &&
      !gameStore.state.joggingUnlocked &&
      isSaturday(gameStore.state.dayOfWeek) &&
      gameStore.state.hour >= 6 &&
      (gameStore.state.hour < 10 || (gameStore.state.hour === 10 && gameStore.state.minute <= 30)) &&
      (gameStore.state.hygiene ?? 100) >= 15 &&
      !gameStore.storyBusy
    ) {
      this.time.delayedCall(420, () => {
        if (this.currentLoc?.id === 'gang_kos' && !gameStore.state.joggingUnlocked) {
          window.dispatchEvent(
            new CustomEvent('sak-story-action', { detail: { action: 'ferry_jogging_intro' } })
          );
        }
      });
    }

    this.cameras.main.resetFX();
    this.cameras.main.setBackgroundColor('#2B201A');

    const isOutdoor = loc.theme === 'outdoor_gang';
    const campusCfg = isCampusDioramaLocation(loc.id) ? CAMPUS_INTERIOR_CONFIG[loc.id] : null;
    if (campusCfg) {
      if (loc.bgTextureKey && this.textures.exists(loc.bgTextureKey)) {
        const img = this.add
          .image(campusCfg.floorOffset.x, campusCfg.floorOffset.y, loc.bgTextureKey)
          .setOrigin(0, 0)
          .setDepth(0);
        const uniformScale = Math.min(
          campusCfg.worldWidth / Math.max(1, img.width),
          campusCfg.worldHeight / Math.max(1, img.height)
        );
        img.setScale(uniformScale);
        img.setPosition(
          campusCfg.floorOffset.x + (campusCfg.worldWidth - img.width * uniformScale) / 2,
          campusCfg.floorOffset.y + (campusCfg.worldHeight - img.height * uniformScale) / 2
        );
        this.bgImage = img;
      } else {
        const bgKey = `bg_placeholder_${loc.id}`;
        bakeCampusInteriorPlaceholder(this, bgKey, loc);
        this.bgImage = this.add
          .image(campusCfg.floorOffset.x, campusCfg.floorOffset.y, bgKey)
          .setOrigin(0, 0)
          .setDepth(0);
      }
    } else if (this.getEffectiveBgKey(loc) && this.textures.exists(this.getEffectiveBgKey(loc)!)) {
      this.bgImage = this.add
        .image(0, 0, this.getEffectiveBgKey(loc)!)
        .setOrigin(0, 0)
        .setDisplaySize(loc.width, loc.height)
        .setDepth(0);
    } else {
      const bgKey = isOutdoor ? `bg_${loc.id}_t${state.kosTier}` : `bg_${loc.id}`;
      if (isOutdoor) {
        bakeOutdoorGangTexture(this, bgKey, loc, state.kosTier);
      } else {
        bakeInteriorRoomTexture(this, bgKey, loc);
      }
      this.bgImage = this.add.image(0, 0, bgKey).setOrigin(0, 0).setDepth(0);
    }

    const spawn = gameStore.pendingSpawn || loc.spawn;
    gameStore.pendingSpawn = null;
    this.player = new LayeredCharacter(
      this,
      spawn.x,
      spawn.y,
      'player_main',
      state.appearance,
      undefined,
      null,
      true
    );
    // Proportional character scaling: outdoor uses 0.56; campus dioramas match Warkop Bang Den (0.94)
    const roomCharScale = campusCfg
      ? campusCfg.characterScale
      : isOutdoor
        ? 0.56
        : loc.bgTextureKey
          ? loc.isEditable
            ? 1.06
            : 0.94
          : 0.86;
    this.player.setWorldScale(roomCharScale);
    this.player.setDepth(spawn.y);
    const activeDate = gameStore.activeDateSession;
    if (activeDate && activeDate.locationId === loc.id) {
      this.player.setDirection(activeDate.mcSpawn.dir);
    }

    this.rebuildFurniture();
    this.rebuildCustomSprites();
    this.rebuildRoomUpgrades();
    this.rebuildZoneSigns();
    this.rebuildNpcs();
    this.hydrateLocationAssets(loc);

    this.applyCameraLayout(loc, true);
    if (activeDate && activeDate.locationId === loc.id) {
      this.cameras.main.fadeIn(260, 27, 18, 13);
    }

    if (isOutdoor) {
      this.interiorAtmosphere?.setEnabled(false);
      this.nightOverlay = this.add
        .rectangle(this.cameras.main.width / 2, this.cameras.main.height / 2, 3200, 3200, 0x000000, 0)
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0)
        .setDepth(9000);
    } else {
      this.interiorAtmosphere?.setEnabled(true);
      this.interiorAtmosphere?.applyRoomPreset(loc.id);
      if (this.bgImage) {
        this.interiorAtmosphere?.applyRoomWindowLayer(
          loc.id,
          this.bgImage.displayWidth,
          this.bgImage.displayHeight,
          this.bgImage.x,
          this.bgImage.y
        );
      } else {
        this.interiorAtmosphere?.applyRoomWindowLayer(loc.id, loc.width, loc.height, 0, 0);
      }
      this.interiorAtmosphere?.syncViewport();
    }
    this.rebuildAmbientMotes();
    this.updateDayNightTint(true);
    this.updateDecorBanner();
    this.checkOpeningStoryTriggers(spawn);
    if (this.mapEditorActive) {
      this.ensureMapEditorSelections();
      this.renderMapEditorOverlay();
      this.emitMapEditorState();
    }
  }

  private getCurrentNpcScale(): number {
    if (isCampusDioramaLocation(this.currentLoc.id)) {
      return CAMPUS_INTERIOR_CONFIG[this.currentLoc.id].characterScale;
    }
    const isOutdoorLoc = this.currentLoc.theme === 'outdoor_gang';
    return isOutdoorLoc
      ? 0.56
      : this.currentLoc.bgTextureKey
        ? this.currentLoc.isEditable
          ? 1.06
          : 0.94
        : 0.86;
  }

  private ensureStoryNpc(npcId: string, x: number, y: number, dir: Direction): RenderedNpc | null {
    const existing = this.renderedNpcs.find((n) => n.id === npcId);
    if (existing) {
      existing.x = x;
      existing.y = y;
      existing.anchorX = x;
      existing.anchorY = y;
      existing.targetX = null;
      existing.targetY = null;
      existing.storyLocked = true;
      existing.char.setPosition(x, y);
      existing.char.setDepth(y);
      existing.char.setDirection(dir);
      return existing;
    }

    const npc = getNpcById(npcId);
    if (!npc) return null;
    const npcWsId = hasNpcSpritesheet(npc.id)
      ? npc.id
      : this.customWalksheetsReady && hasCustomWalksheet(npc.id)
        ? npc.id
        : null;
    const ch = new LayeredCharacter(
      this,
      x,
      y,
      `npc_${npc.id}`,
      npc.appearance,
      npc.name,
      npcWsId
    );
    ch.setWorldScale(this.getCurrentNpcScale());
    ch.setDirection(dir);
    ch.setDepth(y);

    const entry: RenderedNpc = {
      id: npc.id,
      name: npc.name,
      char: ch,
      x,
      y,
      anchorX: x,
      anchorY: y,
      targetX: null,
      targetY: null,
      pauseTimerMs: 99999,
      walkSpeed: 72,
      storyLocked: true,
    };
    this.renderedNpcs.push(entry);
    return entry;
  }

  private walkCharacterAlongPath(
    char: LayeredCharacter,
    waypoints: { x: number; y: number }[],
    speedPxPerSec: number,
    onDone?: () => void,
    npcEntry?: RenderedNpc
  ) {
    if (!this.sys?.isActive() || !char.active) {
      this.scriptedWalkingChars.delete(char);
      onDone?.();
      return;
    }
    if (waypoints.length === 0) {
      this.scriptedWalkingChars.delete(char);
      char.updateWalk(16, false);
      onDone?.();
      return;
    }

    const [next, ...rest] = waypoints;
    const dx = next.x - char.x;
    const dy = next.y - char.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) {
      this.walkCharacterAlongPath(char, rest, speedPxPerSec, onDone, npcEntry);
      return;
    }

    this.scriptedWalkingChars.add(char);
    char.setFacingFromVector(dx, dy);
    const duration = Math.max(120, Math.round((dist / Math.max(40, speedPxPerSec)) * 1000));

    this.tweens.add({
      targets: char,
      x: next.x,
      y: next.y,
      duration,
      ease: 'Linear',
      onUpdate: () => {
        if (!char.active) return;
        char.setDepth(char.y);
        if (npcEntry) {
          npcEntry.x = char.x;
          npcEntry.y = char.y;
        }
      },
      onComplete: () => {
        if (!char.active) {
          this.scriptedWalkingChars.delete(char);
          return;
        }
        char.setDepth(char.y);
        if (npcEntry) {
          npcEntry.x = char.x;
          npcEntry.y = char.y;
        }
        if (rest.length > 0) {
          this.walkCharacterAlongPath(char, rest, speedPxPerSec, onDone, npcEntry);
        } else {
          this.scriptedWalkingChars.delete(char);
          char.updateWalk(16, false);
          onDone?.();
        }
      },
    });
  }

  private openStoryDialogue(nodeId: string, npcId?: string) {
    window.dispatchEvent(
      new CustomEvent('sak-open-dialogue', {
        detail: { nodeId, npcId },
      })
    );
  }

  private checkOpeningStoryTriggers(spawn: { x: number; y: number }) {
    const state = gameStore.state;
    if (!state.started || !this.currentLoc || !this.player) return;

    // Moment 1: Bu Retno waiting at the front entrance of Gang Kosan on first arrival
    if (
      this.currentLoc.id === 'gang_kos' &&
      state.hasCompletedPhoneTutorial &&
      !state.storyFlags?.intro_retno_done &&
      !this.pendingStoryArrival
    ) {
      const buRetno = this.ensureStoryNpc('bu_retno', 206, 804, 'down_left');
      if (!buRetno) return;

      this.setActivityBusy(true);
      this.player.setDirection('up_right');
      buRetno.char.showBubble('Nak, sini! Ibu tunggu di depan gang!', 2400);

      // Gentle waving/waiting bounce before stepping forward to greet
      this.tweens.add({
        targets: buRetno.char,
        y: buRetno.char.y - 5,
        duration: 240,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.easeInOut',
      });

      this.time.delayedCall(900, () => {
        if (!this.sys?.isActive() || !this.player?.active || !buRetno.char.active) {
          this.setActivityBusy(false);
          return;
        }
        this.walkCharacterAlongPath(this.player, [{ x: 136, y: 856 }], 96);
        this.walkCharacterAlongPath(
          buRetno.char,
          [{ x: 168, y: 834 }],
          104,
          () => {
            if (!this.sys?.isActive()) return;
            buRetno.char.setDirection('down_left');
            this.player?.setDirection('up_right');
            this.setActivityBusy(false);
            this.openStoryDialogue('bu_retno_opening_wait', 'bu_retno');
          },
          buRetno
        );
      });
      return;
    }

    // Moment 2: Arrived inside Kamar Kos escorted by Bu Retno
    if (this.currentLoc.id === 'kos_tier1' && this.pendingStoryArrival === 'kos_room_briefing') {
      this.pendingStoryArrival = null;
      const buRetno = this.ensureStoryNpc('bu_retno', 312, 458, 'down_right');
      this.player.setDirection('up_left');
      this.setActivityBusy(true);
      this.cameras.main.fadeIn(350, 27, 18, 13);

      this.time.delayedCall(480, () => {
        if (!this.sys?.isActive()) return;
        buRetno?.char.showBubble('Ini kamarmu, Nak!', 1600);
        this.setActivityBusy(false);
        this.openStoryDialogue('bu_retno_room_intro', 'bu_retno');
      });
      return;
    }

    // Moment 3: Exiting Kos Bu Retno into Gang Kosan -> Rendi (cowok) or Lia (cewek) greets!
    if (
      this.currentLoc.id === 'gang_kos' &&
      state.storyFlags?.intro_room_briefing_done &&
      !state.storyFlags?.intro_buddy_campus_done &&
      !this.pendingStoryArrival &&
      Math.hypot(spawn.x - 378, spawn.y - 318) < 120
    ) {
      const buddyId = state.appearance.gender === 'cewek' ? 'lia' : 'rendi';
      const buddy = this.ensureStoryNpc(buddyId, 426, 344, 'up_left');
      if (!buddy) return;

      this.setActivityBusy(true);
      this.player.setDirection('down_right');
      buddy.char.showBubble(
        buddyId === 'lia' ? 'Hai! Baru keluar kamar ya?' : 'Eh bro! Baru keluar kamar?',
        2000
      );

      this.time.delayedCall(620, () => {
        if (!this.sys?.isActive() || !this.player?.active || !buddy.char.active) {
          this.setActivityBusy(false);
          return;
        }
        this.walkCharacterAlongPath(
          buddy.char,
          [{ x: 404, y: 332 }],
          104,
          () => {
            if (!this.sys?.isActive()) return;
            buddy.char.setDirection('up_left');
            this.player?.setDirection('down_right');
            this.setActivityBusy(false);
            const baseBuddyNode =
              buddyId === 'lia' ? 'lia_kos_exit_intro' : 'rendi_kos_exit_intro';
            const kosSuffix = getMajorDef(state.majorId).kosExitNodeSuffix;
            const majorSuffix = kosSuffix ? `_${kosSuffix}` : '';
            this.openStoryDialogue(`${baseBuddyNode}${majorSuffix}`, buddyId);
          },
          buddy
        );
      });
      return;
    }

    // Ilmu Kesehatan Monday theory briefing (Pak Bambang -> Klinik dr. Karin)
    if (
      !state.graduated &&
      state.majorId === 'kesehatan' &&
      this.currentLoc.id === 'campus_classroom' &&
      (!state.storyFlags?.seen_classroom_orientation ||
        (!state.hasHealthPracticumBriefing && state.dayOfWeek === 1))
    ) {
      this.time.delayedCall(380, () => {
        if (!this.sys?.isActive() || this.currentLoc?.id !== 'campus_classroom') return;
        this.openStoryDialogue('pak_bambang_health_monday_briefing', 'pak_bambang');
      });
      return;
    }

    // First-time entering Ruang Kelas / Lab Dapur / Studio Seni -> lecturer orientation (registry-driven)
    if (!state.graduated && !state.storyFlags?.seen_classroom_orientation) {
      const majorDef = getMajorDef(state.majorId);
      if (this.currentLoc.id === majorDef.classroomRoomId) {
        this.time.delayedCall(380, () => {
          if (!this.sys?.isActive() || this.currentLoc?.id !== majorDef.classroomRoomId) return;
          this.openStoryDialogue(majorDef.orientationNodeId, majorDef.lecturerNpcId);
        });
        return;
      }
    }

    // Moment 4: Arrived at Nawasena University gate escorted by Rendi/Lia
    if (this.currentLoc.id === 'area_kampus' && this.pendingStoryArrival === 'campus_arrived') {
      this.pendingStoryArrival = null;
      const buddyId = state.appearance.gender === 'cewek' ? 'lia' : 'rendi';
      const buddy = this.ensureStoryNpc(buddyId, 404, 374, 'down_left');
      this.player.setDirection('up_right');
      this.setActivityBusy(true);
      this.cameras.main.fadeIn(350, 27, 18, 13);

      this.time.delayedCall(480, () => {
        if (!this.sys?.isActive()) return;
        buddy?.char.showBubble('Sudah sampai kampus!', 1600);
        this.setActivityBusy(false);
        this.openStoryDialogue(
          buddyId === 'lia' ? 'lia_campus_arrived' : 'rendi_campus_arrived',
          buddyId
        );
      });
    }
  }

  private handleStoryAction(action: string, npcId?: string) {
    if (action === 'story_scene_ended') {
      this.restoreAllNpcsAfterStory();
      return;
    }
    if (!this.currentLoc || !this.player) return;

    if (action === 'escort_to_kos_room' && this.currentLoc.id === 'gang_kos') {
      const buRetno = this.ensureStoryNpc('bu_retno', 168, 834, 'up_right');
      if (!buRetno) return;

      this.setActivityBusy(true);
      buRetno.char.showBubble('Ayo ikut Ibu ke kamar kosmu!', 2400);

      const retnoPath = [
        { x: 256, y: 745 },
        { x: 382, y: 612 },
        { x: 380, y: 472 },
        { x: 378, y: 318 },
      ];
      const playerPath = [
        { x: 224, y: 775 },
        { x: 368, y: 632 },
        { x: 378, y: 500 },
        { x: 378, y: 350 },
      ];

      this.time.delayedCall(260, () => {
        if (!this.sys?.isActive() || !this.player?.active) return;
        this.walkCharacterAlongPath(this.player, playerPath, 150);
      });

      this.walkCharacterAlongPath(
        buRetno.char,
        retnoPath,
        152,
        () => {
          if (!this.sys?.isActive()) return;
          this.cameras.main.fadeOut(350, 27, 18, 13);
          this.time.delayedCall(380, () => {
            if (!this.sys?.isActive()) return;
            this.pendingStoryArrival = 'kos_room_briefing';
            this.setActivityBusy(false);
            gameStore.travelTo('kos_tier1', { x: 345, y: 505 });
          });
        },
        buRetno
      );
      return;
    }

    if (action === 'ferry_jogging_intro' && this.currentLoc.id === 'gang_kos') {
      if (this.ferryJoggingSceneRunning) return;
      this.ferryJoggingSceneRunning = true;

      const spawnX = 632;
      const spawnY = 268;
      const ferry = this.ensureStoryNpc('ferry', spawnX, spawnY, 'down_left');
      if (!ferry) {
        this.ferryJoggingSceneRunning = false;
        gameStore.unlockFerryJogging();
        window.dispatchEvent(
          new CustomEvent('sak-open-dialogue-node', {
            detail: { nodeId: 'ferry_jogging_intro_1', npcId: 'ferry' },
          })
        );
        return;
      }

      const dx = this.player.x - ferry.x;
      const dy = this.player.y - ferry.y;
      const dist = Math.hypot(dx, dy) || 1;
      const stopDist = Math.max(0, dist - 56);
      const targetX = ferry.x + (dx / dist) * stopDist;
      const targetY = ferry.y + (dy / dist) * stopDist;

      this.setActivityBusy(true);
      ferry.char.showBubble('Woi! Pas banget baru keluar!', 2200);
      this.walkCharacterAlongPath(
        ferry.char,
        [{ x: targetX, y: targetY }],
        145,
        () => {
          this.setActivityBusy(false);
          this.ferryJoggingSceneRunning = false;
          if (this.player?.active) {
            ferry.char.setFacingFromVector(this.player.x - ferry.x, this.player.y - ferry.y);
            this.player.setFacingFromVector(ferry.x - this.player.x, ferry.y - this.player.y);
          }
          gameStore.unlockFerryJogging();
          window.dispatchEvent(
            new CustomEvent('sak-open-dialogue-node', {
              detail: { nodeId: 'ferry_jogging_intro_1', npcId: 'ferry' },
            })
          );
        },
        ferry
      );
      return;
    }

    if (
      action === 'rendi_day1_night_mie' &&
      (this.currentLoc.id === 'kos_tier1_common' || this.currentLoc.id === 'kos_tier1')
    ) {
      if (this.rendiMieSceneRunning) return;
      this.rendiMieSceneRunning = true;

      const isCommon = this.currentLoc.id === 'kos_tier1_common';
      const spawnX = isCommon ? 236 : 386;
      const spawnY = isCommon ? 488 : 522;
      const rendi = this.ensureStoryNpc('rendi', spawnX, spawnY, 'down_right');
      if (!rendi) {
        this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
        return;
      }

      // Compute friendly stop position near player without overlapping
      const dx = this.player.x - spawnX;
      const dy = this.player.y - spawnY;
      const dist = Math.hypot(dx, dy) || 1;
      const stopDist = Math.max(0, dist - 52);
      const targetX = spawnX + (dx / dist) * stopDist;
      const targetY = spawnY + (dy / dist) * stopDist;

      this.setActivityBusy(true);
      rendi.char.showBubble('Eh, masih melek ternyata!', 2000);
      this.walkCharacterAlongPath(
        rendi.char,
        [{ x: targetX, y: targetY }],
        125,
        () => {
          if (!this.sys?.isActive() || !this.player?.active) {
            this.setActivityBusy(false);
            this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
            return;
          }
          rendi.char.setFacingFromVector(this.player.x - rendi.x, this.player.y - rendi.y);
          this.player.setFacingFromVector(rendi.x - this.player.x, rendi.y - this.player.y);
          this.setActivityBusy(false);
          window.dispatchEvent(
            new CustomEvent('sak-open-dialogue-node', {
              detail: { nodeId: 'rendi_day1_night_mie_1', npcId: 'rendi' },
            })
          );
        },
        rendi
      );
      return;
    }

    if (
      action === 'rendi_day1_night_leave' &&
      (this.currentLoc.id === 'kos_tier1_common' || this.currentLoc.id === 'kos_tier1')
    ) {
      const rendi = this.renderedNpcs.find((n) => n.id === 'rendi');
      if (!rendi) {
        this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
        return;
      }
      const isCommon = this.currentLoc.id === 'kos_tier1_common';
      const exitX = isCommon ? 236 : 386;
      const exitY = isCommon ? 488 : 522;
      rendi.char.showBubble('Duluan ya, selamat istirahat!', 1800);
      this.walkCharacterAlongPath(
        rendi.char,
        [{ x: exitX, y: exitY }],
        120,
        () => {
          if (rendi.char.active) {
            this.tweens.add({
              targets: rendi.char,
              alpha: 0,
              duration: 280,
              onComplete: () => {
                rendi.char.destroy();
                this.renderedNpcs = this.renderedNpcs.filter((n) => n.id !== 'rendi');
                this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
              },
            });
          } else {
            this.rendiMieSceneRunning = false;
      this.ferryJoggingSceneRunning = false;
          }
        },
        rendi
      );
      return;
    }

    if (action === 'bu_retno_leave_room' && this.currentLoc.id === 'kos_tier1') {
      const buRetno = this.renderedNpcs.find((n) => n.id === 'bu_retno');
      if (!buRetno) return;
      buRetno.char.showBubble('Semangat kuliahnya, Nak!', 1800);
      this.walkCharacterAlongPath(
        buRetno.char,
        [{ x: 388, y: 528 }],
        118,
        () => {
          if (!buRetno.char.active) return;
          this.tweens.add({
            targets: buRetno.char,
            alpha: 0,
            duration: 280,
            onComplete: () => {
              buRetno.char.destroy();
              this.renderedNpcs = this.renderedNpcs.filter((n) => n.id !== 'bu_retno');
            },
          });
        },
        buRetno
      );
      return;
    }

    if (action === 'escort_to_campus' && this.currentLoc.id === 'gang_kos') {
      const buddyId = npcId || (gameStore.state.appearance.gender === 'cewek' ? 'lia' : 'rendi');
      const buddy = this.ensureStoryNpc(buddyId, 404, 332, 'down_left');
      if (!buddy) return;

      this.setActivityBusy(true);
      buddy.char.showBubble(
        buddyId === 'lia' ? 'Yuk, ikut aku ke kampus!' : 'Gass, ikut gue ke kampus!',
        2400
      );

      const buddyPath = [
        { x: 382, y: 495 },
        { x: 348, y: 662 },
        { x: 162, y: 834 },
      ];
      const playerPath = [
        { x: 378, y: 468 },
        { x: 356, y: 636 },
        { x: 192, y: 814 },
      ];

      this.time.delayedCall(220, () => {
        if (!this.sys?.isActive() || !this.player?.active) return;
        this.walkCharacterAlongPath(this.player, playerPath, 154);
      });

      this.walkCharacterAlongPath(
        buddy.char,
        buddyPath,
        156,
        () => {
          if (!this.sys?.isActive()) return;
          this.cameras.main.fadeOut(350, 27, 18, 13);
          this.time.delayedCall(380, () => {
            if (!this.sys?.isActive()) return;
            this.pendingStoryArrival = 'campus_arrived';
            this.setActivityBusy(false);
            gameStore.travelTo('area_kampus', { x: 697, y: 382 });
          });
        },
        buddy
      );
      return;
    }

    if (action === 'buddy_enter_campus' && this.currentLoc.id === 'area_kampus') {
      const buddyId = npcId || (gameStore.state.appearance.gender === 'cewek' ? 'lia' : 'rendi');
      const buddy = this.renderedNpcs.find((n) => n.id === buddyId);
      if (!buddy) return;
      buddy.char.showBubble(
        buddyId === 'lia' ? 'Semangat kuliahnya ya!' : 'Ketemu di kelas bro!',
        1800
      );
      this.walkCharacterAlongPath(
        buddy.char,
        [{ x: 661, y: 322 }],
        125,
        () => {
          if (!buddy.char.active) return;
          this.tweens.add({
            targets: buddy.char,
            alpha: 0,
            duration: 280,
            onComplete: () => {
              buddy.char.destroy();
              this.renderedNpcs = this.renderedNpcs.filter((n) => n.id !== buddyId);
            },
          });
        },
        buddy
      );
    }
  }

  private rebuildAmbientMotes() {
    this.ambientMotes.forEach((m) => m.node.destroy());
    this.ambientMotes = [];
    if (!this.currentLoc) return;

    const isOutdoor = this.currentLoc.theme === 'outdoor_gang';
    const h = gameStore.state.hour;
    const preview = this.interiorAtmosphere?.getPreviewOverride();
    const isNight = preview?.phase
      ? preview.phase === 'malam' || preview.phase === 'dini_hari'
      : h >= 18 || h < 6;
    const isRaining =
      isOutdoor &&
      (preview?.rain !== undefined ? preview.rain : isNaturalRainActive(gameStore.state));
    this.ambientModeKey = `${this.currentLoc.id}_${isNight ? 'n' : 'd'}_${isRaining ? 'r' : 'c'}_${this.isLowGraphics ? 'l' : 'n'}`;
    const W = this.currentLoc.width;
    const H = this.currentLoc.height;

    if (isRaining) {
      // Screen-space rain streaks (depth 9020, di atas nightOverlay 9000 agar tetap jelas terlihat saat malam!)
      const cam = this.cameras.main;
      const vw = Math.max(420, cam.width);
      const vh = Math.max(760, cam.height);
      const rainCount = this.isLowGraphics ? 12 : 48;
      for (let i = 0; i < rainCount; i++) {
        const rx = Math.random() * vw;
        const ry = Math.random() * vh;
        const isForeground = i % 3 === 0;
        const dropW = isForeground ? 2.2 : 1.5;
        const dropH = isForeground ? 26 + Math.random() * 10 : 16 + Math.random() * 8;
        const alpha = isForeground ? 0.64 : 0.44;
        const color = isForeground ? 0xe6f4ff : 0xc2e0fc;
        const drop = this.add
          .rectangle(rx, ry, dropW, dropH, color, alpha)
          .setAngle(15)
          .setScrollFactor(0)
          .setDepth(9020);
        this.ambientMotes.push({
          node: drop,
          vx: isForeground ? -145 - Math.random() * 35 : -105 - Math.random() * 30,
          vy: isForeground ? 540 + Math.random() * 120 : 390 + Math.random() * 90,
          phase: Math.random() * Math.PI * 2,
          baseAlpha: alpha,
          isRain: true,
        });
      }
      return;
    }

    // Low graphics mode skips non-essential floating dust/firefly particles
    if (this.isLowGraphics) {
      return;
    }

    const count = isOutdoor ? 16 : 12;
    const palette = isOutdoor
      ? isNight
        ? [0xffe785, 0xffd268]
        : [0xfef0b8, 0xf7b9c8, 0xc2e296]
      : [0xfff4cf, 0xfde6b0];

    for (let i = 0; i < count; i++) {
      const mx = isOutdoor ? Math.random() * W : W * 0.2 + Math.random() * W * 0.6;
      const my = isOutdoor ? Math.random() * H : H * 0.2 + Math.random() * H * 0.55;
      const radius = isOutdoor ? (isNight ? 2.8 : 2.6 + Math.random() * 1.4) : 1.8 + Math.random() * 1.4;
      const col = palette[i % palette.length];
      const baseAlpha = isOutdoor ? (isNight ? 0.72 : 0.48) : 0.34;
      const dot = this.add.circle(mx, my, radius, col, baseAlpha).setDepth(8400);
      if (isNight && isOutdoor) {
        dot.setBlendMode(Phaser.BlendModes.ADD);
      }
      this.ambientMotes.push({
        node: dot,
        vx: isOutdoor ? 8 + Math.random() * 12 : 3 + Math.random() * 5,
        vy: isOutdoor ? (isNight ? -4 + Math.random() * 8 : 7 + Math.random() * 10) : -3 - Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        baseAlpha,
        isRain: false,
      });
    }
  }

  private updateAmbientMotes(delta: number) {
    if (!this.currentLoc || this.ambientMotes.length === 0) return;
    const dt = delta / 1000;
    const cam = this.cameras.main;
    const W = this.currentLoc.width;
    const H = this.currentLoc.height;
    const rainW = Math.max(420, cam.width);
    const rainH = Math.max(760, cam.height);

    for (const m of this.ambientMotes) {
      m.phase += dt * (m.isRain ? 1 : 2.1);
      m.node.x += (m.vx + (m.isRain ? 0 : Math.sin(m.phase) * 7)) * dt;
      m.node.y += (m.vy + (m.isRain ? 0 : Math.cos(m.phase * 0.8) * 4)) * dt;

      if (!m.isRain) {
        m.node.setAlpha(m.baseAlpha * (0.55 + 0.45 * Math.sin(m.phase * 1.3)));
      }

      const boundW = m.isRain ? rainW : W;
      const boundH = m.isRain ? rainH : H;
      if (m.node.x > boundW + 30) m.node.x = -20;
      if (m.node.x < -30) m.node.x = boundW + 20;
      if (m.node.y > boundH + 30) m.node.y = -20;
      if (m.node.y < -30) m.node.y = boundH + 20;
    }
  }

  private rebuildCustomSprites() {
    this.renderedCustomSprites.forEach((c) => {
      c.sprite.destroy();
      c.shadows?.forEach((sh) => sh.destroy());
      c.nightGlow?.destroy();
    });
    this.renderedCustomSprites = [];

    const placements = this.currentLoc.customSprites;
    if (!placements || placements.length === 0) return;

    const isIllustratedOutdoor =
      this.currentLoc.theme === 'outdoor_gang' && Boolean(this.currentLoc.bgTextureKey);

    placements.forEach((item) => {
      if (!this.textures.exists(item.textureKey)) return;
      const isOutdoorPole =
        item.textureKey.startsWith('prop_lamp_') || item.textureKey === 'prop_tiang_listrik';
      const isOutdoorTree = item.textureKey.startsWith('prop_pohon_');
      const isOutdoorPot = item.textureKey.startsWith('prop_pot_');
      const useAutoBaseOrigin = isOutdoorPole || isOutdoorTree || isOutdoorPot;
      const originX = item.originX ?? (useAutoBaseOrigin ? getSpriteBaseOriginX(item.textureKey) : 0.5);
      const sprite = this.add.image(item.x, item.y, item.textureKey).setOrigin(originX, 1);
      const scale = item.displayHeight
        ? item.displayHeight / Math.max(1, sprite.height)
        : item.displayWidth / Math.max(1, sprite.width);
      sprite.setScale(scale);
      sprite.setDepth(item.y + (item.depthOffset || 0));

      const shadows: Phaser.GameObjects.GameObject[] = [];
      const isBuilding = item.textureKey.startsWith('bldg_') || item.textureKey.startsWith('pasar_bldg_');

      if (isIllustratedOutdoor && !item.textureKey.startsWith('pasar_bldg_') && item.textureKey !== 'toko_duren') {
        // Warm afternoon color harmony tint so modular buildings/props blend into the golden-hour watercolor map
        sprite.setTint(0xfff0d4);

        if (isBuilding) {
          const baseW = item.displayWidth * 0.94;
          const baseH = baseW * 0.48;
          const shadowCenterY = item.y - baseH * 0.36;

          const outerShadow = this.add
            .ellipse(item.x - 10, shadowCenterY + 6, baseW * 1.04, baseH * 1.02, 0x3b2616, 0.14)
            .setDepth(1.2);
          const contactShadow = this.add
            .ellipse(item.x - 4, shadowCenterY + 2, baseW * 0.88, baseH * 0.84, 0x432b19, 0.22)
            .setDepth(1.4);
          shadows.push(outerShadow, contactShadow);
        } else if (isOutdoorPole) {
          const sw = item.textureKey === 'prop_tiang_listrik' ? 24 : 20;
          const sh = item.textureKey === 'prop_tiang_listrik' ? 10 : 8;
          const propShadow = this.add
            .ellipse(item.x, item.y - 2, sw, sh, 0x3d2818, 0.28)
            .setDepth(1.5);
          shadows.push(propShadow);
        } else if (isOutdoorTree) {
          const canopyShadow = this.add
            .ellipse(item.x + 8, item.y - 4, 74, 30, 0x3b2616, 0.2)
            .setDepth(1.3);
          const trunkShadow = this.add
            .ellipse(item.x, item.y - 2, 26, 11, 0x3d2818, 0.26)
            .setDepth(1.5);
          shadows.push(canopyShadow, trunkShadow);
        } else if (isOutdoorPot) {
          const potShadow = this.add
            .ellipse(item.x, item.y - 3, 30, 12, 0x3d2818, 0.26)
            .setDepth(1.5);
          shadows.push(potShadow);
        } else {
          const sw = Math.max(22, item.displayWidth * 0.82);
          const sh = Math.max(10, sw * 0.36);
          const propShadow = this.add
            .ellipse(item.x - 2, item.y - 3, sw, sh, 0x3d2818, 0.24)
            .setDepth(1.5);
          shadows.push(propShadow);
        }
      }

      let nightGlow: Phaser.GameObjects.Arc | undefined;
      if (item.glowAtNight) {
        let lampHeadX = item.x + 6;
        let lampHeadY = item.y - sprite.displayHeight * 0.78;
        let glowRadius = 38;
        if (item.textureKey === 'prop_lamp_modern_r') {
          lampHeadX = item.x + sprite.displayWidth * (1 - originX) * 0.84;
          lampHeadY = item.y - sprite.displayHeight * 0.9;
          glowRadius = 42;
        } else if (item.textureKey === 'prop_lamp_modern_l') {
          lampHeadX = item.x - sprite.displayWidth * originX * 0.84;
          lampHeadY = item.y - sprite.displayHeight * 0.9;
          glowRadius = 42;
        } else if (item.textureKey === 'prop_lamp_classic') {
          lampHeadX = item.x;
          lampHeadY = item.y - sprite.displayHeight * 0.82;
          glowRadius = 40;
        } else if (item.textureKey === 'prop_tiang_listrik') {
          lampHeadX = item.x + sprite.displayWidth * (1 - originX) * 0.78;
          lampHeadY = item.y - sprite.displayHeight * 0.74;
          glowRadius = 44;
        }
        nightGlow = this.add
          .circle(lampHeadX, lampHeadY, glowRadius, 0xffd97d, 0)
          .setDepth(item.y + 8)
          .setBlendMode(Phaser.BlendModes.ADD);
      }

      if (this.mapEditorActive && this.mapEditorMode === 'sprites') {
        sprite.setInteractive({ draggable: true, useHandCursor: true });
        this.input.setDraggable(sprite);
      }

      this.renderedCustomSprites.push({ data: item, sprite, shadows, nightGlow });
    });

    if (this.nightOverlay && this.renderedCustomSprites.length > 0) {
      this.updateDayNightTint(true);
    }

    this.renderMapEditorOverlay();
  }

  private getMapEditorOverridesStore(): Record<string, Record<string, unknown>> {
    try {
      const raw = localStorage.getItem('sak_dev_map_overrides_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private captureMapEditorOriginal(loc: LocationConfig) {
    if (this.mapEditorOriginals.has(loc.id)) return;
    this.mapEditorOriginals.set(
      loc.id,
      JSON.stringify({
        walkPolygon: loc.walkPolygon,
        walkPolygons: loc.walkPolygons,
        blockedZones: loc.blockedZones,
        portals: loc.portals,
        customSprites: loc.customSprites,
      })
    );
  }

  private applyMapEditorOverrideIfAny(loc: LocationConfig) {
    const store = this.getMapEditorOverridesStore();
    const ov = store[loc.id] as Partial<LocationConfig> | undefined;
    if (!ov) return;
    if (Array.isArray(ov.walkPolygon)) {
      loc.walkPolygon = ov.walkPolygon.map((p) => ({ x: p.x, y: p.y }));
    }
    if (Array.isArray(ov.walkPolygons)) {
      loc.walkPolygons = ov.walkPolygons.map((poly) => poly.map((p) => ({ x: p.x, y: p.y })));
    }
    if (Array.isArray(ov.blockedZones)) {
      loc.blockedZones = ov.blockedZones.map((z) => ({ x: z.x, y: z.y, rx: z.rx, ry: z.ry }));
    }
    if (Array.isArray(ov.portals)) {
      for (const savedPortal of ov.portals) {
        const target = loc.portals.find((p) => p.id === savedPortal.id);
        if (target) {
          target.x = savedPortal.x;
          target.y = savedPortal.y;
          target.radius = savedPortal.radius;
        }
      }
    }
    if (Array.isArray(ov.customSprites) && loc.customSprites) {
      for (const savedSprite of ov.customSprites) {
        const target = loc.customSprites.find((c) => c.uid === savedSprite.uid);
        if (target) {
          target.x = savedSprite.x;
          target.y = savedSprite.y;
          target.displayWidth = savedSprite.displayWidth;
          if (savedSprite.displayHeight !== undefined) target.displayHeight = savedSprite.displayHeight;
          if (savedSprite.depthOffset !== undefined) target.depthOffset = savedSprite.depthOffset;
          target.footprint = savedSprite.footprint ? { ...savedSprite.footprint } : undefined;
        }
      }
    }
  }

  private saveMapEditorOverride() {
    if (!import.meta.env.DEV || !this.currentLoc) return;
    try {
      const store = this.getMapEditorOverridesStore();
      store[this.currentLoc.id] = {
        walkPolygon: this.currentLoc.walkPolygon,
        walkPolygons: this.currentLoc.walkPolygons,
        blockedZones: this.currentLoc.blockedZones || [],
        portals: this.currentLoc.portals.map((p) => ({
          id: p.id,
          x: p.x,
          y: p.y,
          radius: p.radius,
        })),
        customSprites: this.currentLoc.customSprites || [],
      };
      localStorage.setItem('sak_dev_map_overrides_v1', JSON.stringify(store));
    } catch {
      // ignore storage quota errors
    }
  }

  public resetMapEditorLocation() {
    if (!this.currentLoc) return;
    const origRaw = this.mapEditorOriginals.get(this.currentLoc.id);
    if (origRaw) {
      try {
        const orig = JSON.parse(origRaw) as Partial<LocationConfig>;
        if (orig.walkPolygon) this.currentLoc.walkPolygon = orig.walkPolygon;
        this.currentLoc.walkPolygons = orig.walkPolygons;
        this.currentLoc.blockedZones = orig.blockedZones;
        if (orig.portals) {
          this.currentLoc.portals.splice(0, this.currentLoc.portals.length, ...orig.portals);
        }
        if (orig.customSprites) {
          this.currentLoc.customSprites = orig.customSprites;
        }
      } catch {
        // ignore parse errors
      }
    }
    try {
      const store = this.getMapEditorOverridesStore();
      delete store[this.currentLoc.id];
      localStorage.setItem('sak_dev_map_overrides_v1', JSON.stringify(store));
    } catch {
      // ignore
    }
    this.ensureMapEditorSelections();
    this.rebuildCustomSprites();
    this.rebuildZoneSigns();
    this.renderMapEditorOverlay();
    this.emitMapEditorState();
    gameStore.notify(`Reset edit lokal untuk ${this.currentLoc.id} selesai.`, 'info');
  }

  private ensureWalkPolygons(): Array<Array<{ x: number; y: number }>> {
    if (!this.currentLoc.walkPolygons || this.currentLoc.walkPolygons.length === 0) {
      const base = this.currentLoc.walkPolygon?.length
        ? this.currentLoc.walkPolygon.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }))
        : [
            { x: 120, y: 120 },
            { x: Math.max(240, this.currentLoc.width - 120), y: 120 },
            { x: Math.max(240, this.currentLoc.width - 120), y: Math.max(240, this.currentLoc.height - 120) },
            { x: 120, y: Math.max(240, this.currentLoc.height - 120) },
          ];
      this.currentLoc.walkPolygons = [base];
    }
    return this.currentLoc.walkPolygons;
  }

  private syncPrimaryWalkPolygon() {
    if (this.currentLoc.walkPolygons && this.currentLoc.walkPolygons.length > 0) {
      this.currentLoc.walkPolygon = this.currentLoc.walkPolygons[0].map((p) => ({ x: p.x, y: p.y }));
    }
  }

  private ensureMapEditorSelections() {
    const sprites = this.currentLoc.customSprites || [];
    if (this.mapEditorMode === 'sprites' && sprites.length === 0) {
      this.mapEditorMode = 'walk';
    }
    if (sprites.length > 0) {
      if (!this.mapEditorSelectedUid || !sprites.some((s) => s.uid === this.mapEditorSelectedUid)) {
        this.mapEditorSelectedUid = sprites[0].uid;
      }
    } else {
      this.mapEditorSelectedUid = null;
    }

    const polys = this.currentLoc.walkPolygons?.length
      ? this.currentLoc.walkPolygons
      : this.currentLoc.walkPolygon?.length
        ? [this.currentLoc.walkPolygon]
        : [];
    if (this.mapEditorSelectedPolyIdx >= polys.length) this.mapEditorSelectedPolyIdx = 0;
    const activePoly = polys[this.mapEditorSelectedPolyIdx] || [];
    if (this.mapEditorSelectedVertexIdx >= activePoly.length) this.mapEditorSelectedVertexIdx = 0;

    const blocked = this.currentLoc.blockedZones || [];
    if (this.mapEditorSelectedBlockedIdx >= blocked.length) {
      this.mapEditorSelectedBlockedIdx = Math.max(0, blocked.length - 1);
    }

    const portals = this.currentLoc.portals || [];
    if (portals.length > 0) {
      if (!this.mapEditorSelectedPortalId || !portals.some((p) => p.id === this.mapEditorSelectedPortalId)) {
        this.mapEditorSelectedPortalId = portals[0].id;
      }
    } else {
      this.mapEditorSelectedPortalId = null;
    }
  }

  public setMapEditorActive(active: boolean) {
    this.mapEditorActive = active;
    if (!active) {
      this.clearMapEditorOverlay();
    } else {
      this.ensureMapEditorSelections();
    }
    this.rebuildCustomSprites();
    this.emitMapEditorState();
  }

  public setMapEditorMode(mode: 'sprites' | 'walk' | 'blocked' | 'portals') {
    this.mapEditorMode = mode;
    if (mode === 'walk') this.ensureWalkPolygons();
    this.ensureMapEditorSelections();
    this.rebuildCustomSprites();
    this.emitMapEditorState();
  }

  public selectMapSprite(uid: string) {
    this.mapEditorSelectedUid = uid;
    this.drawMapEditorGraphics();
    this.emitMapEditorState();
  }

  public updateSelectedMapSprite(patch: {
    dx?: number;
    dy?: number;
    dWidth?: number;
    dDepth?: number;
    dColW?: number;
    dColH?: number;
    dOffX?: number;
    dOffY?: number;
    toggleCollision?: boolean;
    toggleIso?: boolean;
  }) {
    if (!this.mapEditorSelectedUid || !this.currentLoc.customSprites) return;
    const item = this.currentLoc.customSprites.find((c) => c.uid === this.mapEditorSelectedUid);
    if (!item) return;

    if (patch.dx) item.x = Math.round(item.x + patch.dx);
    if (patch.dy) item.y = Math.round(item.y + patch.dy);
    if (patch.dWidth) {
      if (item.displayHeight) {
        item.displayHeight = Math.max(40, Math.round(item.displayHeight + patch.dWidth));
      } else {
        item.displayWidth = Math.max(24, Math.round(item.displayWidth + patch.dWidth));
      }
    }
    if (patch.dDepth) item.depthOffset = Math.round((item.depthOffset || 0) + patch.dDepth);
    if (patch.toggleCollision) {
      item.footprint = item.footprint ? undefined : { w: 120, h: 68, offsetY: -36 };
    }
    if (item.footprint) {
      if (patch.toggleIso) item.footprint.iso = !item.footprint.iso;
      if (patch.dColW) item.footprint.w = Math.max(10, Math.round(item.footprint.w + patch.dColW));
      if (patch.dColH) item.footprint.h = Math.max(8, Math.round(item.footprint.h + patch.dColH));
      if (patch.dOffX) item.footprint.offsetX = Math.round((item.footprint.offsetX || 0) + patch.dOffX);
      if (patch.dOffY) item.footprint.offsetY = Math.round((item.footprint.offsetY || 0) + patch.dOffY);
    }

    const rendered = this.renderedCustomSprites.find((r) => r.data.uid === item.uid);
    if (rendered) {
      rendered.sprite.setPosition(item.x, item.y);
      const nextScale = item.displayHeight
        ? item.displayHeight / Math.max(1, rendered.sprite.height)
        : item.displayWidth / Math.max(1, rendered.sprite.width);
      rendered.sprite.setScale(nextScale);
      rendered.sprite.setDepth(item.y + (item.depthOffset || 0));
    }
    this.drawMapEditorGraphics();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public selectWalkPolygon(idx: number) {
    const polys = this.ensureWalkPolygons();
    this.mapEditorSelectedPolyIdx = Phaser.Math.Clamp(idx, 0, Math.max(0, polys.length - 1));
    this.mapEditorSelectedVertexIdx = 0;
    this.renderMapEditorOverlay();
    this.emitMapEditorState();
  }

  public selectWalkVertex(idx: number) {
    const polys = this.ensureWalkPolygons();
    const poly = polys[this.mapEditorSelectedPolyIdx];
    if (!poly || poly.length === 0) return;
    this.mapEditorSelectedVertexIdx = Phaser.Math.Clamp(idx, 0, poly.length - 1);
    this.syncMapEditorHandleStyles();
    this.drawMapEditorGraphics();
    this.emitMapEditorState();
  }

  public nudgeWalkVertex(dx: number, dy: number) {
    const polys = this.ensureWalkPolygons();
    const poly = polys[this.mapEditorSelectedPolyIdx];
    const v = poly?.[this.mapEditorSelectedVertexIdx];
    if (!v) return;
    v.x = Math.round(Phaser.Math.Clamp(v.x + dx, 0, this.currentLoc.width));
    v.y = Math.round(Phaser.Math.Clamp(v.y + dy, 0, this.currentLoc.height));
    this.syncPrimaryWalkPolygon();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public addWalkVertex() {
    const polys = this.ensureWalkPolygons();
    const poly = polys[this.mapEditorSelectedPolyIdx];
    if (!poly || poly.length < 3) return;
    const idx = Phaser.Math.Clamp(this.mapEditorSelectedVertexIdx, 0, poly.length - 1);
    const curr = poly[idx];
    const next = poly[(idx + 1) % poly.length];
    const mid = { x: Math.round((curr.x + next.x) / 2), y: Math.round((curr.y + next.y) / 2) };
    poly.splice(idx + 1, 0, mid);
    this.mapEditorSelectedVertexIdx = idx + 1;
    this.syncPrimaryWalkPolygon();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public deleteWalkVertex() {
    const polys = this.ensureWalkPolygons();
    const poly = polys[this.mapEditorSelectedPolyIdx];
    if (!poly || poly.length <= 3) {
      gameStore.notify('Poligon jalan minimal 3 titik.', 'info');
      return;
    }
    const idx = Phaser.Math.Clamp(this.mapEditorSelectedVertexIdx, 0, poly.length - 1);
    poly.splice(idx, 1);
    this.mapEditorSelectedVertexIdx = Math.min(idx, poly.length - 1);
    this.syncPrimaryWalkPolygon();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public addWalkPolygon() {
    const polys = this.ensureWalkPolygons();
    const cx = Math.round(this.player?.x ?? this.currentLoc.width / 2);
    const cy = Math.round(this.player?.y ?? this.currentLoc.height / 2);
    polys.push([
      { x: cx - 70, y: cy - 45 },
      { x: cx + 70, y: cy - 45 },
      { x: cx + 70, y: cy + 45 },
      { x: cx - 70, y: cy + 45 },
    ]);
    this.mapEditorSelectedPolyIdx = polys.length - 1;
    this.mapEditorSelectedVertexIdx = 0;
    this.syncPrimaryWalkPolygon();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public deleteWalkPolygon() {
    const polys = this.ensureWalkPolygons();
    if (polys.length <= 1) {
      gameStore.notify('Minimal harus ada 1 area jalan.', 'info');
      return;
    }
    polys.splice(this.mapEditorSelectedPolyIdx, 1);
    this.mapEditorSelectedPolyIdx = Math.max(0, this.mapEditorSelectedPolyIdx - 1);
    this.mapEditorSelectedVertexIdx = 0;
    this.syncPrimaryWalkPolygon();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public selectBlockedZone(idx: number) {
    const zones = this.currentLoc.blockedZones || [];
    if (zones.length === 0) return;
    this.mapEditorSelectedBlockedIdx = Phaser.Math.Clamp(idx, 0, zones.length - 1);
    this.renderMapEditorOverlay();
    this.emitMapEditorState();
  }

  public nudgeBlockedZone(patch: { dx?: number; dy?: number; drx?: number; dry?: number }) {
    const zones = this.currentLoc.blockedZones || [];
    const z = zones[this.mapEditorSelectedBlockedIdx];
    if (!z) return;
    if (patch.dx) z.x = Math.round(Phaser.Math.Clamp(z.x + patch.dx, 0, this.currentLoc.width));
    if (patch.dy) z.y = Math.round(Phaser.Math.Clamp(z.y + patch.dy, 0, this.currentLoc.height));
    if (patch.drx) z.rx = Math.max(10, Math.round(z.rx + patch.drx));
    if (patch.dry) z.ry = Math.max(8, Math.round(z.ry + patch.dry));
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public addBlockedZone() {
    if (!this.currentLoc.blockedZones) this.currentLoc.blockedZones = [];
    const cx = Math.round((this.player?.x ?? this.currentLoc.width / 2) + 56);
    const cy = Math.round(this.player?.y ?? this.currentLoc.height / 2);
    this.currentLoc.blockedZones.push({
      x: Phaser.Math.Clamp(cx, 24, this.currentLoc.width - 24),
      y: Phaser.Math.Clamp(cy, 24, this.currentLoc.height - 24),
      rx: 42,
      ry: 26,
    });
    this.mapEditorSelectedBlockedIdx = this.currentLoc.blockedZones.length - 1;
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public deleteBlockedZone() {
    const zones = this.currentLoc.blockedZones;
    if (!zones || zones.length === 0) return;
    zones.splice(this.mapEditorSelectedBlockedIdx, 1);
    this.mapEditorSelectedBlockedIdx = Math.max(0, Math.min(this.mapEditorSelectedBlockedIdx, zones.length - 1));
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public selectPortal(id: string) {
    if (!this.currentLoc.portals.some((p) => p.id === id)) return;
    this.mapEditorSelectedPortalId = id;
    this.renderMapEditorOverlay();
    this.emitMapEditorState();
  }

  public nudgePortal(patch: { dx?: number; dy?: number; dr?: number }) {
    const portal = this.currentLoc.portals.find((p) => p.id === this.mapEditorSelectedPortalId);
    if (!portal) return;
    if (patch.dx) portal.x = Math.round(Phaser.Math.Clamp(portal.x + patch.dx, 0, this.currentLoc.width));
    if (patch.dy) portal.y = Math.round(Phaser.Math.Clamp(portal.y + patch.dy, 0, this.currentLoc.height));
    if (patch.dr) portal.radius = Math.max(18, Math.round(portal.radius + patch.dr));
    this.rebuildZoneSigns();
    this.renderMapEditorOverlay();
    this.saveMapEditorOverride();
    this.emitMapEditorState();
  }

  public getMapEditorExportJson(scope: 'all' | 'active' = 'all'): string {
    if (scope === 'active') {
      if (this.mapEditorMode === 'sprites') {
        return JSON.stringify(this.currentLoc.customSprites || [], null, 2);
      }
      if (this.mapEditorMode === 'walk') {
        return JSON.stringify(
          {
            walkPolygon: this.currentLoc.walkPolygon,
            walkPolygons: this.currentLoc.walkPolygons,
          },
          null,
          2
        );
      }
      if (this.mapEditorMode === 'blocked') {
        return JSON.stringify(this.currentLoc.blockedZones || [], null, 2);
      }
      if (this.mapEditorMode === 'portals') {
        return JSON.stringify(this.currentLoc.portals || [], null, 2);
      }
    }
    return JSON.stringify(
      {
        id: this.currentLoc.id,
        walkPolygon: this.currentLoc.walkPolygon,
        ...(this.currentLoc.walkPolygons ? { walkPolygons: this.currentLoc.walkPolygons } : {}),
        blockedZones: this.currentLoc.blockedZones || [],
        portals: this.currentLoc.portals || [],
        ...(this.currentLoc.customSprites ? { customSprites: this.currentLoc.customSprites } : {}),
      },
      null,
      2
    );
  }

  private emitMapEditorState() {
    if (typeof window === 'undefined' || !this.currentLoc) return;
    const selSprite =
      this.currentLoc.customSprites?.find((c) => c.uid === this.mapEditorSelectedUid) || null;
    const polys =
      this.currentLoc.walkPolygons && this.currentLoc.walkPolygons.length > 0
        ? this.currentLoc.walkPolygons
        : this.currentLoc.walkPolygon?.length
          ? [this.currentLoc.walkPolygon]
          : [];
    const activePoly = polys[this.mapEditorSelectedPolyIdx] || [];
    const activeVertex = activePoly[this.mapEditorSelectedVertexIdx] || null;
    const blockedZones = this.currentLoc.blockedZones || [];
    const activeBlocked = blockedZones[this.mapEditorSelectedBlockedIdx] || null;
    const portals = this.currentLoc.portals || [];
    const activePortal = portals.find((p) => p.id === this.mapEditorSelectedPortalId) || null;
    const hasLocalOverride = Boolean(this.getMapEditorOverridesStore()[this.currentLoc.id]);

    window.dispatchEvent(
      new CustomEvent('sak-map-editor-state', {
        detail: {
          active: this.mapEditorActive,
          mode: this.mapEditorMode,
          locId: this.currentLoc.id,
          locName: this.currentLoc.name,
          hasLocalOverride,
          selected: selSprite
            ? { ...selSprite, footprint: selSprite.footprint ? { ...selSprite.footprint } : undefined }
            : null,
          allUids: (this.currentLoc.customSprites || []).map((c) => c.uid),
          walkPolyCount: polys.length,
          selectedPolyIdx: this.mapEditorSelectedPolyIdx,
          vertexCount: activePoly.length,
          selectedVertexIdx: this.mapEditorSelectedVertexIdx,
          selectedVertex: activeVertex ? { x: activeVertex.x, y: activeVertex.y } : null,
          blockedCount: blockedZones.length,
          selectedBlockedIdx: this.mapEditorSelectedBlockedIdx,
          selectedBlocked: activeBlocked ? { ...activeBlocked } : null,
          portals: portals.map((p) => ({
            id: p.id,
            label: p.label,
            x: p.x,
            y: p.y,
            radius: p.radius,
          })),
          selectedPortal: activePortal
            ? {
                id: activePortal.id,
                label: activePortal.label,
                x: activePortal.x,
                y: activePortal.y,
                radius: activePortal.radius,
              }
            : null,
        },
      })
    );
  }

  private clearMapEditorHandles() {
    this.mapEditorHandles.forEach((h) => h.destroy());
    this.mapEditorHandles = [];
  }

  private clearMapEditorOverlay() {
    if (this.mapEditorOverlayGfx) {
      this.mapEditorOverlayGfx.destroy();
      this.mapEditorOverlayGfx = null;
    }
    this.clearMapEditorHandles();
  }

  private syncMapEditorHandleStyles() {
    for (const h of this.mapEditorHandles) {
      if (!(h instanceof Phaser.GameObjects.Arc)) continue;
      const meta = h.getData('editorHandle') as
        | { kind: 'walkVertex'; polyIdx: number; vIdx: number }
        | { kind: 'blocked' | 'blockedRx' | 'blockedRy'; idx: number }
        | { kind: 'portal' | 'portalRadius'; id: string }
        | undefined;
      if (!meta) continue;
      if (meta.kind === 'walkVertex') {
        const isSel =
          meta.polyIdx === this.mapEditorSelectedPolyIdx && meta.vIdx === this.mapEditorSelectedVertexIdx;
        const isActivePoly = meta.polyIdx === this.mapEditorSelectedPolyIdx;
        h.setFillStyle(isSel ? 0xfacc15 : isActivePoly ? 0x22c55e : 0x15803d, isActivePoly ? 0.96 : 0.72);
        h.setRadius(isSel ? 11 : isActivePoly ? 8.5 : 6.5);
      } else if (meta.kind === 'blocked') {
        const isSel = meta.idx === this.mapEditorSelectedBlockedIdx;
        h.setFillStyle(isSel ? 0xfacc15 : 0xf97316, 0.95);
        h.setRadius(isSel ? 11 : 8.5);
      } else if (meta.kind === 'portal') {
        const isSel = meta.id === this.mapEditorSelectedPortalId;
        h.setFillStyle(isSel ? 0xfacc15 : 0x38bdf8, 0.96);
        h.setRadius(isSel ? 12 : 9.5);
      }
    }
  }

  private syncActiveAuxiliaryHandles() {
    for (const h of this.mapEditorHandles) {
      if (!(h instanceof Phaser.GameObjects.Arc)) continue;
      const meta = h.getData('editorHandle') as
        | { kind: 'blockedRx' | 'blockedRy'; idx: number }
        | { kind: 'portalRadius'; id: string }
        | undefined;
      if (!meta) continue;
      if (meta.kind === 'blockedRx') {
        const z = this.currentLoc.blockedZones?.[meta.idx];
        if (z) h.setPosition(z.x + z.rx, z.y);
      } else if (meta.kind === 'blockedRy') {
        const z = this.currentLoc.blockedZones?.[meta.idx];
        if (z) h.setPosition(z.x, z.y + z.ry);
      } else if (meta.kind === 'portalRadius') {
        const p = this.currentLoc.portals.find((pt) => pt.id === meta.id);
        if (p) h.setPosition(p.x + p.radius, p.y);
      }
    }
  }

  private rebuildMapEditorHandles() {
    this.clearMapEditorHandles();
    if (!this.mapEditorActive || !this.currentLoc) return;

    const makeDraggableArc = (
      x: number,
      y: number,
      radius: number,
      color: number,
      strokeColor: number,
      meta: Record<string, unknown>,
      labelText?: string,
      labelOffsetY = -16
    ) => {
      const arc = this.add
        .circle(x, y, radius, color, 0.95)
        .setStrokeStyle(2.2, strokeColor, 1)
        .setDepth(10005)
        .setInteractive({ draggable: true, useHandCursor: true });
      arc.setData('editorHandle', meta);
      this.input.setDraggable(arc);
      this.mapEditorHandles.push(arc);

      if (labelText) {
        const txt = this.add
          .text(x, y + labelOffsetY, labelText, {
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#FFFDF7',
            backgroundColor: '#1E140ECC',
            padding: { x: 4, y: 1.5 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(10006);
        arc.setData('editorLabel', txt);
        this.mapEditorHandles.push(txt);
      }
      return arc;
    };

    if (this.mapEditorMode === 'walk') {
      const polys = this.ensureWalkPolygons();
      polys.forEach((poly, pIdx) => {
        const isActivePoly = pIdx === this.mapEditorSelectedPolyIdx;
        poly.forEach((pt, vIdx) => {
          const isSel = isActivePoly && vIdx === this.mapEditorSelectedVertexIdx;
          makeDraggableArc(
            pt.x,
            pt.y,
            isSel ? 11 : isActivePoly ? 8.5 : 6.5,
            isSel ? 0xfacc15 : isActivePoly ? 0x22c55e : 0x15803d,
            0x0f172a,
            { kind: 'walkVertex', polyIdx: pIdx, vIdx },
            isActivePoly ? `${vIdx + 1}` : undefined,
            -15
          );
        });
      });
    } else if (this.mapEditorMode === 'blocked') {
      const zones = this.currentLoc.blockedZones || [];
      zones.forEach((z, idx) => {
        const isSel = idx === this.mapEditorSelectedBlockedIdx;
        makeDraggableArc(
          z.x,
          z.y,
          isSel ? 11 : 8.5,
          isSel ? 0xfacc15 : 0xf97316,
          0x0f172a,
          { kind: 'blocked', idx },
          `B${idx + 1}`,
          -16
        );
        if (isSel) {
          makeDraggableArc(
            z.x + z.rx,
            z.y,
            7.5,
            0xfde047,
            0x7c2d12,
            { kind: 'blockedRx', idx },
            'RX',
            -13
          );
          makeDraggableArc(
            z.x,
            z.y + z.ry,
            7.5,
            0xfde047,
            0x7c2d12,
            { kind: 'blockedRy', idx },
            'RY',
            14
          );
        }
      });
    } else if (this.mapEditorMode === 'portals') {
      for (const portal of this.currentLoc.portals) {
        const isSel = portal.id === this.mapEditorSelectedPortalId;
        const shortLabel = portal.label.replace(/^Masuk\s+/i, '').slice(0, 18);
        makeDraggableArc(
          portal.x,
          portal.y,
          isSel ? 12 : 9.5,
          isSel ? 0xfacc15 : 0x38bdf8,
          0x0f172a,
          { kind: 'portal', id: portal.id },
          shortLabel,
          -18
        );
        if (isSel) {
          makeDraggableArc(
            portal.x + portal.radius,
            portal.y,
            7.5,
            0x7dd3fc,
            0x0c4a6e,
            { kind: 'portalRadius', id: portal.id },
            'R',
            -13
          );
        }
      }
    }
  }

  private drawMapEditorGraphics() {
    if (this.mapEditorOverlayGfx) {
      this.mapEditorOverlayGfx.destroy();
      this.mapEditorOverlayGfx = null;
    }
    if (!this.mapEditorActive || !this.currentLoc) return;

    const gfx = this.add.graphics().setDepth(9999);

    // 1. Walkable Polygons (Emerald Green)
    const polys =
      this.currentLoc.walkPolygons && this.currentLoc.walkPolygons.length > 0
        ? this.currentLoc.walkPolygons
        : this.currentLoc.walkPolygon?.length
          ? [this.currentLoc.walkPolygon]
          : [];
    const walkFocus = this.mapEditorMode === 'walk';
    polys.forEach((poly, pIdx) => {
      if (poly.length < 3) return;
      const isSelPoly = walkFocus && pIdx === this.mapEditorSelectedPolyIdx;
      gfx.fillStyle(0x22c55e, isSelPoly ? 0.16 : walkFocus ? 0.08 : 0.06);
      gfx.beginPath();
      gfx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) gfx.lineTo(poly[i].x, poly[i].y);
      gfx.closePath();
      gfx.fillPath();

      gfx.lineStyle(isSelPoly ? 3 : 1.8, isSelPoly ? 0x4ade80 : 0x22c55e, isSelPoly ? 0.98 : walkFocus ? 0.65 : 0.4);
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        gfx.lineBetween(a.x, a.y, b.x, b.y);
      }
    });

    // 2. Blocked Zones (Orange/Red Ellipses matching canMoveTo math)
    const blockedFocus = this.mapEditorMode === 'blocked';
    (this.currentLoc.blockedZones || []).forEach((z, idx) => {
      const isSel = blockedFocus && idx === this.mapEditorSelectedBlockedIdx;
      gfx.fillStyle(isSel ? 0xfacc15 : 0xf97316, isSel ? 0.28 : blockedFocus ? 0.2 : 0.1);
      gfx.fillEllipse(z.x, z.y, z.rx * 2, z.ry * 2);
      gfx.lineStyle(isSel ? 3 : 1.8, isSel ? 0xfacc15 : 0xf97316, isSel ? 0.98 : blockedFocus ? 0.85 : 0.45);
      gfx.strokeEllipse(z.x, z.y, z.rx * 2, z.ry * 2);
    });

    // 3. Custom Sprite Collision Footprints (Red/Yellow)
    const spriteFocus = this.mapEditorMode === 'sprites';
    for (const c of this.renderedCustomSprites) {
      const isSel = spriteFocus && c.data.uid === this.mapEditorSelectedUid;
      if (spriteFocus) {
        gfx.fillStyle(isSel ? 0xfacc15 : 0xffffff, 0.95);
        gfx.fillCircle(c.data.x, c.data.y, isSel ? 6 : 3.5);
      }
      const fps = [
        ...(c.data.footprint ? [c.data.footprint] : []),
        ...(c.data.extraFootprints || []),
      ];
      for (const fp of fps) {
        const fx = c.data.x + (fp.offsetX || 0);
        const fy = c.data.y + (fp.offsetY !== undefined ? fp.offsetY : -4);
        const useIso = fp.iso || c.data.textureKey.startsWith('pasar_bldg_');
        const fillAlpha = isSel ? 0.28 : spriteFocus ? 0.14 : 0.08;
        const strokeAlpha = isSel ? 0.98 : spriteFocus ? 0.85 : 0.42;
        if (useIso) {
          const rx = fp.w * 0.5 + 6;
          const ry = fp.h * 0.5 + 4;
          const pts = [
            { x: fx, y: fy - ry },
            { x: fx + rx, y: fy },
            { x: fx, y: fy + ry },
            { x: fx - rx, y: fy },
          ];
          gfx.fillStyle(isSel ? 0xf97316 : 0xef4444, fillAlpha);
          gfx.beginPath();
          gfx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
          gfx.closePath();
          gfx.fillPath();
          gfx.lineStyle(isSel ? 3 : 1.8, isSel ? 0xfacc15 : 0xef4444, strokeAlpha);
          for (let i = 0; i < pts.length; i++) {
            const nxt = pts[(i + 1) % pts.length];
            gfx.lineBetween(pts[i].x, pts[i].y, nxt.x, nxt.y);
          }
        } else {
          const hw = fp.w * 0.42 + 8;
          const hh = fp.h * 0.42 + 5;
          gfx.fillStyle(isSel ? 0xf97316 : 0xef4444, fillAlpha);
          gfx.fillRect(fx - hw, fy - hh, hw * 2, hh * 2);
          gfx.lineStyle(isSel ? 3 : 1.8, isSel ? 0xfacc15 : 0xef4444, strokeAlpha);
          gfx.strokeRect(fx - hw, fy - hh, hw * 2, hh * 2);
        }
      }
    }

    // 4. Building Entry / Interaction Portals (Cyan / Sky Blue)
    const portalFocus = this.mapEditorMode === 'portals';
    const portalPad = this.currentLoc.theme === 'outdoor_gang' ? 26 : 16;
    for (const portal of this.currentLoc.portals) {
      const isSel = portalFocus && portal.id === this.mapEditorSelectedPortalId;
      // Outer interaction trigger pad halo
      gfx.lineStyle(1.4, isSel ? 0xfde047 : 0x38bdf8, isSel ? 0.55 : portalFocus ? 0.3 : 0.16);
      gfx.strokeCircle(portal.x, portal.y, portal.radius + portalPad);
      // Inner portal core radius
      gfx.fillStyle(isSel ? 0xfacc15 : 0x38bdf8, isSel ? 0.24 : portalFocus ? 0.16 : 0.08);
      gfx.fillCircle(portal.x, portal.y, portal.radius);
      gfx.lineStyle(isSel ? 3 : 2, isSel ? 0xfacc15 : 0x38bdf8, isSel ? 0.98 : portalFocus ? 0.9 : 0.45);
      gfx.strokeCircle(portal.x, portal.y, portal.radius);
      if (!portalFocus) {
        gfx.fillStyle(0x38bdf8, 0.85);
        gfx.fillCircle(portal.x, portal.y, 4);
      }
    }

    this.mapEditorOverlayGfx = gfx;
  }

  private renderMapEditorOverlay() {
    this.drawMapEditorGraphics();
    this.rebuildMapEditorHandles();
  }

  /**
   * Renders upgraded bed & laptop visual overlays directly into Kamar Kos rooms
   * whenever the player buys Bed Lv.2/Lv.3 or Laptop Lv.2/Lv.3 from their HP!
   */
  private rebuildRoomUpgrades() {
    this.renderedUpgradeSprites.forEach((s) => s.destroy());
    this.renderedUpgradeSprites = [];

    const locId = this.currentLoc?.id;
    if (locId === 'kos_tier1') {
      this.applyIllustratedBgIfAvailable();
    }
    if (locId !== 'kos_tier1' && locId !== 'kos_tier2') return;

    const { laptopLevel } = gameStore.state;

    // 1. Upgraded Bed & Kos Tier 2 Pro Desk overlays are swapped directly in rebuildFurniture() so they stay movable & storable!

    // 2. Upgraded Laptop / Workstation overlay for Kos Tier 1 (only when k1_desk is placed in the room — never floats when stored!)
    if (locId === 'kos_tier1' && laptopLevel >= 2) {
      const texKey = laptopLevel === 3 ? 'upgrade_laptop_lv3' : 'upgrade_laptop_lv2';
      const deskItem = this.renderedFurniture.find((f) => f.data.uid === 'k1_desk');
      if (deskItem && this.textures.exists(texKey)) {
        const dx = deskItem.data.x;
        const dy = deskItem.data.y;
        const sp = this.add
          .image(dx + 4, dy - (laptopLevel === 3 ? 46 : 58), texKey)
          .setOrigin(0.5, 1)
          .setFlipX(Boolean(deskItem.data.flipX) !== (laptopLevel === 2));
        const targetW = laptopLevel === 3 ? 124 : 90;
        sp.setScale(targetW / Math.max(1, sp.width));
        sp.setDepth(dy + 2);
        this.renderedUpgradeSprites.push(sp);
      }
    }
  }

  private getPortalBadgeLabel(portal: LocationConfig['portals'][number]): string | null {
    if (portal.signText) return portal.signText;
    const byTarget: Record<string, string> = {
      active_kos: '🏠 Kos Bu Retno',
      kos_tier1: '🚪 Kamar Kos',
      kos_tier1_common: '🚪 Ruang Bersama',
      kos_tier2_common: '🚪 Ruang Tamu',
      kos_tier2_room_door: '🏠 Kamar Kos T2',
      kos_tier3_common: '🚪 Lobby Cave',
      kos_tier3_room_door: '🏢 Lift Studio',
      kos_ci_popon_portal: '🏠 Kos Ci Popon',
      kos_mewah_portal: '🏢 Cave (T3)',
      warteg: '🍚 Warteg',
      warkop: '☕ Warkop',
      toko_serba_ada: '🏪 Warung',
      ojol_menu: '🛵 Ojol',
      kafe: '☕ Kafe Senja',
      taman_santai: '🌿 Gazebo',
      campus_hallway: '🎓 Kampus',
      campus_classroom: '📘 R. Teori',
      campus_lab: '💻 Lab Kom',
      campus_tata_boga: '🍳 Lab Dapur',
      campus_seni: '🎨 Studio Seni & Desain',
      campus_dosen_door: '📋 R. Dosen',
      ruko_fotokopi: '🖨️ Fotokopi',
      klinik: '🏥 Klinik',
      masjid: '🕌 Masjid',
      kantor:
        this.currentLoc.id === 'kantor_workspace' || this.currentLoc.id === 'kantor_boss'
          ? '🚪 Lobby'
          : '🏢 Nawa Corp',
      kantor_workspace: gameStore.state.phase >= 3 ? '💼 R. Kerja' : '🔒 R. Kerja (F3)',
      kantor_boss: gameStore.state.phase >= 3 ? '👔 R. Bos' : '🔒 R. Bos (F3)',
      coworking_hub: '💼 Co-Work',
      kantin_kantor: '🍽️ Kantin',
      bank_atm: '🏧 Bank/ATM',
      pasar_sayur: '🥬 Sayur',
      pasar_ayam_ikan: '🐟 Ayam/Ikan',
      pasar_sembako: '🛒 Sembako',
      pasar_nasgor: '🍳 Nasgor',
      pasar_loak: '🧰 Loak',
      pasar_baju: '👕 Baju',
      pasar_perabot: '🪑 Perabot',
      pasar_cupang: '🐠 Cupang',
      gang_kos: '🚪 Keluar',
      area_kafe: '🚪 Keluar',
      area_kampus: '🚪 Keluar',
      area_kantor: '🚪 Keluar',
    };
    return byTarget[portal.target] || null;
  }

  private rebuildZoneSigns() {
    this.renderedSigns.forEach((s) => s.destroy());
    this.renderedSigns = [];
    this.portalSignEntries = [];
    this.clearHygieneBubbles();
    this.clearAmbientBubble();
    this.clearBathroomMarkers();
    this.npcHygieneCooldown.clear();

    const dpr = getEffectiveDpr();
    this.currentLoc.portals.forEach((portal) => {
      const isRoadSign = Boolean(portal.signText);
      const rawBadgeText = this.getPortalBadgeLabel(portal);
      if (!rawBadgeText) return;

      // Hide redundant "Keluar" floating text on interior exit doormats (door button appears when near)
      const cleanText = rawBadgeText.replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s]+/gu, '').trim();
      if (!isRoadSign && /^keluar$/i.test(cleanText)) return;

      const displayText = isRoadSign ? rawBadgeText : cleanText || rawBadgeText;
      const offsetY = isRoadSign ? -36 : -54;
      const container = this.add.container(portal.x, portal.y + offsetY);
      const label = this.add
        .text(0, 0, displayText, {
          fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
          fontSize: isRoadSign ? '11.5px' : '9.5px',
          fontStyle: 'bold',
          color: '#FFF9EC',
          padding: { x: isRoadSign ? 8 : 5, y: isRoadSign ? 3.5 : 2 },
          resolution: dpr,
        })
        .setOrigin(0.5, 0.5);

      const bw = label.width + (isRoadSign ? 10 : 6);
      const bh = label.height + (isRoadSign ? 3 : 2);
      const bg = this.add.graphics();
      if (isRoadSign) {
        bg.fillStyle(0x6d4832, 0.92);
        bg.lineStyle(1.8, 0xf2d3a2, 0.95);
        bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
        bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
        // Little wooden sign post beneath road sign
        bg.fillStyle(0x523424, 1);
        bg.fillRect(-3, bh / 2, 6, 16);
      } else {
        // Minimalist warm translucent pill that sits unobtrusively behind the player
        bg.fillStyle(0x4a3123, 0.78);
        bg.lineStyle(1, 0xf2d3a2, 0.55);
        bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 6);
        bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 6);
      }

      container.add([bg, label]);
      // Keep doorway tags behind player Y-sort so they never cover the character body
      container.setDepth(isRoadSign ? portal.y + 40 : Math.max(10, portal.y - 45));
      container.setAlpha(isRoadSign ? 0.92 : 0.22);
      this.renderedSigns.push(container);
      this.portalSignEntries.push({
        container,
        x: portal.x,
        y: portal.y,
        isRoadSign,
      });
    });

    // Non-intrusive visual tutorial arrow on the blackboard/podium when entering Ruang Kelas for the first time
    const st = gameStore.state;
    if (
      this.currentLoc.id === 'campus_classroom' &&
      !st.graduated &&
      st.classesAttended === 0 &&
      !st.attendedClassToday
    ) {
      const boardProp = this.currentLoc.defaultFurniture.find(
        (f) => f.uid === 'classroom_board' || f.action === 'campus_classroom_board'
      );
      const anchorX = boardProp ? boardProp.x + 56 : 218;
      const anchorY = boardProp ? boardProp.y - 120 : 376;

      const hintContainer = this.add.container(anchorX, anchorY);
      const hintLabel = this.add
        .text(0, 0, '👆 Ketuk Papan Tulis\nuntuk Mulai Kuliah!', {
          fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: '#3B2110',
          align: 'center',
          padding: { x: 7, y: 3 },
          resolution: dpr,
        })
        .setOrigin(0.5, 0.5);

      const hw = hintLabel.width + 10;
      const hh = hintLabel.height + 4;
      const hbg = this.add.graphics();
      hbg.fillStyle(0xfff3c4, 0.96);
      hbg.lineStyle(2, 0xd9822b, 1);
      hbg.fillRoundedRect(-hw / 2, -hh / 2, hw, hh, 10);
      hbg.strokeRoundedRect(-hw / 2, -hh / 2, hw, hh, 10);
      // Downward pointer arrow aiming at the blackboard
      hbg.fillStyle(0xd9822b, 1);
      hbg.fillTriangle(-7, hh / 2 + 1, 7, hh / 2 + 1, 0, hh / 2 + 11);

      hintContainer.add([hbg, hintLabel]);
      hintContainer.setDepth(3200);
      this.renderedSigns.push(hintContainer);

      if (!this.isLowGraphics) {
        const bob = this.tweens.add({
          targets: hintContainer,
          y: anchorY - 7,
          duration: 680,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.decorEffectTweens.push(bob);
      }
    }
  }

  private rebuildFurniture() {
    this.decorEffectTweens.forEach((t) => t.stop());
    this.decorEffectTweens = [];
    this.decorEffectObjects.forEach((o) => o.destroy());
    this.decorEffectObjects = [];
    this.renderedFurniture.forEach((f) => {
      f.sprite?.destroy();
      f.backSprite?.destroy();
      f.shadow?.destroy();
      f.highlight?.destroy();
    });
    this.renderedFurniture = [];

    const loc = this.currentLoc;
    const items: PlacedFurniture[] = loc.isEditable
      ? gameStore.state.roomFurniture[loc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3'] || loc.defaultFurniture
      : loc.defaultFurniture;

    items.forEach((f) => {
      // Separated illustrated furniture sprites (desks, round cafe tables, benches, kerupuk tables, modular kos room)
      if (f.spriteKey) {
        let effectiveSpriteKey = f.spriteKey;
        let effectiveWidth = f.displayWidth;
        let defaultFlipped = false;
        if (loc.id === 'kos_tier1' && f.uid === 'k1_bed' && gameStore.state.bedLevel >= 2) {
          const upKey = gameStore.state.bedLevel === 3 ? 'upgrade_bed_lv3' : 'upgrade_bed_lv2';
          if (this.textures.exists(upKey)) {
            effectiveSpriteKey = upKey;
            effectiveWidth = gameStore.state.bedLevel === 3 ? 228 : 216;
            defaultFlipped = true;
          }
        } else if (loc.id === 'kos_tier2' && f.uid === 'k2_bed' && gameStore.state.bedLevel === 3) {
          if (this.textures.exists('upgrade_bed_lv3')) {
            effectiveSpriteKey = 'upgrade_bed_lv3';
            effectiveWidth = 232;
            defaultFlipped = true;
          }
        } else if (loc.id === 'kos_tier2' && f.uid === 'k2_desk' && gameStore.state.laptopLevel === 3) {
          if (this.textures.exists('kos2_desk_pro')) {
            effectiveSpriteKey = 'kos2_desk_pro';
            effectiveWidth = 156;
          }
        }
        if (!this.textures.exists(effectiveSpriteKey)) {
          // Keep collision & interaction active while sprite sheet finishes loading
          this.renderedFurniture.push({ data: f });
          return;
        }
        const isRug = f.layer === 'rug';
        const sprite = this.add
          .image(f.x, f.y, effectiveSpriteKey)
          .setOrigin(0.5, isRug ? 0.5 : 1);
        if (effectiveWidth) {
          sprite.setScale(effectiveWidth / Math.max(1, sprite.width));
        }
        if (Boolean(f.flipX) !== defaultFlipped) {
          sprite.setFlipX(true);
        }
        sprite.setDepth(isRug ? 0.5 : f.y + (f.depthOffset || 0));

        // Skip oval floor shadow blobs in editable modular Kos rooms (keep subtle shadow only for non-editable interiors)
        let shadow: Phaser.GameObjects.Ellipse | undefined;
        if (!isRug && !loc.isEditable) {
          const sw = Math.max(36, (effectiveWidth || sprite.displayWidth) * 0.72);
          const sh = Math.max(14, sw * 0.34);
          const shadowY = f.y + (f.depthOffset || -12) + 4;
          shadow = this.add.ellipse(f.x, shadowY, sw, sh, 0x4d3122, 0.14).setDepth(0.6);
        }

        let highlight: Phaser.GameObjects.Graphics | undefined;
        if (gameStore.decorMode && loc.isEditable && f.movable) {
          highlight = this.add.graphics().setDepth(0.8);
          this.drawFurnitureIsoHighlight(highlight, f, 0xf5b041, 0.22);
          sprite.setInteractive({ draggable: true, useHandCursor: true });
          this.input.setDraggable(sprite);
        }

        this.renderedFurniture.push({ data: f, sprite, shadow, highlight });
        return;
      }

      // Illustrated rooms use invisible hotspot anchors for built-in wall/counter features
      if (f.layer === 'hotspot') {
        if (f.action === 'bathroom') {
          this.renderBathroomMarker(f.x, f.y);
        }
        this.renderedFurniture.push({ data: f });
        return;
      }

      const isSandwich = f.layer === 'chair_back_away';
      const texKey = isSandwich ? `furn_${f.type}_base` : `furn_${f.type}`;
      if (!this.textures.exists(texKey)) return;

      const sprite = this.add.image(f.x, f.y, texKey).setOrigin(0.5, 1);
      if (f.flipX) {
        sprite.setFlipX(true);
      }

      if (f.layer === 'wall') {
        sprite.setDepth(1);
      } else if (f.layer === 'rug') {
        sprite.setOrigin(0.5, 0.5);
        sprite.setDepth(0.5);
      } else {
        sprite.setDepth(f.y + (f.depthOffset || 0));
      }

      let backSprite: Phaser.GameObjects.Image | undefined;
      if (isSandwich && this.textures.exists(`furn_${f.type}_back`)) {
        backSprite = this.add
          .image(f.x, f.y, `furn_${f.type}_back`)
          .setOrigin(0.5, 1)
          .setDepth(f.y + 4);
      }

      let highlight: Phaser.GameObjects.Graphics | undefined;
      if (gameStore.decorMode && loc.isEditable && f.movable) {
        const isWallItem = f.layer === 'wall';
        highlight = this.add.graphics().setDepth(isWallItem ? 1.15 : 0.8);
        this.drawFurnitureIsoHighlight(highlight, f, isWallItem ? 0x38bdf8 : 0xf5b041, 0.22);
        sprite.setInteractive({ draggable: true, useHandCursor: true });
        this.input.setDraggable(sprite);
      }

      this.renderedFurniture.push({ data: f, sprite, backSprite, highlight });
    });

    // Subtle live visual feedback for interactive room decor (skipped in Low graphics mode)
    if (loc.isEditable && !this.isLowGraphics) {
      if (gameStore.state.roomFanOn) {
        const fans = this.renderedFurniture.filter((it) => it.data.type === 'standing_fan' && it.sprite);
        fans.forEach((fan) => {
          const dirSign = fan.data.flipX ? -1 : 1;
          for (let i = 0; i < 3; i++) {
            const line = this.add
              .rectangle(
                fan.data.x + dirSign * (14 + i * 8),
                fan.data.y - 36 + (i - 1) * 9,
                16,
                2.2,
                0xdbeafe,
                0.72
              )
              .setDepth(fan.data.y + 4);
            const tw = this.tweens.add({
              targets: line,
              x: fan.data.x + dirSign * (42 + i * 10),
              alpha: { from: 0.72, to: 0 },
              scaleX: { from: 0.8, to: 1.5 },
              duration: 780,
              delay: i * 240,
              repeat: -1,
              ease: 'Sine.easeOut',
            });
            this.decorEffectObjects.push(line);
            this.decorEffectTweens.push(tw);
          }
        });
      }
      if (gameStore.state.roomLampOn) {
        const shelves = this.renderedFurniture.filter((it) => it.data.type === 'bookshelf' && it.sprite);
        shelves.forEach((shelf) => {
          const lampX = shelf.data.x + (shelf.data.flipX ? -12 : 12);
          const lampY = shelf.data.y - 72;
          const isNight = gameStore.state.hour >= 17 || gameStore.state.hour < 6;
          const glow = this.add
            .circle(lampX, lampY, isNight ? 58 : 34, 0xffd27a, isNight ? 0.24 : 0.14)
            .setDepth(shelf.data.y + 3);
          const core = this.add
            .circle(lampX, lampY, isNight ? 20 : 12, 0xfff3c4, isNight ? 0.34 : 0.2)
            .setDepth(shelf.data.y + 3.5);
          const tw = this.tweens.add({
            targets: [glow, core],
            alpha: { from: glow.alpha, to: glow.alpha * 0.78 },
            scale: { from: 0.96, to: 1.06 },
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.decorEffectObjects.push(glow, core);
          this.decorEffectTweens.push(tw);
        });
      }
    }
  }

  private getIsoFootprintSpec(f: PlacedFurniture): { spanU: number; spanV: number; centerOffY: number } {
    const ISO_FOOTPRINT_TILES: Record<string, { u: number; v: number; centerOffY: number }> = {
      bed_single: { u: 2.0, v: 3.8, centerOffY: -46 },
      bed_comfy: { u: 2.2, v: 3.8, centerOffY: -48 },
      bed_luxury: { u: 2.4, v: 3.8, centerOffY: -50 },
      study_desk: { u: 2.6, v: 1.4, centerOffY: -32 },
      pc_workstation: { u: 3.0, v: 1.6, centerOffY: -34 },
      wardrobe: { u: 1.4, v: 1.7, centerOffY: -22 },
      sofa_cozy: { u: 2.5, v: 1.4, centerOffY: -24 },
      rug_cozy: { u: 2.4, v: 3.6, centerOffY: 0 },
      bookshelf: { u: 1.7, v: 1.1, centerOffY: -18 },
      kos_chair_wood: { u: 1.0, v: 1.0, centerOffY: -14 },
      kos_chair_swivel: { u: 1.1, v: 1.1, centerOffY: -14 },
      kos_chair_ergo: { u: 1.1, v: 1.1, centerOffY: -14 },
      standing_fan: { u: 0.9, v: 0.9, centerOffY: -10 },
      plant_monstera: { u: 1.0, v: 1.0, centerOffY: -12 },
    };
    const spec = ISO_FOOTPRINT_TILES[f.type] || { u: 1.3, v: 1.3, centerOffY: -14 };
    return {
      spanU: f.flipX ? spec.v : spec.u,
      spanV: f.flipX ? spec.u : spec.v,
      centerOffY: f.layer === 'rug' ? 0 : spec.centerOffY,
    };
  }

  private worldToRoomUV(x: number, y: number): { u: number; v: number } | null {
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return null;
    const ux = (g.rightX - g.topX) / g.cols;
    const uy = (g.rightY - g.topY) / g.cols;
    const vx = (g.leftX - g.topX) / g.rows;
    const vy = (g.leftY - g.topY) / g.rows;
    const det = ux * vy - vx * uy;
    if (Math.abs(det) < 0.001) return null;
    const dx = x - g.topX;
    const dy = y - g.topY;
    return {
      u: (dx * vy - dy * vx) / det,
      v: (dy * ux - dx * uy) / det,
    };
  }

  private roomUVToWorld(u: number, v: number): { x: number; y: number } {
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return { x: 0, y: 0 };
    const ux = (g.rightX - g.topX) / g.cols;
    const uy = (g.rightY - g.topY) / g.cols;
    const vx = (g.leftX - g.topX) / g.rows;
    const vy = (g.leftY - g.topY) / g.rows;
    return {
      x: Math.round(g.topX + u * ux + v * vx),
      y: Math.round(g.topY + u * uy + v * vy),
    };
  }

  private drawFurnitureIsoHighlight(
    gfx: Phaser.GameObjects.Graphics,
    f: PlacedFurniture,
    color: number,
    fillAlpha: number,
    overrideX?: number,
    overrideY?: number
  ) {
    gfx.clear();
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    const cx = overrideX !== undefined ? overrideX : f.x;
    const cy = overrideY !== undefined ? overrideY : f.y;
    if (!g) return;

    const ux = (g.rightX - g.topX) / g.cols;
    const uy = (g.rightY - g.topY) / g.cols;
    const vx = (g.leftX - g.topX) / g.rows;
    const vy = (g.leftY - g.topY) / g.rows;

    // Wall-mounted items get a crisp isometric parallelogram flat against the wall
    if (f.layer === 'wall') {
      const alongX = f.flipX ? ux : vx;
      const alongY = f.flipX ? uy : vy;
      const span = f.type === 'wall_shelves' ? 1.8 : 1.0;
      const h = f.type === 'wall_shelves' ? 38 : 44;
      const hx = alongX * span * 0.5;
      const hy = alongY * span * 0.5;
      const pts = [
        { x: cx - hx, y: cy - hy },
        { x: cx + hx, y: cy + hy },
        { x: cx + hx, y: cy + hy - h },
        { x: cx - hx, y: cy - hy - h },
      ];
      gfx.fillStyle(color, fillAlpha);
      gfx.beginPath();
      gfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(2.2, color, 0.92);
      for (let i = 0; i < pts.length; i++) {
        const next = pts[(i + 1) % pts.length];
        gfx.lineBetween(pts[i].x, pts[i].y, next.x, next.y);
      }
      return;
    }

    // Floor & rug items get a crisp isometric tile footprint parallelogram aligned to the room grid
    const { spanU, spanV, centerOffY } = this.getIsoFootprintSpec(f);
    const centerY = cy + centerOffY;

    const hux = ux * spanU * 0.5;
    const huy = uy * spanU * 0.5;
    const hvx = vx * spanV * 0.5;
    const hvy = vy * spanV * 0.5;

    const p0 = { x: cx - hux - hvx, y: centerY - huy - hvy };
    const p1 = { x: cx + hux - hvx, y: centerY + huy - hvy };
    const p2 = { x: cx + hux + hvx, y: centerY + huy + hvy };
    const p3 = { x: cx - hux + hvx, y: centerY - huy + hvy };

    gfx.fillStyle(color, fillAlpha);
    gfx.beginPath();
    gfx.moveTo(p0.x, p0.y);
    gfx.lineTo(p1.x, p1.y);
    gfx.lineTo(p2.x, p2.y);
    gfx.lineTo(p3.x, p3.y);
    gfx.closePath();
    gfx.fillPath();

    gfx.lineStyle(2.4, color, 0.95);
    gfx.lineBetween(p0.x, p0.y, p1.x, p1.y);
    gfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
    gfx.lineBetween(p2.x, p2.y, p3.x, p3.y);
    gfx.lineBetween(p3.x, p3.y, p0.x, p0.y);
  }

  private snapFloorToGrid(x: number, y: number, f?: PlacedFurniture): { x: number; y: number } {
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return { x: Math.round(x), y: Math.round(y) };
    const spec = f ? this.getIsoFootprintSpec(f) : { spanU: 1, spanV: 1, centerOffY: 0 };
    const uv = this.worldToRoomUV(x, y + spec.centerOffY);
    if (!uv) return { x: Math.round(x), y: Math.round(y) };
    // Quarter-tile snap clamped so item edges can sit 100% flush against all 4 walls!
    const minU = spec.spanU * 0.5;
    const maxU = g.cols - spec.spanU * 0.5;
    const minV = spec.spanV * 0.5;
    const maxV = g.rows - spec.spanV * 0.5;
    const snappedU = Math.max(minU, Math.min(maxU, Math.round(uv.u * 4) / 4));
    const snappedV = Math.max(minV, Math.min(maxV, Math.round(uv.v * 4) / 4));
    const worldCenter = this.roomUVToWorld(snappedU, snappedV);
    return {
      x: worldCenter.x,
      y: Math.round(worldCenter.y - spec.centerOffY),
    };
  }

  private snapWallToGrid(x: number, y: number): { x: number; y: number; flipX: boolean } | null {
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return null;
    const isLeftWall = x <= g.topX;
    if (isLeftWall) {
      const spanX = g.leftX - g.topX;
      const spanY = g.leftY - g.topY;
      const rawT = Math.max(0.12, Math.min(0.88, (x - g.topX) / spanX));
      const snappedT = Math.round(rawT * g.rows * 2) / (g.rows * 2);
      const baseX = g.topX + snappedT * spanX;
      const baseY = g.topY + snappedT * spanY;
      const rawH = baseY - y;
      const h = Math.max(46, Math.min(g.wallHeight - 36, Math.round(rawH / 14) * 14));
      return { x: Math.round(baseX), y: Math.round(baseY - h), flipX: false };
    }
    const spanX = g.rightX - g.topX;
    const spanY = g.rightY - g.topY;
    const rawT = Math.max(0.12, Math.min(0.88, (x - g.topX) / spanX));
    const snappedT = Math.round(rawT * g.cols * 2) / (g.cols * 2);
    const baseX = g.topX + snappedT * spanX;
    const baseY = g.topY + snappedT * spanY;
    const rawH = baseY - y;
    const h = Math.max(46, Math.min(g.wallHeight - 36, Math.round(rawH / 14) * 14));
    return { x: Math.round(baseX), y: Math.round(baseY - h), flipX: true };
  }

  private canPlaceFloorFurniture(item: RenderedFurnitureItem, x: number, y: number): boolean {
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return pointInWalkArea(x, y, this.currentLoc);

    const spec = this.getIsoFootprintSpec(item.data);
    const uv = this.worldToRoomUV(x, y + spec.centerOffY);
    if (!uv) return false;

    const uMin = uv.u - spec.spanU * 0.5;
    const uMax = uv.u + spec.spanU * 0.5;
    const vMin = uv.v - spec.spanV * 0.5;
    const vMax = uv.v + spec.spanV * 0.5;

    // 1. Keep isometric footprint strictly inside the 4 room walls (allows 100% flush wall placement!)
    if (uMin < -0.05 || uMax > g.cols + 0.05 || vMin < -0.05 || vMax > g.rows + 0.05) {
      return false;
    }

    // 2. For Tier 3 built-in kitchenette cutout, check slightly inset isometric corners against walkPolygon
    if (this.currentLoc.id === 'kos_tier3') {
      const inset = 0.25;
      const testCorners = [
        this.roomUVToWorld(uMin + inset, vMin + inset),
        this.roomUVToWorld(uMax - inset, vMin + inset),
        this.roomUVToWorld(uMax - inset, vMax - inset),
        this.roomUVToWorld(uMin + inset, vMax - inset),
      ];
      if (testCorners.some((c) => !pointInWalkArea(c.x, c.y, this.currentLoc))) {
        return false;
      }
    }

    if (item.data.layer === 'rug') return true;

    // 3. Never block room exit portal
    const centerWorld = this.roomUVToWorld(uv.u, uv.v);
    if (this.currentLoc.portals.some((p) => Math.hypot(centerWorld.x - p.x, centerWorld.y - p.y) < 42)) {
      return false;
    }

    // 4. Prevent overlapping other solid floor furniture in exact isometric (u, v) space
    for (const other of this.renderedFurniture) {
      if (
        other === item ||
        other.data.layer === 'rug' ||
        other.data.layer === 'wall' ||
        other.data.layer === 'hotspot'
      ) {
        continue;
      }
      const oSpec = this.getIsoFootprintSpec(other.data);
      const oUV = this.worldToRoomUV(other.data.x, other.data.y + oSpec.centerOffY);
      if (!oUV) continue;
      const ouMin = oUV.u - oSpec.spanU * 0.5;
      const ouMax = oUV.u + oSpec.spanU * 0.5;
      const ovMin = oUV.v - oSpec.spanV * 0.5;
      const ovMax = oUV.v + oSpec.spanV * 0.5;
      const pad = 0.15;
      if (uMin + pad < ouMax && uMax - pad > ouMin && vMin + pad < ovMax && vMax - pad > ovMin) {
        return false;
      }
    }
    return true;
  }

  private renderDecorGrid(emphasizeWall: boolean) {
    if (this.decorGridGraphics) {
      this.decorGridGraphics.destroy();
      this.decorGridGraphics = null;
    }
    if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
    const g = ROOM_DECOR_GRIDS[this.currentLoc.id as keyof typeof ROOM_DECOR_GRIDS];
    if (!g) return;

    const gfx = this.add.graphics().setDepth(0.45);
    const ux = (g.rightX - g.topX) / g.cols;
    const uy = (g.rightY - g.topY) / g.cols;
    const vx = (g.leftX - g.topX) / g.rows;
    const vy = (g.leftY - g.topY) / g.rows;

    // 1. Isometric floor grid (clipped to walkable tiles)
    gfx.lineStyle(1, 0xf8d38c, emphasizeWall ? 0.16 : 0.38);
    for (let u = 0; u < g.cols; u++) {
      for (let v = 0; v < g.rows; v++) {
        const cx = g.topX + (u + 0.5) * ux + (v + 0.5) * vx;
        const cy = g.topY + (u + 0.5) * uy + (v + 0.5) * vy;
        if (!pointInWalkArea(cx, cy, this.currentLoc)) continue;
        const p0x = g.topX + u * ux + v * vx;
        const p0y = g.topY + u * uy + v * vy;
        const p1x = p0x + ux;
        const p1y = p0y + uy;
        const p2x = p1x + vx;
        const p2y = p1y + vy;
        const p3x = p0x + vx;
        const p3y = p0y + vy;
        gfx.lineBetween(p0x, p0y, p1x, p1y);
        gfx.lineBetween(p1x, p1y, p2x, p2y);
        gfx.lineBetween(p2x, p2y, p3x, p3y);
        gfx.lineBetween(p3x, p3y, p0x, p0y);
      }
    }

    // 2. Back-left & Back-right wall mounting zones (highlighted clearly when dragging wall decor)
    const wallAlpha = emphasizeWall ? 0.42 : 0.14;
    gfx.lineStyle(1, 0x7dd3fc, wallAlpha);
    for (let h = 46; h <= g.wallHeight - 36; h += 28) {
      gfx.lineBetween(g.topX, g.topY - h, g.leftX, g.leftY - h);
      gfx.lineBetween(g.topX, g.topY - h, g.rightX, g.rightY - h);
    }
    for (let v = 1; v < g.rows; v++) {
      const bx = g.topX + v * vx;
      const by = g.topY + v * vy;
      gfx.lineBetween(bx, by - 46, bx, by - (g.wallHeight - 36));
    }
    for (let u = 1; u < g.cols; u++) {
      const bx = g.topX + u * ux;
      const by = g.topY + u * uy;
      gfx.lineBetween(bx, by - 46, bx, by - (g.wallHeight - 36));
    }

    this.decorGridGraphics = gfx;
  }

  private updateDecorBanner() {
    if (this.decorHintText) {
      this.decorHintText.destroy();
      this.decorHintText = null;
    }
    this.renderDecorGrid(false);
    if (gameStore.decorMode && this.currentLoc.isEditable) {
      const msg = 'Mode Dekor: Seret di grid • Tap putar arah';
      this.decorHintText = this.add
        .text(this.cameras.main.width / 2, 138, msg, {
          fontFamily: '"Fredoka", sans-serif',
          fontSize: '13px',
          color: '#FFFDF7',
          backgroundColor: 'rgba(196, 102, 42, 0.92)',
          padding: { x: 12, y: 6 },
        })
        .setOrigin(0.5, 0)
        .setScrollFactor(0)
        .setDepth(9500);
    }
  }

  private rebuildNpcs() {
    if (this.storyApproachTimer) {
      this.storyApproachTimer.remove(false);
      this.storyApproachTimer = null;
    }
    if (this.storyApproachRunning) {
      this.storyApproachRunning = false;
      gameStore.worldInputLocked = false;
    }
    this.hiddenForStoryScene = false;
    this.renderedNpcs.forEach((n) => n.char.destroy());
    this.renderedNpcs = [];
    this.clearPasarCrowd();
    this.clearAnimals();
    this.clearMapOverlays();

    const { location, hour, dayOfWeek } = gameStore.state;
    const present = getNpcsInLocation(location, hour, dayOfWeek, gameStore.state);
    const activeDate = gameStore.activeDateSession;
    const isDateLoc = Boolean(activeDate && activeDate.locationId === location);

    const isOutdoorLoc = this.currentLoc.theme === 'outdoor_gang';
    const minNpcSpawnDist = isOutdoorLoc ? 54 : 62;

    present.forEach(({ npc, slot }, idx) => {
      const isDatePartner = Boolean(isDateLoc && activeDate && npc.id === activeDate.npcId);
      let spawnX = slot.x;
      let spawnY = slot.y;
      const isTooClose = (cx: number, cy: number) => {
        if (
          this.renderedNpcs.some((other) => Math.hypot(cx - other.x, cy - other.y) < minNpcSpawnDist)
        ) {
          return true;
        }
        // Jangan biarkan NPC lain menumpuk di titik kencan MC / pasangan
        if (isDateLoc && activeDate && !isDatePartner) {
          const distMc = Math.hypot(cx - activeDate.mcSpawn.x, cy - activeDate.mcSpawn.y);
          const distPartner = Math.hypot(
            cx - activeDate.partnerSpawn.x,
            cy - activeDate.partnerSpawn.y
          );
          if (distMc < minNpcSpawnDist || distPartner < minNpcSpawnDist) return true;
        }
        return false;
      };

      const needsRelocate = isDatePartner
        ? !this.canMoveTo(spawnX, spawnY)
        : isTooClose(spawnX, spawnY) || !this.canMoveTo(spawnX, spawnY);

      if (needsRelocate) {
        let resolved = false;
        for (let r = minNpcSpawnDist; r <= 180 && !resolved; r += 20) {
          for (let a = 0; a < 12; a++) {
            const rad = (a * Math.PI * 2) / 12 + idx * 0.4;
            const nx = Math.round(slot.x + Math.cos(rad) * r);
            const ny = Math.round(slot.y + Math.sin(rad) * r);
            if (this.canMoveTo(nx, ny) && !isTooClose(nx, ny)) {
              spawnX = nx;
              spawnY = ny;
              resolved = true;
              break;
            }
          }
        }
      }

      const npcWsId = hasNpcSpritesheet(npc.id)
        ? npc.id
        : this.customWalksheetsReady && hasCustomWalksheet(npc.id)
          ? npc.id
          : null;
      const ch = new LayeredCharacter(
        this,
        spawnX,
        spawnY,
        `npc_${npc.id}`,
        npc.appearance,
        npc.name,
        npcWsId
      );
      const npcScale = isOutdoorLoc
        ? 0.56
        : this.currentLoc.bgTextureKey
          ? this.currentLoc.isEditable
            ? 1.06
            : 0.94
          : 0.86;
      ch.setWorldScale(npcScale);
      if (isDatePartner && this.player) {
        ch.setFacingFromVector(this.player.x - spawnX, this.player.y - spawnY);
      } else {
        ch.setDirection(slot.dir);
      }
      ch.setDepth(spawnY);

      if (isDatePartner && activeDate?.inDialog && !activeDate.completed) {
        const bubbleText = DATE_SPOT_TELEPORT_CONFIG[activeDate.spotId]?.arrivalBubble || 'Yuk!';
        this.time.delayedCall(380, () => {
          if (ch.active) ch.showBubble(bubbleText, 2600);
        });
      } else if (idx === 0 && !isDateLoc) {
        this.time.delayedCall(650, () => {
          if (ch.active) ch.showBubble('Halo!', 2800);
        });
      }

      this.renderedNpcs.push({
        id: npc.id,
        name: npc.name,
        char: ch,
        x: spawnX,
        y: spawnY,
        anchorX: spawnX,
        anchorY: spawnY,
        targetX: null,
        targetY: null,
        pauseTimerMs: 1200 + Math.random() * 2400,
        walkSpeed: 48 + Math.random() * 14,
        storyLocked: isDatePartner ? Boolean(activeDate?.inDialog) : false,
      });
    });

    this.syncAnimals();
    this.syncPasarCrowd();
    this.syncDurianEventEntities();
    this.spawnMapOverlays();
    this.hydrateCurrentNpcsAndAnimals();
    this.syncHealthNpcMarkers();
    this.scheduleAutoStoryApproach();
  }

  private clearDurianEventEntities() {
    this.renderedDurianPickups.forEach((o) => o.destroy());
    this.renderedDurianPickups = [];
    this.renderedDurianEventNpcs.forEach((n) => n.char.destroy());
    this.renderedDurianEventNpcs = [];
    if (this.durianBubbleTimer) {
      this.durianBubbleTimer.remove(false);
      this.durianBubbleTimer = null;
    }
    if (this.durianBubbleObj) {
      this.durianBubbleObj.destroy();
      this.durianBubbleObj = null;
    }
    this.durianBubbleNpc = null;
    if (this.lastNearbyDurianId !== null) {
      this.lastNearbyDurianId = null;
      window.dispatchEvent(new CustomEvent('sak-nearby-durian', { detail: null }));
    }
  }

  private checkNearbyDurianSpot() {
    const state = gameStore.state;
    if (!this.player || !this.currentLoc || !state.durianHuntActive || state.hour < 19) {
      if (this.lastNearbyDurianId !== null) {
        this.lastNearbyDurianId = null;
        window.dispatchEvent(new CustomEvent('sak-nearby-durian', { detail: null }));
      }
      return;
    }
    const collected = new Set(state.durianHuntCollectedIds || []);
    const spotsHere = DURIAN_HUNT_SPOTS.filter(
      (sp) => sp.location === this.currentLoc!.id && !collected.has(sp.id)
    );
    let nearest: { id: string; label: string } | null = null;
    let bestDist = 80;
    for (const sp of spotsHere) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, sp.x, sp.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = { id: sp.id, label: sp.label };
      }
    }
    const nextId = nearest?.id ?? null;
    if (nextId !== this.lastNearbyDurianId) {
      this.lastNearbyDurianId = nextId;
      window.dispatchEvent(new CustomEvent('sak-nearby-durian', { detail: nearest }));
    }
  }

  private showDurianWorldBubble(npc: RenderedNpc, text: string) {
    if (this.durianBubbleObj) {
      this.durianBubbleObj.destroy();
      this.durianBubbleObj = null;
    }
    const dpr = getEffectiveDpr();
    const txt = this.add
      .text(0, 0, text, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '10px',
        color: '#3E271A',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 158, useAdvancedWrap: true },
        resolution: dpr,
      })
      .setOrigin(0.5);
    const bgW = Math.max(84, txt.width + 14);
    const bgH = Math.max(24, txt.height + 8);
    const offsetY = 92 + bgH / 2;
    const cont = this.add.container(npc.char.x, npc.char.y - offsetY).setDepth(npc.char.y + 60);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff8ec, 0.96);
    bg.lineStyle(1.5, 0x6d4832, 0.78);
    bg.fillRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, 8);
    bg.strokeRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, 8);
    bg.fillStyle(0xfff8ec, 0.96);
    bg.fillTriangle(-4, bgH / 2 - 1, 4, bgH / 2 - 1, 0, bgH / 2 + 5);
    cont.add([bg, txt]);
    this.durianBubbleObj = cont;
    this.durianBubbleNpc = npc;
    this.durianBubbleOffsetY = offsetY;
  }

  private updateDurianEventNpcs(delta: number) {
    if (!this.player || this.renderedDurianEventNpcs.length === 0) return;
    const dt = delta / 1000;
    for (const npc of this.renderedDurianEventNpcs) {
      if (npc.storyLocked || npc.walkSpeed <= 0) {
        npc.char.updateWalk(delta, false);
        continue;
      }
      const distToPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
      if (distToPlayer < 72) {
        npc.char.setFacingFromVector(this.player.x - npc.x, this.player.y - npc.y);
        npc.char.updateWalk(delta, false);
        continue;
      }
      if (npc.targetX !== null && npc.targetY !== null) {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          npc.targetX = null;
          npc.targetY = null;
          npc.pauseTimerMs = 1200 + Math.random() * 1900;
          npc.char.updateWalk(delta, false);
        } else {
          const step = Math.min(dist, npc.walkSpeed * dt);
          const nx = npc.x + (dx / dist) * step;
          const ny = npc.y + (dy / dist) * step;
          if (this.canMoveTo(nx, ny)) {
            npc.x = nx;
            npc.y = ny;
            npc.char.setPosition(nx, ny);
            npc.char.setDepth(ny);
            npc.char.setFacingFromVector(dx, dy);
            npc.char.updateWalk(delta, true);
          } else {
            npc.targetX = null;
            npc.targetY = null;
            npc.pauseTimerMs = 1000 + Math.random() * 1400;
            npc.char.updateWalk(delta, false);
          }
        }
      } else {
        npc.pauseTimerMs -= delta;
        npc.char.updateWalk(delta, false);
        if (npc.pauseTimerMs <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const r = 14 + Math.random() * 20;
          const tx = npc.anchorX + Math.cos(angle) * r;
          const ty = npc.anchorY + Math.sin(angle) * r * 0.65;
          if (this.canMoveTo(tx, ty)) {
            npc.targetX = tx;
            npc.targetY = ty;
          } else {
            npc.pauseTimerMs = 900 + Math.random() * 900;
          }
        }
      }
    }
  }

  private hydrateDurianEventWalksheets(npcIds: string[]) {
    const locId = this.currentLoc?.id;
    const unique = Array.from(new Set(npcIds));
    if (unique.length === 0 || !locId) return;
    this.ensureNpcSpritesheetsByIds(unique).then((loadedAny) => {
      if (!loadedAny || !this.scene || !this.sys?.isActive() || this.currentLoc?.id !== locId) {
        return;
      }
      this.registerNpcSpritesheetAnimations();
      this.renderedDurianEventNpcs.forEach((npc) => {
        if (hasNpcSpritesheet(npc.id)) {
          npc.char.setWalksheet(npc.id);
        }
      });
    });
  }

  private syncDurianEventEntities() {
    this.clearDurianEventEntities();
    if (!this.currentLoc) return;

    const state = gameStore.state;
    const locId = this.currentLoc.id;
    const calNow = gameStore.getCalendarToday(state);
    const isEventWindow =
      isDurianEventActiveTime(state.totalDaysPlayed || 1, state.hour) &&
      state.durianEventCompletedYear !== calNow.calendarYear &&
      state.durianHuntClaimedYear !== calNow.calendarYear;
    const briefingActive = gameStore.isDurianBriefingActive() && state.hour >= 19;
    const huntActive = Boolean(state.durianHuntActive) && state.hour >= 19;
    this.lastDurianSyncKey = `${locId}_${state.totalDaysPlayed}_${state.hour >= 19 ? '19' : 'pre'}_${briefingActive ? 'b' : ''}_${huntActive ? 'h' : ''}_${(state.durianHuntCollectedIds || []).length}_${state.durianEventCompletedYear || 0}_${state.durianHuntClaimedYear || 0}`;

    // 1. Pak Joko + Warga (mencar sebelum briefing, berkumpul di depan Pak Joko saat briefing)
    if (!huntActive && (briefingActive || isEventWindow) && locId === 'area_pasar') {
      const idsToHydrate: string[] = ['pak_joko'];

      // Pak Joko stands clearly in front of Toko Duren (clear of the orange gate roof)
      const jokoCfg = getNpcById('pak_joko');
      let jokoEntry: RenderedNpc | null = null;
      if (jokoCfg) {
        const wsId = hasNpcSpritesheet('pak_joko') ? 'pak_joko' : null;
        const jokoChar = new LayeredCharacter(
          this,
          248,
          686,
          'duren_host_pak_joko',
          jokoCfg.appearance,
          jokoCfg.name,
          wsId
        );
        jokoChar.setWorldScale(0.6);
        jokoChar.setDirection('down_right');
        jokoChar.setDepth(686);
        jokoChar.setInteractive(
          new Phaser.Geom.Rectangle(-34, -98, 68, 104),
          Phaser.Geom.Rectangle.Contains
        );
        if (jokoChar.input) jokoChar.input.cursor = 'pointer';
        jokoChar.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
          ptr.event?.stopPropagation?.();
          if (!gameStore.isDurianBriefingActive()) {
            soundFX.tap();
            window.dispatchEvent(new CustomEvent('sak-open-durian-confirm'));
          }
        });
        jokoEntry = {
          id: 'pak_joko',
          name: jokoCfg.name,
          char: jokoChar,
          x: 248,
          y: 686,
          anchorX: 248,
          anchorY: 686,
          targetX: null,
          targetY: null,
          pauseTimerMs: 999999,
          walkSpeed: 0,
          storyLocked: true,
        };
        this.renderedDurianEventNpcs.push(jokoEntry);

        if (!briefingActive) {
          this.showDurianWorldBubble(
            jokoEntry,
            'Klik aku kalau sudah siap\nmulai Lomba Cari Duren!'
          );
        }
      }

      if (briefingActive) {
        // Gather ONLY participants neatly in front of Pak Joko (clear of the orange gate)
        const crowdCoords: Array<{ x: number; y: number; dir: Direction }> = [
          { x: 292, y: 694, dir: 'up_left' },
          { x: 326, y: 676, dir: 'up_left' },
          { x: 356, y: 656, dir: 'up_left' },
          { x: 274, y: 724, dir: 'up_left' },
          { x: 314, y: 722, dir: 'up_left' },
          { x: 352, y: 702, dir: 'up_left' },
          { x: 382, y: 682, dir: 'up_left' },
        ];
        DURIAN_BRIEFING_PARTICIPANT_IDS.forEach((npcId, idx) => {
          const npcCfg = getNpcById(npcId);
          const pos = crowdCoords[idx % crowdCoords.length];
          if (!npcCfg || !pos) return;
          idsToHydrate.push(npcId);
          const wsId = hasNpcSpritesheet(npcId) ? npcId : null;
          const ch = new LayeredCharacter(this, pos.x, pos.y, `duren_brief_${npcId}`, npcCfg.appearance, npcCfg.name, wsId);
          ch.setWorldScale(0.58);
          ch.setDirection(pos.dir);
          ch.setDepth(pos.y);
          this.renderedDurianEventNpcs.push({
            id: npcId,
            name: npcCfg.name,
            char: ch,
            x: pos.x,
            y: pos.y,
            anchorX: pos.x,
            anchorY: pos.y,
            targetX: null,
            targetY: null,
            pauseTimerMs: 999999,
            walkSpeed: 0,
            storyLocked: true,
          });
        });
      } else {
        // Pre-briefing: ALL warga (including Karin, Jessyln, Dimas) mingle scattered around Pasar
        for (const spot of DURIAN_PASAR_MINGLING_SPOTS) {
          const npcCfg = getNpcById(spot.npcId);
          if (!npcCfg) continue;
          idsToHydrate.push(spot.npcId);
          const wsId = hasNpcSpritesheet(spot.npcId) ? spot.npcId : null;
          const ch = new LayeredCharacter(this, spot.x, spot.y, `duren_mingle_${spot.npcId}`, npcCfg.appearance, npcCfg.name, wsId);
          ch.setWorldScale(0.58);
          ch.setDirection(spot.dir);
          ch.setDepth(spot.y);
          const entry: RenderedNpc = {
            id: spot.npcId,
            name: npcCfg.name,
            char: ch,
            x: spot.x,
            y: spot.y,
            anchorX: spot.x,
            anchorY: spot.y,
            targetX: null,
            targetY: null,
            pauseTimerMs: 600 + Math.random() * 1400,
            walkSpeed: 28,
            storyLocked: false,
          };
          ch.setInteractive(
            new Phaser.Geom.Rectangle(-34, -98, 68, 104),
            Phaser.Geom.Rectangle.Contains
          );
          if (ch.input) ch.input.cursor = 'pointer';
          ch.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            ptr.event?.stopPropagation?.();
            const line = DURIAN_PRE_BRIEFING_CHAT[spot.npcId];
            if (line) {
              soundFX.tap();
              if (this.player) {
                ch.setFacingFromVector(this.player.x - entry.x, this.player.y - entry.y);
              }
              this.showDurianWorldBubble(entry, line);
            }
          });
          this.renderedDurianEventNpcs.push(entry);
        }
      }

      this.hydrateDurianEventWalksheets(idsToHydrate);
      return;
    }

    if (!huntActive) return;

    // Ensure durian_pickup texture is loaded if somehow missing
    if (!this.textures.exists('durian_pickup')) {
      this.load.image('durian_pickup', '/assets/sprites/durian_pickup.png');
      this.load.once(Phaser.Loader.Events.COMPLETE, () => {
        if (this.scene && this.sys?.isActive() && gameStore.state.durianHuntActive) {
          this.syncDurianEventEntities();
        }
      });
      this.load.start();
      return;
    }

    // 2. Clickable durian_pickup PNG sprites scattered across outdoor maps (NEVER Kantor)
    const collectedSet = new Set(state.durianHuntCollectedIds || []);
    const spotsHere = DURIAN_HUNT_SPOTS.filter(
      (sp) => sp.location === locId && !collectedSet.has(sp.id)
    );
    for (const sp of spotsHere) {
      const shadow = this.add
        .ellipse(sp.x, sp.y + 13, 24, 9, 0x3b2616, 0.3)
        .setDepth(sp.y - 1);
      this.renderedDurianPickups.push(shadow);

      const sprite = this.add
        .image(sp.x, sp.y, 'durian_pickup')
        .setDisplaySize(32, 34)
        .setDepth(sp.y + 2)
        .setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
        ptr.event?.stopPropagation?.();
        gameStore.collectDurianSpot(sp.id);
        this.syncDurianEventEntities();
      });
      this.tweens.add({
        targets: sprite,
        y: sp.y - 5,
        duration: 740,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
      this.renderedDurianPickups.push(sprite);
    }

    // 3. Scattered participant NPCs searching for durians (excluding anti-duren NPCs)
    const scatterHere = DURIAN_SCATTER_NPC_SPOTS.filter((pt) => pt.location === locId);
    for (const pt of scatterHere) {
      const npcCfg = getNpcById(pt.npcId);
      if (!npcCfg) continue;
      const wsId = hasNpcSpritesheet(pt.npcId) ? pt.npcId : null;
      const ch = new LayeredCharacter(this, pt.x, pt.y, `duren_race_${pt.npcId}`, npcCfg.appearance, npcCfg.name, wsId);
      ch.setWorldScale(0.58);
      ch.setDirection('down_left');
      ch.setDepth(pt.y);
      this.renderedDurianEventNpcs.push({
        id: pt.npcId,
        name: npcCfg.name,
        char: ch,
        x: pt.x,
        y: pt.y,
        anchorX: pt.x,
        anchorY: pt.y,
        targetX: null,
        targetY: null,
        pauseTimerMs: 1200,
        walkSpeed: 38,
      });
    }

    if (scatterHere.length > 0) {
      this.hydrateDurianEventWalksheets(scatterHere.map((pt) => pt.npcId));
      const showRandomBubble = () => {
        if (!gameStore.state.durianHuntActive || this.renderedDurianEventNpcs.length === 0) return;
        const pick = this.renderedDurianEventNpcs[Math.floor(Math.random() * this.renderedDurianEventNpcs.length)];
        const line = DURIAN_SEARCH_BUBBLES[Math.floor(Math.random() * DURIAN_SEARCH_BUBBLES.length)];
        this.showDurianWorldBubble(pick, line);
      };
      showRandomBubble();
      this.durianBubbleTimer = this.time.addEvent({
        delay: 4200,
        loop: true,
        callback: showRandomBubble,
      });
    }
  }

  private scheduleAutoStoryApproach() {
    if (this.storyApproachTimer) {
      this.storyApproachTimer.remove(false);
      this.storyApproachTimer = null;
    }
    this.storyApproachTimer = this.time.delayedCall(950, () => {
      this.storyApproachTimer = null;
      this.tryTriggerAutoStoryApproach();
    });
  }

  private tryTriggerAutoStoryApproach() {
    if (!this.player || !this.player.active) return;
    if (this.storyApproachRunning || this.activityBusy) return;
    if (gameStore.worldInputLocked || gameStore.activeDateSession) return;
    if (!gameStore.state.started || gameStore.state.phase < 1) return;

    const ev = getPendingStorySceneForLocation(
      gameStore.state,
      this.renderedNpcs.map((n) => n.id)
    );
    if (!ev || this.storyFlagsAttempted.has(ev.flag)) return;

    const npc = this.renderedNpcs.find((n) => n.id === ev.npcId);
    if (!npc || !npc.char.active) return;

    this.storyFlagsAttempted.add(ev.flag);
    this.storyApproachRunning = true;
    npc.storyLocked = true;
    gameStore.worldInputLocked = true;
    this.joystickVec = { x: 0, y: 0 };
    this.hideOtherNpcsForStory(ev.npcId);

    const px = this.player.x;
    const py = this.player.y;
    const dx = px - npc.x;
    const dy = py - npc.y;
    const dist = Math.hypot(dx, dy) || 1;
    const stopDist = 48;
    const targetX = dist > stopDist ? px - (dx / dist) * stopDist : npc.x;
    const targetY = dist > stopDist ? py - (dy / dist) * stopDist : npc.y;

    npc.char.showBubble('Eh, bentar!', 1500);

    const openDialog = () => {
      this.storyApproachRunning = false;
      npc.storyLocked = false;
      if (!this.scene || !this.player?.active || !npc.char.active) {
        this.restoreAllNpcsAfterStory();
        gameStore.worldInputLocked = false;
        return;
      }
      // Face NPC toward player
      const fdx = (this.player?.x ?? px) - npc.char.x;
      const fdy = (this.player?.y ?? py) - npc.char.y;
      npc.char.setDirection(
        Math.abs(fdx) > Math.abs(fdy)
          ? fdx >= 0
            ? 'down_right'
            : 'down_left'
          : fdy >= 0
            ? 'down_right'
            : 'up_right'
      );
      window.dispatchEvent(
        new CustomEvent('sak-open-dialogue-node', {
          detail: { nodeId: ev.startNodeId, npcId: ev.npcId },
        })
      );
    };

    if (dist <= stopDist + 8) {
      this.time.delayedCall(350, openDialog);
      return;
    }

    this.walkCharacterAlongPath(
      npc.char,
      [{ x: targetX, y: targetY }],
      125,
      openDialog,
      npc
    );
  }

  private hideOtherNpcsForStory(keepNpcId: string) {
    this.hiddenForStoryScene = true;
    for (const n of this.renderedNpcs) {
      if (n.id !== keepNpcId && n.char.active) {
        n.char.setVisible(false);
      }
    }
    for (const c of this.renderedPasarCrowd) {
      if (c.char.active) {
        c.char.setVisible(false);
      }
    }
  }

  private restoreAllNpcsAfterStory() {
    if (!this.hiddenForStoryScene) return;
    this.hiddenForStoryScene = false;
    for (const n of this.renderedNpcs) {
      if (n.char.active) {
        n.char.setVisible(true);
      }
    }
    for (const c of this.renderedPasarCrowd) {
      if (c.char.active) {
        c.char.setVisible(true);
      }
    }
  }

  /**
   * Shows subtle floating bobbing icons above Pak Bambang (Monday health theory book)
   * and dr. Karin (Clinic medical cross strictly during active Tue–Thu practicum hours).
   */
  private syncHealthNpcMarkers() {
    const s = gameStore.state;
    const isHealthStudent = s.majorId === 'kesehatan' && !s.graduated;
    const showBambangClassBadge =
      isHealthStudent &&
      s.dayOfWeek === 1 &&
      ((s.hour >= 7 && s.hour < 13 && !s.attendedClassToday) || !s.hasHealthPracticumBriefing);
    const isScheduledPracticumDay = s.dayOfWeek >= 2 && s.dayOfWeek <= 4;
    const showKarinClinicBadge =
      isHealthStudent &&
      s.location === 'klinik' &&
      isScheduledPracticumDay &&
      s.hour >= 7 &&
      s.hour < 13 &&
      !s.attendedClassToday;

    for (const npc of this.renderedNpcs) {
      if (!npc.char?.active) continue;
      if (npc.id === 'pak_bambang') {
        npc.char.setQuestMarker(showBambangClassBadge ? 'class_book' : 'none');
      } else if (npc.id === 'karin') {
        npc.char.setQuestMarker(showKarinClinicBadge ? 'clinic_medical' : 'none');
      }
    }
  }

  private clearMapOverlays() {
    for (const img of this.renderedMapOverlays) {
      if (img && img.scene) img.destroy();
    }
    this.renderedMapOverlays = [];
  }

  private spawnMapOverlays() {
    this.clearMapOverlays();
    const list = MAP_OVERLAYS[gameStore.state.location];
    if (!list || list.length === 0) return;
    for (const ov of list) {
      if (!this.textures.exists(ov.key)) continue;
      const img = this.add
        .image(ov.x, ov.y, ov.key)
        .setOrigin(ov.originX ?? 0, ov.originY ?? 0)
        .setDisplaySize(ov.w, ov.h)
        .setDepth(ov.depthY);
      this.renderedMapOverlays.push(img);
    }
  }

  private ensureAnimalSpritesheets() {
    for (const cfg of ANIMAL_ASSETS) {
      const sheetKey = `animal_sheet_${cfg.id}`;
      const rawKey = `animal_raw_${cfg.id}`;
      if (!this.textures.exists(sheetKey) && this.textures.exists(rawKey)) {
        const img = this.textures.get(rawKey).getSourceImage() as HTMLImageElement | undefined;
        if (img && img.width >= cfg.cols && img.height >= cfg.rows) {
          const fw = Math.floor(img.width / cfg.cols);
          const fh = Math.floor(img.height / cfg.rows);
          this.textures.addSpriteSheet(sheetKey, img, { frameWidth: fw, frameHeight: fh });
        }
      }
      if (!this.textures.exists(sheetKey)) continue;

      if (cfg.kind === 'loop') {
        const animKey = `animal_anim_${cfg.id}_loop`;
        if (!this.anims.exists(animKey)) {
          this.anims.create({
            key: animKey,
            frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 3 }),
            frameRate: 2.5,
            repeat: -1,
          });
        }
      } else {
        for (let row = 0; row < 4; row++) {
          const animKey = `animal_anim_${cfg.id}_r${row}`;
          if (!this.anims.exists(animKey)) {
            this.anims.create({
              key: animKey,
              frames: [
                { key: sheetKey, frame: row * 3 + 0 },
                { key: sheetKey, frame: row * 3 + 1 },
                { key: sheetKey, frame: row * 3 + 2 },
                { key: sheetKey, frame: row * 3 + 1 },
              ],
              frameRate: 6,
              repeat: -1,
            });
          }
        }
      }
    }
  }

  private clearAnimalBubbles() {
    for (const timer of this.activeAnimalBubbleTimers) {
      try {
        timer.remove(false);
      } catch {
        // ignore timer already removed
      }
    }
    this.activeAnimalBubbleTimers.clear();
    for (const bubble of this.activeAnimalBubbles) {
      try {
        this.tweens?.killTweensOf(bubble);
        if (bubble.scene) bubble.destroy();
      } catch {
        // ignore destroy race
      }
    }
    this.activeAnimalBubbles.clear();
  }

  private clearAnimals() {
    this.clearAnimalBubbles();
    for (const a of this.renderedAnimals) {
      if (a.sprite && a.sprite.scene) a.sprite.destroy();
    }
    this.renderedAnimals = [];
  }

  private clearPasarCrowd() {
    this.renderedPasarCrowd.forEach((n) => n.char.destroy());
    this.renderedPasarCrowd = [];
    this.lastPasarCrowdKey = '';
  }

  private syncPasarCrowd() {
    if (this.currentLoc?.id !== 'area_pasar') {
      if (this.renderedPasarCrowd.length > 0) this.clearPasarCrowd();
      return;
    }

    const { hour, minute } = gameStore.state;
    const isNightNasgor =
      hour >= 17 && (hour < 23 || (hour === 23 && minute <= 30));
    const isDayOpen = hour >= 6 && hour < 17;
    const phaseKey = isNightNasgor
      ? 'night'
      : isDayOpen
        ? hour < 12
          ? 'morning_busy'
          : 'afternoon'
        : 'closed';

    if (this.lastPasarCrowdKey === phaseKey) return;
    this.clearPasarCrowd();
    this.lastPasarCrowdKey = phaseKey;

    if (phaseKey === 'closed') return;

    const addCrowdNpc = (
      id: string,
      name: string,
      x: number,
      y: number,
      dir: Direction,
      appearance: import('../types').CharacterAppearance,
      isShopper: boolean,
      spriteNpcId?: string
    ) => {
      const wsId = spriteNpcId && hasNpcSpritesheet(spriteNpcId) ? spriteNpcId : null;
      const ch = new LayeredCharacter(this, x, y, `pasar_${id}`, appearance, name, wsId);
      ch.setWorldScale(0.56);
      ch.setDirection(dir);
      ch.setDepth(y);
      this.renderedPasarCrowd.push({
        id,
        name,
        char: ch,
        x,
        y,
        anchorX: x,
        anchorY: y,
        targetX: null,
        targetY: null,
        pauseTimerMs: 1800 + Math.random() * 2800,
        walkSpeed: isShopper ? 42 + Math.random() * 14 : 0,
      });
    };

    const VENDORS: Array<{
      id: string;
      name: string;
      x: number;
      y: number;
      dir: Direction;
      shift: 'day' | 'night';
      spriteNpcId: string;
      appearance: import('../types').CharacterAppearance;
      line: string;
    }> = [
      {
        id: 'v_sayur',
        name: 'Bu Sari',
        x: 244,
        y: 388,
        dir: 'down_right',
        shift: 'day',
        spriteNpcId: 'pasar_bu_sari',
        appearance: { gender: 'cewek', skinTone: 'sawo_matang', hairStyle: 'hijab', hairColor: '#2E2119', outfit: 'kemeja_kuliah', outfitColor: '#4E9A57', pantsColor: '#3A322C' },
        line: 'Sayur seger-seger, monggo!',
      },
      {
        id: 'v_ayam',
        name: 'Kang Asep',
        x: 384,
        y: 298,
        dir: 'down_right',
        shift: 'day',
        spriteNpcId: 'pasar_kang_asep',
        appearance: { gender: 'cowok', skinTone: 'sawo_matang', hairStyle: 'kasual_acak', hairColor: '#231A14', outfit: 'kaos_santai', outfitColor: '#B84A39', pantsColor: '#2F3640' },
        line: 'Ayam & ikan baru turun pagi!',
      },
      {
        id: 'v_sembako',
        name: 'Koh Hendro',
        x: 632,
        y: 356,
        dir: 'down_left',
        shift: 'day',
        spriteNpcId: 'pasar_koh_hendro',
        appearance: { gender: 'cowok', skinTone: 'cerah', hairStyle: 'cepak_rapi', hairColor: '#2F2620', outfit: 'kemeja_kuliah', outfitColor: '#D99B38', pantsColor: '#3A352E' },
        line: 'Beras, mie, bumbu lengkap!',
      },
      {
        id: 'v_loak',
        name: 'Bang Tarjo',
        x: 492,
        y: 604,
        dir: 'down_left',
        shift: 'day',
        spriteNpcId: 'pasar_bapak_santai',
        appearance: { gender: 'cowok', skinTone: 'sawo_matang', hairStyle: 'gondrong', hairColor: '#241B16', outfit: 'jaket_terbuka', outfitColor: '#6B5847', pantsColor: '#2D3035' },
        line: 'Barang bekas rasa baru, nego!',
      },
      {
        id: 'v_baju',
        name: 'Teh Nining',
        x: 744,
        y: 630,
        dir: 'down_left',
        shift: 'day',
        spriteNpcId: 'pasar_ibu_belanja',
        appearance: { gender: 'cewek', skinTone: 'kuning_langsat', hairStyle: 'panjang', hairColor: '#2A1D16', outfit: 'cardigan_blus', outfitColor: '#C96A8B', pantsColor: '#4A3A32' },
        line: 'Daster adem, kaos murah!',
      },
      {
        id: 'v_perabot',
        name: 'Mas Bowo',
        x: 562,
        y: 786,
        dir: 'down_left',
        shift: 'day',
        spriteNpcId: 'pasar_koh_hendro',
        appearance: { gender: 'cowok', skinTone: 'kuning_langsat', hairStyle: 'kasual_acak', hairColor: '#1E1612', outfit: 'kaos_santai', outfitColor: '#3B7EA1', pantsColor: '#31373E' },
        line: 'Ember, sapu & ikan cupang!',
      },
      {
        id: 'v_nasgor',
        name: 'Mang Ujang',
        x: 778,
        y: 416,
        dir: 'down_left',
        shift: 'night',
        spriteNpcId: 'pasar_mang_ujang',
        appearance: { gender: 'cowok', skinTone: 'sawo_matang', hairStyle: 'cepak_rapi', hairColor: '#241A14', outfit: 'kaos_santai', outfitColor: '#D97736', pantsColor: '#2C2D30' },
        line: 'Nasgor panas, pedes sedang?',
      },
    ];

    const activeVendors = VENDORS.filter((v) =>
      phaseKey === 'night' ? v.shift === 'night' : v.shift === 'day'
    );
    activeVendors.forEach((v, idx) => {
      addCrowdNpc(v.id, v.name, v.x, v.y, v.dir, v.appearance, false, v.spriteNpcId);
      if (idx % 2 === 0) {
        const entry = this.renderedPasarCrowd[this.renderedPasarCrowd.length - 1];
        this.time.delayedCall(1200 + idx * 900, () => {
          if (entry.char.active) entry.char.showBubble(v.line, 3200);
        });
      }
    });

    // Randomized PNG spritesheet pool for Pasar Nawasena visitors (matched style)
    const shopperSpritePool = [
      'pasar_ibu_belanja',
      'pasar_bapak_santai',
      'pasar_bu_sari',
      'pasar_kang_asep',
      'pasar_koh_hendro',
    ].filter((id) => hasNpcSpritesheet(id));
    const shuffledShopperSprites = [...shopperSpritePool].sort(() => Math.random() - 0.5);

    const SHOPPERS: Array<{
      id: string;
      name: string;
      x: number;
      y: number;
      appearance: import('../types').CharacterAppearance;
    }> = [
      { id: 's_1', name: 'Pengunjung', x: 318, y: 455, appearance: { gender: 'cewek', skinTone: 'kuning_langsat', hairStyle: 'hijab', hairColor: '#2E2119', outfit: 'kemeja_kuliah', outfitColor: '#6B9080', pantsColor: '#3C3530' } },
      { id: 's_2', name: 'Pengunjung', x: 525, y: 315, appearance: { gender: 'cowok', skinTone: 'sawo_matang', hairStyle: 'kasual_acak', hairColor: '#241A14', outfit: 'kaos_santai', outfitColor: '#5B7C99', pantsColor: '#2F3438' } },
      { id: 's_3', name: 'Pengunjung', x: 678, y: 485, appearance: { gender: 'cewek', skinTone: 'cerah', hairStyle: 'panjang', hairColor: '#2C1E17', outfit: 'kaos_santai', outfitColor: '#D48A5A', pantsColor: '#3E332E' } },
      { id: 's_4', name: 'Pengunjung', x: 365, y: 635, appearance: { gender: 'cowok', skinTone: 'kuning_langsat', hairStyle: 'cepak_rapi', hairColor: '#211813', outfit: 'kemeja_kuliah', outfitColor: '#8B6D5C', pantsColor: '#2B3036' } },
      { id: 's_5', name: 'Pengunjung', x: 455, y: 742, appearance: { gender: 'cewek', skinTone: 'sawo_matang', hairStyle: 'hijab', hairColor: '#2B1E17', outfit: 'jaket_terbuka', outfitColor: '#A67C52', pantsColor: '#32302E' } },
      { id: 's_6', name: 'Pengunjung', x: 742, y: 446, appearance: { gender: 'cowok', skinTone: 'sawo_matang', hairStyle: 'kasual_acak', hairColor: '#1E1612', outfit: 'hoodie', outfitColor: '#4E5D6C', pantsColor: '#27292C' } },
    ];

    const shopperList =
      phaseKey === 'morning_busy'
        ? SHOPPERS
        : phaseKey === 'afternoon'
          ? SHOPPERS.slice(0, 3)
          : [
              // Night: 2 customers hanging around Mang Ujang's Nasgor cart
              { ...SHOPPERS[5], x: 734, y: 438 },
              { ...SHOPPERS[3], x: 760, y: 468 },
            ];

    shopperList.forEach((s, idx) => {
      const spriteId =
        shuffledShopperSprites.length > 0
          ? shuffledShopperSprites[idx % shuffledShopperSprites.length]
          : undefined;
      addCrowdNpc(s.id, s.name, s.x, s.y, 'down_right', s.appearance, true, spriteId);
    });
  }

  private updatePasarCrowd(delta: number) {
    if (this.currentLoc?.id !== 'area_pasar') return;
    // Keep schedule in sync dynamically as in-game clock crosses 06:00 / 12:00 / 17:00 / 23:30
    this.syncPasarCrowd();
    const px = this.player?.x ?? -999;
    const py = this.player?.y ?? -999;

    for (const npc of this.renderedPasarCrowd) {
      if (this.isLowGraphics) {
        const inView = this.isInCameraView(npc.x, npc.y, 96);
        if (!inView) {
          if (npc.char.visible) {
            npc.char.updateWalk(delta, false);
            npc.char.setVisible(false);
          }
          continue;
        }
        if (!npc.char.visible) npc.char.setVisible(true);
      }
      if (npc.walkSpeed <= 0) {
        // Stationary stall vendor gently faces player when approached
        if (Math.hypot(px - npc.x, py - npc.y) < 95) {
          npc.char.setDirection(px >= npc.x ? 'down_right' : 'down_left');
        }
        npc.char.updateWalk(delta, false);
        continue;
      }
      // Wandering market shopper
      if (npc.targetX !== null && npc.targetY !== null) {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          npc.targetX = null;
          npc.targetY = null;
          npc.pauseTimerMs = 2200 + Math.random() * 2600;
          npc.char.updateWalk(delta, false);
        } else {
          const step = (npc.walkSpeed * delta) / 1000;
          const nx = npc.x + (dx / dist) * Math.min(step, dist);
          const ny = npc.y + (dy / dist) * Math.min(step, dist);
          if (this.canMoveTo(nx, ny)) {
            npc.x = nx;
            npc.y = ny;
            npc.char.setPosition(nx, ny);
            npc.char.setDepth(ny);
            npc.char.setDirection(
              dx >= 0 ? (dy >= 0 ? 'down_right' : 'up_right') : dy >= 0 ? 'down_left' : 'up_left'
            );
            npc.char.updateWalk(delta, true);
          } else {
            npc.targetX = null;
            npc.targetY = null;
            npc.pauseTimerMs = 1500;
            npc.char.updateWalk(delta, false);
          }
        }
      } else {
        npc.pauseTimerMs -= delta;
        npc.char.updateWalk(delta, false);
        if (npc.pauseTimerMs <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const r = 38 + Math.random() * 56;
          const tx = npc.anchorX + Math.cos(ang) * r;
          const ty = npc.anchorY + Math.sin(ang) * r * 0.72;
          if (this.canMoveTo(tx, ty)) {
            npc.targetX = tx;
            npc.targetY = ty;
          } else {
            npc.pauseTimerMs = 1400;
          }
        }
      }
    }
  }

  private syncAnimals() {
    this.clearAnimals();
    this.ensureAnimalSpritesheets();

    const state = gameStore.state;
    const loc = state.location;
    const raining = isNaturalRainActive(state);
    const hour = state.hour;
    const mins = hour * 60 + state.minute;

    const addAnimal = (
      id: RenderedAnimal['id'],
      x: number,
      y: number,
      displayHeight: number,
      kind: 'walk' | 'loop',
      wanderRadius: number
    ) => {
      const sheetKey = `animal_sheet_${id}`;
      if (!this.textures.exists(sheetKey)) return;
      const sprite = this.add.sprite(x, y, sheetKey, kind === 'walk' ? 1 : 0);
      sprite.setOrigin(0.5, 1);
      const scale = displayHeight / Math.max(1, sprite.height);
      sprite.setScale(scale);
      sprite.setDepth(y);
      // Tight tap hitbox so animals never swallow clicks meant for nearby NPCs, doors, or furniture
      const pad = Math.round(4 / Math.max(0.05, scale));
      sprite.setInteractive(
        new Phaser.Geom.Rectangle(-pad, -pad, sprite.width + pad * 2, sprite.height + pad * 2),
        Phaser.Geom.Rectangle.Contains
      );
      sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (gameStore.worldInputLocked || gameStore.storyBusy) return;
        const wx = pointer.worldX;
        const wy = pointer.worldY;
        const tappedDoorway = this.currentLoc?.portals.some(
          (p) => Math.hypot(wx - p.x, wy - p.y) < Math.max(46, p.radius * 0.78)
        );
        if (tappedDoorway) return;
        const tappedNpc = this.renderedNpcs.some(
          (n) => Math.hypot(wx - n.x, wy - (n.y - 26)) < 48
        );
        if (tappedNpc) return;
        const tappedFurniture = this.renderedFurniture.some(
          (f) => f.data.action && Math.hypot(wx - f.data.x, wy - f.data.y) < 42
        );
        if (tappedFurniture) return;
        pointer.event?.stopPropagation?.();
        soundFX.tap();
        window.dispatchEvent(new CustomEvent('sak-open-animal', { detail: { animalId: id } }));
      });
      if (kind === 'loop') {
        const loopKey = `animal_anim_${id}_loop`;
        if (this.anims.exists(loopKey)) sprite.play(loopKey);
      }

      this.renderedAnimals.push({
        id,
        sprite,
        kind,
        anchorX: x,
        anchorY: y,
        wanderRadius,
        targetX: null,
        targetY: null,
        pauseTimerMs: 1400 + Math.random() * 2400,
        walkSpeed: id === 'jago' ? 28 : 22,
        bubbleTimerMs: 5500 + Math.random() * 6500,
        facingRow: 0,
      });
    };

    // 1. Oyen: Gang Kos when clear, Ruang Bersama when raining
    if (loc === 'gang_kos' && !raining) {
      addAnimal('oyen', 415, 360, 46, 'walk', 28);
    } else if (loc === 'kos_tier1_common' && raining) {
      addAnimal('oyen', 296, 598, 50, 'walk', 24);
    }

    // 2. Misty: always accompanies Jessyln with comfortable side spacing so she doesn't block dialogs
    const jessyln = this.renderedNpcs.find((n) => n.id === 'jessyln');
    if (jessyln) {
      addAnimal('misty', jessyln.x + 56, jessyln.y + 14, 52, 'walk', 22);
    }

    // 3. Si Jago: Gang Kos near Warteg Pak Joko (06:00–17:30)
    if (loc === 'gang_kos' && mins >= 360 && mins <= 1050) {
      addAnimal('jago', 562, 586, 44, 'walk', 40);
    }

    // 4. Ikan Cupang: rests cleanly on the movable study desk inside Kamar Kos once owned
    if (
      state.hasCupang &&
      (loc === 'kos_tier1' || loc === 'kos_tier2' || loc === 'kos_tier3')
    ) {
      const deskItem = this.renderedFurniture.find(
        (f) => f.data.action === 'study' || f.data.type === 'study_desk'
      );
      let deskPos: { x: number; y: number };
      let bowlDepth: number | null = null;
      if (deskItem) {
        const flipped = Boolean(deskItem.data.flipX);
        const deskH = deskItem.sprite ? deskItem.sprite.displayHeight : 100;
        deskPos = {
          x: Math.round(deskItem.data.x + (flipped ? -22 : 22)),
          y: Math.round(deskItem.data.y - Math.max(46, Math.round(deskH * 0.56))),
        };
        bowlDepth = (deskItem.sprite?.depth ?? deskItem.data.y) + 6;
      } else {
        deskPos =
          loc === 'kos_tier1'
            ? { x: 444, y: 318 }
            : loc === 'kos_tier2'
              ? { x: 430, y: 340 }
              : { x: 420, y: 340 };
      }
      addAnimal('cupang', deskPos.x, deskPos.y, 34, 'loop', 0);
      if (bowlDepth !== null) {
        const cupangEntry = this.renderedAnimals[this.renderedAnimals.length - 1];
        if (cupangEntry?.id === 'cupang') {
          cupangEntry.sprite.setDepth(bowlDepth);
        }
      }
    }

    // 5. Burung Lovebird: hanging cleanly under Warteg Pak Joko's blue-white awning
    if (loc === 'gang_kos') {
      addAnimal('lovebird', 634, 744, 44, 'loop', 0);
      const lb = this.renderedAnimals[this.renderedAnimals.length - 1];
      if (lb) lb.sprite.setDepth(780);
    }
  }

  private spawnAnimalBubble(x: number, y: number, text: string) {
    if (!this.sys?.isActive() || !this.currentLoc) return;
    if (isCampusDioramaLocation(this.currentLoc.id)) return;
    const container = this.add.container(x, y).setDepth(4510).setAlpha(0);
    this.activeAnimalBubbles.add(container);
    const txt = this.add
      .text(0, 0, text, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#4A2E1B',
        align: 'center',
        resolution: getEffectiveDpr(),
      })
      .setOrigin(0.5);
    const bw = txt.width + 16;
    const bh = txt.height + 8;
    const bg = this.add.graphics();
    bg.fillStyle(0xfffaf0, 0.95);
    bg.lineStyle(1.4, 0x8f6647, 0.85);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    container.add([bg, txt]);
    const locIdAtSpawn = this.currentLoc.id;
    this.tweens.add({
      targets: container,
      alpha: 1,
      y: y - 6,
      duration: 180,
      onComplete: () => {
        if (!container.scene || this.currentLoc?.id !== locIdAtSpawn) {
          this.activeAnimalBubbles.delete(container);
          if (container.scene) container.destroy();
          return;
        }
        const timer = this.time.delayedCall(2200, () => {
          this.activeAnimalBubbleTimers.delete(timer);
          if (!container.scene || this.currentLoc?.id !== locIdAtSpawn) {
            this.activeAnimalBubbles.delete(container);
            if (container.scene) container.destroy();
            return;
          }
          this.tweens.add({
            targets: container,
            alpha: 0,
            y: y - 12,
            duration: 240,
            onComplete: () => {
              this.activeAnimalBubbles.delete(container);
              if (container.scene) container.destroy();
            },
          });
        });
        this.activeAnimalBubbleTimers.add(timer);
      },
    });
  }

  private updateAnimals(delta: number) {
    if (this.renderedAnimals.length === 0) return;
    if (this.currentLoc && isCampusDioramaLocation(this.currentLoc.id)) return;
    const paused = gameStore.worldInputLocked || gameStore.storyBusy;
    const hour = gameStore.state.hour;

    for (const a of this.renderedAnimals) {
      if (!a.sprite?.active) continue;
      if (this.isLowGraphics) {
        const inView = this.isInCameraView(a.sprite.x, a.sprite.y, 96);
        if (!inView) {
          if (a.sprite.visible) {
            a.sprite.anims.pause();
            a.sprite.setVisible(false);
          }
          continue;
        }
        if (!a.sprite.visible) {
          a.sprite.setVisible(true);
          a.sprite.anims.resume();
        }
      }

      // Ambient animal bubbles
      if (!paused) {
        a.bubbleTimerMs -= delta;
        if (a.bubbleTimerMs <= 0) {
          a.bubbleTimerMs = 9500 + Math.random() * 6500;
          let pool: string[] = [];
          if (a.id === 'oyen') pool = ['Meong...', 'Ngik...', '*ngendus*'];
          else if (a.id === 'misty') pool = ['Mrrr...', '*melirik elegan*', '*lonceng berdenting*'];
          else if (a.id === 'jago')
            pool = hour < 9 ? ['Kukuruyuuuk!! 🌅'] : ['Petok... petok...', '*mematuk tanah*'];
          else if (a.id === 'lovebird' && hour >= 6 && hour < 11)
            pool = ['Cuit cuit! 🎵', 'Ngekek~'];
          if (pool.length > 0) {
            const line = pool[Math.floor(Math.random() * pool.length)];
            this.spawnAnimalBubble(a.sprite.x, a.sprite.y - a.sprite.displayHeight - 6, line);
          }
        }
      }

      if (a.kind !== 'walk' || a.chasing || paused) continue;

      if (a.targetX === null || a.targetY === null) {
        a.pauseTimerMs -= delta;
        if (a.pauseTimerMs <= 0) {
          let chosenX: number | null = null;
          let chosenY: number | null = null;
          for (let attempt = 0; attempt < 6; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const rad = 10 + Math.random() * a.wanderRadius;
            const cx = a.anchorX + Math.cos(angle) * rad;
            const cy = a.anchorY + Math.sin(angle) * rad * 0.65;
            const nearNpc = this.renderedNpcs.some((n) => Math.hypot(cx - n.x, cy - n.y) < 52);
            const nearPortal = this.currentLoc?.portals.some(
              (p) => Math.hypot(cx - p.x, cy - p.y) < Math.max(58, p.radius + 12)
            );
            if (!nearNpc && !nearPortal) {
              chosenX = cx;
              chosenY = cy;
              break;
            }
          }
          if (chosenX !== null && chosenY !== null) {
            a.targetX = chosenX;
            a.targetY = chosenY;
          } else {
            a.pauseTimerMs = 1500 + Math.random() * 1500;
          }
        }
        continue;
      }

      const dx = a.targetX - a.sprite.x;
      const dy = a.targetY - a.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) {
        a.targetX = null;
        a.targetY = null;
        a.pauseTimerMs = 2000 + Math.random() * 3200;
        a.sprite.anims.stop();
        a.sprite.setFrame(a.facingRow * 3 + 1);
      } else {
        const step = (a.walkSpeed * delta) / 1000;
        a.sprite.x += (dx / dist) * Math.min(step, dist);
        a.sprite.y += (dy / dist) * Math.min(step, dist);
        a.sprite.setDepth(a.sprite.y);
        const row =
          Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
        a.facingRow = row;
        const animKey = `animal_anim_${a.id}_r${row}`;
        if (this.anims.exists(animKey) && a.sprite.anims.currentAnim?.key !== animKey) {
          a.sprite.play(animKey, true);
        }
      }
    }
  }

  private updateDayNightTint(instant = false) {
    const preview = this.interiorAtmosphere?.getPreviewOverride();
    const h = preview?.phase
      ? preview.phase === 'dini_hari'
        ? 2
        : preview.phase === 'pagi'
          ? 8
          : preview.phase === 'siang'
            ? 12
            : preview.phase === 'sore'
              ? 17
              : 21
      : gameStore.state.hour;
    this.lastTintHour = gameStore.state.hour;
    const isOutdoor = this.currentLoc.theme === 'outdoor_gang';
    const isRoomBlackout =
      (this.currentLoc.id === 'kos_tier1' ||
        this.currentLoc.id === 'kos_tier1_common' ||
        this.currentLoc.id === 'kos_tier2') &&
      !hasIncludedElectricity(gameStore.state.kosTier) &&
      gameStore.state.electricityToken === 0;
    const isRainingGlobal =
      preview?.rain !== undefined ? preview.rain : isNaturalRainActive(gameStore.state);

    if (!isOutdoor) {
      this.clearOutdoorRainPuddles();
      this.interiorAtmosphere?.update(
        {
          hour: gameStore.state.hour,
          isRaining: isRainingGlobal,
          isRoomBlackout,
        },
        instant
      );
    } else if (this.nightOverlay) {
      soundFX.setRainAmbience(isRainingGlobal, false);
      this.rebuildOutdoorRainPuddles(isRainingGlobal, h >= 18 || h < 6);
      let lampGlowAlpha = 0;

      if (h >= 16 && h < 18) {
        this.nightOverlay.setFillStyle(0xe88b3a, isRainingGlobal ? 0.22 : 0.16);
        lampGlowAlpha = 0.22;
      } else if (h >= 18 && h < 20) {
        this.nightOverlay.setFillStyle(0x2b2447, isRainingGlobal ? 0.42 : 0.36);
        lampGlowAlpha = 0.5;
      } else if (h >= 20) {
        this.nightOverlay.setFillStyle(0x0e1633, isRainingGlobal ? 0.56 : 0.5);
        lampGlowAlpha = 0.72;
      } else if (h < 5) {
        this.nightOverlay.setFillStyle(0x0a1129, isRainingGlobal ? 0.6 : 0.56);
        lampGlowAlpha = 0.75;
      } else if (h < 6) {
        this.nightOverlay.setFillStyle(0x1c2747, isRainingGlobal ? 0.38 : 0.32);
        lampGlowAlpha = 0.4;
      } else {
        this.nightOverlay.setFillStyle(
          isRainingGlobal ? 0x2c3d52 : 0xfff4d6,
          isRainingGlobal ? 0.14 : 0.02
        );
        lampGlowAlpha = 0;
      }

      const isIllustratedOutdoor = Boolean(this.currentLoc.bgTextureKey);
      const outdoorSpriteTint =
        h >= 16 && h < 18
          ? 0xf7d8ad
          : h >= 18 && h < 20
            ? 0xd6c4d8
            : h >= 20 || h < 6
              ? 0xaab4cf
              : 0xfff0d4;

      this.renderedCustomSprites.forEach((c) => {
        if (c.nightGlow) {
          c.nightGlow.setAlpha(lampGlowAlpha);
        }
        if (isIllustratedOutdoor) {
          c.sprite.setTint(outdoorSpriteTint);
        }
      });
    }

    const isNight = h >= 18 || h < 6;
    const isRaining = isOutdoor && isRainingGlobal;
    const nextAmbientKey = `${this.currentLoc.id}_${isNight ? 'n' : 'd'}_${isRaining ? 'r' : 'c'}`;
    if (nextAmbientKey !== this.ambientModeKey) {
      this.rebuildAmbientMotes();
    }

    this.updateCharacterRoomLighting();
  }

  private blendRgbTint(a: number, b: number, t: number): number {
    const k = Math.max(0, Math.min(1, t));
    const ar = (a >> 16) & 0xff;
    const ag = (a >> 8) & 0xff;
    const ab = a & 0xff;
    const br = (b >> 16) & 0xff;
    const bg = (b >> 8) & 0xff;
    const bb = b & 0xff;
    const r = Math.round(ar + (br - ar) * k);
    const g = Math.round(ag + (bg - ag) * k);
    const bl = Math.round(ab + (bb - ab) * k);
    return (r << 16) | (g << 8) | bl;
  }

  /**
   * Softly blends the character's lighting into the kos room atmosphere:
   * warmer & brighter inside the upper-right window sunbeam, softly shaded in room corners,
   * and harmonized with golden sunset / cozy lamp-lit night tones.
   */
  private updateCharacterRoomLighting() {
    if (!this.player || !this.currentLoc) return;
    const h = gameStore.state.hour;
    const isIllustratedKos = Boolean(this.currentLoc.bgTextureKey);

    const computeTintAt = (x: number, y: number): number => {
      if (isIllustratedKos) {
        // Upper-right window casts golden sunlight across the central-right wooden floor tiles
        const sunCenterX = this.currentLoc.width * 0.56;
        const sunCenterY = this.currentLoc.height * 0.5;
        const dist = Math.hypot((x - sunCenterX) * 0.9, (y - sunCenterY) * 1.15);
        const sunFactor = Math.max(0, Math.min(1, 1 - dist / 240));

        if (h >= 16 && h < 18) {
          // Warm golden-honey late afternoon sunlight streaming through window
          return this.blendRgbTint(0xe8cda9, 0xfbe5c6, sunFactor);
        }
        if (h >= 18 && h < 20) {
          // Cozy twilight dusk indoors
          return this.blendRgbTint(0xdcc2a7, 0xead4bc, sunFactor * 0.5);
        }
        if (h >= 20 || h < 6) {
          // Warm indoor desk-lamp evening glow
          return this.blendRgbTint(0xcfb8a0, 0xdfcbb3, sunFactor * 0.45);
        }
        // Daytime: sunny cream warmth on sunlit floorboards -> cozy shaded parchment in corners
        return this.blendRgbTint(0xf1dfc9, 0xfffcf4, sunFactor);
      }

      if (h >= 16 && h < 18) return 0xf8ddc0;
      if (h >= 18 && h < 20) return 0xddd0dd;
      if (h >= 20 || h < 6) return 0xc7c7dc;
      return 0xfffdf8;
    };

    this.player.setAmbientTint(computeTintAt(this.player.x, this.player.y));
    this.renderedNpcs.forEach((npc) => {
      npc.char.setAmbientTint(computeTintAt(npc.x, npc.y));
    });
  }

  private collidesFurniture(x: number, y: number): boolean {
    const hitsBox = (
      bx: number,
      by: number,
      fp: { w: number; h: number; offsetX?: number; offsetY?: number },
      flipX = false
    ) => {
      const hw = fp.w * 0.42;
      const hh = fp.h * 0.42;
      const fx = bx + (fp.offsetX || 0) * (flipX ? -1 : 1);
      const fy = by + (fp.offsetY !== undefined ? fp.offsetY : -4);
      return Math.abs(x - fx) < hw + 8 && Math.abs(y - fy) < hh + 5;
    };

    for (const item of this.renderedFurniture) {
      if (item.data.layer === 'wall' || item.data.layer === 'rug') continue;
      if (item.data.footprint && hitsBox(item.data.x, item.data.y, item.data.footprint, Boolean(item.data.flipX))) {
        return true;
      }
      if (item.data.extraFootprints) {
        for (const efp of item.data.extraFootprints) {
          if (hitsBox(item.data.x, item.data.y, efp, Boolean(item.data.flipX))) return true;
        }
      }
    }
    for (const c of this.renderedCustomSprites) {
      const fps = [
        ...(c.data.footprint ? [c.data.footprint] : []),
        ...(c.data.extraFootprints || []),
      ];
      for (const fp of fps) {
        if (fp.iso || c.data.textureKey.startsWith('pasar_bldg_')) {
          const rx = fp.w * 0.5 + 6;
          const ry = fp.h * 0.5 + 4;
          const fx = c.data.x + (fp.offsetX || 0);
          const fy = c.data.y + (fp.offsetY !== undefined ? fp.offsetY : -4);
          if (Math.abs(x - fx) / Math.max(1, rx) + Math.abs(y - fy) / Math.max(1, ry) < 1) {
            return true;
          }
        } else if (hitsBox(c.data.x, c.data.y, fp)) {
          return true;
        }
      }
    }
    return false;
  }

  private canMoveTo(x: number, y: number): boolean {
    if (!pointInWalkArea(x, y, this.currentLoc)) return false;
    if (this.currentLoc.blockedZones) {
      for (const z of this.currentLoc.blockedZones) {
        const dx = (x - z.x) / Math.max(1, z.rx);
        const dy = (y - z.y) / Math.max(1, z.ry);
        if (dx * dx + dy * dy < 1) return false;
      }
    }
    if (this.collidesFurniture(x, y)) return false;
    return true;
  }

  /**
   * Gentle ambient NPC patrolling around each NPC's scheduled anchor point so
   * characters walk naturally with smooth 4-frame strides, respect illustrated
   * desk/table footprints, and pause politely facing the player when approached.
   */
  private updateNpcs(delta: number) {
    if (!this.player || this.renderedNpcs.length === 0) return;

    const isOutdoor = this.currentLoc.theme === 'outdoor_gang';
    const strollRadius = isOutdoor ? 68 : this.currentLoc.bgTextureKey ? 22 : 40;
    const playerHygiene = typeof gameStore.state.hygiene === 'number' ? gameStore.state.hygiene : 100;
    const isBauDarurat = playerHygiene < 15;

    for (const npc of this.renderedNpcs) {
      if (npc.storyLocked) continue;
      if (this.isLowGraphics) {
        const inView = this.isInCameraView(npc.x, npc.y, 96);
        if (!inView) {
          if (npc.char.visible) {
            npc.char.updateWalk(delta, false);
            npc.char.setVisible(false);
          }
          continue;
        }
        if (!npc.char.visible) npc.char.setVisible(true);
      }
      const distToPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);

      // Pause and turn toward the player when close for natural interaction
      // (When Bau Darurat < 15: turn away and gently back off ~1 step if path is clear!)
      if (distToPlayer < (isBauDarurat ? 108 : 92)) {
        if (isBauDarurat) {
          const awayX = npc.x - this.player.x;
          const awayY = npc.y - this.player.y;
          const awayLen = Math.hypot(awayX, awayY) || 1;
          npc.char.setFacingFromVector(awayX, awayY);
          // Back off ~1 step gently only if close (< 84px) and path is collision-free
          if (distToPlayer < 84) {
            const stepDist = Math.min(26, npc.walkSpeed * 0.72 * (delta / 1000));
            const rx = npc.x + (awayX / awayLen) * stepDist;
            const ry = npc.y + (awayY / awayLen) * stepDist;
            const midX = (npc.x + rx) * 0.5;
            const midY = (npc.y + ry) * 0.5;
            if (this.canMoveTo(rx, ry) && this.canMoveTo(midX, midY)) {
              npc.x = rx;
              npc.y = ry;
              npc.char.setPosition(rx, ry);
              npc.char.setDepth(ry);
              npc.char.updateWalk(delta, true, 0.7);
              npc.targetX = null;
              npc.targetY = null;
              npc.pauseTimerMs = Math.max(npc.pauseTimerMs, 1600);
              continue;
            }
          }
          npc.targetX = null;
          npc.targetY = null;
          npc.pauseTimerMs = Math.max(npc.pauseTimerMs, 1600);
          npc.char.updateWalk(delta, false);
          continue;
        }
        npc.targetX = null;
        npc.targetY = null;
        npc.pauseTimerMs = Math.max(npc.pauseTimerMs, 1400);
        npc.char.setFacingFromVector(this.player.x - npc.x, this.player.y - npc.y);
        npc.char.updateWalk(delta, false);
        continue;
      }

      if (npc.targetX !== null && npc.targetY !== null) {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 6) {
          npc.targetX = null;
          npc.targetY = null;
          npc.pauseTimerMs = 2600 + Math.random() * 3400;
          npc.char.updateWalk(delta, false);
        } else {
          const step = npc.walkSpeed * (delta / 1000);
          const nx = npc.x + (dx / dist) * Math.min(step, dist);
          const ny = npc.y + (dy / dist) * Math.min(step, dist);

          if (this.canMoveTo(nx, ny)) {
            npc.x = nx;
            npc.y = ny;
            npc.char.setPosition(nx, ny);
            npc.char.setDepth(ny);
            npc.char.setFacingFromVector(dx, dy);
            npc.char.updateWalk(delta, true, 0.78);
          } else {
            npc.targetX = null;
            npc.targetY = null;
            npc.pauseTimerMs = 2000 + Math.random() * 2000;
            npc.char.updateWalk(delta, false);
          }
        }
      } else {
        npc.pauseTimerMs -= delta;
        npc.char.updateWalk(delta, false);

        if (npc.pauseTimerMs <= 0) {
          // Pick a nearby walkable stroll destination around the NPC's schedule anchor
          let picked = false;
          const minR = Math.min(12, strollRadius * 0.5);
          for (let tries = 0; tries < 6; tries++) {
            const angle = Math.random() * Math.PI * 2;
            const r = minR + Math.random() * Math.max(4, strollRadius - minR);
            const tx = npc.anchorX + Math.cos(angle) * r;
            const ty = npc.anchorY + Math.sin(angle) * r * 0.65;
            const midX = (npc.x + tx) * 0.5;
            const midY = (npc.y + ty) * 0.5;
            const crowdsOtherNpc = this.renderedNpcs.some(
              (other) => other.id !== npc.id && Math.hypot(other.x - tx, other.y - ty) < 38
            );
            if (!crowdsOtherNpc && this.canMoveTo(tx, ty) && this.canMoveTo(midX, midY)) {
              npc.targetX = tx;
              npc.targetY = ty;
              picked = true;
              break;
            }
          }
          if (!picked) {
            npc.pauseTimerMs = 2800 + Math.random() * 2400;
          }
        }
      }
    }
  }

  update(_time: number, delta: number) {
    if (!this.player || !gameStore.state.started) return;

    if (this.lastTintHour !== gameStore.state.hour) {
      this.updateDayNightTint();
    }

    if (this.currentLoc) {
      const st = gameStore.state;
      const desiredKey = `${this.currentLoc.id}_${st.totalDaysPlayed}_${st.hour >= 19 ? '19' : 'pre'}_${gameStore.isDurianBriefingActive() && st.hour >= 19 ? 'b' : ''}_${Boolean(st.durianHuntActive) && st.hour >= 19 ? 'h' : ''}_${(st.durianHuntCollectedIds || []).length}_${st.durianEventCompletedYear || 0}_${st.durianHuntClaimedYear || 0}`;
      if (this.lastDurianSyncKey !== desiredKey) {
        this.syncDurianEventEntities();
      }
    }

    this.updateAmbientMotes(delta);
    this.updateAnimals(delta);
    this.checkNearbyDurianSpot();
    this.updateDurianEventNpcs(delta);
    if (this.durianBubbleObj && this.durianBubbleNpc) {
      this.durianBubbleObj.setPosition(
        this.durianBubbleNpc.char.x,
        this.durianBubbleNpc.char.y - this.durianBubbleOffsetY
      );
      this.durianBubbleObj.setDepth(this.durianBubbleNpc.char.y + 60);
    }
    if (!this.isLowGraphics) {
      this.interiorAtmosphere?.updateWindowRain(delta);
    }

    // Lightweight player odor puff & orbiting pixel-flies visual (disabled in Low graphics mode)
    const curHygiene = typeof gameStore.state.hygiene === 'number' ? gameStore.state.hygiene : 100;
    if (!this.isLowGraphics) {
      if (!this.hygieneVisual) {
        this.hygieneVisual = new PlayerHygieneVisual(this);
      }
      this.hygieneVisual.update(this.player.x, this.player.y, curHygiene, delta);
    } else if (this.hygieneVisual) {
      this.hygieneVisual.destroy();
      this.hygieneVisual = null;
    }

    // Throttled (~400ms) NPC proximity hygiene reaction bubbles
    if (curHygiene < 40 && this.renderedNpcs.length > 0) {
      this.hygieneCheckAccumMs += delta;
      if (this.hygieneCheckAccumMs >= 400) {
        this.hygieneCheckAccumMs = 0;
        this.checkNpcHygieneBubbles(curHygiene);
      }
    } else {
      this.hygieneCheckAccumMs = 0;
    }

    // Lapis 2 — Ambient NPC map bubbles (every 7–11s random, paused during dialogs/cutscenes/mini-games)
    if (
      this.renderedNpcs.length > 0 &&
      !gameStore.worldInputLocked &&
      !gameStore.storyBusy &&
      !this.activeAmbientBubble
    ) {
      this.ambientBubbleTimerMs -= delta;
      if (this.ambientBubbleTimerMs <= 0) {
        this.ambientBubbleTimerMs = 7000 + Math.random() * 4000;
        this.trySpawnAmbientBubble(false);
      }
    }

    // Animate any character currently walking along a choreographed story path
    if (this.scriptedWalkingChars.size > 0) {
      this.scriptedWalkingChars.forEach((ch) => {
        if (ch.active) {
          ch.updateWalk(delta, true, 0.95);
        } else {
          this.scriptedWalkingChars.delete(ch);
        }
      });
    }

    // While sleep, study, or story animation is playing, keep character breathing/walking & lock manual movement
    if (this.activityBusy || gameStore.worldInputLocked) {
      this.clearTapTarget();
      if (!this.scriptedWalkingChars.has(this.player)) {
        this.player.updateWalk(delta, false);
      }
      this.updateNpcs(delta);
      return;
    }

    let vx = this.joystickVec.x;
    let vy = this.joystickVec.y;

    if (this.keys) {
      if (this.keys.A.isDown || this.keys.LEFT.isDown) vx -= 1;
      if (this.keys.D.isDown || this.keys.RIGHT.isDown) vx += 1;
      if (this.keys.W.isDown || this.keys.UP.isDown) vy -= 1;
      if (this.keys.S.isDown || this.keys.DOWN.isDown) vy += 1;
    }

    const manualMag = Math.hypot(vx, vy);
    let usingTapMove = false;
    if (manualMag > 0.12) {
      // Manual keyboard or floating joystick input cancels any active tap-to-move target
      this.clearTapTarget();
    } else if (this.tapTarget && !gameStore.decorMode && SaveManager.getControlMode() === 'tap') {
      const dx = this.tapTarget.x - this.player.x;
      const dy = this.tapTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.tapTarget.stopRadius) {
        this.clearTapTarget();
      } else {
        vx = dx / dist;
        vy = dy / dist;
        usingTapMove = true;
      }
    }

    const mag = Math.hypot(vx, vy);
    const isMoving = mag > 0.12 && !gameStore.decorMode;
    let actuallyMoved = false;

    if (isMoving) {
      if (this.seatedChair) {
        this.standUp();
      }
      const nx = vx / Math.max(1, mag);
      const ny = vy / Math.max(1, mag);

      this.player.setFacingFromVector(nx, ny);

      const speed = (this.currentLoc.theme === 'outdoor_gang' ? 172 : 152) * (delta / 1000);
      const targetX = this.player.x + nx * speed;
      const targetY = this.player.y + ny * speed * 0.85;

      const prevX = this.player.x;
      const prevY = this.player.y;

      if (this.canMoveTo(targetX, targetY)) {
        this.player.setPosition(targetX, targetY);
      } else if (this.canMoveTo(targetX, this.player.y)) {
        this.player.setPosition(targetX, this.player.y);
      } else if (this.canMoveTo(this.player.x, targetY)) {
        this.player.setPosition(this.player.x, targetY);
      }

      actuallyMoved = Math.hypot(this.player.x - prevX, this.player.y - prevY) > 0.1;
      this.player.setDepth(this.player.y);

      if (usingTapMove && this.tapTarget) {
        const nextDist = Math.hypot(this.tapTarget.x - this.player.x, this.tapTarget.y - this.player.y);
        const madeProgress = actuallyMoved && nextDist < this.tapLastDist - 0.3;
        if (madeProgress) {
          this.tapLastDist = nextDist;
          this.tapStuckMs = 0;
        } else {
          this.tapStuckMs += delta;
          if (this.tapStuckMs >= 240) {
            this.clearTapTarget();
          }
        }
      }

      if (actuallyMoved) {
        if (this.currentLoc.bgTextureKey) {
          this.updateCharacterRoomLighting();
        }
        this.stepAudioTimer += delta;
        if (this.stepAudioTimer > 310) {
          this.stepAudioTimer = 0;
          soundFX.step();
        }
      }
    }

    const speedRatio = Math.min(1.15, Math.max(0.75, mag));
    this.player.updateWalk(delta, isMoving, speedRatio);
    this.updateNpcs(delta);
    this.updatePasarCrowd(delta);
    this.updateBuildingOcclusionFade(delta);
    this.detectNearestInteraction();
  }

  private updateBuildingOcclusionFade(delta: number) {
    if (!this.player || this.renderedCustomSprites.length === 0) return;
    const px = this.player.x;
    const py = this.player.y;
    // Approximate player standing body box (centered on x, feet at y, head ~68px above in outdoor scale)
    const pLeft = px - 18;
    const pRight = px + 18;
    const pTop = py - 70;
    const pBottom = py - 4;
    const step = Math.min(1, delta / 110);

    for (const c of this.renderedCustomSprites) {
      const sp = c.sprite;
      if (!sp?.active) continue;
      // Slender streetlamps, utility poles & compact pots stay crisp and opaque so characters naturally pass behind them
      if (
        c.data.textureKey.startsWith('prop_lamp_') ||
        c.data.textureKey === 'prop_tiang_listrik' ||
        c.data.textureKey.startsWith('prop_pot_')
      ) {
        if (sp.alpha !== 1) sp.setAlpha(1);
        continue;
      }
      const spriteDepth = sp.depth;
      const isBehind = py < spriteDepth;
      let shouldFade = false;
      if (isBehind) {
        const halfW = sp.displayWidth * 0.44;
        const left = sp.x - halfW;
        const right = sp.x + halfW;
        const top = sp.y - sp.displayHeight * 0.94;
        const bottom = sp.y;
        shouldFade = pRight > left && pLeft < right && pBottom > top && pTop < bottom;
      }
      const fadeAlpha = c.data.textureKey.startsWith('prop_pohon_') ? 0.58 : 0.46;
      const targetAlpha = shouldFade ? fadeAlpha : 1.0;
      if (Math.abs(sp.alpha - targetAlpha) > 0.01) {
        sp.setAlpha(sp.alpha + (targetAlpha - sp.alpha) * step);
      } else if (sp.alpha !== targetAlpha) {
        sp.setAlpha(targetAlpha);
      }
    }
  }

  private detectNearestInteraction() {
    if (gameStore.decorMode) {
      gameStore.setActiveInteraction(null);
      return;
    }

    // While seated, always expose the Stand Up prompt cleanly, plus any nearby study/work desk
    if (this.seatedChair) {
      const f = this.seatedChair.data;
      const pxSeat = this.player.x;
      const pySeat = this.player.y;
      const DESK_ACTIONS = new Set(['study', 'remote_work', 'office_work', 'campus_lab_pc']);
      const isPostGrad = gameStore.state.phase >= 3 || Boolean(gameStore.state.graduated);
      let closestDesk: { dist: number; target: ActiveInteraction } | null = null;
      const deskRadius = 118;

      for (const item of this.renderedFurniture) {
        if (!item.data.action || !DESK_ACTIONS.has(item.data.action)) continue;
        const d = Math.hypot(pxSeat - item.data.x, pySeat - item.data.y);
        if (d <= deskRadius && (!closestDesk || d < closestDesk.dist)) {
          let deskLabel = item.data.label || 'Meja';
          if (item.data.action === 'study') {
            deskLabel = isPostGrad ? 'Meja Kerja / Freelance' : 'Meja Belajar';
          } else if (item.data.action === 'remote_work') {
            deskLabel = 'Meja Kerja';
          } else if (item.data.action === 'office_work') {
            deskLabel = 'Kerja / Ruang Kerja';
          } else if (item.data.action === 'campus_lab_pc') {
            deskLabel = 'PC Lab Komputer';
          }
          closestDesk = {
            dist: d,
            target: {
              id: `furn_${item.data.uid}`,
              kind: 'furniture',
              label: deskLabel,
              targetId: item.data.uid,
              action: item.data.action,
              x: item.data.x,
              y: item.data.y,
            },
          };
        }
      }

      gameStore.setActiveInteraction({
        id: `furn_${f.uid}`,
        kind: 'furniture',
        label: 'Berdiri',
        targetId: f.uid,
        action: 'sit',
        x: f.x,
        y: f.y,
        seatDir: f.seatDir,
        seatedDeskTarget: closestDesk?.target,
      });
      return;
    }

    const px = this.player.x;
    const py = this.player.y;
    const isOutdoor = this.currentLoc.theme === 'outdoor_gang';
    const npcRadius = isOutdoor ? 84 : 66;
    const portalPad = isOutdoor ? 26 : 16;

    // Facing unit vector for natural tie-breaking toward what the player is looking at
    const dir = this.player.currentDir;
    const faceX = dir === 'up_right' || dir === 'down_right' ? 0.707 : -0.707;
    const faceY = dir === 'down_left' || dir === 'down_right' ? 0.707 : -0.707;
    const facingBonus = (tx: number, ty: number) => {
      const dx = tx - px;
      const dy = ty - py;
      const len = Math.hypot(dx, dy);
      if (len < 1) return 0;
      const dot = (dx * faceX + dy * faceY) / len;
      return dot > 0.25 ? -10 * dot : 0;
    };

    let bestPortal: { score: number; dist: number; interaction: ActiveInteraction } | null = null;
    let bestOther: { score: number; dist: number; interaction: ActiveInteraction } | null = null;

    for (const portal of this.currentLoc.portals) {
      const d = Math.hypot(px - portal.x, py - portal.y);
      if (d < portal.radius + portalPad) {
        const score = d + facingBonus(portal.x, portal.y);
        if (!bestPortal || score < bestPortal.score) {
          bestPortal = {
            score,
            dist: d,
            interaction: {
              id: `portal_${portal.id}`,
              kind: 'portal',
              label: portal.label,
              targetId: portal.id,
              x: portal.x,
              y: portal.y,
            },
          };
        }
      }
    }

    for (const npc of this.renderedNpcs) {
      const d = Math.hypot(px - npc.x, py - npc.y);
      if (d < npcRadius) {
        const score = d + facingBonus(npc.x, npc.y);
        if (!bestOther || score < bestOther.score) {
          bestOther = {
            score,
            dist: d,
            interaction: {
              id: `npc_${npc.id}`,
              kind: 'npc',
              label: `Ngobrol: ${npc.name}`,
              targetId: npc.id,
              x: npc.x,
              y: npc.y,
            },
          };
        }
      }
    }

    for (const item of this.renderedFurniture) {
      if (!item.data.action || !item.data.label) continue;
      const ix = item.data.x + (item.data.action === 'sit' ? item.data.seatOffsetX || 0 : 0);
      const iy =
        item.data.y +
        (item.data.action === 'sit'
          ? item.data.seatOffsetY || 0
          : item.data.layer === 'wall'
            ? 56
            : 0);
      const d = Math.hypot(px - ix, py - iy);
      const radius =
        item.data.action === 'sit'
          ? 78
          : item.data.layer === 'rug' || item.data.layer === 'hotspot' || item.data.layer === 'wall'
            ? 84
            : 68;
      // Slightly prioritize nearby chairs/benches so players can always sit cleanly
      const effectiveScore =
        (item.data.action === 'sit' && d < 68 ? d - 12 : d) + facingBonus(ix, iy);
      if (d < radius && (!bestOther || effectiveScore < bestOther.score)) {
        let dynamicLabel = item.data.label;
        if (item.data.action === 'toggle_fan') {
          dynamicLabel = gameStore.state.roomFanOn ? 'Matikan Kipas Angin' : 'Nyalakan Kipas Angin';
        } else if (item.data.action === 'toggle_lamp') {
          dynamicLabel = gameStore.state.roomLampOn ? 'Matikan Lampu Rak' : 'Nyalakan Lampu Rak';
        } else if (item.data.action === 'water_plant') {
          dynamicLabel =
            gameStore.state.plantWateredDay === (gameStore.state.totalDaysPlayed || 1)
              ? 'Tanaman Sudah Disiram'
              : 'Siram Tanaman (+5 Mood)';
        } else if (
          item.data.action === 'study' &&
          (gameStore.state.phase >= 3 || Boolean(gameStore.state.graduated))
        ) {
          dynamicLabel = 'Meja Kerja / Freelance';
        }
        bestOther = {
          score: effectiveScore,
          dist: d,
          interaction: {
            id: `furn_${item.data.uid}`,
            kind: 'furniture',
            label: dynamicLabel,
            targetId: item.data.uid,
            action: item.data.action,
            x: ix,
            y: iy,
            seatDir: item.data.seatDir,
          },
        };
      }
    }

    let bestAnimal: { score: number; dist: number; interaction: ActiveInteraction } | null = null;
    const ANIMAL_LABELS: Record<RenderedAnimal['id'], string> = {
      oyen: '🐱 Oyen si Kucing Kosan',
      misty: '🐈 Misty (Kucing Jessyln)',
      jago: '🐓 Si Jago',
      cupang: '🐟 Ikan Cupang',
      lovebird: '🦜 Burung Lovebird',
    };
    for (const a of this.renderedAnimals) {
      if (!a.sprite?.active) continue;
      const d = Math.hypot(px - a.sprite.x, py - a.sprite.y);
      const radius = a.id === 'cupang' || a.id === 'lovebird' ? 90 : 58;
      const effectiveScore = d + facingBonus(a.sprite.x, a.sprite.y);
      if (d < radius && (!bestAnimal || effectiveScore < bestAnimal.score)) {
        bestAnimal = {
          score: effectiveScore,
          dist: d,
          interaction: {
            id: `animal_${a.id}`,
            kind: 'animal',
            label: ANIMAL_LABELS[a.id],
            targetId: a.id,
            x: a.sprite.x,
            y: a.sprite.y,
          },
        };
      }
    }

    // Priority 1: Portals, NPCs, and interactive furniture. Priority 2: Pet animals.
    const secondaryTarget = bestOther ?? bestAnimal;
    if (bestPortal && secondaryTarget) {
      if (secondaryTarget.interaction.kind === 'animal' || bestPortal.score - 8 <= secondaryTarget.score) {
        gameStore.setActiveInteraction(bestPortal.interaction, secondaryTarget.interaction);
      } else {
        gameStore.setActiveInteraction(secondaryTarget.interaction, bestPortal.interaction);
      }
    } else if (bestPortal) {
      gameStore.setActiveInteraction(bestPortal.interaction, null);
    } else if (secondaryTarget) {
      gameStore.setActiveInteraction(secondaryTarget.interaction, null);
    } else {
      gameStore.setActiveInteraction(null, null);
    }

    // Fade doorway labels smoothly by player proximity so interiors stay clean & uncluttered
    if (this.player && this.portalSignEntries.length > 0) {
      for (const entry of this.portalSignEntries) {
        if (entry.isRoadSign || !entry.container.active) continue;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, entry.x, entry.y);
        const targetAlpha = dist < 95 ? 0.96 : dist < 175 ? 0.22 + ((175 - dist) / 80) * 0.74 : 0.2;
        if (Math.abs(entry.container.alpha - targetAlpha) > 0.02) {
          entry.container.setAlpha(targetAlpha);
        }
      }
    }
  }

  private renderBathroomMarker(x: number, y: number) {
    const container = this.add.container(x, y - 14).setDepth(y + 12);
    const g = this.add.graphics();
    // Subtle cozy door frame badge at the wall corner
    g.fillStyle(0x6d4832, 0.92);
    g.fillRoundedRect(-22, -14, 44, 24, 8);
    g.fillStyle(0xfbf4e7, 0.96);
    g.fillRoundedRect(-20, -12, 40, 20, 6);
    g.lineStyle(1.5, 0x3b8ea5, 0.85);
    g.strokeRoundedRect(-20, -12, 40, 20, 6);

    const lbl = this.add
      .text(0, -2, '💧 KM', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#2B5E73',
        resolution: getEffectiveDpr(),
      })
      .setOrigin(0.5);

    container.add([g, lbl]);
    this.bathroomMarkers.push(container);
  }

  private clearBathroomMarkers() {
    for (const m of this.bathroomMarkers) {
      if (m && m.scene) m.destroy();
    }
    this.bathroomMarkers = [];
  }

  private clearAmbientBubble() {
    if (this.activeAmbientBubble && this.activeAmbientBubble.scene) {
      this.activeAmbientBubble.destroy();
    }
    this.activeAmbientBubble = null;
  }

  private trySpawnAmbientBubble(force = false) {
    if (this.renderedNpcs.length === 0) return;
    if (!force && (gameStore.worldInputLocked || gameStore.storyBusy)) return;
    if (this.activeAmbientBubble) {
      if (!force) return;
      this.clearAmbientBubble();
    }

    const now = this.time.now;
    const candidates = this.renderedNpcs.filter((npc) => {
      if (npc.storyLocked) return false;
      const lastHyg = this.npcHygieneCooldown.get(npc.id) || 0;
      if (!force && lastHyg > 0 && now - lastHyg < 3500) return false;
      return true;
    });
    if (candidates.length === 0) return;

    const nonRepeat =
      candidates.length > 1 && this.lastAmbientNpcId
        ? candidates.filter((c) => c.id !== this.lastAmbientNpcId)
        : candidates;
    const chosen = nonRepeat[Math.floor(Math.random() * nonRepeat.length)];
    const text = pickAmbientBubble(
      chosen.id,
      isNaturalRainActive(gameStore.state),
      gameStore.state.hour
    );
    if (!text) return;

    this.lastAmbientNpcId = chosen.id;
    const x = chosen.x;
    const y = chosen.y - 68;
    const container = this.add.container(x, y).setDepth(4490).setAlpha(0);
    const txt = this.add
      .text(0, 0, text, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#4A2E1B',
        align: 'center',
        wordWrap: { width: 146 },
        resolution: getEffectiveDpr(),
      })
      .setOrigin(0.5);

    const padX = 9;
    const padY = 5;
    const bw = Math.min(164, txt.width + padX * 2);
    const bh = txt.height + padY * 2;
    const bg = this.add.graphics();
    bg.fillStyle(0xfffaf0, 0.94);
    bg.lineStyle(1.5, 0x9b7756, 0.85);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);

    container.add([bg, txt]);
    this.activeAmbientBubble = container;

    this.tweens.add({
      targets: container,
      alpha: 1,
      y: y - 7,
      duration: 200,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!container.scene) return;
        this.time.delayedCall(3200, () => {
          if (!container.scene) return;
          this.tweens.add({
            targets: container,
            alpha: 0,
            y: y - 14,
            duration: 260,
            onComplete: () => {
              if (this.activeAmbientBubble === container) {
                this.activeAmbientBubble = null;
              }
              if (container.scene) container.destroy();
            },
          });
        });
      },
    });
  }

  private clearHygieneBubbles() {
    for (const b of this.hygieneBubbles) {
      if (b && b.scene) b.destroy();
    }
    this.hygieneBubbles = [];
  }

  private checkNpcHygieneBubbles(hygiene: number) {
    if (!this.player || this.renderedNpcs.length === 0) return;
    if (gameStore.worldInputLocked || gameStore.storyBusy) return;

    const now = this.time.now;
    const tier: 'apek' | 'bau' = hygiene < 15 ? 'bau' : 'apek';
    const cooldownMs = tier === 'bau' ? 7000 : 9000;
    const radius = 108;

    for (const npc of this.renderedNpcs) {
      if (npc.storyLocked) continue;
      const dist = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
      if (dist > radius) continue;

      const lastShown = this.npcHygieneCooldown.get(npc.id) || 0;
      if (now - lastShown < cooldownMs) continue;

      this.npcHygieneCooldown.set(npc.id, now);
      this.spawnNpcHygieneBubble(npc.x, npc.y - 68, pickHygieneBubble(tier), tier === 'bau');
      break; // max 1 bubble per throttle tick for clean readability
    }
  }

  private spawnNpcHygieneBubble(x: number, y: number, text: string, urgent: boolean) {
    const container = this.add.container(x, y).setDepth(4500).setAlpha(0);
    const txt = this.add
      .text(0, 0, text, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: urgent ? '#7F1D1D' : '#4A2E1B',
        align: 'center',
        wordWrap: { width: 150 },
        resolution: getEffectiveDpr(),
      })
      .setOrigin(0.5);

    const padX = 9;
    const padY = 5;
    const bw = Math.min(168, txt.width + padX * 2);
    const bh = txt.height + padY * 2;

    const bg = this.add.graphics();
    bg.fillStyle(urgent ? 0xfff1ed : 0xfbf4e7, 0.96);
    bg.lineStyle(1.8, urgent ? 0xc9523b : 0x8f6647, 0.95);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);

    container.add([bg, txt]);
    this.hygieneBubbles.push(container);

    this.tweens.add({
      targets: container,
      alpha: 1,
      y: y - 8,
      duration: 200,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!container.scene) return;
        this.time.delayedCall(2200, () => {
          if (!container.scene) return;
          this.tweens.add({
            targets: container,
            alpha: 0,
            y: y - 16,
            duration: 260,
            onComplete: () => {
              this.hygieneBubbles = this.hygieneBubbles.filter((b) => b !== container);
              if (container.scene) container.destroy();
            },
          });
        });
      },
    });
  }
}
