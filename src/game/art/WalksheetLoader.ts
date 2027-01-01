import type Phaser from 'phaser';
import type { CharacterAppearance } from '../types';

export type CardinalDir = 'down' | 'right' | 'up' | 'left';

export interface WalksheetDef {
  id: string;
  url: string;
  cols: number;
  rows: number;
  /** True for exact uniform transparent grids (e.g., 512x384 = 4x3 cells of 128x128) */
  uniformGrid?: boolean;
}

export interface NpcSpritesheetDef {
  id: string;
  textureKey: string;
  url: string;
  frameWidth: number;
  frameHeight: number;
}

export const NPC_SPRITESHEET_FRAME_W = 128;
export const NPC_SPRITESHEET_FRAME_H = 128;
export const NPC_WALK_ANIM_FPS = 7;

/**
 * 10 new transparent 4x3 NPC walk spritesheets (512x384 px, frameWidth: 128, frameHeight: 128).
 * Preloaded natively in Phaser via `this.load.spritesheet(...)`.
 * Note: NPC ID in npcs.json for Jessyln is `jessyln`, mapped cleanly to `jesslyn_walk.png`.
 */
export const NPC_SPRITESHEET_DEFS: Record<string, NpcSpritesheetDef> = {
  arfi: {
    id: 'arfi',
    textureKey: 'npc_sheet_arfi',
    url: '/assets/characters/npcs/arfi_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  bang_den: {
    id: 'bang_den',
    textureKey: 'npc_sheet_bang_den',
    url: '/assets/characters/npcs/bang_den_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  ferry: {
    id: 'ferry',
    textureKey: 'npc_sheet_ferry',
    url: '/assets/characters/npcs/ferry_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  gustavo: {
    id: 'gustavo',
    textureKey: 'npc_sheet_gustavo',
    url: '/assets/characters/npcs/gustavo_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  jessyln: {
    id: 'jessyln',
    textureKey: 'npc_sheet_jessyln',
    url: '/assets/characters/npcs/jesslyn_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  kang_epat: {
    id: 'kang_epat',
    textureKey: 'npc_sheet_kang_epat',
    url: '/assets/characters/npcs/kang_epat_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  lia: {
    id: 'lia',
    textureKey: 'npc_sheet_lia',
    url: '/assets/characters/npcs/lia_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pak_bambang: {
    id: 'pak_bambang',
    textureKey: 'npc_sheet_pak_bambang',
    url: '/assets/characters/npcs/pak_bambang_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  endang: {
    id: 'endang',
    textureKey: 'npc_sheet_endang',
    url: '/assets/characters/npcs/endang_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  gunawan: {
    id: 'gunawan',
    textureKey: 'npc_sheet_gunawan',
    url: '/assets/characters/npcs/gunawan_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pak_haji_dede: {
    id: 'pak_haji_dede',
    textureKey: 'npc_sheet_pak_haji_dede',
    url: '/assets/characters/npcs/pak_haji_dede_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pak_joko: {
    id: 'pak_joko',
    textureKey: 'npc_sheet_pak_joko',
    url: '/assets/characters/npcs/pak_joko_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  ci_popon: {
    id: 'ci_popon',
    textureKey: 'npc_sheet_ci_popon',
    url: '/assets/characters/npcs/ci_popon_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  kang_igap: {
    id: 'kang_igap',
    textureKey: 'npc_sheet_kang_igap',
    url: '/assets/characters/npcs/kang_igap_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  karin: {
    id: 'karin',
    textureKey: 'npc_sheet_karin',
    url: '/assets/characters/npcs/karin_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  dimas: {
    id: 'dimas',
    textureKey: 'npc_sheet_dimas',
    url: '/assets/characters/npcs/dimas_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  hendra: {
    id: 'hendra',
    textureKey: 'npc_sheet_hendra',
    url: '/assets/characters/npcs/hendra_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  tania: {
    id: 'tania',
    textureKey: 'npc_sheet_tania',
    url: '/assets/characters/npcs/tania_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  tegar: {
    id: 'tegar',
    textureKey: 'npc_sheet_tegar',
    url: '/assets/characters/npcs/tegar_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  rendi: {
    id: 'rendi',
    textureKey: 'npc_sheet_rendi',
    url: '/assets/characters/npcs/rendi_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  dinda: {
    id: 'dinda',
    textureKey: 'npc_sheet_dinda',
    url: '/assets/characters/npcs/dinda_walk.png?v=2',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  // Pasar Nawasena vendors & randomized citizen shoppers (4x3 transparent 512x384)
  pasar_bu_sari: {
    id: 'pasar_bu_sari',
    textureKey: 'npc_sheet_pasar_bu_sari',
    url: '/assets/characters/npcs/pasar_bu_sari_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pasar_kang_asep: {
    id: 'pasar_kang_asep',
    textureKey: 'npc_sheet_pasar_kang_asep',
    url: '/assets/characters/npcs/pasar_kang_asep_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pasar_koh_hendro: {
    id: 'pasar_koh_hendro',
    textureKey: 'npc_sheet_pasar_koh_hendro',
    url: '/assets/characters/npcs/pasar_koh_hendro_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pasar_mang_ujang: {
    id: 'pasar_mang_ujang',
    textureKey: 'npc_sheet_pasar_mang_ujang',
    url: '/assets/characters/npcs/pasar_mang_ujang_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pasar_ibu_belanja: {
    id: 'pasar_ibu_belanja',
    textureKey: 'npc_sheet_pasar_ibu_belanja',
    url: '/assets/characters/npcs/pasar_ibu_belanja_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
  pasar_bapak_santai: {
    id: 'pasar_bapak_santai',
    textureKey: 'npc_sheet_pasar_bapak_santai',
    url: '/assets/characters/npcs/pasar_bapak_santai_walk.png',
    frameWidth: NPC_SPRITESHEET_FRAME_W,
    frameHeight: NPC_SPRITESHEET_FRAME_H,
  },
};

export const NPC_SPRITESHEET_LIST: NpcSpritesheetDef[] = Object.values(NPC_SPRITESHEET_DEFS);

export function getNpcSpritesheetDef(id?: string | null): NpcSpritesheetDef | null {
  if (!id) return null;
  if (NPC_SPRITESHEET_DEFS[id]) return NPC_SPRITESHEET_DEFS[id];
  // Support alternate spelling alias just in case
  if (id === 'jesslyn') return NPC_SPRITESHEET_DEFS.jessyln;
  return null;
}

export function hasNpcSpritesheet(id?: string | null): boolean {
  return Boolean(getNpcSpritesheetDef(id));
}

export function getNpcWalkAnimKey(textureKey: string, dir: 'down' | 'right' | 'up'): string {
  return `${textureKey}_walk_${dir}`;
}

export function getNpcIdleFrame(dir: CardinalDir): number {
  if (dir === 'down') return 0;
  if (dir === 'up') return 8;
  return 4; // right & left (flipped right)
}

/**
 * Registry of 4x3 character walksheets (used by UI portraits in ChibiPreviewCanvas and
 * legacy NPCs Bu Retno, Dinda, Rendi in Phaser):
 * Row 0: Front / Down (4 walk frames)
 * Row 1: Side / Right (4 walk frames; mirrored via flipX for Left)
 * Row 2: Back / Up (4 walk frames)
 */
export const CUSTOM_WALKSHEETS: Record<string, WalksheetDef> = {
  player_cowok: {
    id: 'player_cowok',
    url: '/assets/aistudio/player_cowok_413e8056.png',
    cols: 4,
    rows: 3,
  },
  // Legacy NPC assets preserved untouched
  bu_retno: {
    id: 'bu_retno',
    url: '/assets/aistudio/bu_retno_3341d694.png',
    cols: 4,
    rows: 3,
  },
  rendi: {
    id: 'rendi',
    url: '/assets/characters/npcs/rendi_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  dinda: {
    id: 'dinda',
    url: '/assets/characters/npcs/dinda_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  // 10 new uniform 512x384 (128x128) NPC spritesheets (also powers dialogue & Smartphone portraits)
  arfi: {
    id: 'arfi',
    url: '/assets/characters/npcs/arfi_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  bang_den: {
    id: 'bang_den',
    url: '/assets/characters/npcs/bang_den_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  ferry: {
    id: 'ferry',
    url: '/assets/characters/npcs/ferry_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  gustavo: {
    id: 'gustavo',
    url: '/assets/characters/npcs/gustavo_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  jessyln: {
    id: 'jessyln',
    url: '/assets/characters/npcs/jesslyn_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  kang_epat: {
    id: 'kang_epat',
    url: '/assets/characters/npcs/kang_epat_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  lia: {
    id: 'lia',
    url: '/assets/characters/npcs/lia_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  pak_bambang: {
    id: 'pak_bambang',
    url: '/assets/characters/npcs/pak_bambang_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  endang: {
    id: 'endang',
    url: '/assets/characters/npcs/endang_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  gunawan: {
    id: 'gunawan',
    url: '/assets/characters/npcs/gunawan_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  pak_haji_dede: {
    id: 'pak_haji_dede',
    url: '/assets/characters/npcs/pak_haji_dede_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  pak_joko: {
    id: 'pak_joko',
    url: '/assets/characters/npcs/pak_joko_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  tegar: {
    id: 'tegar',
    url: '/assets/characters/npcs/tegar_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  hendra: {
    id: 'hendra',
    url: '/assets/characters/npcs/hendra_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  ci_popon: {
    id: 'ci_popon',
    url: '/assets/characters/npcs/ci_popon_walk.png',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  kang_igap: {
    id: 'kang_igap',
    url: '/assets/characters/npcs/kang_igap_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  karin: {
    id: 'karin',
    url: '/assets/characters/npcs/karin_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  dimas: {
    id: 'dimas',
    url: '/assets/characters/npcs/dimas_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
  tania: {
    id: 'tania',
    url: '/assets/characters/npcs/tania_walk.png?v=2',
    cols: 4,
    rows: 3,
    uniformGrid: true,
  },
};

export const WS_FRAME_W = 160;
export const WS_FRAME_H = 176;
const WS_TARGET_CHAR_H = 156;
const WS_FOOT_BASELINE_Y = 170;

export function getWalksheetTextureKey(id: string): string {
  return `walksheet_${id}`;
}

export function hasCustomWalksheet(id?: string | null): boolean {
  return Boolean(id && CUSTOM_WALKSHEETS[id]);
}

export function resolvePlayerWalksheetId(appearance: CharacterAppearance): string | null {
  if (appearance.gender === 'cowok' && appearance.useCustomSprite !== false) {
    return 'player_cowok';
  }
  return null;
}

interface ProcessedWalksheet {
  sheetCanvas: HTMLCanvasElement;
  frames: HTMLCanvasElement[]; // 12 individual normalized frames (row * 4 + col)
}

const processedWalksheets = new Map<string, ProcessedWalksheet>();
const inflightLoads = new Map<string, Promise<ProcessedWalksheet | null>>();

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function isNearWhiteOpaque(data: Uint8ClampedArray, idx: number): boolean {
  const r = data[idx];
  const g = data[idx + 1];
  const b = data[idx + 2];
  const a = data[idx + 3];
  return a > 200 && r > 236 && g > 236 && b > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 20;
}

function findInkSpans(counts: Int32Array, minGap: number, minSpanWidth: number): [number, number][] {
  const raw: [number, number][] = [];
  let inSpan = false;
  let start = 0;

  for (let i = 0; i < counts.length; i++) {
    if (counts[i] > 0 && !inSpan) {
      inSpan = true;
      start = i;
    } else if (counts[i] === 0 && inSpan) {
      inSpan = false;
      raw.push([start, i - 1]);
    }
  }
  if (inSpan) {
    raw.push([start, counts.length - 1]);
  }

  // Merge tiny internal gaps (e.g., thin gaps between limbs or accessories)
  const merged: [number, number][] = [];
  for (const span of raw) {
    if (merged.length > 0 && span[0] - merged[merged.length - 1][1] < minGap) {
      merged[merged.length - 1][1] = span[1];
    } else {
      merged.push([span[0], span[1]]);
    }
  }

  return merged.filter(([a, b]) => b - a + 1 >= minSpanWidth);
}

/**
 * Dynamically detects exact sprite bounding boxes for every (row, col) cell using
 * ink-projection spans (handles arbitrary outer margins and non-uniform column spacing
 * cleanly without ever slicing through characters!).
 */
function detectSpriteBoxes(img: HTMLImageElement, cols: number, rows: number): Rect[] {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;

  // Fast 2x downsampled probe canvas for ultra-clean gutter detection
  const probeScale = Math.min(1, 1200 / Math.max(natW, natH));
  const pw = Math.max(1, Math.round(natW * probeScale));
  const ph = Math.max(1, Math.round(natH * probeScale));

  const probe = document.createElement('canvas');
  probe.width = pw;
  probe.height = ph;
  const pctx = probe.getContext('2d', { willReadFrequently: true })!;
  pctx.drawImage(img, 0, 0, pw, ph);

  const imgData = pctx.getImageData(0, 0, pw, ph);
  const data = imgData.data;

  // Detect whether the sheet uses opaque white background or native transparent alpha
  const corners = [0, (pw - 1) * 4, (ph - 1) * pw * 4, ((ph - 1) * pw + (pw - 1)) * 4];
  const hasOpaqueWhiteBg = corners.some((idx) => isNearWhiteOpaque(data, idx));

  const isInk = (idx: number) => {
    const a = data[idx + 3];
    if (a < 24) return false;
    if (hasOpaqueWhiteBg) {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (r > 236 && g > 236 && b > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 22) {
        return false;
      }
    }
    return true;
  };

  // 1) Detect horizontal row bands
  const rowCounts = new Int32Array(ph);
  for (let y = 0; y < ph; y++) {
    let c = 0;
    for (let x = 0; x < pw; x++) {
      if (isInk((y * pw + x) * 4)) c++;
    }
    rowCounts[y] = c;
  }

  let rowSpans = findInkSpans(rowCounts, Math.max(8, Math.round(ph * 0.015)), Math.round(ph * 0.08));
  if (rowSpans.length !== rows) {
    // Fallback to uniform row bands only if ink projection didn't match expected row count
    rowSpans = [];
    for (let r = 0; r < rows; r++) {
      rowSpans.push([Math.round((r * ph) / rows), Math.round(((r + 1) * ph) / rows) - 1]);
    }
  }

  // Global column spans as fallback in case a specific row has merged/split spans
  const globalColCounts = new Int32Array(pw);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      if (isInk((y * pw + x) * 4)) globalColCounts[x]++;
    }
  }
  const globalColSpans = findInkSpans(
    globalColCounts,
    Math.max(10, Math.round(pw * 0.016)),
    Math.round(pw * 0.04)
  );

  // 2) For each row band, detect its exact 4 column spans independently
  const boxes: Rect[] = [];
  const invScale = 1 / probeScale;
  const padNat = 8;

  for (let r = 0; r < rows; r++) {
    const [ry0, ry1] = rowSpans[r];
    const colCounts = new Int32Array(pw);
    for (let y = ry0; y <= ry1; y++) {
      for (let x = 0; x < pw; x++) {
        if (isInk((y * pw + x) * 4)) colCounts[x]++;
      }
    }

    let colSpans = findInkSpans(
      colCounts,
      Math.max(10, Math.round(pw * 0.016)),
      Math.round(pw * 0.04)
    );
    if (colSpans.length !== cols) {
      if (globalColSpans.length === cols) {
        colSpans = globalColSpans;
      } else {
        colSpans = [];
        for (let c = 0; c < cols; c++) {
          colSpans.push([Math.round((c * pw) / cols), Math.round(((c + 1) * pw) / cols) - 1]);
        }
      }
    }

    for (let c = 0; c < cols; c++) {
      const [cx0, cx1] = colSpans[c];

      // Convert probe bounds back to native pixels with safe padding that never crosses into neighbors
      const prevRightNat = c > 0 ? Math.floor(((colSpans[c - 1][1] + cx0) / 2) * invScale) : 0;
      const nextLeftNat =
        c < cols - 1 ? Math.ceil(((cx1 + colSpans[c + 1][0]) / 2) * invScale) : natW;
      const prevBottomNat = r > 0 ? Math.floor(((rowSpans[r - 1][1] + ry0) / 2) * invScale) : 0;
      const nextTopNat =
        r < rows - 1 ? Math.ceil(((ry1 + rowSpans[r + 1][0]) / 2) * invScale) : natH;

      const x0 = Math.max(prevRightNat, Math.floor(cx0 * invScale) - padNat);
      const x1 = Math.min(nextLeftNat, Math.ceil((cx1 + 1) * invScale) + padNat);
      const y0 = Math.max(prevBottomNat, Math.floor(ry0 * invScale) - padNat);
      const y1 = Math.min(nextTopNat, Math.ceil((ry1 + 1) * invScale) + padNat);

      boxes.push({
        x: x0,
        y: y0,
        w: Math.max(1, x1 - x0),
        h: Math.max(1, y1 - y0),
      });
    }
  }

  return boxes;
}

interface CleanedCell {
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  headCenterX: number;
}

/**
 * Extracts a single sprite at crisp resolution, preserves native PNG alpha if already
 * transparent (or removes opaque white background cleanly via BFS flood-fill), and
 * measures exact tight bounds + head-center X so walk frames never wobble horizontally.
 */
function extractCleanSprite(img: HTMLImageElement, box: Rect, workScale: number): CleanedCell {
  const workW = Math.max(1, Math.round(box.w * workScale));
  const workH = Math.max(1, Math.round(box.h * workScale));

  const work = document.createElement('canvas');
  work.width = workW;
  work.height = workH;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, workW, workH);

  const imgData = ctx.getImageData(0, 0, workW, workH);
  const data = imgData.data;

  // Only run white-background BFS removal if corners are actually opaque white!
  // Native transparent PNGs keep their exact pristine anti-aliased alpha untouched.
  const corners = [0, (workW - 1) * 4, (workH - 1) * workW * 4, ((workH - 1) * workW + (workW - 1)) * 4];
  const needsWhiteFloodRemove = corners.some((idx) => isNearWhiteOpaque(data, idx));

  if (needsWhiteFloodRemove) {
    const isBgPixel = (idx: number) => {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 24) return true;
      return r > 234 && g > 234 && b > 234 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
    };

    const visited = new Uint8Array(workW * workH);
    const queue = new Int32Array(workW * workH);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (px: number, py: number) => {
      if (px < 0 || py < 0 || px >= workW || py >= workH) return;
      const p = py * workW + px;
      if (visited[p]) return;
      if (isBgPixel(p * 4)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < workW; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, workH - 1);
    }
    for (let y = 0; y < workH; y++) {
      tryEnqueue(0, y);
      tryEnqueue(workW - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const px = p % workW;
      const py = (p - px) / workW;
      data[p * 4 + 3] = 0;
      if (px > 0) tryEnqueue(px - 1, py);
      if (px + 1 < workW) tryEnqueue(px + 1, py);
      if (py > 0) tryEnqueue(px, py - 1);
      if (py + 1 < workH) tryEnqueue(px, py + 1);
    }

    // Soft 1px fringe de-halo on border pixels touching removed white background
    for (let y = 1; y < workH - 1; y++) {
      for (let x = 1; x < workW - 1; x++) {
        const p = y * workW + x;
        if (visited[p]) continue;
        const touchesBg =
          visited[p - 1] || visited[p + 1] || visited[p - workW] || visited[p + workW];
        if (touchesBg) {
          const i = p * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (lum > 210) {
            data[i + 3] = Math.round(data[i + 3] * Math.max(0, (244 - lum) / 36));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Measure tight non-transparent bounding box
  let minX = workW;
  let minY = workH;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < workH; y++) {
    for (let x = 0; x < workW; x++) {
      if (data[(y * workW + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      canvas: work,
      minX: 0,
      minY: 0,
      maxX: workW - 1,
      maxY: workH - 1,
      headCenterX: workW / 2,
    };
  }

  // Compute horizontal center of the head/upper-body region (top 40% of character)
  // so side-profile leg strides stay rock-steady under the head!
  const upperCutoffY = minY + Math.round((maxY - minY) * 0.4);
  let sumX = 0;
  let count = 0;
  for (let y = minY; y <= upperCutoffY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * workW + x) * 4 + 3] > 40) {
        sumX += x;
        count += 1;
      }
    }
  }
  const headCenterX = count > 0 ? sumX / count : (minX + maxX) / 2;

  return { canvas: work, minX, minY, maxX, maxY, headCenterX };
}

function buildUniformGridBoxes(img: HTMLImageElement, cols: number, rows: number): Rect[] {
  const cellW = Math.floor(img.naturalWidth / cols);
  const cellH = Math.floor(img.naturalHeight / rows);
  const boxes: Rect[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      boxes.push({
        x: c * cellW,
        y: r * cellH,
        w: cellW,
        h: cellH,
      });
    }
  }
  return boxes;
}

function buildNormalizedWalksheet(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  uniformGrid = false
): ProcessedWalksheet {
  const boxes = uniformGrid
    ? buildUniformGridBoxes(img, cols, rows)
    : detectSpriteBoxes(img, cols, rows);
  const maxBoxDim = boxes.reduce((m, b) => Math.max(m, b.w, b.h), 1);
  const uniformWorkScale = Math.min(1, 360 / maxBoxDim);

  const cleanedCells: CleanedCell[] = [];
  let maxCharH = 1;
  let maxCharW = 1;

  for (let i = 0; i < boxes.length; i++) {
    const cell = extractCleanSprite(img, boxes[i], uniformWorkScale);
    cleanedCells.push(cell);
    maxCharH = Math.max(maxCharH, cell.maxY - cell.minY + 1);
    maxCharW = Math.max(maxCharW, cell.maxX - cell.minX + 1);
  }

  // Uniform scale across all 12 frames so character size stays 100% consistent across directions
  const uniformScale = Math.min(WS_TARGET_CHAR_H / maxCharH, (WS_FRAME_W - 16) / maxCharW);

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = WS_FRAME_W * cols;
  sheetCanvas.height = WS_FRAME_H * rows;
  const sctx = sheetCanvas.getContext('2d')!;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';

  const frames: HTMLCanvasElement[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cleanedCells[r * cols + c];
      const cw = cell.maxX - cell.minX + 1;
      const ch = cell.maxY - cell.minY + 1;
      // Keep every direction/frame consistent in height (prevents side-profile frames from shrinking)
      const frameScale = Math.min(
        WS_TARGET_CHAR_H / Math.max(1, ch),
        (WS_FRAME_W - 12) / Math.max(1, cw)
      );
      const drawW = cw * frameScale;
      const drawH = ch * frameScale;

      // Align head center horizontally to frame center and feet bottom to WS_FOOT_BASELINE_Y
      const headOffsetInCrop = (cell.headCenterX - cell.minX) * frameScale;
      let dx = WS_FRAME_W / 2 - headOffsetInCrop;
      dx = Math.max(4, Math.min(WS_FRAME_W - drawW - 4, dx));
      const dy = WS_FOOT_BASELINE_Y - drawH;

      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = WS_FRAME_W;
      frameCanvas.height = WS_FRAME_H;
      const fctx = frameCanvas.getContext('2d')!;
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = 'high';
      fctx.drawImage(cell.canvas, cell.minX, cell.minY, cw, ch, dx, dy, drawW, drawH);

      frames.push(frameCanvas);
      sctx.drawImage(frameCanvas, c * WS_FRAME_W, r * WS_FRAME_H);
    }
  }

  return { sheetCanvas, frames };
}

export async function loadProcessedWalksheet(id: string): Promise<ProcessedWalksheet | null> {
  const def = CUSTOM_WALKSHEETS[id];
  if (!def) return null;

  const cached = processedWalksheets.get(id);
  if (cached) return cached;

  let inflight = inflightLoads.get(id);
  if (!inflight) {
    inflight = (async () => {
      try {
        const img = await loadImageElement(def.url);
        const processed = buildNormalizedWalksheet(img, def.cols, def.rows, Boolean(def.uniformGrid));
        processedWalksheets.set(id, processed);
        return processed;
      } catch (err) {
        console.warn(`Gagal memuat walksheet ${id}:`, err);
        return null;
      } finally {
        inflightLoads.delete(id);
      }
    })();
    inflightLoads.set(id, inflight);
  }
  return inflight;
}

/**
 * Registers legacy custom 4x3 character walksheets (Bu Retno, Dinda, Rendi, etc.) as 12-frame
 * Phaser canvas textures. The 10 new 128x128 NPC spritesheets are preloaded natively via
 * Phaser's `this.load.spritesheet(...)` in IsoWorldScene.preload().
 */
export async function ensureCustomWalksheets(scene: Phaser.Scene): Promise<void> {
  const ids = Object.keys(CUSTOM_WALKSHEETS).filter((id) => !NPC_SPRITESHEET_DEFS[id]);
  await Promise.all(
    ids.map(async (id) => {
      const texKey = getWalksheetTextureKey(id);
      if (scene.textures.exists(texKey)) return;
      const processed = await loadProcessedWalksheet(id);
      if (!processed || !scene.sys || scene.textures.exists(texKey)) return;

      const tex = scene.textures.addCanvas(texKey, processed.sheetCanvas);
      if (!tex) return;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          tex.add(r * 4 + c, 0, c * WS_FRAME_W, r * WS_FRAME_H, WS_FRAME_W, WS_FRAME_H);
        }
      }
    })
  );
}

/**
 * Draws a single transparent, normalized frame of a custom walksheet onto any HTML canvas
 * (used by CharacterCreator, NPC dialogues, and Smartphone Kontak/Wasap portraits).
 */
export function drawWalksheetFrameToCanvas(
  canvas: HTMLCanvasElement,
  id: string,
  dir: CardinalDir = 'down',
  walkCol = 0,
  showShadow = true
): boolean {
  const processed = processedWalksheets.get(id);
  if (!processed) return false;

  const row = dir === 'down' ? 0 : dir === 'up' ? 2 : 1;
  const col = ((walkCol % 4) + 4) % 4;
  const frameCanvas = processed.frames[row * 4 + col];
  if (!frameCanvas) return false;

  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (showShadow) {
    ctx.save();
    ctx.fillStyle = 'rgba(74, 49, 35, 0.16)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 7, w * 0.22, Math.max(4, h * 0.04), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const scale = Math.min((w - 4) / WS_FRAME_W, (h - 4) / WS_FRAME_H);
  const drawW = WS_FRAME_W * scale;
  const drawH = WS_FRAME_H * scale;
  const dx = (w - drawW) / 2;
  const dy = h - drawH - 2;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (dir === 'left') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(frameCanvas, w - dx - drawW, dy, drawW, drawH);
  } else {
    ctx.drawImage(frameCanvas, dx, dy, drawW, drawH);
  }
  ctx.restore();
  return true;
}
