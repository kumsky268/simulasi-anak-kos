import Phaser from 'phaser';
import {
  bakeLayeredCharacterTextures,
  CHAR_BAKE_SCALE,
  CHAR_FRAME_H,
  getCharacterFrameIndex,
} from '../art/CharacterPainter';
import {
  bakePaperDollPhaserTextures,
  getPaperDollTextureKeys,
} from '../art/PaperDollSprites';
import {
  getNpcIdleFrame,
  getNpcSpritesheetDef,
  getNpcWalkAnimKey,
  getWalksheetTextureKey,
  hasCustomWalksheet,
  NPC_SPRITESHEET_FRAME_H,
  type CardinalDir,
} from '../art/WalksheetLoader';
import type { CharacterAppearance, Direction } from '../types';

const CUSTOM_SPRITE_SCALE = 0.75;
const CUSTOM_SPRITE_BASE_Y = 5;
// Uniform target visible height for ALL NPC walksheets (native 128/256px & legacy 4x3)
// so every NPC matches the Player PaperDoll (~121-122px) regardless of source padding!
const TARGET_NPC_VISIBLE_H = 121;
// Fine-tuned proportion multipliers for NPC sheets drawn with larger head-to-body ratios
const NPC_PROPORTION_ADJUST: Record<string, number> = {
  // Pasar Nawasena vendors & shoppers matched to player height (~126-128px)
  pasar_bu_sari: 1.04,
  pasar_kang_asep: 1.06,
  pasar_koh_hendro: 1.06,
  pasar_mang_ujang: 1.06,
  pasar_ibu_belanja: 1.03,
  pasar_bapak_santai: 1.04,
};
const NPC_SHEET_SPRITE_SCALE = 1.04;
const NPC_SHEET_BASE_Y = 4.5;

const cachedFrameMetrics = new Map<string, { visH: number; bottomPad: number }>();

function measureTextureFrameMetrics(
  scene: Phaser.Scene,
  texKey: string,
  frameIdx = 0
): { visH: number; bottomPad: number } | null {
  const cacheKey = `${texKey}#${frameIdx}`;
  const existing = cachedFrameMetrics.get(cacheKey);
  if (existing) return existing;
  if (!scene.textures.exists(texKey)) return null;
  const tex = scene.textures.get(texKey);
  const frame = tex.get(frameIdx) || tex.get(0);
  if (!frame || frame.cutWidth <= 0 || frame.cutHeight <= 0) return null;
  const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
  if (!src) return null;

  const cw = Math.round(frame.cutWidth);
  const ch = Math.round(frame.cutHeight);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(src, frame.cutX, frame.cutY, cw, ch, 0, 0, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;

  let minY = ch;
  let maxY = 0;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 30) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxY <= minY) return null;
  const metrics = {
    visH: maxY - minY + 1,
    bottomPad: Math.max(0, ch - 1 - maxY),
  };
  cachedFrameMetrics.set(cacheKey, metrics);
  return metrics;
}
const PROCEDURAL_SPRITE_SCALE = 0.93 / CHAR_BAKE_SCALE; // Crisp 2x HiDPI scale for 112x144 frame
const PROCEDURAL_BASE_Y = 4;
const PAPERDOLL_SPRITE_SCALE = 0.72; // 192px frame -> ~123px character height matching room scale
const PAPERDOLL_BASE_Y = 6;
const PAPERDOLL_SIT_OFFSET_Y = 9;
// Split & Shift seated lower-leg offsets in container-local coordinates (worldScale ~0.78 => ~+9px X, ~-5px Y on screen)
const PAPERDOLL_SIT_LEG_SHIFT_X = 11.5;
const PAPERDOLL_SIT_LEG_SHIFT_Y = -6.5;
const WALK_FRAME_DURATION_MS = 142; // ~7 FPS synchronized 4-frame walk cycle

const EMPTY_TEX_KEY = '__paperdoll_empty_1x1';

function ensureEmptyTexture(scene: Phaser.Scene): string {
  if (!scene.textures.exists(EMPTY_TEX_KEY)) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    scene.textures.addCanvas(EMPTY_TEX_KEY, c);
  }
  return EMPTY_TEX_KEY;
}

function isoToCardinal(dir: Direction): CardinalDir {
  switch (dir) {
    case 'down_right':
      return 'down';
    case 'down_left':
      return 'left';
    case 'up_right':
      return 'right';
    case 'up_left':
      return 'up';
  }
}

function cardinalToIso(card: CardinalDir): Direction {
  switch (card) {
    case 'down':
      return 'down_right';
    case 'left':
      return 'down_left';
    case 'right':
      return 'up_right';
    case 'up':
      return 'up_left';
  }
}

/**
 * Modular Phaser Character Container supporting:
 * 1) 3-Layer Paper Doll Transparent PNG Sprite Sheets (Base -> Outfit -> Tinted Hair/Hijab)
 *    for the player character (4x3 grid, synchronized frame & horizontal flip).
 * 2) Custom 4x3 walksheets for dedicated NPCs (Arfi, Bu Retno, Rendi, Dinda).
 * 3) Procedural fallback for minor NPCs without custom walksheets.
 * Anchor is bottom-center (0.5, 1) so container.y directly drives Y-sorting (depth = y).
 */
