import type Phaser from 'phaser';
import { shouldCapDprToOne } from '../../utils/browserEnv';

export interface MapAssetDef {
  key: string;
  url: string;
  maxSize: number;
  clearEnclosedWhite?: boolean;
}

/**
 * Active room upgrade overlays preloaded at gameplay startup.
 */
export const ROOM_UPGRADE_ASSET_DEFS: MapAssetDef[] = [
  { key: 'upgrade_bed_lv2', url: '/assets/interiors/upgrade_bed_lv2.jpg', maxSize: 420 },
  { key: 'upgrade_bed_lv3', url: '/assets/interiors/upgrade_bed_lv3.jpg', maxSize: 440 },
  { key: 'upgrade_laptop_lv2', url: '/assets/interiors/upgrade_laptop_lv2.jpg', maxSize: 320, clearEnclosedWhite: true },
  { key: 'upgrade_laptop_lv3', url: '/assets/interiors/upgrade_laptop_lv3.jpg', maxSize: 380, clearEnclosedWhite: true },
  { key: 'kos2_desk_pro', url: '/assets/interiors/kos2_desk_pro.jpg', maxSize: 400, clearEnclosedWhite: true },
];

/**
 * Legacy standalone building/prop PNGs kept for lazy-loading ONLY if a map's
 * `customSprites` array explicitly references one of these texture keys.
 */
export const LEGACY_MAP_ASSET_DEFS: MapAssetDef[] = [
  { key: 'bldg_kos_bu_retno', url: '/assets/aistudio/kos_bu_retno_dc656cb2.png', maxSize: 512 },
  { key: 'bldg_kos_mewah', url: '/assets/aistudio/kos_mewah_bd7665ec.png', maxSize: 540 },
  { key: 'bldg_warteg', url: '/assets/aistudio/warteg_9fd88e42.png', maxSize: 440 },
  { key: 'bldg_kafe', url: '/assets/aistudio/kafe_22f4901e.png', maxSize: 480 },
  { key: 'bldg_kampus', url: '/assets/aistudio/kampus_ab2e4c00.png', maxSize: 640 },
  { key: 'bldg_masjid_jami', url: '/assets/aistudio/masjid_jami_2d6ec07b.png', maxSize: 520 },
  { key: 'bldg_toko_serba_ada', url: '/assets/aistudio/toko_serba_ada_f4b755bd.png', maxSize: 480 },
  { key: 'bldg_klinik_24_jam', url: '/assets/aistudio/klinik_24_jam_b8bbfda3.png', maxSize: 480 },
  { key: 'bldg_taman', url: '/assets/aistudio/taman_aa6b394e.png', maxSize: 520 },
  { key: 'prop_pohon', url: '/assets/aistudio/prop_pohon_d18979b0.png', maxSize: 280 },
  { key: 'prop_lampu', url: '/assets/aistudio/prop_lampu_e3e13b31.png', maxSize: 260 },
  { key: 'prop_motor', url: '/assets/aistudio/prop_motor_0ecfdc42.png', maxSize: 220 },
  { key: 'toko_duren', url: '/assets/sprites/toko_duren.png', maxSize: 440 },
  { key: 'durian_pickup', url: '/assets/sprites/durian_pickup.png', maxSize: 160 },
];

export const MAP_ASSET_DEFS: MapAssetDef[] = [
  ...ROOM_UPGRADE_ASSET_DEFS,
  ...LEGACY_MAP_ASSET_DEFS,
];

const processedCache = new Map<string, HTMLCanvasElement>();
const propBaseOriginXCache = new Map<string, number>();

/**
 * Computes the exact horizontal center (0..1) of opaque pixels near the bottom base
 * of a tightly cropped prop sprite, ensuring tall curved lamp posts & utility poles
 * anchor their Y-sort depth, shadow, and base collision directly on the pole base.
 */
function computeSpriteBaseOriginX(canvas: HTMLCanvasElement): number {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 2 || h <= 2) return 0.5;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0.5;
  const bandH = Math.max(4, Math.round(h * 0.1));
  const y0 = Math.max(0, h - bandH);
  const data = ctx.getImageData(0, y0, w, h - y0).data;
  let minX = w;
  let maxX = -1;
  for (let py = 0; py < h - y0; py++) {
    for (let px = 0; px < w; px++) {
      if (data[(py * w + px) * 4 + 3] > 48) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
      }
    }
  }
  if (maxX < minX) return 0.5;
  return Math.max(0.08, Math.min(0.92, (minX + maxX) * 0.5 / w));
}

