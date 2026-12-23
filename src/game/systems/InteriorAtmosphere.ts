import Phaser from 'phaser';
import { soundFX } from '../audio/SoundFX';
import type { LocationId } from '../types';

export type AtmospherePhase = 'dini_hari' | 'pagi' | 'siang' | 'sore' | 'malam';

export interface AtmosphereInput {
  hour: number;
  isRaining: boolean;
  isRoomBlackout?: boolean;
}

export interface AtmospherePreviewOverride {
  phase?: AtmospherePhase;
  rain?: boolean;
}

export interface LampGlowPoint {
  x: number;
  y: number;
  scale?: number;
  alpha?: number;
}

const LAMP_GLOW_TEXTURE_KEY = 'soft_lamp_glow';
const OVERLAY_DEPTH = 9000;
const LAMP_GLOW_DEPTH = 9005;
const WINDOW_LAYER_DEPTH = 0.15;
const WINDOW_RAIN_DEPTH = 0.2;

export interface NormQuad {
  tl: [number, number];
  tr: [number, number];
  br: [number, number];
  bl: [number, number];
}

export interface WindowLayerPreset {
  textureKey: string;
  /** Koordinat normalized (0..1) relatif terhadap lebar & tinggi background ruangan */
  normX: number;
  normY: number;
  normW: number;
  normH: number;
  /** Area paralelogram kaca (0..1) tempat rintik hujan boleh muncul agar tidak keluar ke dinding/lantai */
  rainQuads: NormQuad[];
}

/**
 * Layer jendela terpisah (hasil cropping 2 layer) agar pemandangan luar jendela
 * langsung mengikuti waktu (pagi/siang/sore/malam/dini hari) & cuaca (hujan).
 */
export const INTERIOR_WINDOW_PRESETS: Partial<Record<LocationId, WindowLayerPreset>> = {
  warkop: {
    textureKey: 'window_view_warkop',
    normX: 0.70014,
    normY: 0.325,
    normW: 0.1311,
    normH: 0.14688,
    rainQuads: [
      {
        tl: [0.753, 0.334],
        tr: [0.826, 0.367],
        br: [0.826, 0.464],
        bl: [0.753, 0.431],
      },
    ],
  },
  kafe: {
    textureKey: 'window_view_kafe',
    normX: 0.53818,
    normY: 0.27455,
    normW: 0.36,
    normH: 0.27091,
    rainQuads: [
      {
        // Jendela Kafe 1 (kiri atas)
        tl: [0.546, 0.284],
        tr: [0.672, 0.34],
        br: [0.672, 0.442],
        bl: [0.546, 0.386],
      },
      {
        // Jendela Kafe 2 (kanan bawah)
        tl: [0.764, 0.379],
        tr: [0.89, 0.435],
        br: [0.89, 0.537],
        bl: [0.764, 0.481],
      },
    ],
  },
  klinik: {
    textureKey: 'window_view_klinik',
    normX: 0.74583,
    normY: 0.31875,
    normW: 0.12222,
    normH: 0.19688,
    rainQuads: [
      {
        tl: [0.755, 0.33],
        tr: [0.85, 0.37],
        br: [0.85, 0.495],
        bl: [0.755, 0.455],
      },
    ],
  },
  campus_hallway: {
    textureKey: 'window_view_campus_hallway',
    normX: 0.74028,
    normY: 0.31042,
    normW: 0.14722,
    normH: 0.21875,
    rainQuads: [
      {
        tl: [0.748, 0.32],
        tr: [0.878, 0.38],
        br: [0.878, 0.518],
        bl: [0.748, 0.458],
      },
    ],
  },
  campus_classroom: {
    textureKey: 'window_view_campus_classroom',
    normX: 0.54861,
    normY: 0.21875,
    normW: 0.34167,
    normH: 0.30521,
    rainQuads: [
      {
        tl: [0.556, 0.228],
        tr: [0.686, 0.288],
        br: [0.686, 0.428],
        bl: [0.556, 0.368],
      },
      {
        tl: [0.752, 0.313],
        tr: [0.882, 0.373],
        br: [0.882, 0.514],
        bl: [0.752, 0.454],
      },
    ],
  },
  campus_lab: {
    textureKey: 'window_view_campus_lab',
    normX: 0.54861,
    normY: 0.29479,
    normW: 0.34167,
    normH: 0.25521,
    rainQuads: [
      {
        tl: [0.556, 0.304],
        tr: [0.686, 0.362],
        br: [0.686, 0.456],
        bl: [0.556, 0.398],
      },
      {
        tl: [0.752, 0.388],
        tr: [0.882, 0.448],
        br: [0.882, 0.54],
        bl: [0.752, 0.48],
      },
    ],
  },
  kos_tier2: {
    textureKey: 'window_view_kos_tier2',
    normX: 0.66946,
    normY: 0.25625,
    normW: 0.19107,
    normH: 0.225,
    rainQuads: [
      {
        tl: [0.682, 0.268],
        tr: [0.84, 0.338],
        br: [0.84, 0.464],
        bl: [0.682, 0.394],
      },
    ],
  },
  kos_tier3: {
    textureKey: 'window_view_kos_tier3',
    normX: 0.62622,
    normY: 0.18021,
    normW: 0.24965,
    normH: 0.32812,
    rainQuads: [
      {
        tl: [0.638, 0.194],
        tr: [0.864, 0.298],
        br: [0.864, 0.42],
        bl: [0.638, 0.38],
      },
    ],
  },
  kantor: {
    textureKey: 'window_view_kantor',
    normX: 0.57043,
    normY: 0.19896,
    normW: 0.31381,
    normH: 0.35833,
    rainQuads: [
      {
        tl: [0.58, 0.21],
        tr: [0.874, 0.34],
        br: [0.874, 0.544],
        bl: [0.58, 0.414],
      },
    ],
  },
};