export class LayeredCharacter extends Phaser.GameObjects.Container {
  private castShadow: Phaser.GameObjects.Ellipse;
  private shadow: Phaser.GameObjects.Ellipse;
  private sitLegBaseSprite: Phaser.GameObjects.Sprite | null = null;
  private sitLegOutfitSprite: Phaser.GameObjects.Sprite | null = null;
  private baseSprite: Phaser.GameObjects.Sprite;
  private outfitSprite: Phaser.GameObjects.Sprite;
  private hairSprite: Phaser.GameObjects.Sprite;
  private customSprite: Phaser.GameObjects.Sprite | null = null;
  private nameLabel: Phaser.GameObjects.Text | null = null;
  private bubbleBg: Phaser.GameObjects.Graphics | null = null;
  private bubbleText: Phaser.GameObjects.Text | null = null;
  private questMarkerContainer: Phaser.GameObjects.Container | null = null;
  private questMarkerBaseY = -142;
  private questMarkerKind: 'none' | 'class_book' | 'clinic_medical' = 'none';

  public currentDir: Direction = 'down_right';
  public cardinalDir: CardinalDir = 'down';
  public isSitting = false;
  public activityMode: 'none' | 'sleep' | 'study' = 'none';

  private walkTimer = 0;
  private walkFrame = 0;
  private wasMoving = false;
  private animClock = Math.random() * 6000;
  private walkPhase = 0;
  private keyPrefix: string;
  private activeWalksheetId: string | null = null;
  private activeNpcSheetTexKey: string | null = null;
  private isMovingNow = false;
  private currentTint = 0xffffff;
  private readonly usePaperDoll: boolean;
  private paperDollReady = false;
  private paperDollBuildSeq = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    keyPrefix: string,
    appearance: CharacterAppearance,
    label?: string,
    walksheetId?: string | null,
    usePaperDoll = false
  ) {
    super(scene, x, y);
    this.keyPrefix = keyPrefix;
    this.usePaperDoll = usePaperDoll;

    // 2-layer grounded warm floor shadow: soft sunlight cast + contact shadow rgba(59, 35, 20, 0.22)
    this.castShadow = scene.add.ellipse(-9, 2.5, 44, 13, 0x6b452d, 0.12).setAngle(-14);
    this.shadow = scene.add.ellipse(0, 0, 34, 10, 0x3b2314, 0.22);

    if (usePaperDoll) {
      const { baseKey: cachedBase, outfitKey: cachedOutfit, hairKey: cachedHair } =
        getPaperDollTextureKeys(keyPrefix, appearance);
      const hasCached =
        scene.textures.exists(cachedBase) &&
        scene.textures.exists(cachedOutfit) &&
        scene.textures.exists(cachedHair);

      const emptyKey = ensureEmptyTexture(scene);
      // Stage 1 seated lower-leg layers (Base -> Outfit, strictly behind Stage 2 upper body!)
      this.sitLegBaseSprite = scene.add
        .sprite(0, PAPERDOLL_BASE_Y, hasCached ? cachedBase : emptyKey, 16)
        .setOrigin(0.5, 1)
        .setScale(PAPERDOLL_SPRITE_SCALE)
        .setVisible(false);
      this.sitLegOutfitSprite = scene.add
        .sprite(0, PAPERDOLL_BASE_Y, hasCached ? cachedOutfit : emptyKey, 16)
        .setOrigin(0.5, 1)
        .setScale(PAPERDOLL_SPRITE_SCALE)
        .setVisible(false);
      // Stage 2 upper/full body layers (Base -> Outfit -> Hair)
      this.baseSprite = scene.add
        .sprite(0, PAPERDOLL_BASE_Y, hasCached ? cachedBase : emptyKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PAPERDOLL_SPRITE_SCALE)
        .setVisible(hasCached);
      this.outfitSprite = scene.add
        .sprite(0, PAPERDOLL_BASE_Y, hasCached ? cachedOutfit : emptyKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PAPERDOLL_SPRITE_SCALE)
        .setVisible(hasCached);
      this.hairSprite = scene.add
        .sprite(0, PAPERDOLL_BASE_Y, hasCached ? cachedHair : emptyKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PAPERDOLL_SPRITE_SCALE)
        .setVisible(hasCached);
      this.paperDollReady = hasCached;
    } else {
      const { baseKey, outfitKey, hairKey } = bakeLayeredCharacterTextures(
        scene,
        keyPrefix,
        appearance
      );

      this.baseSprite = scene.add
        .sprite(0, PROCEDURAL_BASE_Y, baseKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PROCEDURAL_SPRITE_SCALE);
      this.outfitSprite = scene.add
        .sprite(0, PROCEDURAL_BASE_Y, outfitKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PROCEDURAL_SPRITE_SCALE);
      this.hairSprite = scene.add
        .sprite(0, PROCEDURAL_BASE_Y, hairKey, 0)
        .setOrigin(0.5, 1)
        .setScale(PROCEDURAL_SPRITE_SCALE);
    }

    if (this.sitLegBaseSprite && this.sitLegOutfitSprite) {
      this.add([
        this.castShadow,
        this.shadow,
        this.sitLegBaseSprite,
        this.sitLegOutfitSprite,
        this.baseSprite,
        this.outfitSprite,
        this.hairSprite,
      ]);
    } else {
      this.add([this.castShadow, this.shadow, this.baseSprite, this.outfitSprite, this.hairSprite]);
    }

    // Floating name tag above NPCs intentionally omitted for a cleaner overworld/interior look
    void label;

    this.setScale(0.78);
    scene.add.existing(this);

    if (usePaperDoll) {
      if (this.paperDollReady) {
        this.applyFrame(0);
      } else {
        void this.applyPaperDollAppearance(appearance);
      }
    } else if (walksheetId) {
      this.setWalksheet(walksheetId);
    } else {
      this.applyFrame(0);
    }
  }

  private getLayeredScale(): number {
    return this.usePaperDoll ? PAPERDOLL_SPRITE_SCALE : PROCEDURAL_SPRITE_SCALE;
  }

  private getLayeredBaseY(): number {
    return this.usePaperDoll ? PAPERDOLL_BASE_Y : PROCEDURAL_BASE_Y;
  }

  private getCustomSpriteScale(): number {
    const adjust = (this.activeWalksheetId && NPC_PROPORTION_ADJUST[this.activeWalksheetId]) || 1;
    const texKey =
      this.activeNpcSheetTexKey ||
      (this.activeWalksheetId ? getWalksheetTextureKey(this.activeWalksheetId) : null);
    if (texKey) {
      const metrics = measureTextureFrameMetrics(this.scene, texKey, 0);
      if (metrics && metrics.visH >= 40) {
        return (TARGET_NPC_VISIBLE_H / metrics.visH) * adjust;
      }
    }
    if (!this.activeNpcSheetTexKey) return CUSTOM_SPRITE_SCALE * adjust;
    const def = getNpcSpritesheetDef(this.activeWalksheetId);
    const frameH = def?.frameHeight || NPC_SPRITESHEET_FRAME_H;
    return NPC_SHEET_SPRITE_SCALE * (NPC_SPRITESHEET_FRAME_H / frameH) * adjust;
  }

  private getCustomSpriteBaseY(): number {
    const texKey =
      this.activeNpcSheetTexKey ||
      (this.activeWalksheetId ? getWalksheetTextureKey(this.activeWalksheetId) : null);
    if (texKey) {
      const metrics = measureTextureFrameMetrics(this.scene, texKey, 0);
      if (metrics && metrics.visH >= 40) {
        const scale = this.getCustomSpriteScale();
        return Math.round(metrics.bottomPad * scale * 10) / 10 + 0.5;
      }
    }
    return this.activeNpcSheetTexKey ? NPC_SHEET_BASE_Y : CUSTOM_SPRITE_BASE_Y;
  }

  private async applyPaperDollAppearance(appearance: CharacterAppearance): Promise<void> {
    const seq = ++this.paperDollBuildSeq;
    const keys = await bakePaperDollPhaserTextures(this.scene, this.keyPrefix, appearance);
    if (!keys || !this.active || seq !== this.paperDollBuildSeq) return;

    this.sitLegBaseSprite?.setTexture(keys.baseKey, 16);
    this.sitLegOutfitSprite?.setTexture(keys.outfitKey, 16);
    this.baseSprite.setTexture(keys.baseKey, 0).setVisible(true);
    this.outfitSprite.setTexture(keys.outfitKey, 0).setVisible(true);
    this.hairSprite.setTexture(keys.hairKey, 0).setVisible(true);
    this.paperDollReady = true;
    this.setAmbientTint(this.currentTint);
    const activeFrame =
      this.activityMode === 'sleep' ? 5 : this.isSitting ? 4 : this.walkFrame;
    this.applyFrame(activeFrame);
  }

  public setWorldScale(scale: number) {
    this.setScale(scale);
  }

  /**
   * Harmonizes character sprite lighting with the current room atmosphere,
   * window sunbeam proximity, and time-of-day warmth.
   */
  public setAmbientTint(tintColor: number) {
    this.currentTint = tintColor;
    const apply = (sp: Phaser.GameObjects.Sprite | null) => {
      if (!sp) return;
      if (tintColor === 0xffffff) {
        sp.clearTint();
      } else {
        sp.setTint(tintColor);
      }
    };
    apply(this.sitLegBaseSprite);
    apply(this.sitLegOutfitSprite);
    apply(this.baseSprite);
    apply(this.outfitSprite);
    apply(this.hairSprite);
    apply(this.customSprite);
  }

  private updateSeatedLegsTransform(upperY: number) {
    if (!this.sitLegBaseSprite || !this.sitLegOutfitSprite) return;
    // When facing 'up' (back toward camera), knees & shins bend away from camera under the
    // desk/table behind the seat cushion, so do not draw legs hanging down the camera side.
    const showLegs =
      this.usePaperDoll &&
      this.paperDollReady &&
      this.isSitting &&
      this.activityMode !== 'sleep' &&
      this.cardinalDir !== 'up';
    if (!showLegs) {
      this.sitLegBaseSprite.setVisible(false);
      this.sitLegOutfitSprite.setVisible(false);
      return;
    }

    const shiftX =
      this.cardinalDir === 'right'
        ? PAPERDOLL_SIT_LEG_SHIFT_X
        : this.cardinalDir === 'left'
          ? -PAPERDOLL_SIT_LEG_SHIFT_X
          : 2.5;
    const shiftY = this.cardinalDir === 'down' ? -5 : PAPERDOLL_SIT_LEG_SHIFT_Y;

    [this.sitLegBaseSprite, this.sitLegOutfitSprite].forEach((sp) => {
      sp.setOrigin(0.5, 1);
      sp.setPosition(shiftX, upperY + shiftY);
      sp.setScale(PAPERDOLL_SPRITE_SCALE, PAPERDOLL_SPRITE_SCALE);
      sp.setAngle(0);
      sp.setVisible(true);
    });
  }

  private setLayeredTransform(
    y: number,
    sx = this.getLayeredScale(),
    sy = this.getLayeredScale(),
    angle = 0,
    originY = 1
  ) {
    [this.baseSprite, this.outfitSprite, this.hairSprite].forEach((sp) => {
      sp.setOrigin(0.5, originY);
      sp.setY(y);
      sp.setScale(sx, sy);
      sp.setAngle(angle);
    });
  }

  /**
   * Switches an NPC onto either:
   * 1) Preloaded native 128x128 Phaser spritesheet (10 new NPCs, driven by Phaser 7 FPS animations), or
   * 2) Legacy 4x3 custom walksheet texture (Bu Retno, Dinda, Rendi), or
   * 3) Safe procedural fallback if a texture failed to load.
   * Ignored for Paper Doll player characters which always render their 3-layer PNG sheets.
   */
  public setWalksheet(walksheetId: string | null) {
    if (this.usePaperDoll) return;

    // Priority 1: Preloaded native Phaser 128x128 spritesheet
    const sheetDef = getNpcSpritesheetDef(walksheetId);
    if (sheetDef && this.scene.textures.exists(sheetDef.textureKey)) {
      const tex = this.scene.textures.get(sheetDef.textureKey);
      if (tex && tex.frameTotal >= 12) {
        this.activeWalksheetId = sheetDef.id;
        this.activeNpcSheetTexKey = sheetDef.textureKey;
        const idleFrame = getNpcIdleFrame(this.cardinalDir);
        const sheetScale = this.getCustomSpriteScale();
        const sheetBaseY = this.getCustomSpriteBaseY();
        if (!this.customSprite) {
          this.customSprite = this.scene.add
            .sprite(0, sheetBaseY, sheetDef.textureKey, idleFrame)
            .setOrigin(0.5, 1)
            .setScale(sheetScale);
          this.addAt(this.customSprite, 2);
        } else {
          this.customSprite.anims.stop();
          this.customSprite
            .setTexture(sheetDef.textureKey, idleFrame)
            .setOrigin(0.5, 1)
            .setY(sheetBaseY)
            .setScale(sheetScale)
            .setVisible(true);
        }
        this.baseSprite.setVisible(false);
        this.outfitSprite.setVisible(false);
        this.hairSprite.setVisible(false);
        if (this.nameLabel) {
          this.nameLabel.setY(-124);
        }
        this.setAmbientTint(this.currentTint);
        this.applyFrame(this.isSitting ? 4 : this.walkFrame);
        return;
      }
    }

    // Priority 2: Legacy custom walksheet (Bu Retno, Dinda, Rendi)
    if (walksheetId && hasCustomWalksheet(walksheetId)) {
      const texKey = getWalksheetTextureKey(walksheetId);
      if (this.scene.textures.exists(texKey)) {
        this.activeWalksheetId = walksheetId;
        this.activeNpcSheetTexKey = null;
        const customScale = this.getCustomSpriteScale();
        const customBaseY = this.getCustomSpriteBaseY();
        if (!this.customSprite) {
          this.customSprite = this.scene.add
            .sprite(0, customBaseY, texKey, 0)
            .setOrigin(0.5, 1)
            .setScale(customScale);
          this.addAt(this.customSprite, 2);
        } else {
          this.customSprite.anims.stop();
          this.customSprite
            .setTexture(texKey, 0)
            .setOrigin(0.5, 1)
            .setY(customBaseY)
            .setScale(customScale)
            .setVisible(true);
        }
        this.baseSprite.setVisible(false);
        this.outfitSprite.setVisible(false);
        this.hairSprite.setVisible(false);
        if (this.nameLabel) {
          this.nameLabel.setY(-124);
        }
        this.setAmbientTint(this.currentTint);
        this.applyFrame(this.isSitting ? 4 : this.walkFrame);
        return;
      }
    }

    // Priority 3: Safe fallback to existing layered procedural sprite
    this.activeWalksheetId = null;
    this.activeNpcSheetTexKey = null;
    if (this.customSprite) {
      this.customSprite.anims.stop();
      this.customSprite.setVisible(false);
    }
    this.baseSprite.setVisible(true);
    this.outfitSprite.setVisible(true);
    this.hairSprite.setVisible(true);
    if (this.nameLabel) {
      this.nameLabel.setY(-CHAR_FRAME_H * 0.96 - 4);
    }
    this.setAmbientTint(this.currentTint);
    this.applyFrame(this.isSitting ? 4 : this.walkFrame);
  }

  public isUsingWalksheet(): boolean {
    return this.activeWalksheetId !== null && Boolean(this.customSprite?.visible);
  }

  public rebuildAppearance(appearance: CharacterAppearance, walksheetId?: string | null) {
    if (this.usePaperDoll) {
      void this.applyPaperDollAppearance(appearance);
      return;
    }

    const { baseKey, outfitKey, hairKey } = bakeLayeredCharacterTextures(
      this.scene,
      this.keyPrefix,
      appearance
    );
    this.baseSprite.setTexture(baseKey, 0);
    this.outfitSprite.setTexture(outfitKey, 0);
    this.hairSprite.setTexture(hairKey, 0);
    if (walksheetId !== undefined) {
      this.setWalksheet(walksheetId);
    } else {
      this.setAmbientTint(this.currentTint);
      this.applyFrame(this.isSitting ? 4 : 0);
    }
  }

  public setDirection(dir: Direction) {
    const nextCard = isoToCardinal(dir);
    if (this.currentDir !== dir || this.cardinalDir !== nextCard) {
      this.currentDir = dir;
      this.cardinalDir = nextCard;
      this.applyFrame(this.isSitting ? 4 : this.walkFrame);
    }
  }

  public setCardinalDirection(card: CardinalDir) {
    if (this.cardinalDir !== card) {
      this.cardinalDir = card;
      this.currentDir = cardinalToIso(card);
      this.applyFrame(this.isSitting ? 4 : this.walkFrame);
    }
  }

  /**
   * Computes crisp, non-jittery facing from a raw movement vector (vx, vy).
   * Horizontal preference uses true side-profile walk frames; vertical uses front/back.
   */
  public setFacingFromVector(vx: number, vy: number) {
    if (Math.hypot(vx, vy) < 0.02) return;

    const absX = Math.abs(vx);
    const absY = Math.abs(vy);
    const horizontalBias =
      this.cardinalDir === 'left' || this.cardinalDir === 'right' ? 0.72 : 0.92;

    let nextCard: CardinalDir;
    if (absX > absY * horizontalBias) {
      nextCard = vx >= 0 ? 'right' : 'left';
    } else {
      nextCard = vy >= 0 ? 'down' : 'up';
    }

    const nextIso = cardinalToIso(nextCard);
    if (this.currentDir !== nextIso || this.cardinalDir !== nextCard) {
      this.currentDir = nextIso;
      this.cardinalDir = nextCard;
      this.applyFrame(this.isSitting ? 4 : this.walkFrame);
    }
  }

  public setSitting(sitting: boolean, dir?: Direction) {
    this.isSitting = sitting;
    if (!sitting && this.activityMode !== 'none') {
      this.activityMode = 'none';
    }
    if (dir) {
      this.currentDir = dir;
      this.cardinalDir = isoToCardinal(dir);
    }
    this.shadow.setVisible(!sitting);
    this.castShadow.setVisible(!sitting);
    const baseY = this.getLayeredBaseY();
    const baseScale = this.getLayeredScale();
    const customBaseY = this.getCustomSpriteBaseY();
    const customScale = this.getCustomSpriteScale();
    if (this.customSprite && this.customSprite.visible) {
      this.customSprite.anims.stop();
      this.customSprite.setOrigin(0.5, 1);
      this.customSprite.setY(sitting ? customBaseY + 12 : customBaseY);
      this.customSprite.setScale(customScale, customScale);
      this.customSprite.setAngle(0);
    } else {
      const sitOffset = this.usePaperDoll ? PAPERDOLL_SIT_OFFSET_Y : 2;
      const targetY = sitting ? baseY + sitOffset : baseY;
      this.setLayeredTransform(targetY, baseScale, baseScale, 0, 1);
      this.updateSeatedLegsTransform(targetY);
    }
    this.applyFrame(sitting ? 4 : 0);
  }

  /**
   * Reclines character onto the bed at exact isometric angle (+56 deg for pillow upper-right,
   * -56 deg for pillow upper-left).
   */
  public setSleeping(sleeping: boolean, angleDeg = 56) {
    this.activityMode = sleeping ? 'sleep' : 'none';
    this.isSitting = false;
    this.shadow.setVisible(!sleeping);
    this.castShadow.setVisible(!sleeping);
    this.updateSeatedLegsTransform(this.getLayeredBaseY());
    const baseY = this.getLayeredBaseY();
    const baseScale = this.getLayeredScale();
    const customBaseY = this.getCustomSpriteBaseY();
    const customScale = this.getCustomSpriteScale();

    if (sleeping) {
      this.currentDir = 'down_right';
      this.cardinalDir = 'down';
      this.applyFrame(5);
      if (this.customSprite && this.customSprite.visible) {
        this.customSprite.anims.stop();
        this.customSprite.setOrigin(0.5, 0.56);
        this.customSprite.setY(0);
        this.customSprite.setAngle(angleDeg);
        this.customSprite.setScale(customScale * 0.96);
      } else {
        this.setLayeredTransform(0, baseScale * 0.96, baseScale * 0.96, angleDeg, 0.56);
      }
    } else {
      if (this.customSprite) {
        this.customSprite.anims.stop();
        this.customSprite.setOrigin(0.5, 1);
        this.customSprite.setY(customBaseY);
        this.customSprite.setAngle(0);
        this.customSprite.setScale(customScale, customScale);
      }
      this.setLayeredTransform(baseY, baseScale, baseScale, 0, 1);
      this.currentDir = 'down_right';
      this.cardinalDir = 'down';
      this.applyFrame(0);
    }
  }

  public setStudying(studying: boolean, dir: Direction = 'up_right') {
    this.activityMode = studying ? 'study' : 'none';
    this.isSitting = studying;
    this.shadow.setVisible(!studying);
    this.castShadow.setVisible(!studying);
    const baseY = this.getLayeredBaseY();
    const baseScale = this.getLayeredScale();
    const customBaseY = this.getCustomSpriteBaseY();
    const customScale = this.getCustomSpriteScale();

    if (studying) {
      this.currentDir = dir;
      this.cardinalDir = isoToCardinal(dir);
      if (this.customSprite && this.customSprite.visible) {
        this.customSprite.anims.stop();
        this.customSprite.setOrigin(0.5, 1);
        this.customSprite.setY(customBaseY + 10);
        this.customSprite.setAngle(0);
      } else {
        const sitOffset = this.usePaperDoll ? PAPERDOLL_SIT_OFFSET_Y : 2;
        const targetY = baseY + sitOffset;
        this.setLayeredTransform(targetY, baseScale, baseScale, 0, 1);
        this.updateSeatedLegsTransform(targetY);
      }
      this.applyFrame(4);
    } else {
      if (this.customSprite) {
        this.customSprite.anims.stop();
        this.customSprite.setOrigin(0.5, 1);
        this.customSprite.setY(customBaseY);
        this.customSprite.setAngle(0);
        this.customSprite.setScale(customScale, customScale);
      }
      this.setLayeredTransform(baseY, baseScale, baseScale, 0, 1);
      this.updateSeatedLegsTransform(baseY);
      this.applyFrame(0);
    }
  }

  /**
   * Synchronized 4-frame walk cycle (~7 FPS) + subtle organic breathing/stride motion.
   * For preloaded 128x128 NPC spritesheets, drives native Phaser 3 animations
   * (`down`: 0..3, `right`: 4..7, `left`: `right` + flipX, `up`: 8..11) and halts cleanly
   * on the exact idle frame (0 / 4 / 8) when stationary.
   */
  public updateWalk(dtMs: number, moving: boolean, speedFactor = 1) {
    this.animClock += dtMs;
    this.isMovingNow = moving;
    const baseY = this.getLayeredBaseY();
    const baseScale = this.getLayeredScale();
    const customBaseY = this.getCustomSpriteBaseY();
    const customScale = this.getCustomSpriteScale();

    if (this.activityMode === 'sleep') {
      const slowBreath = Math.sin(this.animClock * 0.0028);
      if (this.customSprite && this.customSprite.visible) {
        this.customSprite.setScale(
          customScale * (0.96 + slowBreath * 0.02),
          customScale * (0.96 - slowBreath * 0.014)
        );
        this.customSprite.setY(-slowBreath * 1.2);
      } else {
        const sx = baseScale * (0.96 + slowBreath * 0.02);
        const sy = baseScale * (0.96 - slowBreath * 0.014);
        [this.baseSprite, this.outfitSprite, this.hairSprite].forEach((sp) => {
          sp.setScale(sx, sy);
          sp.setY(-slowBreath * 1.1);
        });
      }
      return;
    }

    if (this.activityMode === 'study') {
      const typeBeat = Math.sin(this.animClock * 0.019);
      const sway = Math.sin(this.animClock * 0.009);
      if (this.customSprite && this.customSprite.visible) {
        this.customSprite.setY(customBaseY + 10 - Math.abs(typeBeat) * 2.0);
        this.customSprite.setAngle(sway * 2.2);
        this.customSprite.setScale(
          customScale * (1 + Math.abs(typeBeat) * 0.014),
          customScale * (1 - Math.abs(typeBeat) * 0.014)
        );
      } else {
        const sitOffset = this.usePaperDoll ? 9 : 2;
        const dy = baseY + sitOffset - Math.abs(typeBeat) * 1.8;
        const sx = baseScale * (1 + Math.abs(typeBeat) * 0.012);
        const sy = baseScale * (1 - Math.abs(typeBeat) * 0.012);
        [this.baseSprite, this.outfitSprite, this.hairSprite].forEach((sp) => {
          sp.setY(dy);
          sp.setAngle(sway * 1.8);
          sp.setScale(sx, sy);
        });
      }
      return;
    }

    if (this.questMarkerContainer && this.questMarkerContainer.active) {
      const bob = Math.sin(this.animClock * 0.0055) * 4.2;
      this.questMarkerContainer.setY(this.questMarkerBaseY + bob);
    }

    if (this.isSitting) {
      const breath = Math.sin(this.animClock * 0.003);
      if (!this.isUsingWalksheet()) {
        const sx = baseScale * (1 - breath * 0.006);
        const sy = baseScale * (1 + breath * 0.008);
        [this.baseSprite, this.outfitSprite, this.hairSprite].forEach((sp) => {
          sp.setScale(sx, sy);
        });
      }
      return;
    }

    if (!moving) {
      if (this.wasMoving || this.walkFrame !== 0 || this.customSprite?.anims.isPlaying) {
        this.wasMoving = false;
        this.walkTimer = 0;
        this.walkFrame = 0;
        this.applyFrame(0);
      }

      const breath = Math.sin(this.animClock * 0.0032);
      if (this.customSprite && this.customSprite.visible) {
        this.customSprite.setY(customBaseY);
        this.customSprite.setScale(
          customScale * (1 - breath * 0.008),
          customScale * (1 + breath * 0.011)
        );
        this.customSprite.setAngle(0);
      } else {
        this.setLayeredTransform(
          baseY,
          baseScale * (1 - breath * 0.007),
          baseScale * (1 + breath * 0.01),
          0,
          1
        );
      }
      this.shadow.setScale(1, 1);
      this.castShadow.setScale(1, 1);
      return;
    }

    // Native Phaser 3 animation playback for the 10 preloaded 128x128 NPC spritesheets
    if (this.activeNpcSheetTexKey && this.customSprite && this.customSprite.visible) {
      const animDir: 'down' | 'right' | 'up' =
        this.cardinalDir === 'down' ? 'down' : this.cardinalDir === 'up' ? 'up' : 'right';
      const animKey = getNpcWalkAnimKey(this.activeNpcSheetTexKey, animDir);
      this.customSprite.setFlipX(this.cardinalDir === 'left');
      if (this.scene.anims.exists(animKey)) {
        if (!this.wasMoving || this.customSprite.anims.currentAnim?.key !== animKey) {
          this.customSprite.anims.play(animKey, true);
        }
      }
      if (!this.wasMoving) {
        this.wasMoving = true;
        this.walkPhase = Math.PI * 0.5;
      }

      const frameDur = WALK_FRAME_DURATION_MS / Math.max(0.6, Math.min(1.35, speedFactor));
      this.walkPhase += (dtMs / frameDur) * (Math.PI * 0.5);
      const stepWave = Math.abs(Math.sin(this.walkPhase));
      const tiltWave = Math.sin(this.walkPhase);
      const swayDeg = this.cardinalDir === 'left' || this.cardinalDir === 'right' ? 0.7 : 1.0;

      const liftY = stepWave * 2.0;
      const sx = customScale * (1 + (1 - stepWave) * 0.015);
      const sy = customScale * (1 - (1 - stepWave) * 0.014);
      this.customSprite.setY(customBaseY - liftY);
      this.customSprite.setScale(sx, sy);
      this.customSprite.setAngle(tiltWave * swayDeg);

      const shadowScale = 1 - stepWave * 0.1;
      this.shadow.setScale(shadowScale, shadowScale);
      this.castShadow.setScale(1 - stepWave * 0.06, 1 - stepWave * 0.06);
      return;
    }

    if (!this.wasMoving) {
      this.wasMoving = true;
      this.walkFrame = 1;
      this.walkTimer = 0;
      this.walkPhase = Math.PI * 0.5;
      this.applyFrame(this.walkFrame);
    }

    const frameDur = WALK_FRAME_DURATION_MS / Math.max(0.6, Math.min(1.35, speedFactor));
    this.walkTimer += dtMs;
    while (this.walkTimer >= frameDur) {
      this.walkTimer -= frameDur;
      this.walkFrame = (this.walkFrame + 1) % 4;
      this.applyFrame(this.walkFrame);
    }

    this.walkPhase += (dtMs / frameDur) * (Math.PI * 0.5);
    const stepWave = Math.abs(Math.sin(this.walkPhase));
    const tiltWave = Math.sin(this.walkPhase);
    const swayDeg = this.cardinalDir === 'left' || this.cardinalDir === 'right' ? 0.8 : 1.1;

    if (this.customSprite && this.customSprite.visible) {
      const liftY = stepWave * 2.4;
      const sx = customScale * (1 + (1 - stepWave) * 0.018);
      const sy = customScale * (1 - (1 - stepWave) * 0.016);
      this.customSprite.setY(customBaseY - liftY);
      this.customSprite.setScale(sx, sy);
      this.customSprite.setAngle(tiltWave * swayDeg);
    } else {
      const liftY = stepWave * (this.usePaperDoll ? 1.8 : 2.2);
      const sx = baseScale * (1 + (1 - stepWave) * 0.014);
      const sy = baseScale * (1 - (1 - stepWave) * 0.013);
      this.setLayeredTransform(baseY - liftY, sx, sy, tiltWave * swayDeg, 1);
    }

    const shadowScale = 1 - stepWave * 0.1;
    this.shadow.setScale(shadowScale, shadowScale);
    this.castShadow.setScale(1 - stepWave * 0.06, 1 - stepWave * 0.06);
  }

  private applyFrame(frameInDir: number) {
    if (this.usePaperDoll) {
      if (!this.paperDollReady) return;
      const isSleeping = frameInDir === 5 || this.activityMode === 'sleep';
      const isSeated = !isSleeping && (frameInDir === 4 || this.isSitting);
      const row = this.cardinalDir === 'down' ? 0 : this.cardinalDir === 'up' ? 2 : 1;

      let frameIdx: number;
      let flipX: boolean;
      if (isSleeping) {
        // Frame 15: Front idle (Row 0 Col 0) with closed-eyes overlay baked on Layer 1 Base (behind Layer 3 Hair/Hijab)
        frameIdx = 15;
        flipX = false;
        this.sitLegBaseSprite?.setVisible(false);
        this.sitLegOutfitSprite?.setVisible(false);
      } else if (isSeated) {
        // 2-Stage Split & Shift Sitting Pose:
        // Stage 1: Lower legs (Row 4 frames 16..18, 70%->100%) shifted forward + lifted under upper body
        // Stage 2: Upper body (Row 3 frames 12..14, 0%->74%) overlapping seamlessly on top
        frameIdx = 12 + row;
        flipX = this.cardinalDir === 'left';
        const lowerFrameIdx = 16 + row;
        this.sitLegBaseSprite?.setFrame(lowerFrameIdx).setFlipX(flipX);
        this.sitLegOutfitSprite?.setFrame(lowerFrameIdx).setFlipX(flipX);
        this.updateSeatedLegsTransform(this.getLayeredBaseY() + PAPERDOLL_SIT_OFFSET_Y);
      } else {
        const col = ((frameInDir % 4) + 4) % 4;
        frameIdx = row * 4 + col;
        flipX = this.cardinalDir === 'left';
        this.sitLegBaseSprite?.setVisible(false);
        this.sitLegOutfitSprite?.setVisible(false);
      }

      this.baseSprite.setFrame(frameIdx).setFlipX(flipX);
      this.outfitSprite.setFrame(frameIdx).setFlipX(flipX);
      this.hairSprite.setFrame(frameIdx).setFlipX(flipX);
      return;
    }

    if (this.activeNpcSheetTexKey && this.customSprite && this.customSprite.visible) {
      this.customSprite.setFlipX(this.cardinalDir === 'left');
      if (this.isMovingNow && !this.isSitting && this.activityMode === 'none') {
        const animDir: 'down' | 'right' | 'up' =
          this.cardinalDir === 'down' ? 'down' : this.cardinalDir === 'up' ? 'up' : 'right';
        const animKey = getNpcWalkAnimKey(this.activeNpcSheetTexKey, animDir);
        if (this.scene.anims.exists(animKey)) {
          this.customSprite.anims.play(animKey, true);
          return;
        }
      }
      this.customSprite.anims.stop();
      this.customSprite.setFrame(getNpcIdleFrame(this.cardinalDir));
      return;
    }

    if (this.customSprite && this.customSprite.visible) {
      const col = frameInDir >= 4 ? 0 : ((frameInDir % 4) + 4) % 4;
      const row = this.cardinalDir === 'down' ? 0 : this.cardinalDir === 'up' ? 2 : 1;
      this.customSprite.setFrame(row * 4 + col);
      this.customSprite.setFlipX(this.cardinalDir === 'left');
      return;
    }

    const mappedDir = cardinalToIso(this.cardinalDir);
    const idx = getCharacterFrameIndex(mappedDir, frameInDir);
    this.baseSprite.setFrame(idx);
    this.outfitSprite.setFrame(idx);
    this.hairSprite.setFrame(idx);
  }

  public showBubble(message: string, durationMs = 2600) {
    this.clearBubble();
    const topY = this.isUsingWalksheet() || this.usePaperDoll ? -136 : -CHAR_FRAME_H * 0.96 - 10;
    this.bubbleText = this.scene.add
      .text(0, topY, message, {
        fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
        fontSize: '13px',
        color: '#4A3123',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1);

    const w = this.bubbleText.width + 12;
    const h = this.bubbleText.height + 6;
    const bx = -w / 2;
    const by = topY - h + 3;

    this.bubbleBg = this.scene.add.graphics();
    this.bubbleBg.fillStyle(0xfffcf5, 0.96);
    this.bubbleBg.lineStyle(2.2, 0x4a3123, 1);
    this.bubbleBg.fillRoundedRect(bx, by, w, h, 10);
    this.bubbleBg.strokeRoundedRect(bx, by, w, h, 10);
    this.bubbleBg.fillTriangle(-5, by + h - 1, 5, by + h - 1, 0, by + h + 7);

    this.add([this.bubbleBg, this.bubbleText]);

    this.scene.time.delayedCall(durationMs, () => {
      if (this.active) this.clearBubble();
    });
  }

  public clearBubble() {
    if (this.bubbleBg) {
      this.bubbleBg.destroy();
      this.bubbleBg = null;
    }
    if (this.bubbleText) {
      this.bubbleText.destroy();
      this.bubbleText = null;
    }
  }

  /**
   * Attaches a subtle floating animated marker badge above an NPC's head
   * (e.g. Pak Bambang Monday theory class book, or dr. Karin Clinic medical cross).
   * Drawn purely via Phaser Graphics so no external PNG asset is needed.
   */
  public setQuestMarker(kind: 'none' | 'class_book' | 'clinic_medical') {
    if (this.questMarkerKind === kind && (kind === 'none' || this.questMarkerContainer?.active)) {
      return;
    }
    this.clearQuestMarker();
    this.questMarkerKind = kind;
    if (kind === 'none') return;

    this.questMarkerBaseY =
      this.isUsingWalksheet() || this.usePaperDoll ? -144 : -CHAR_FRAME_H * 0.96 - 18;
    const badge = this.scene.add.container(0, this.questMarkerBaseY);
    const g = this.scene.add.graphics();

    const isClinic = kind === 'clinic_medical';
    const fillBg = isClinic ? 0xe9f3ee : 0xfdf3dc;
    const accent = isClinic ? 0x3f7d6a : 0xc96a2b;
    const outline = 0x4a2e1b;

    // Soft drop shadow + warm parchment pill badge with bottom pointer
    g.fillStyle(outline, 0.2);
    g.fillCircle(0, 2.5, 13.5);
    g.fillStyle(fillBg, 0.98);
    g.lineStyle(2.2, outline, 1);
    g.fillCircle(0, 0, 13);
    g.strokeCircle(0, 0, 13);
    g.fillStyle(fillBg, 0.98);
    g.fillTriangle(-4.5, 11.5, 4.5, 11.5, 0, 17);
    g.lineStyle(1.8, outline, 1);
    g.lineBetween(-4.2, 12, 0, 17);
    g.lineBetween(4.2, 12, 0, 17);

    if (isClinic) {
      // Medical cross icon in sage/teal with warm brown outline
      g.fillStyle(accent, 1);
      g.fillRoundedRect(-2.6, -6.8, 5.2, 13.6, 1.4);
      g.fillRoundedRect(-6.8, -2.6, 13.6, 5.2, 1.4);
    } else {
      // Cozy open lecture book icon
      g.fillStyle(accent, 1);
      g.fillRoundedRect(-7.2, -5.2, 6.8, 10.4, 1.6);
      g.fillRoundedRect(0.4, -5.2, 6.8, 10.4, 1.6);
      g.lineStyle(1.4, 0xfff8ec, 0.95);
      g.lineBetween(-5.4, -2.2, -2.2, -2.2);
      g.lineBetween(-5.4, 0.8, -2.2, 0.8);
      g.lineBetween(2.2, -2.2, 5.4, -2.2);
      g.lineBetween(2.2, 0.8, 5.4, 0.8);
      g.lineStyle(1.4, outline, 0.9);
      g.lineBetween(0, -5.2, 0, 5.2);
    }

    badge.add(g);
    this.add(badge);
    this.questMarkerContainer = badge;
  }

  public clearQuestMarker() {
    this.questMarkerKind = 'none';
    if (this.questMarkerContainer) {
      this.questMarkerContainer.destroy(true);
      this.questMarkerContainer = null;
    }
  }
}