export function getSpriteBaseOriginX(textureKey: string): number {
  return propBaseOriginXCache.get(textureKey) ?? 0.5;
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

/**
 * Cleans outer white background (only if corners are opaque white) via border flood-fill
 * with gentle anti-aliased edge feathering, then tightly crops transparent margins so
 * bottom-center (0.5, 1) anchoring aligns accurately with ground Y-sorting!
 */
function processSpriteCanvas(
  img: HTMLImageElement,
  maxSize: number,
  clearEnclosedWhite = false
): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Check if border corners are opaque near-white (needs chroma-border flood-fill)
  const isNearWhiteOpaque = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    return a > 200 && r > 236 && g > 236 && b > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 18;
  };

  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
  const needsFloodRemove = corners.some((idx) => isNearWhiteOpaque(idx));

  if (needsFloodRemove) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (px: number, py: number) => {
      if (px < 0 || py < 0 || px >= w || py >= h) return;
      const p = py * w + px;
      if (visited[p]) return;
      const i = p * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 25 || (r > 234 && g > 234 && b > 234 && Math.max(r, g, b) - Math.min(r, g, b) < 22)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      tryEnqueue(0, y);
      tryEnqueue(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const px = p % w;
      const py = (p - px) / w;
      data[p * 4 + 3] = 0;

      if (px > 0) tryEnqueue(px - 1, py);
      if (px + 1 < w) tryEnqueue(px + 1, py);
      if (py > 0) tryEnqueue(px, py - 1);
      if (py + 1 < h) tryEnqueue(px, py + 1);
    }

    if (clearEnclosedWhite) {
      const seenGap = new Uint8Array(w * h);
      const gapQueue = new Int32Array(w * h);
      const isPureGapWhite = (i: number) => {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        return r >= 242 && g >= 242 && b >= 242 && Math.max(r, g, b) - Math.min(r, g, b) <= 8;
      };
      const isNearWhite = (i: number) => {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        return r >= 232 && g >= 232 && b >= 232 && Math.max(r, g, b) - Math.min(r, g, b) <= 18;
      };
      for (let y = 2; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const start = y * w + x;
          if (visited[start] || seenGap[start] || !isPureGapWhite(start * 4)) continue;
          let gHead = 0;
          let gTail = 0;
          seenGap[start] = 1;
          gapQueue[gTail++] = start;
          while (gHead < gTail) {
            const p = gapQueue[gHead++];
            const px = p % w;
            const py = (p - px) / w;
            const neighbors = [
              px > 0 ? p - 1 : -1,
              px + 1 < w ? p + 1 : -1,
              py > 1 ? p - w : -1,
              py + 1 < h ? p + w : -1,
            ];
            for (const np of neighbors) {
              if (np < 0 || visited[np] || seenGap[np]) continue;
              if (isNearWhite(np * 4)) {
                seenGap[np] = 1;
                gapQueue[gTail++] = np;
              }
            }
          }
          if (gTail >= 8) {
            for (let k = 0; k < gTail; k++) {
              const gp = gapQueue[k];
              visited[gp] = 1;
              data[gp * 4 + 3] = 0;
            }
          }
        }
      }
    }

    // Softly feather 1px fringe pixels directly adjacent to removed white background
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (visited[p]) continue;
        const touchesBg =
          visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
        if (touchesBg) {
          const i = p * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (lum > 215) {
            data[i + 3] = Math.round(data[i + 3] * Math.max(0, (245 - lum) / 35));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Tightly crop non-transparent pixels so bottom-center origin (0.5, 1) sits directly on the ground base
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return work;

  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, cx0, cy0, cw, ch, 0, 0, cw, ch);
  return cropped;
}

interface PropSheetCellDef {
  key: string;
  col: number;
  row: number;
  maxSize: number;
  keepUpperWhite?: boolean;
}

interface PropSheetDef {
  url: string;
  cols: number;
  rows: number;
  cells: PropSheetCellDef[];
}

