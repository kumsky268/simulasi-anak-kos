import Phaser from 'phaser';
import { ensureCustomInteriorBgs, ensureCustomMapAssets } from '../art/CustomAssetLoader';
import {
  ensureCustomWalksheets,
  getNpcWalkAnimKey,
  hasCustomWalksheet,
  hasNpcSpritesheet,
  NPC_SPRITESHEET_LIST,
  NPC_WALK_ANIM_FPS,
} from '../art/WalksheetLoader';
import { preloadAllPaperDollSprites } from '../art/PaperDollSprites';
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
import {
  gameStore,
  getNpcById,
  getNpcsInLocation,
  hasIncludedElectricity,
  isNaturalRainActive,
  LOCATIONS,
} from '../state/GameStore';
import { SaveManager } from '../../utils/SaveManager';
import { InteriorAtmosphere } from '../systems/InteriorAtmosphere';
import { pickHygieneBubble } from '../systems/HygieneHelper';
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
  highlight?: Phaser.GameObjects.Ellipse;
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
  private bathroomMarkers: Phaser.GameObjects.Container[] = [];
  private activeSleepVeil: Phaser.GameObjects.Rectangle | null = null;
  private activeSleepGlow: Phaser.GameObjects.Arc | null = null;
  private lastTintHour = -1;
  private decorHintText: Phaser.GameObjects.Text | null = null;
  private renderedFurniture: RenderedFurnitureItem[] = [];
  private renderedCustomSprites: RenderedCustomSprite[] = [];
  private renderedUpgradeSprites: Phaser.GameObjects.Image[] = [];
  private renderedNpcs: RenderedNpc[] = [];
  private renderedSigns: Phaser.GameObjects.Container[] = [];
  private ambientMotes: AmbientMote[] = [];
  private outdoorPuddles: Phaser.GameObjects.GameObject[] = [];
  private outdoorPuddleTweens: Phaser.Tweens.Tween[] = [];
  private outdoorPuddleKey = '';
  private ambientModeKey = '';
  private customAssetsReady = false;
  private customWalksheetsReady = false;
  private activityBusy = false;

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
  private tapTarget: { x: number; y: number; stopRadius: number } | null = null;
  private tapStuckMs = 0;
  private pendingStoryArrival: 'kos_room_briefing' | 'campus_arrived' | null = null;
  private storyActionListener: ((ev: Event) => void) | null = null;
  private scriptedWalkingChars = new Set<LayeredCharacter>();
  private rendiMieSceneRunning = false;

  constructor() {
    super({ key: 'IsoWorldScene' });
  }

  preload() {
    // Safe fallback listener: missing/broken spritesheet paths will never crash the scene
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.warn(`Gagal memuat aset spritesheet (${file.key}): ${file.url}`);
    });

    for (const def of NPC_SPRITESHEET_LIST) {
      if (!this.textures.exists(def.textureKey)) {
        this.load.spritesheet(def.textureKey, def.url, {
          frameWidth: def.frameWidth,
          frameHeight: def.frameHeight,
        });
      }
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
    const isIllustratedChair = item.data.layer === 'hotspot' && item.data.type === 'chair_wood';
    const isIllustratedBench = item.data.layer === 'hotspot' && item.data.type === 'wood_bench';
    const dir = item.data.seatDir || 'up_right';

    // Align hips cleanly onto the isometric seat cushion or wooden bench top
    let offsetX = item.data.seatOffsetX ?? 0;
    let offsetY = item.data.seatOffsetY ?? -2;
    if (item.data.seatOffsetX === undefined && item.data.seatOffsetY === undefined) {
      if (isKosDeskChair) {
        offsetX = 2;
        offsetY = -5;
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

    // Exact bed sleep anchor & rotation angle (head onto pillow!) per room
    // Tier 1 & Tier 2: pillow is upper-right -> +56 deg clockwise puts head onto pillow & legs down-left
    // Tier 3: pillow is upper-left -> -56 deg counter-clockwise puts head onto pillow & legs down-right
    const bedSpec =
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
      .setDepth(bedSpec.y + 52)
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
        this.player.setDepth(bedSpec.y + 60);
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

    // Drag-and-drop furniture handling in Kos rooms
    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image, dragX: number, dragY: number) => {
        if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
        const item = this.renderedFurniture.find((f) => f.sprite === obj);
        if (!item || !item.data.movable) return;

        const valid = pointInWalkArea(dragX, dragY, this.currentLoc);
        if (valid) {
          obj.setPosition(dragX, dragY);
          item.data.x = dragX;
          item.data.y = dragY;
          const depthVal = item.data.layer === 'rug' ? 0.5 : dragY;
          obj.setDepth(depthVal);
          if (item.backSprite) {
            item.backSprite.setPosition(dragX, dragY);
            item.backSprite.setDepth(dragY + 2);
          }
          if (item.highlight) {
            item.highlight.setPosition(dragX, dragY - 4);
            item.highlight.setFillStyle(0x4caf50, 0.28);
          }
        } else if (item.highlight) {
          item.highlight.setFillStyle(0xe53935, 0.35);
        }
      }
    );

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      if (!gameStore.decorMode || !this.currentLoc.isEditable) return;
      const item = this.renderedFurniture.find((f) => f.sprite === obj);
      if (!item) return;
      const roomKey = this.currentLoc.id as 'kos_tier1' | 'kos_tier2' | 'kos_tier3';
      gameStore.moveRoomFurniture(roomKey, item.data.uid, item.data.x, item.data.y);
      soundFX.tap();
      if (item.highlight) {
        item.highlight.setFillStyle(0xf5b041, 0.22);
      }
    });

    // Direct tap-to-sit on nearby chair/bench, plus Tap-to-Move when controlMode === 'tap'
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (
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

      // 1) Tapped on an NPC? Walk close enough to trigger interaction prompt
      let goalX = wx;
      let goalY = wy;
      let stopRadius = 10;
      let isInteractTarget = false;

      let bestNpcDist = 48;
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

      // 3) Tapped on a portal (door, shop, exit)?
      if (!isInteractTarget) {
        let bestPortalDist = 64;
        for (const portal of this.currentLoc.portals) {
          const d = Math.hypot(wx - portal.x, wy - portal.y);
          if (d < Math.min(bestPortalDist, portal.radius * 0.9)) {
            bestPortalDist = d;
            goalX = portal.x;
            goalY = portal.y;
            stopRadius = Math.min(46, portal.radius * 0.55);
            isInteractTarget = true;
          }
        }
      }

      this.tapTarget = { x: goalX, y: goalY, stopRadius };
      this.tapStuckMs = 0;
      this.spawnTapRipple(wx, wy, isInteractTarget);
    });

    this.interiorAtmosphere = new InteriorAtmosphere(this, () => {
      if (this.currentLoc) {
        this.updateDayNightTint(true);
      }
    });
    this.loadCurrentLocation();

    // Load custom high-res transparent building/prop PNGs & separated interior furniture sprites asynchronously
    ensureCustomMapAssets(this).then(() => {
      this.customAssetsReady = true;
      if (this.scene && this.sys && this.sys.isActive()) {
        this.rebuildFurniture();
        this.rebuildCustomSprites();
        this.rebuildRoomUpgrades();
        this.updateDayNightTint();
      }
    });

    // Load illustrated full-art Kamar Kos interior backgrounds asynchronously
    ensureCustomInteriorBgs(this).then(() => {
      if (this.scene && this.sys && this.sys.isActive()) {
        this.applyIllustratedBgIfAvailable();
      }
    });

    // Preload 3-layer Paper Doll player PNG sheets so in-game spawn & wardrobe swaps never flicker
    preloadAllPaperDollSprites();

    // Load custom 4x3 NPC walksheets asynchronously and upgrade NPCs in-place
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
      } else if (reason === 'furniture' || reason === 'decor_mode') {
        this.rebuildFurniture();
        this.rebuildRoomUpgrades();
        this.updateDecorBanner();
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

    const onSceneResume = () => {
      if (this.currentLoc && this.sys?.isActive()) {
        this.updateDayNightTint(true);
      }
    };
    this.events.on(Phaser.Scenes.Events.RESUME, onSceneResume);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onSceneResume);
      if (this.unsubscribeStore) {
        this.unsubscribeStore();
        this.unsubscribeStore = null;
      }
      if (this.unsubscribeControlMode) {
        this.unsubscribeControlMode();
        this.unsubscribeControlMode = null;
      }
      if (this.storyActionListener) {
        window.removeEventListener('sak-story-action', this.storyActionListener);
        this.storyActionListener = null;
      }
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
      this.rendiMieSceneRunning = false;
      this.clearOutdoorRainPuddles();
      soundFX.setRainAmbience(false, false);
      this.setActivityBusy(false);
      this.tapTarget = null;
    });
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
    const nextKey = `${this.currentLoc.id}|${isRaining ? 1 : 0}|${isNight ? 1 : 0}`;
    if (nextKey === this.outdoorPuddleKey) return;
    this.clearOutdoorRainPuddles();
    this.outdoorPuddleKey = nextKey;

    if (!isRaining || this.currentLoc.theme !== 'outdoor_gang') return;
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
        { x: 425, y: 455, sx: 0.72, sy: 0.64 },
        { x: 535, y: 520, sx: 0.6, sy: 0.54 },
        { x: 340, y: 565, sx: 0.56, sy: 0.52 },
        { x: 485, y: 665, sx: 0.66, sy: 0.6 },
        { x: 575, y: 390, sx: 0.54, sy: 0.5 },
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
    this.renderedSigns.forEach((s) => s.destroy());
    this.renderedSigns = [];
    this.clearHygieneBubbles();
    this.clearBathroomMarkers();
    this.npcHygieneCooldown.clear();
    this.ambientMotes.forEach((m) => m.node.destroy());
    this.ambientMotes = [];
    this.ambientModeKey = '';
  }

  private getEffectiveBgKey(loc: LocationConfig): string | undefined {
    if (
      loc.id === 'kos_tier1' &&
      gameStore.state.laptopLevel === 0 &&
      this.textures.exists('bg_art_kos_tier1_nolaptop')
    ) {
      return 'bg_art_kos_tier1_nolaptop';
    }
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
    this.tapTarget = null;
    this.tapStuckMs = 0;
    const state = gameStore.state;
    const loc = LOCATIONS[state.location] || LOCATIONS.gang_kos;
    this.currentLoc = loc;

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

    this.rebuildFurniture();
    if (this.customAssetsReady) {
      this.rebuildCustomSprites();
      this.rebuildRoomUpgrades();
    }
    this.rebuildZoneSigns();
    this.rebuildNpcs();

    if (isOutdoor) {
      this.cameras.main.setBounds(0, 0, loc.width, loc.height);
      this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
      this.cameras.main.setZoom(1.08);
    } else if (campusCfg) {
      const cam = this.cameras.main;
      const zoom = campusCfg.cameraZoom;
      const pad = campusCfg.boundsPadding;
      const renderedW = campusCfg.worldWidth * zoom;
      const renderedH = campusCfg.worldHeight * zoom;
      const fitsInSingleViewport =
        renderedW <= cam.width && renderedH <= cam.height - 140;

      cam.setZoom(zoom);
      if (fitsInSingleViewport) {
        // Diorama fits cleanly in one portrait viewport -> center on dark brown backdrop like Warkop Bang Den
        cam.stopFollow();
        cam.removeBounds();
        cam.centerOn(
          campusCfg.floorOffset.x + campusCfg.worldWidth / 2,
          campusCfg.floorOffset.y + campusCfg.worldHeight / 2
        );
      } else {
        // Diorama exceeds viewport -> smooth follow with extra top/bottom HUD & controls margin
        cam.setBounds(
          campusCfg.floorOffset.x - pad.left,
          campusCfg.floorOffset.y - pad.top,
          campusCfg.worldWidth + pad.left + pad.right,
          campusCfg.worldHeight + pad.top + pad.bottom
        );
        cam.startFollow(this.player, true, 0.08, 0.08);
      }
      cam.fadeIn(220, 27, 18, 13);
    } else if (loc.bgTextureKey) {
      if (loc.width > 640) {
        // Spacious interior (e.g., expanded Kafe Kopi Senja) -> keep crisp scale & smooth follow
        this.cameras.main.setBounds(-30, -110, loc.width + 60, loc.height + 220);
        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
        this.cameras.main.setZoom(0.86);
      } else {
        const fitZoom = Math.min(0.95, Math.max(0.76, (this.cameras.main.width * 1.06) / loc.width));
        this.cameras.main.setBounds(-20, -90, loc.width + 40, loc.height + 180);
        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
        this.cameras.main.setZoom(fitZoom);
      }
    } else {
      const roomZoom = Math.min(0.92, Math.max(0.74, (this.cameras.main.width * 1.15) / loc.width));
      this.cameras.main.setBounds(-30, -40, loc.width + 60, loc.height + 80);
      this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
      this.cameras.main.setZoom(roomZoom);
    }

    if (isOutdoor) {
      this.interiorAtmosphere?.setEnabled(false);
      this.nightOverlay = this.add
        .rectangle(this.cameras.main.width / 2, this.cameras.main.height / 2, 2400, 2400, 0x000000, 0)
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
            this.openStoryDialogue(
              buddyId === 'lia' ? 'lia_kos_exit_intro' : 'rendi_kos_exit_intro',
              buddyId
            );
          },
          buddy
        );
      });
      return;
    }

    // First-time entering Ruang Kelas Teori -> Pak Bambang explains class rules & weekly assignments
    if (
      this.currentLoc.id === 'campus_classroom' &&
      !state.graduated &&
      !state.storyFlags?.seen_classroom_orientation
    ) {
      this.time.delayedCall(380, () => {
        if (!this.sys?.isActive() || this.currentLoc?.id !== 'campus_classroom') return;
        this.openStoryDialogue('pak_bambang_classroom_orientation', 'pak_bambang');
      });
      return;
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
              },
            });
          } else {
            this.rendiMieSceneRunning = false;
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
            gameStore.travelTo('area_kampus', { x: 364, y: 382 });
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
        [{ x: 328, y: 322 }],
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
    this.ambientModeKey = `${this.currentLoc.id}_${isNight ? 'n' : 'd'}_${isRaining ? 'r' : 'c'}`;
    const W = this.currentLoc.width;
    const H = this.currentLoc.height;

    if (isRaining) {
      // Screen-space rain streaks (depth 9020, di atas nightOverlay 9000 agar tetap jelas terlihat saat malam!)
      const cam = this.cameras.main;
      const vw = Math.max(420, cam.width);
      const vh = Math.max(760, cam.height);
      for (let i = 0; i < 48; i++) {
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
      const sprite = this.add.image(item.x, item.y, item.textureKey).setOrigin(0.5, 1);
      const scale = item.displayWidth / Math.max(1, sprite.width);
      sprite.setScale(scale);
      sprite.setDepth(item.y + (item.depthOffset || 0));

      const shadows: Phaser.GameObjects.GameObject[] = [];
      const isBuilding = item.textureKey.startsWith('bldg_');

      if (isIllustratedOutdoor) {
        // Warm afternoon color harmony tint so modular buildings/props blend into the golden-hour watercolor map
        sprite.setTint(0xfff0d4);

        if (isBuilding) {
          // Grounded soft isometric ambient-occlusion & warm directional afternoon cast shadow beneath building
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
        } else {
          // Grounded contact shadow for street lamps and parked motorcycles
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
        const lampHeadY = item.y - sprite.displayHeight * 0.78;
        nightGlow = this.add
          .circle(item.x + 6, lampHeadY, 38, 0xffd97d, 0)
          .setDepth(item.y + 4)
          .setBlendMode(Phaser.BlendModes.ADD);
      }

      this.renderedCustomSprites.push({ data: item, sprite, shadows, nightGlow });
    });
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

    const { bedLevel, laptopLevel } = gameStore.state;

    // 1. Upgraded Bed overlay (Starter Tier 1 has floor mattress; Lv.2 = Dipan Kayu, Lv.3 = Springbed)
    if (locId === 'kos_tier1' && bedLevel >= 2) {
      const texKey = bedLevel === 3 ? 'upgrade_bed_lv3' : 'upgrade_bed_lv2';
      if (this.textures.exists(texKey)) {
        const sp = this.add
          .image(186, bedLevel === 3 ? 462 : 458, texKey)
          .setOrigin(0.5, 1)
          .setFlipX(true);
        const targetW = bedLevel === 3 ? 244 : 232;
        sp.setScale(targetW / Math.max(1, sp.width));
        sp.setDepth(375);
        this.renderedUpgradeSprites.push(sp);
      }
    } else if (locId === 'kos_tier2' && bedLevel === 3) {
      if (this.textures.exists('upgrade_bed_lv3')) {
        const sp = this.add
          .image(182, 505, 'upgrade_bed_lv3')
          .setOrigin(0.5, 1)
          .setFlipX(true);
        sp.setScale(238 / Math.max(1, sp.width));
        sp.setDepth(410);
        this.renderedUpgradeSprites.push(sp);
      }
    }

    // 2. Upgraded Laptop / Workstation overlay on the right-wall study desk
    if (locId === 'kos_tier1' && laptopLevel >= 2) {
      const texKey = laptopLevel === 3 ? 'upgrade_laptop_lv3' : 'upgrade_laptop_lv2';
      if (this.textures.exists(texKey)) {
        const sp = this.add
          .image(laptopLevel === 3 ? 456 : 454, laptopLevel === 3 ? 394 : 376, texKey)
          .setOrigin(0.5, 1)
          .setFlipX(laptopLevel === 2);
        const targetW = laptopLevel === 3 ? 148 : 108;
        sp.setScale(targetW / Math.max(1, sp.width));
        sp.setDepth(372);
        this.renderedUpgradeSprites.push(sp);
      }
    } else if (locId === 'kos_tier2' && laptopLevel === 3) {
      if (this.textures.exists('upgrade_laptop_lv3')) {
        const sp = this.add
          .image(452, 446, 'upgrade_laptop_lv3')
          .setOrigin(0.5, 1);
        sp.setScale(138 / Math.max(1, sp.width));
        sp.setDepth(410);
        this.renderedUpgradeSprites.push(sp);
      }
    }
  }

  private rebuildZoneSigns() {
    this.renderedSigns.forEach((s) => s.destroy());
    this.renderedSigns = [];
    this.clearHygieneBubbles();
    this.clearBathroomMarkers();
    this.npcHygieneCooldown.clear();

    this.currentLoc.portals.forEach((portal) => {
      if (!portal.signText) return;
      const container = this.add.container(portal.x, portal.y - 34);
      const label = this.add
        .text(0, 0, portal.signText, {
          fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#FFF9EC',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5, 0.5);

      const bw = label.width + 10;
      const bh = label.height + 4;
      const bg = this.add.graphics();
      bg.fillStyle(0x6d4832, 0.94);
      bg.lineStyle(2, 0xf2d3a2, 1);
      bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
      bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
      // Little wooden sign post beneath
      bg.fillStyle(0x523424, 1);
      bg.fillRect(-3, bh / 2, 6, 16);

      container.add([bg, label]);
      container.setDepth(portal.y + 80);
      this.renderedSigns.push(container);
    });
  }

  private rebuildFurniture() {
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
      // Separated illustrated furniture sprites (desks, round cafe tables, benches, kerupuk tables)
      if (f.spriteKey) {
        if (!this.textures.exists(f.spriteKey)) {
          // Keep collision & interaction active while sprite sheet finishes loading
          this.renderedFurniture.push({ data: f });
          return;
        }
        const sprite = this.add.image(f.x, f.y, f.spriteKey).setOrigin(0.5, 1);
        if (f.displayWidth) {
          sprite.setScale(f.displayWidth / Math.max(1, sprite.width));
        }
        if (f.flipX) {
          sprite.setFlipX(true);
        }
        sprite.setDepth(f.y + (f.depthOffset || 0));

        // Grounded soft floor contact shadow matching the cozy sunlit room lighting
        const sw = Math.max(36, (f.displayWidth || sprite.displayWidth) * 0.72);
        const sh = Math.max(14, sw * 0.34);
        const shadowY = f.y + (f.depthOffset || -12) + 4;
        const shadow = this.add.ellipse(f.x, shadowY, sw, sh, 0x4d3122, 0.14).setDepth(0.6);

        this.renderedFurniture.push({ data: f, sprite, shadow });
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

      let highlight: Phaser.GameObjects.Ellipse | undefined;
      if (gameStore.decorMode && loc.isEditable && f.movable) {
        highlight = this.add
          .ellipse(f.x, f.y - 4, 48, 22, 0xf5b041, 0.22)
          .setStrokeStyle(2, 0xe67e22, 0.85)
          .setDepth(0.8);
        sprite.setInteractive({ draggable: true, useHandCursor: true });
        this.input.setDraggable(sprite);
      }

      this.renderedFurniture.push({ data: f, sprite, backSprite, highlight });
    });
  }

  private updateDecorBanner() {
    if (this.decorHintText) {
      this.decorHintText.destroy();
      this.decorHintText = null;
    }
    if (gameStore.decorMode && this.currentLoc.isEditable) {
      const msg = this.currentLoc.bgTextureKey
        ? 'Mode Dekor Aktif: Seret dekorasi tambahan di lantai!'
        : 'Mode Dekor Aktif: Seret furnitur di lantai!';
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
    this.renderedNpcs.forEach((n) => n.char.destroy());
    this.renderedNpcs = [];

    const { location, hour, dayOfWeek } = gameStore.state;
    const present = getNpcsInLocation(location, hour, dayOfWeek, gameStore.state);

    present.forEach(({ npc, slot }, idx) => {
      const npcWsId = hasNpcSpritesheet(npc.id)
        ? npc.id
        : this.customWalksheetsReady && hasCustomWalksheet(npc.id)
          ? npc.id
          : null;
      const ch = new LayeredCharacter(
        this,
        slot.x,
        slot.y,
        `npc_${npc.id}`,
        npc.appearance,
        npc.name,
        npcWsId
      );
      const isOutdoorLoc = this.currentLoc.theme === 'outdoor_gang';
      const npcScale = isOutdoorLoc
        ? 0.56
        : this.currentLoc.bgTextureKey
          ? this.currentLoc.isEditable
            ? 1.06
            : 0.94
          : 0.86;
      ch.setWorldScale(npcScale);
      ch.setDirection(slot.dir);
      ch.setDepth(slot.y);

      if (idx === 0) {
        this.time.delayedCall(650, () => {
          if (ch.active) ch.showBubble('Halo!', 2800);
        });
      }

      this.renderedNpcs.push({
        id: npc.id,
        name: npc.name,
        char: ch,
        x: slot.x,
        y: slot.y,
        anchorX: slot.x,
        anchorY: slot.y,
        targetX: null,
        targetY: null,
        pauseTimerMs: 1200 + Math.random() * 2400,
        walkSpeed: 48 + Math.random() * 14,
      });
    });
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
      fp: { w: number; h: number; offsetX?: number; offsetY?: number }
    ) => {
      const hw = fp.w * 0.42;
      const hh = fp.h * 0.42;
      const fx = bx + (fp.offsetX || 0);
      const fy = by + (fp.offsetY !== undefined ? fp.offsetY : -4);
      return Math.abs(x - fx) < hw + 8 && Math.abs(y - fy) < hh + 5;
    };

    for (const item of this.renderedFurniture) {
      if (item.data.layer === 'wall' || item.data.layer === 'rug') continue;
      if (item.data.footprint && hitsBox(item.data.x, item.data.y, item.data.footprint)) {
        return true;
      }
      if (item.data.extraFootprints) {
        for (const efp of item.data.extraFootprints) {
          if (hitsBox(item.data.x, item.data.y, efp)) return true;
        }
      }
    }
    for (const c of this.renderedCustomSprites) {
      const fp = c.data.footprint;
      if (!fp) continue;
      if (hitsBox(c.data.x, c.data.y, fp)) return true;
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

    this.updateAmbientMotes(delta);
    this.interiorAtmosphere?.updateWindowRain(delta);

    // Lightweight player odor puff & orbiting pixel-flies visual
    if (!this.hygieneVisual) {
      this.hygieneVisual = new PlayerHygieneVisual(this);
    }
    const curHygiene = typeof gameStore.state.hygiene === 'number' ? gameStore.state.hygiene : 100;
    this.hygieneVisual.update(this.player.x, this.player.y, curHygiene, delta);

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
      this.tapTarget = null;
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
      this.tapTarget = null;
      this.tapStuckMs = 0;
    } else if (this.tapTarget && !gameStore.decorMode && SaveManager.getControlMode() === 'tap') {
      const dx = this.tapTarget.x - this.player.x;
      const dy = this.tapTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.tapTarget.stopRadius) {
        this.tapTarget = null;
        this.tapStuckMs = 0;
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

      if (usingTapMove) {
        if (actuallyMoved) {
          this.tapStuckMs = 0;
        } else {
          this.tapStuckMs += delta;
          if (this.tapStuckMs >= 180) {
            this.tapTarget = null;
            this.tapStuckMs = 0;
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
    this.detectNearestInteraction();
  }

  private detectNearestInteraction() {
    if (gameStore.decorMode) {
      gameStore.setActiveInteraction(null);
      return;
    }

    // While seated, always expose the Stand Up prompt cleanly
    if (this.seatedChair) {
      const f = this.seatedChair.data;
      gameStore.setActiveInteraction({
        id: `furn_${f.uid}`,
        kind: 'furniture',
        label: 'Berdiri',
        targetId: f.uid,
        action: 'sit',
        x: f.x,
        y: f.y,
        seatDir: f.seatDir,
      });
      return;
    }

    const px = this.player.x;
    const py = this.player.y;
    const isOutdoor = this.currentLoc.theme === 'outdoor_gang';
    const npcRadius = isOutdoor ? 82 : 64;
    const portalPad = isOutdoor ? 14 : 2;
    let best: { score: number; interaction: ActiveInteraction } | null = null;

    for (const npc of this.renderedNpcs) {
      const d = Math.hypot(px - npc.x, py - npc.y);
      if (d < npcRadius && (!best || d < best.score)) {
        best = {
          score: d,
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

    for (const portal of this.currentLoc.portals) {
      const d = Math.hypot(px - portal.x, py - portal.y);
      if (d < portal.radius + portalPad && (!best || d < best.score)) {
        best = {
          score: d,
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

    for (const item of this.renderedFurniture) {
      if (!item.data.action || !item.data.label) continue;
      const ix = item.data.x + (item.data.action === 'sit' ? item.data.seatOffsetX || 0 : 0);
      const iy = item.data.y + (item.data.action === 'sit' ? item.data.seatOffsetY || 0 : 0);
      const d = Math.hypot(px - ix, py - iy);
      const radius =
        item.data.action === 'sit'
          ? 78
          : item.data.layer === 'rug' || item.data.layer === 'hotspot'
            ? 76
            : 68;
      // Slightly prioritize nearby chairs/benches so players can always sit cleanly
      const effectiveScore = item.data.action === 'sit' && d < 68 ? d - 12 : d;
      if (d < radius && (!best || effectiveScore < best.score)) {
        best = {
          score: effectiveScore,
          interaction: {
            id: `furn_${item.data.uid}`,
            kind: 'furniture',
            label: item.data.label,
            targetId: item.data.uid,
            action: item.data.action,
            x: ix,
            y: iy,
            seatDir: item.data.seatDir,
          },
        };
      }
    }

    gameStore.setActiveInteraction(best ? best.interaction : null);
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
        resolution: 2,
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
        resolution: 2,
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