const WINDOW_PHASE_TINTS: Record<AtmospherePhase, number> = {
  pagi: 0xfff3d8, // Pagi hangat cerah
  siang: 0xffffff, // Siang cerah (sama dengan base room)
  sore: 0xffa860, // Senja jingga keemasan di luar jendela
  malam: 0x283b6e, // Malam biru gelap di luar jendela
  dini_hari: 0x1c2a54, // Dini hari pekat tenang
};

function computeWindowTint(phase: AtmospherePhase, isRaining: boolean): number {
  if (!isRaining) return WINDOW_PHASE_TINTS[phase];
  if (phase === 'malam' || phase === 'dini_hari') return 0x1c2b4a;
  if (phase === 'sore') return 0x7b7585;
  return 0x6f869e; // Siang / pagi hujan mendung dingin
}

/**
 * Koordinat lampu hangat interior (world coordinates).
 * Bisa digeser/ditambah dengan mudah untuk tiap ruangan.
 * Maksimal 2–4 titik per ruangan agar tetap ringan di Capacitor Android WebView.
 */
export const INTERIOR_LAMP_PRESETS: Partial<Record<LocationId, LampGlowPoint[]>> = {
  warkop: [
    { x: 385, y: 245, scale: 2.1, alpha: 0.2 }, // Lampu gantung hias di dinding kanan atas
    { x: 195, y: 410, scale: 1.8, alpha: 0.16 }, // Area kompor & etalase warkop kiri
  ],
  kafe: [
    { x: 300, y: 300, scale: 2.0, alpha: 0.18 }, // Area bar & lampu gantung barista
    { x: 515, y: 455, scale: 1.85, alpha: 0.16 }, // Area meja duduk kanan
    { x: 265, y: 630, scale: 1.7, alpha: 0.15 }, // Sudut meja bawah-kiri
  ],
  kos_tier1: [
    { x: 430, y: 365, scale: 1.65, alpha: 0.18 }, // Area meja belajar kanan
    { x: 240, y: 385, scale: 1.5, alpha: 0.15 }, // Area kasur / lampu kamar utama
  ],
  kos_tier2: [
    { x: 425, y: 350, scale: 1.7, alpha: 0.18 }, // Lampu meja belajar
    { x: 235, y: 370, scale: 1.55, alpha: 0.15 }, // Lampu tidur
  ],
  kos_tier3: [
    { x: 415, y: 335, scale: 1.8, alpha: 0.19 }, // Workstation / living lamp
    { x: 225, y: 360, scale: 1.65, alpha: 0.16 }, // Lampu sudut tempat tidur
  ],
  warteg: [
    { x: 255, y: 325, scale: 1.75, alpha: 0.18 }, // Etalase lauk hangat
    { x: 385, y: 405, scale: 1.55, alpha: 0.14 }, // Meja makan
  ],
  klinik: [
    { x: 290, y: 310, scale: 1.7, alpha: 0.14 }, // Lampu ruang periksa
    { x: 410, y: 420, scale: 1.5, alpha: 0.12 }, // Meja resepsionis / tunggu
  ],
};