export const INTERIOR_PROP_SHEETS: PropSheetDef[] = [
  {
    url: '/assets/interiors/props_kampus_kafe.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_campus_desk', col: 0, row: 0, maxSize: 320 },
      { key: 'prop_campus_chair_dl', col: 1, row: 0, maxSize: 260 },
      { key: 'prop_cafe_table', col: 0, row: 1, maxSize: 280 },
      { key: 'prop_cafe_chair_dl', col: 1, row: 1, maxSize: 260 },
    ],
  },
  {
    url: '/assets/interiors/props_warteg_warkop.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_bench_warteg', col: 0, row: 0, maxSize: 380 },
      { key: 'prop_bench_warkop', col: 1, row: 0, maxSize: 380 },
      { key: 'prop_kerupuk_table', col: 0, row: 1, maxSize: 300, keepUpperWhite: true },
      { key: 'prop_warkop_table', col: 1, row: 1, maxSize: 320 },
    ],
  },
  {
    url: '/assets/bg/prop_lab_pc_desk.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'prop_lab_pc_desk', col: 0, row: 0, maxSize: 340, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/bg/prop_tata_boga.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_boga_island', col: 0, row: 0, maxSize: 340, keepUpperWhite: true },
      { key: 'prop_boga_baking', col: 1, row: 0, maxSize: 320, keepUpperWhite: true },
      { key: 'prop_boga_table', col: 0, row: 1, maxSize: 320, keepUpperWhite: true },
      { key: 'prop_boga_stool', col: 1, row: 1, maxSize: 240 },
    ],
  },
  {
    url: '/assets/bg/prop_seni.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_seni_easel', col: 0, row: 0, maxSize: 300, keepUpperWhite: true },
      { key: 'prop_seni_table', col: 1, row: 0, maxSize: 320, keepUpperWhite: true },
      { key: 'prop_seni_sculpt', col: 0, row: 1, maxSize: 280 },
      { key: 'prop_seni_stool', col: 1, row: 1, maxSize: 240 },
    ],
  },
  {
    url: '/assets/interiors/kos1_furniture_sheet1.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'kos1_bed', col: 0, row: 0, maxSize: 420, keepUpperWhite: true },
      { key: 'kos1_wardrobe', col: 1, row: 0, maxSize: 360 },
      { key: 'kos1_desk', col: 0, row: 1, maxSize: 360 },
      { key: 'kos1_fan', col: 1, row: 1, maxSize: 280 },
    ],
  },
  {
    url: '/assets/interiors/kos1_furniture_sheet2.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'kos1_chair', col: 0, row: 0, maxSize: 260 },
      { key: 'kos1_plant', col: 1, row: 0, maxSize: 280 },
      { key: 'kos1_rug', col: 0, row: 1, maxSize: 380 },
      { key: 'kos1_bookshelf', col: 1, row: 1, maxSize: 320, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/interiors/kos2_furniture_sheet.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'kos2_bed', col: 0, row: 0, maxSize: 440, keepUpperWhite: true },
      { key: 'kos2_wardrobe', col: 1, row: 0, maxSize: 380, keepUpperWhite: true },
      { key: 'kos2_desk', col: 0, row: 1, maxSize: 380 },
    ],
  },
  {
    url: '/assets/interiors/kos3_furniture_sheet.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'kos3_bed', col: 0, row: 0, maxSize: 460, keepUpperWhite: true },
      { key: 'kos3_workstation', col: 1, row: 0, maxSize: 420, keepUpperWhite: true },
      { key: 'kos3_sofa', col: 1, row: 1, maxSize: 400, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/interiors/kos2_chair_back.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'kos2_chair', col: 0, row: 0, maxSize: 280 },
    ],
  },
  {
    url: '/assets/interiors/kos3_chair_back.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'kos3_chair', col: 0, row: 0, maxSize: 280 },
    ],
  },
  {
    url: '/assets/interiors/prop_kos2_coffee_table.png',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'prop_kos2_coffee_table', col: 0, row: 0, maxSize: 300 },
    ],
  },
  {
    url: '/assets/interiors/prop_kos3_coffee_table.png',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'prop_kos3_coffee_table', col: 0, row: 0, maxSize: 300 },
    ],
  },
  {
    url: '/assets/maps/pasar_buildings_sheet1.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'pasar_bldg_sayur', col: 0, row: 0, maxSize: 420 },
      { key: 'pasar_bldg_ayam', col: 1, row: 0, maxSize: 420 },
      { key: 'pasar_bldg_sembako', col: 0, row: 1, maxSize: 420 },
      { key: 'pasar_bldg_nasgor', col: 1, row: 1, maxSize: 360 },
    ],
  },
  {
    url: '/assets/maps/pasar_buildings_sheet2.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'pasar_bldg_loak', col: 0, row: 0, maxSize: 420 },
      { key: 'pasar_bldg_baju', col: 1, row: 0, maxSize: 420 },
      { key: 'pasar_bldg_perabot', col: 0, row: 1, maxSize: 440 },
      { key: 'pasar_bldg_gate', col: 1, row: 1, maxSize: 420 },
    ],
  },
  {
    url: '/assets/interiors/props_nawa_office_1.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_nawa_reception', col: 0, row: 0, maxSize: 380, keepUpperWhite: true },
      { key: 'prop_nawa_workdesk', col: 1, row: 0, maxSize: 340 },
      { key: 'prop_nawa_bossdesk', col: 0, row: 1, maxSize: 400 },
      { key: 'prop_nawa_pantry', col: 1, row: 1, maxSize: 340, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/interiors/props_nawa_office_2.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_nawa_sofa', col: 0, row: 0, maxSize: 340 },
      { key: 'prop_nawa_bosschair', col: 1, row: 0, maxSize: 280 },
      { key: 'prop_nawa_table', col: 0, row: 1, maxSize: 300 },
      { key: 'prop_nawa_printer', col: 1, row: 1, maxSize: 320, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/maps/props_outdoor_poles.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_lamp_modern_r', col: 0, row: 0, maxSize: 320 },
      { key: 'prop_lamp_modern_l', col: 1, row: 0, maxSize: 320 },
      { key: 'prop_lamp_classic', col: 0, row: 1, maxSize: 320, keepUpperWhite: true },
      { key: 'prop_tiang_listrik', col: 1, row: 1, maxSize: 340 },
    ],
  },
  {
    url: '/assets/maps/props_kantor_nature.jpg',
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_pohon_rimbun_a', col: 0, row: 0, maxSize: 380 },
      { key: 'prop_pohon_rimbun_b', col: 1, row: 0, maxSize: 380 },
      { key: 'prop_pot_palem', col: 0, row: 1, maxSize: 240 },
      { key: 'prop_pot_semak', col: 1, row: 1, maxSize: 220 },
    ],
  },
  {
    url: '/assets/maps/bldg_kantin_kantor.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'bldg_kantin_kantor', col: 0, row: 0, maxSize: 480, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/maps/bldg_warteg_joko.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'bldg_warteg_joko', col: 0, row: 0, maxSize: 480, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/maps/bldg_warkop_den.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'bldg_warkop_den', col: 0, row: 0, maxSize: 480, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/maps/bldg_warung_madura.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'bldg_warung_madura', col: 0, row: 0, maxSize: 480, keepUpperWhite: true },
    ],
  },
  {
    url: '/assets/maps/bldg_klinik_24jam.jpg',
    cols: 1,
    rows: 1,
    cells: [
      { key: 'bldg_klinik_24jam', col: 0, row: 0, maxSize: 480, keepUpperWhite: true },
    ],
  },
];

/**
 * Slices a cell from a white-background 2x2 illustrated prop sheet, removes outer white
 * background AND enclosed pure-white gaps between furniture legs/rungs, then tightly crops
 * so bottom-center (0.5, 1) aligns accurately with floor Y-sorting.
 */
function processPropCellCanvas(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxSize: number,
  keepUpperWhite = false
): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgWhite = (i: number) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    return a < 25 || (r > 232 && g > 232 && b > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 22);
  };

  const tryEnqueue = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= w || py >= h) return;
    const p = py * w + px;
    if (visited[p]) return;
    if (isBgWhite(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    data[p * 4 + 3] = 0;
    if (px > 0) tryEnqueue(px - 1, py);
    if (px + 1 < w) tryEnqueue(px + 1, py);
    if (py > 0) tryEnqueue(px, py - 1);
    if (py + 1 < h) tryEnqueue(px, py + 1);
  }

  // Also clear enclosed pure-white gaps between furniture legs, rungs & stretchers
  const seenGap = new Uint8Array(w * h);
  const gapQueue = new Int32Array(w * h);
  const minGapY = keepUpperWhite ? Math.round(h * 0.52) : 2;
  const isPureGapWhite = (i: number) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    return r >= 240 && g >= 240 && b >= 240 && Math.max(r, g, b) - Math.min(r, g, b) <= 10;
  };

  for (let y = minGapY; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const start = y * w + x;
      if (visited[start] || seenGap[start] || !isPureGapWhite(start * 4)) continue;
      let gHead = 0;
      let gTail = 0;
      seenGap[start] = 1;
      gapQueue[gTail++] = start;
      while (gHead < gTail) {
        const p = gapQueue[gHead++];
        const px = p % w;
        const py = (p - px) / w;
        const neighbors = [
          px > 0 ? p - 1 : -1,
          px + 1 < w ? p + 1 : -1,
          py > minGapY ? p - w : -1,
          py + 1 < h ? p + w : -1,
        ];
        for (const np of neighbors) {
          if (np < 0 || visited[np] || seenGap[np]) continue;
          if (isBgWhite(np * 4)) {
            seenGap[np] = 1;
            gapQueue[gTail++] = np;
          }
        }
      }
      if (gTail >= 10) {
        for (let k = 0; k < gTail; k++) {
          const gp = gapQueue[k];
          visited[gp] = 1;
          data[gp * 4 + 3] = 0;
        }
      }
    }
  }

  // Softly feather 1px light fringe adjacent to removed white background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (visited[p]) continue;
      const touchesBg = visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
      if (touchesBg) {
        const i = p * 4;
        const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (lum > 215) {
          data[i + 3] = Math.round(data[i + 3] * Math.max(0, (245 - lum) / 35));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tightly crop non-transparent pixels so bottom-center (0.5, 1) rests cleanly on the floor
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return work;

  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, cx0, cy0, cw, ch, 0, 0, cw, ch);
  return cropped;
}