interface TintTarget {
  r: number;
  g: number;
  b: number;
  alpha: number;
}

const PHASE_BASE_TINTS: Record<AtmospherePhase, TintTarget> = {
  pagi: { r: 0xff, g: 0xe6, b: 0xb8, alpha: 0.04 }, // Hangat tipis
  siang: { r: 0x00, g: 0x00, b: 0x00, alpha: 0 }, // Netral (overlay disembunyikan)
  sore: { r: 0xd9, g: 0x82, b: 0x2b, alpha: 0.1 }, // Amber hangat lembut
  malam: { r: 0x12, g: 0x1c, b: 0x3d, alpha: 0.25 }, // Titik tengah pas: suasana malam terasa, karakter tetap jelas
  dini_hari: { r: 0x0f, g: 0x19, b: 0x36, alpha: 0.29 }, // Biru-slate dini hari
};

const RAIN_COOL_RGB = { r: 0x2c, g: 0x3d, b: 0x52 };
const BLACKOUT_TINT: TintTarget = { r: 0x0b, g: 0x10, b: 0x21, alpha: 0.58 };

export function getAtmospherePhaseFromHour(hour: number): AtmospherePhase {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h < 5) return 'dini_hari';
  if (h < 10) return 'pagi';
  if (h < 15) return 'siang';
  if (h < 18) return 'sore';
  return 'malam';
}

function rgbToHex(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return (cr << 16) | (cg << 8) | cb;
}

function computeCombinedTint(
  phase: AtmospherePhase,
  isRaining: boolean,
  isRoomBlackout: boolean
): TintTarget {
  if (isRoomBlackout) {
    return BLACKOUT_TINT;
  }

  const base = PHASE_BASE_TINTS[phase];
  if (!isRaining) {
    return base;
  }

  // Gabungkan tint hujan ke dalam SATU warna & alpha akhir (tanpa menumpuk rectangle)
  if (phase === 'siang') {
    return {
      r: RAIN_COOL_RGB.r,
      g: RAIN_COOL_RGB.g,
      b: RAIN_COOL_RGB.b,
      alpha: 0.11,
    };
  }

  const blend = 0.35;
  return {
    r: base.r + (RAIN_COOL_RGB.r - base.r) * blend,
    g: base.g + (RAIN_COOL_RGB.g - base.g) * blend,
    b: base.b + (RAIN_COOL_RGB.b - base.b) * blend,
    alpha: Math.min(0.34, base.alpha + 0.07),
  };
}

/**
 * Helper reusable ringan untuk atmosfer waktu & cuaca di area interior.
 * - Hanya 1 fullscreen Rectangle overlay (zero shader, zero postFX, zero mask).
 * - Hanya 1 tekstur radial gradient 128x128 untuk maksimal 2–4 sprite glow lampu hangat.
 * - Tidak melakukan komputasi di tiap frame update().
 */
export class InteriorAtmosphere {
  private scene: Phaser.Scene;
  private overlay: Phaser.GameObjects.Rectangle | null = null;
  private lampSprites: { sprite: Phaser.GameObjects.Image; baseAlpha: number }[] = [];
  private windowSprite: Phaser.GameObjects.Image | null = null;
  private windowRainQuads: {
    tlx: number;
    tly: number;
    trx: number;
    try_: number;
    brx: number;
    bry: number;
    blx: number;
    bly: number;
  }[] = [];
  private windowRainDrops: {
    node: Phaser.GameObjects.Rectangle;
    quadIdx: number;
    u: number;
    v: number;
    speedV: number;
  }[] = [];
  private isWindowRaining = false;
  private activeTween: Phaser.Tweens.Tween | null = null;

  private enabled = false;
  private lastInput: AtmosphereInput = { hour: 10, isRaining: false, isRoomBlackout: false };
  private lastStateKey = '';
  private currentTint: TintTarget = { r: 0, g: 0, b: 0, alpha: 0 };
  private readonly tweenProxy = { r: 0, g: 0, b: 0, alpha: 0 };

  private previewOverride: AtmospherePreviewOverride | null = null;
  private onPreviewChange?: (override: AtmospherePreviewOverride | null) => void;
  private destroyed = false;