const inFlightMapLoads = new Map<string, Promise<void>>();
const inFlightSheetLoads = new Map<string, Promise<void>>();
const inFlightBgLoads = new Map<string, Promise<void>>();

async function loadMapAssetDef(scene: Phaser.Scene, def: MapAssetDef): Promise<void> {
  if (scene.textures.exists(def.key)) return;
  let pending = inFlightMapLoads.get(def.key);
  if (!pending) {
    pending = (async () => {
      try {
        let canvas = processedCache.get(def.key);
        if (!canvas) {
          const img = await loadImageElement(def.url);
          canvas = processSpriteCanvas(img, def.maxSize, Boolean(def.clearEnclosedWhite));
          processedCache.set(def.key, canvas);
        }
        if (scene.sys && !scene.textures.exists(def.key)) {
          scene.textures.addCanvas(def.key, canvas);
        }
      } catch (err) {
        console.warn(`Gagal memuat aset peta ${def.key}:`, err);
      } finally {
        inFlightMapLoads.delete(def.key);
      }
    })();
    inFlightMapLoads.set(def.key, pending);
  }
  await pending;
  // Ensure texture is attached to this scene's texture manager even if another caller loaded the cache
  const cached = processedCache.get(def.key);
  if (cached && scene.sys && !scene.textures.exists(def.key)) {
    scene.textures.addCanvas(def.key, cached);
  }
}

async function loadPropSheetDef(scene: Phaser.Scene, sheet: PropSheetDef): Promise<void> {
  const missing = sheet.cells.filter((c) => !scene.textures.exists(c.key));
  if (missing.length === 0) return;
  let pending = inFlightSheetLoads.get(sheet.url);
  if (!pending) {
    pending = (async () => {
      try {
        const needImage = missing.some((c) => !processedCache.has(c.key));
        const img = needImage ? await loadImageElement(sheet.url) : null;
        for (const cell of sheet.cells) {
          let canvas = processedCache.get(cell.key);
          if (!canvas && img) {
            const cw = Math.floor(img.naturalWidth / sheet.cols);
            const ch = Math.floor(img.naturalHeight / sheet.rows);
            canvas = processPropCellCanvas(
              img,
              cell.col * cw,
              cell.row * ch,
              cw,
              ch,
              cell.maxSize,
              cell.keepUpperWhite
            );
            processedCache.set(cell.key, canvas);
            if (
              cell.key.startsWith('prop_lamp_') ||
              cell.key === 'prop_tiang_listrik' ||
              cell.key.startsWith('prop_pohon_') ||
              cell.key.startsWith('prop_pot_')
            ) {
              propBaseOriginXCache.set(cell.key, computeSpriteBaseOriginX(canvas));
            }
          }
          if (canvas && scene.sys && !scene.textures.exists(cell.key)) {
            scene.textures.addCanvas(cell.key, canvas);
          }
        }
      } catch (err) {
        console.warn(`Gagal memuat lembar furnitur ${sheet.url}:`, err);
      } finally {
        inFlightSheetLoads.delete(sheet.url);
      }
    })();
    inFlightSheetLoads.set(sheet.url, pending);
  }
  await pending;
  for (const cell of sheet.cells) {
    const cached = processedCache.get(cell.key);
    if (cached && scene.sys && !scene.textures.exists(cell.key)) {
      scene.textures.addCanvas(cell.key, cached);
    }
  }
}

/**
 * Loads ONLY the prop sheets, room upgrade overlays, and legacy building sprites
 * actually referenced by the active location, keeping mobile WebView RAM & bandwidth low.
 */
export async function ensureLocationMapAssets(
  scene: Phaser.Scene,
  neededKeys: Iterable<string>,
  includeRoomUpgrades = false
): Promise<void> {
  const keySet = new Set(neededKeys);
  const defsToLoad: MapAssetDef[] = [
    ...(includeRoomUpgrades ? ROOM_UPGRADE_ASSET_DEFS : []),
    ...LEGACY_MAP_ASSET_DEFS.filter((d) => keySet.has(d.key)),
  ];
  const sheetsToLoad = INTERIOR_PROP_SHEETS.filter((sheet) =>
    sheet.cells.some((c) => keySet.has(c.key))
  );

  if (defsToLoad.length === 0 && sheetsToLoad.length === 0) return;

  await Promise.all([
    ...defsToLoad.map((def) => loadMapAssetDef(scene, def)),
    ...sheetsToLoad.map((sheet) => loadPropSheetDef(scene, sheet)),
  ]);
}

/**
 * Loads active room upgrade overlays + separated interior furniture sprite sheets.
 * Legacy building/prop PNGs are ONLY lazy-loaded if `requiredLegacyKeys` explicitly asks for them,
 * saving RAM and startup time while outdoor maps use full illustrated backgrounds.
 */
export async function ensureCustomMapAssets(
  scene: Phaser.Scene,
  requiredLegacyKeys?: Iterable<string>
): Promise<void> {
  const neededLegacy = requiredLegacyKeys ? new Set(requiredLegacyKeys) : null;
  const defsToLoad: MapAssetDef[] = [
    ...ROOM_UPGRADE_ASSET_DEFS,
    ...(neededLegacy && neededLegacy.size > 0
      ? LEGACY_MAP_ASSET_DEFS.filter((d) => neededLegacy.has(d.key))
      : []),
  ];

  await Promise.all([
    ...defsToLoad.map((def) => loadMapAssetDef(scene, def)),
    ...INTERIOR_PROP_SHEETS.map((sheet) => loadPropSheetDef(scene, sheet)),
  ]);
}