  constructor(
    scene: Phaser.Scene,
    onPreviewChange?: (override: AtmospherePreviewOverride | null) => void
  ) {
    this.scene = scene;
    this.onPreviewChange = onPreviewChange;
    this.ensureLampGlowTexture();
    this.createOverlay();

    this.scene.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
    this.scene.events.once(Phaser.Scenes.Events.DESTROY, this.destroy, this);

    if (import.meta.env.DEV) {
      this.attachDevPreviewHelper();
    }
  }

  private ensureLampGlowTexture() {
    if (this.scene.textures.exists(LAMP_GLOW_TEXTURE_KEY)) return;
    const size = 128;
    const canvasTex = this.scene.textures.createCanvas(LAMP_GLOW_TEXTURE_KEY, size, size);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 6, half, half, half);
    grad.addColorStop(0, 'rgba(255, 224, 152, 0.72)');
    grad.addColorStop(0.45, 'rgba(255, 198, 112, 0.36)');
    grad.addColorStop(0.8, 'rgba(255, 174, 82, 0.10)');
    grad.addColorStop(1, 'rgba(255, 168, 72, 0)');
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvasTex.refresh();
  }

  private createOverlay() {
    const cam = this.scene.cameras.main;
    this.overlay = this.scene.add
      .rectangle(cam.width / 2, cam.height / 2, cam.width + 64, cam.height + 64, 0x000000, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(OVERLAY_DEPTH)
      .setVisible(false);
    this.syncViewport();
  }

  private handleResize() {
    if (this.destroyed) return;
    this.syncViewport();
  }

  /**
   * Menyesuaikan ukuran overlay terhadap ukuran viewport & camera zoom
   * agar selalu menutup layar penuh tanpa pinggiran kosong.
   */
  public syncViewport() {
    if (this.destroyed || !this.overlay || !this.scene.cameras?.main) return;
    const cam = this.scene.cameras.main;
    const zoom = Math.max(0.25, cam.zoom || 1);
    const w = Math.ceil(cam.width / zoom) + 64;
    const h = Math.ceil(cam.height / zoom) + 64;
    this.overlay.setPosition(cam.width / 2, cam.height / 2);
    this.overlay.setSize(w, h);
    this.overlay.setDisplaySize(w, h);
  }

  /**
   * Aktifkan untuk ruangan interior; matikan saat di map outdoor.
   */
  public setEnabled(enabled: boolean) {
    if (this.destroyed) return;
    this.enabled = enabled;
    if (!enabled) {
      this.stopTween();
      this.overlay?.setFillStyle(0x000000, 0).setVisible(false);
      this.currentTint = { r: 0, g: 0, b: 0, alpha: 0 };
      this.clearLampGlows();
      this.clearWindowLayer();
      this.lastStateKey = '';
      soundFX.setInteriorRainAmbience(false, true);
    } else {
      this.syncViewport();
    }
  }

  public clearLampGlows() {
    for (const item of this.lampSprites) {
      item.sprite.destroy();
    }
    this.lampSprites = [];
  }

  public clearWindowLayer() {
    if (this.windowSprite) {
      this.windowSprite.destroy();
      this.windowSprite = null;
    }
    for (const drop of this.windowRainDrops) {
      drop.node.destroy();
    }
    this.windowRainDrops = [];
    this.windowRainQuads = [];
    this.isWindowRaining = false;
  }

  private positionDropInQuad(
    drop: { node: Phaser.GameObjects.Rectangle; quadIdx: number; u: number; v: number }
  ) {
    const q = this.windowRainQuads[drop.quadIdx];
    if (!q) return;
    const tx = q.tlx + (q.trx - q.tlx) * drop.u;
    const ty = q.tly + (q.try_ - q.tly) * drop.u;
    const bx = q.blx + (q.brx - q.blx) * drop.u;
    const by = q.bly + (q.bry - q.bly) * drop.u;
    drop.node.setPosition(tx + (bx - tx) * drop.v, ty + (by - ty) * drop.v);
  }

  /**
   * Memasang layer jendela terpisah (jika ruangan terdaftar di INTERIOR_WINDOW_PRESETS)
   * tepat di atas bgImage (depth 0.15) dan di bawah karakter/furnitur.
   * Mendukung offset (originX, originY) agar ruangan diorama kampus yg uniform-scaled juga 100% presisi.
   */
  public applyRoomWindowLayer(
    locationId: LocationId,
    roomWidth: number,
    roomHeight: number,
    originX = 0,
    originY = 0
  ) {
    if (this.destroyed) return;
    this.clearWindowLayer();
    const preset = INTERIOR_WINDOW_PRESETS[locationId];
    if (!preset || !this.scene.textures.exists(preset.textureKey)) return;

    const x = originX + preset.normX * roomWidth;
    const y = originY + preset.normY * roomHeight;
    const w = preset.normW * roomWidth;
    const h = preset.normH * roomHeight;

    this.windowSprite = this.scene.add
      .image(x, y, preset.textureKey)
      .setOrigin(0, 0)
      .setDisplaySize(w, h)
      .setDepth(WINDOW_LAYER_DEPTH);

    this.windowRainQuads = preset.rainQuads.map((q) => ({
      tlx: originX + q.tl[0] * roomWidth,
      tly: originY + q.tl[1] * roomHeight,
      trx: originX + q.tr[0] * roomWidth,
      try_: originY + q.tr[1] * roomHeight,
      brx: originX + q.br[0] * roomWidth,
      bry: originY + q.br[1] * roomHeight,
      blx: originX + q.bl[0] * roomWidth,
      bly: originY + q.bl[1] * roomHeight,
    }));

    // 8–10 garis tetes hujan statis super-ringan yang strictly terkunci di dalam paralelogram kaca jendela
    const dropCount = Math.min(10, Math.max(6, this.windowRainQuads.length * 5));
    for (let i = 0; i < dropCount; i++) {
      const quadIdx = i % Math.max(1, this.windowRainQuads.length);
      const drop = this.scene.add
        .rectangle(0, 0, 1.8, 11, 0xe4f3ff, 0.72)
        .setRotation(0.18)
        .setDepth(WINDOW_RAIN_DEPTH)
        .setVisible(false);
      const item = {
        node: drop,
        quadIdx,
        u: 0.08 + Math.random() * 0.84,
        v: 0.08 + Math.random() * 0.8,
        speedV: 1.25 + Math.random() * 0.65,
      };
      this.positionDropInQuad(item);
      this.windowRainDrops.push(item);
    }

    // Sinkronkan warna jendela segera dengan fase waktu/cuaca saat ini
    this.lastStateKey = '';
  }

  /**
   * Gerakkan tetes hujan kecil strictly di dalam paralelogram kaca jendela (0 biaya saat cerah).
   */
  public updateWindowRain(delta: number) {
    if (!this.isWindowRaining || this.windowRainQuads.length === 0 || this.windowRainDrops.length === 0) {
      return;
    }
    const dt = delta / 1000;

    for (const d of this.windowRainDrops) {
      d.v += d.speedV * dt;
      d.u -= d.speedV * 0.14 * dt;
      if (d.v > 0.9 || d.u < 0.06) {
        d.u = 0.12 + Math.random() * 0.82;
        d.v = 0.06 + Math.random() * 0.15;
      }
      this.positionDropInQuad(d);
    }
  }

  /**
   * Method opsional untuk menambah sprite glow lampu hangat di koordinat world (x, y).
   * Non-interactive, BlendMode.ADD, depth tepat di atas tint overlay (di bawah HUD).
   */
  public addLampGlow(x: number, y: number, scale = 1, alpha = 0.22): Phaser.GameObjects.Image | null {
    if (this.destroyed || !this.scene.textures.exists(LAMP_GLOW_TEXTURE_KEY)) return null;
    const sprite = this.scene.add
      .image(x, y, LAMP_GLOW_TEXTURE_KEY)
      .setOrigin(0.5, 0.5)
      .setScale(scale)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(LAMP_GLOW_DEPTH)
      .setVisible(false);
    this.lampSprites.push({ sprite, baseAlpha: alpha });
    return sprite;
  }

  /**
   * Memasang preset lampu hangat untuk ruangan tertentu (jika tersedia di INTERIOR_LAMP_PRESETS).
   */
  public applyRoomPreset(locationId: LocationId) {
    if (this.destroyed) return;
    this.clearLampGlows();
    const points = INTERIOR_LAMP_PRESETS[locationId];
    if (!points || points.length === 0) return;
    for (const pt of points) {
      this.addLampGlow(pt.x, pt.y, pt.scale ?? 1.4, pt.alpha ?? 0.22);
    }
  }

  /**
   * Update atmosfer hanya saat fase waktu, status hujan, atau blackout berubah.
   */
  public update(input: AtmosphereInput, instant = false) {
    if (this.destroyed || !this.overlay) return;
    this.lastInput = input;

    if (!this.enabled) {
      this.overlay.setVisible(false);
      soundFX.setInteriorRainAmbience(false, true);
      return;
    }

    const phase: AtmospherePhase =
      this.previewOverride?.phase ?? getAtmospherePhaseFromHour(input.hour);
    const isRaining = this.previewOverride?.rain ?? input.isRaining;
    const isBlackout = Boolean(input.isRoomBlackout) && !this.previewOverride;

    const nextKey = `${phase}|${isRaining ? 1 : 0}|${isBlackout ? 1 : 0}`;
    if (nextKey === this.lastStateKey && !instant) {
      return;
    }
    this.lastStateKey = nextKey;

    const target = computeCombinedTint(phase, isRaining, isBlackout);

    // Toggle lampu hangat (hanya menyala saat sore, malam, dini hari, atau hujan; mati saat blackout)
    const showLamps =
      !isBlackout &&
      (phase === 'sore' || phase === 'malam' || phase === 'dini_hari' || isRaining);
    const lampMultiplier =
      phase === 'malam' || phase === 'dini_hari' ? 1 : phase === 'sore' ? 0.78 : 0.65;

    for (const item of this.lampSprites) {
      item.sprite.setVisible(showLamps);
      if (showLamps) {
        item.sprite.setAlpha(item.baseAlpha * lampMultiplier);
      }
    }

    // Update layer jendela terpisah sesuai waktu & cuaca di luar ruangan
    this.isWindowRaining = isRaining && Boolean(this.windowSprite);
    if (this.windowSprite) {
      if (phase === 'siang' && !isRaining) {
        this.windowSprite.clearTint().setVisible(false);
      } else {
        this.windowSprite.setVisible(true).setTint(computeWindowTint(phase, isRaining));
      }
    }
    for (const drop of this.windowRainDrops) {
      drop.node.setVisible(this.isWindowRaining);
    }

    // Hook audio hujan meredam di interior (hormati status mute global)
    soundFX.setInteriorRainAmbience(isRaining, true);

    this.stopTween();

    if (instant || !this.overlay.visible) {
      this.currentTint = { ...target };
      if (target.alpha <= 0.001) {
        this.overlay.setFillStyle(0x000000, 0).setVisible(false);
      } else {
        this.overlay
          .setVisible(true)
          .setFillStyle(rgbToHex(target.r, target.g, target.b), target.alpha);
      }
      return;
    }

    this.tweenProxy.r = this.currentTint.r;
    this.tweenProxy.g = this.currentTint.g;
    this.tweenProxy.b = this.currentTint.b;
    this.tweenProxy.alpha = this.currentTint.alpha;
    this.overlay.setVisible(true);

    this.activeTween = this.scene.tweens.add({
      targets: this.tweenProxy,
      r: target.r,
      g: target.g,
      b: target.b,
      alpha: target.alpha,
      duration: 320,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.destroyed || !this.overlay) return;
        this.overlay.setFillStyle(
          rgbToHex(this.tweenProxy.r, this.tweenProxy.g, this.tweenProxy.b),
          this.tweenProxy.alpha
        );
      },
      onComplete: () => {
        this.activeTween = null;
        if (this.destroyed || !this.overlay) return;
        this.currentTint = { ...target };
        if (target.alpha <= 0.001) {
          this.overlay.setVisible(false);
        }
      },
    });
  }

  public getPreviewOverride(): AtmospherePreviewOverride | null {
    return this.previewOverride;
  }

  public setPreviewOverride(override: AtmospherePreviewOverride | null) {
    if (this.destroyed) return;
    this.previewOverride = override;
    this.lastStateKey = '';
    this.update(this.lastInput, true);
    this.onPreviewChange?.(override);
  }

  private stopTween() {
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = null;
    }
  }

  private attachDevPreviewHelper() {
    const win = window as unknown as {
      __previewAtmosphere?: (override: AtmospherePreviewOverride | null) => void;
    };
    win.__previewAtmosphere = (override: AtmospherePreviewOverride | null) => {
      this.setPreviewOverride(override);
      if (override === null) {
        console.info('[InteriorAtmosphere] Preview dimatikan — kembali ke kondisi asli game.');
      } else {
        console.info('[InteriorAtmosphere] Preview aktif:', override);
      }
    };
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopTween();
    this.scene.scale?.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.clearLampGlows();
    this.clearWindowLayer();
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = null;
    }
    soundFX.setInteriorRainAmbience(false, true);

    if (import.meta.env.DEV) {
      const win = window as unknown as { __previewAtmosphere?: unknown };
      delete win.__previewAtmosphere;
    }
  }
}