export const INTERIOR_BG_DEFS: MapAssetDef[] = [
  { key: 'bg_art_kos_tier1', url: '/assets/interiors/kos_tier1.jpg', maxSize: 960 },
  { key: 'bg_art_kos_tier1_empty', url: '/assets/interiors/kos_tier1_empty.jpg', maxSize: 960 },
  { key: 'bg_art_kos_tier1_common', url: '/assets/interiors/kos_tier1_common.jpg', maxSize: 1024 },
  { key: 'bg_art_kos_tier1_nolaptop', url: '/assets/interiors/kos_tier1_no_laptop.jpg', maxSize: 960 },
  { key: 'bg_art_kos_tier2', url: '/assets/interiors/kos_tier2.jpg', maxSize: 960 },
  { key: 'bg_art_kos_tier2_empty', url: '/assets/interiors/kos_tier2_empty.jpg', maxSize: 1024 },
  { key: 'bg_art_kos_tier2_common', url: '/assets/interiors/kos_tier2_common.jpg', maxSize: 1024 },
  { key: 'window_view_kos_tier2', url: '/assets/interiors/kos_tier2_window_view.png', maxSize: 384 },
  { key: 'bg_art_kos_tier3', url: '/assets/interiors/kos_tier3.jpg', maxSize: 960 },
  { key: 'bg_art_kos_tier3_empty', url: '/assets/interiors/kos_tier3_empty.jpg', maxSize: 1120 },
  { key: 'bg_art_kos_tier3_common', url: '/assets/interiors/kos_tier3_common.jpg', maxSize: 1024 },
  { key: 'window_view_kos_tier3', url: '/assets/interiors/kos_tier3_window_view.png', maxSize: 384 },
  { key: 'bg_art_warteg', url: '/assets/interiors/warteg_empty.jpg', maxSize: 960 },
  { key: 'bg_art_kafe', url: '/assets/interiors/kafe_empty.jpg', maxSize: 1200 },
  { key: 'window_view_kafe', url: '/assets/interiors/kafe_window_view.png', maxSize: 512 },
  { key: 'bg_art_warkop', url: '/assets/interiors/warkop_empty.jpg', maxSize: 960 },
  { key: 'window_view_warkop', url: '/assets/interiors/warkop_window_view.png', maxSize: 256 },
  { key: 'bg_art_kampus', url: '/assets/interiors/kampus_empty.jpg', maxSize: 960 },
  { key: 'bg_art_masjid', url: '/assets/interiors/masjid.jpg', maxSize: 960 },
  { key: 'bg_art_kantor', url: '/assets/interiors/nawa_lobby_empty.jpg', maxSize: 960 },
  { key: 'bg_art_kantor_workspace', url: '/assets/interiors/nawa_workspace_empty.jpg?v=2', maxSize: 960 },
  { key: 'bg_art_kantor_boss', url: '/assets/interiors/nawa_boss_empty.jpg', maxSize: 960 },
  { key: 'bg_art_map_gang_kos', url: '/assets/maps/gang_kos_v4.jpg', maxSize: 1024 },
  { key: 'bg_art_map_area_kafe', url: '/assets/maps/area_kafe_v5.jpg', maxSize: 1024 },
  { key: 'bg_art_map_area_kampus', url: '/assets/maps/area_kampus_v6.jpg', maxSize: 1365 },
  { key: 'bg_art_map_area_kantor', url: '/assets/maps/area_kantor_v3.jpg', maxSize: 1024 },
  { key: 'bg_art_map_area_pasar', url: '/assets/maps/area_pasar_base.jpg?v=2', maxSize: 1024 },
  // Nawasena University & Klinik isometric cutaway diorama backgrounds (3:4 portrait, matches Warkop/Kampus style)
  { key: 'bg_art_campus_hallway', url: '/assets/bg/campus_hallway.jpg', maxSize: 960 },
  { key: 'window_view_campus_hallway', url: '/assets/interiors/campus_hallway_window_view.png', maxSize: 384 },
  { key: 'bg_art_campus_classroom', url: '/assets/bg/campus_classroom.jpg', maxSize: 960 },
  { key: 'window_view_campus_classroom', url: '/assets/interiors/campus_classroom_window_view.png', maxSize: 512 },
  { key: 'bg_art_campus_lab', url: '/assets/bg/campus_lab.jpg', maxSize: 960 },
  { key: 'window_view_campus_lab', url: '/assets/interiors/campus_lab_window_view.png', maxSize: 512 },
  { key: 'bg_art_campus_tata_boga', url: '/assets/bg/campus_tata_boga.jpg', maxSize: 960 },
  { key: 'bg_art_campus_seni', url: '/assets/bg/campus_seni.jpg', maxSize: 960 },
  { key: 'bg_art_klinik', url: '/assets/bg/klinik_empty.jpg', maxSize: 960 },
  { key: 'window_view_klinik', url: '/assets/interiors/klinik_window_view.png', maxSize: 384 },
];

const INTERIOR_BG_BY_KEY = new Map<string, MapAssetDef>(
  INTERIOR_BG_DEFS.map((d) => [d.key, d])
);

const interiorBgCache = new Map<string, HTMLCanvasElement>();

export function getInteriorBgDef(key?: string | null): MapAssetDef | null {
  if (!key) return null;
  return INTERIOR_BG_BY_KEY.get(key) || null;
}

async function loadInteriorBgDef(scene: Phaser.Scene, def: MapAssetDef): Promise<void> {
  if (scene.textures.exists(def.key)) return;
  let pending = inFlightBgLoads.get(def.key);
  if (!pending) {
    pending = (async () => {
      try {
        let canvas = interiorBgCache.get(def.key);
        if (!canvas) {
          const img = await loadImageElement(def.url);
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          const effectiveMax = shouldCapDprToOne() ? Math.min(def.maxSize, 820) : def.maxSize;
          const scale = Math.min(1, effectiveMax / Math.max(1, iw, ih));
          const w = Math.max(1, Math.round(iw * scale));
          const h = Math.max(1, Math.round(ih * scale));
          canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d')!;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          interiorBgCache.set(def.key, canvas);
        }
        if (scene.sys && !scene.textures.exists(def.key)) {
          scene.textures.addCanvas(def.key, canvas);
        }
      } catch (err) {
        if (!def.key.startsWith('bg_art_campus_')) {
          console.error(`[loaderror] Gagal memuat latar ${def.key} (${def.url}):`, err);
        }
      } finally {
        inFlightBgLoads.delete(def.key);
      }
    })();
    inFlightBgLoads.set(def.key, pending);
  }
  await pending;
  const cached = interiorBgCache.get(def.key);
  if (cached && scene.sys && !scene.textures.exists(def.key)) {
    scene.textures.addCanvas(def.key, cached);
  }
}

/**
 * Loads ONLY the background & optional window view textures needed for a specific location,
 * avoiding massive simultaneous downloads and GPU RAM spikes on mobile WebViews.
 */
export async function ensureLocationInteriorBgs(
  scene: Phaser.Scene,
  locId: string,
  bgTextureKey?: string
): Promise<void> {
  const keys = new Set<string>();
  if (bgTextureKey) keys.add(bgTextureKey);
  keys.add(`window_view_${locId}`);
  const defs: MapAssetDef[] = [];
  for (const key of keys) {
    const def = INTERIOR_BG_BY_KEY.get(key);
    if (def && !scene.textures.exists(def.key)) {
      defs.push(def);
    }
  }
  if (defs.length === 0) return;
  await Promise.all(defs.map((def) => loadInteriorBgDef(scene, def)));
}

/**
 * Releases offscreen canvas & Phaser texture memory for previously visited room backgrounds
 * not in `keepKeys`. Zeroing canvas dimensions before eviction prompts iOS WebKit to reclaim
 * IOSurface backing-store RAM immediately instead of triggering a silent page reload.
 */
export function pruneUnusedInteriorBgTextures(
  scene: Phaser.Scene,
  keepKeys: Iterable<string>
): void {
  const keep = new Set(keepKeys);
  keep.add('title_bg_gang_kos');

  for (const [key, canvas] of Array.from(interiorBgCache.entries())) {
    if (keep.has(key) || inFlightBgLoads.has(key)) continue;
    try {
      if (scene.sys && scene.textures.exists(key)) {
        scene.textures.remove(key);
      }
      canvas.width = 0;
      canvas.height = 0;
    } catch {
      // ignore texture removal race
    }
    interiorBgCache.delete(key);
  }

  if (scene.sys && scene.textures) {
    for (const def of INTERIOR_BG_DEFS) {
      if (keep.has(def.key) || inFlightBgLoads.has(def.key)) continue;
      if (scene.textures.exists(def.key)) {
        try {
          scene.textures.remove(def.key);
        } catch {
          // ignore
        }
      }
    }
  }
}

/**
 * Loads full-art illustrated isometric interior backgrounds (Kamar Kos Tier 1, 2, 3)
 * cleanly without modifying background colors or cropping borders.
 */
export async function ensureCustomInteriorBgs(scene: Phaser.Scene): Promise<void> {
  await Promise.all(INTERIOR_BG_DEFS.map((def) => loadInteriorBgDef(scene, def)));
}
