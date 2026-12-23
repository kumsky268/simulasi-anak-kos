import type Phaser from 'phaser';
import type { CharacterAppearance, Direction, SkinToneId } from '../types';

// Warm cozy walnut-umber ink matching kos_tier1/2/3 illustrated room outlines (#4D3122)
export const INK = '#4D3122';
const INK_SOFT = '#674632';

// Refined storybook illustration line weight hierarchy (matches furniture & room penwork)
const LW_OUTER = 1.45;
const LW_MED = 1.08;
const LW_FINE = 0.72;

export const SKIN_PALETTES: Record<
  SkinToneId,
  { base: string; shade: string; deep: string; blush: string; label: string }
> = {
  cerah: {
    base: '#F9DFC5',
    shade: '#E4B38D',
    deep: '#C08662',
    blush: '#DF957C',
    label: 'Cerah',
  },
  kuning_langsat: {
    base: '#F2C9A2',
    shade: '#D89E72',
    deep: '#B3784E',
    blush: '#DC8E75',
    label: 'Kuning Langsat',
  },
  sawo_matang: {
    base: '#DBA479',
    shade: '#BA7E52',
    deep: '#965D37',
    blush: '#D47F67',
    label: 'Sawo Matang',
  },
  cokelat_hangat: {
    base: '#B77D54',
    shade: '#945B37',
    deep: '#734124',
    blush: '#BF6A56',
    label: 'Cokelat Hangat',
  },
  gelap: {
    base: '#8D5B40',
    shade: '#6B3F29',
    deep: '#4F2C1B',
    blush: '#A45746',
    label: 'Gelap',
  },
};

// Logical drawing space (~2.3-head cute anime-chibi proportion)
export const CHAR_FRAME_W = 116;
export const CHAR_FRAME_H = 146;
export const CHAR_BAKE_SCALE = 2;

export const DIRECTIONS: Direction[] = ['down_right', 'down_left', 'up_right', 'up_left'];
// 6 frames per direction: 0=idleA, 1=walkA, 2=idleB, 3=walkB, 4=sit, 5=sleep
export const FRAMES_PER_DIR = 6;

type ViewMode = 'front' | 'side' | 'back';

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = hexA.replace('#', '');
  const b = hexB.replace('#', '');
  if (a.length !== 6 || b.length !== 6) return hexA;
  const na = parseInt(a, 16);
  const nb = parseInt(b, 16);
  const r = Math.round(((na >> 16) & 255) * (1 - t) + ((nb >> 16) & 255) * t);
  const g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t);
  const bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/**
 * Harmonizes any chosen swatch color with the cozy warm golden-parchment room palette
 * so outfits, denim, and hair belong to the exact same color world as kos_tier1/2/3!
 */
function harmonizeWarm(hex: string, warmth = 0.14): string {
  return mixHex(hex, '#F0D7B4', warmth);
}

/**
 * Warm painterly shadow shift (pushes shadows slightly toward cozy terracotta-umber instead of cold muddy grey!)
 */
function warmShade(hex: string, depth = 0.24): string {
  return mixHex(shadeHex(hex, -14), '#5E3B26', depth);
}

/**
 * Warm golden window-light highlight shift (matches upper-right window sunbeams in kos rooms)
 */
function warmLit(hex: string, lift = 0.22): string {
  return mixHex(shadeHex(hex, 12), '#FFF1D4', lift);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(229, 155, 133, ${alpha})`;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Cached subtle storybook watercolor paper tooth pattern (48x48) for cozy gouache integration
let cachedPaperPatternCanvas: HTMLCanvasElement | null = null;

function getPaperGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedPaperPatternCanvas) return cachedPaperPatternCanvas;

  const size = 48;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (!gctx) return null;

  const img = gctx.createImageData(size, size);
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = nextRand();
    // Soft warm parchment tooth speckles
    const warm = v > 0.5 ? 250 : 122;
    img.data[i] = warm;
    img.data[i + 1] = v > 0.5 ? 236 : 92;
    img.data[i + 2] = v > 0.5 ? 210 : 66;
    img.data[i + 3] = Math.round(Math.abs(v - 0.5) * 28);
  }
  gctx.putImageData(img, 0, 0);
  cachedPaperPatternCanvas = c;
  return c;
}

/**
 * Applies cohesive room-matching finishing touches strictly inside the painted character pixels:
 * 1) Directional warm upper-right window sunlight -> cozy bottom-left umber glaze
 * 2) Ultra-subtle hand-illustrated gouache paper grain matching kos_tier1/2/3 artwork!
 */
function applyStorybookFinish(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';

  // Upper-right golden window sunlight wash -> soft lower-left warm indoor shadow
  const lightGrad = ctx.createLinearGradient(w * 0.85, h * 0.08, w * 0.14, h * 0.92);
  lightGrad.addColorStop(0, 'rgba(255, 241, 206, 0.16)');
  lightGrad.addColorStop(0.48, 'rgba(255, 236, 204, 0.03)');
  lightGrad.addColorStop(1, 'rgba(108, 66, 38, 0.11)');
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, w, h);

  // Micro warm illustration paper texture matching the kos room art
  const grain = getPaperGrainCanvas();
  if (grain) {
    const pat = ctx.createPattern(grain, 'repeat');
    if (pat) {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.restore();
}

/**
 * Safe fill + clipped interior shading + re-traced outline helper.
 * Prevents HTML5 Canvas path-clobbering (ctx.save/restore never saves the current path!).
 */
function fillShadedAndStroke(
  ctx: CanvasRenderingContext2D,
  tracePath: () => void,
  fillStyle: string | CanvasGradient,
  lineWidth = LW_OUTER,
  strokeStyle = INK,
  drawInterior?: () => void
) {
  tracePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();

  if (drawInterior) {
    ctx.save();
    tracePath();
    ctx.clip();
    drawInterior();
    ctx.restore();
  }

  if (lineWidth > 0) {
    tracePath();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/**
 * Calligraphic hand-drawn tapered brush stroke along a quadratic Bezier curve.
 */
function drawTaperedQuad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  wStart: number,
  wMid: number,
  wEnd: number,
  color = INK,
  alpha = 1,
  steps = 14
) {
  const left: [number, number][] = [];
  const right: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;

    const tx = 2 * inv * (cx - x0) + 2 * t * (x1 - cx);
    const ty = 2 * inv * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const w = inv * inv * wStart + 2 * inv * t * wMid + t * t * wEnd;
    const hw = Math.max(0.06, w * 0.5);
    left.push([px + nx * hw, py + ny * hw]);
    right.push([px - nx * hw, py - ny * hw]);
  }

  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) {
    ctx.lineTo(left[i][0], left[i][1]);
  }
  for (let i = right.length - 1; i >= 0; i--) {
    ctx.lineTo(right[i][0], right[i][1]);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function resolveView(dir: Direction): { view: ViewMode; mirrorX: boolean } {
  switch (dir) {
    case 'down_right':
      return { view: 'front', mirrorX: false };
    case 'up_right':
      return { view: 'side', mirrorX: false };
    case 'down_left':
      return { view: 'side', mirrorX: true };
    case 'up_left':
      return { view: 'back', mirrorX: false };
  }
}

interface Pose {
  view: ViewMode;
  cx: number;
  footY: number;
  headY: number;
  neckY: number;
  shoulderY: number;
  hipY: number;
  step: number; // -1, 0, +1
  isSit: boolean;
  isSleep: boolean;
}

function getPose(dir: Direction, frame: number): { pose: Pose; mirrorX: boolean } {
  const { view, mirrorX } = resolveView(dir);
  const isSit = frame === 4;
  const isSleep = frame === 5;
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = isSit ? 10 : isSleep ? 0 : step !== 0 ? -2.0 : 0;

  return {
    mirrorX,
    pose: {
      view,
      cx: CHAR_FRAME_W / 2, // 58
      footY: CHAR_FRAME_H - 9, // 137
      headY: 46.5 + bob,
      neckY: 69.2 + bob,
      shoulderY: 73.0 + bob,
      hipY: 102.0 + bob,
      step,
      isSit,
      isSleep,
    },
  };
}

interface ArmSpec {
  sx: number;
  sy: number;
  angle: number;
  len: number;
  topW: number;
  cuffW: number;
  bend: number;
  wristX: number;
  wristY: number;
}

function computeArmSpec(
  sx: number,
  sy: number,
  angle: number,
  len: number,
  topW: number,
  cuffW: number,
  bend: number
): ArmSpec {
  const lx = bend * 0.14;
  const ly = len + 2.2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    sx,
    sy,
    angle,
    len,
    topW,
    cuffW,
    bend,
    wristX: sx + lx * cos - ly * sin,
    wristY: sy + lx * sin + ly * cos,
  };
}

function getFrontBackArms(pose: Pose): { left: ArmSpec; right: ArmSpec } {
  const flare = pose.isSleep ? 0.12 : pose.isSit ? 0.16 : pose.step !== 0 ? 0.25 : 0.21;
  const leftAngle = flare - pose.step * 0.04;
  const rightAngle = -flare - pose.step * 0.04;
  const armLen = pose.isSit ? 20.0 : 23.2;

  return {
    left: computeArmSpec(pose.cx - 11.4, pose.shoulderY + 2.5, leftAngle, armLen, 9.2, 7.6, -1.2),
    right: computeArmSpec(pose.cx + 11.4, pose.shoulderY + 2.5, rightAngle, armLen, 9.2, 7.6, 1.2),
  };
}

function getSideArms(pose: Pose): { far: ArmSpec; near: ArmSpec } {
  if (pose.isSit) {
    return {
      far: computeArmSpec(pose.cx + 3.2, pose.shoulderY + 3.0, -0.66, 18.6, 8.6, 7.2, -0.9),
      near: computeArmSpec(pose.cx - 1.4, pose.shoulderY + 3.4, -0.82, 20.0, 9.4, 7.8, 1.0),
    };
  }
  const nearRad = (pose.step * 25 * Math.PI) / 180;
  const farRad = (-pose.step * 25 * Math.PI) / 180;
  return {
    far: computeArmSpec(pose.cx + 2.8, pose.shoulderY + 3.0, farRad, 20.8, 8.6, 7.2, -0.7),
    near: computeArmSpec(pose.cx - 1.5, pose.shoulderY + 3.2, nearRad, 21.8, 9.4, 7.8, 0.9),
  };
}

function withViewTransform(
  ctx: CanvasRenderingContext2D,
  mirrorX: boolean,
  fn: () => void
) {
  ctx.save();
  if (mirrorX) {
    ctx.translate(CHAR_FRAME_W, 0);
    ctx.scale(-1, 1);
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  fn();
  ctx.restore();
}

/**
 * Soft, clean anatomical chibi hand with warm lower-left shadow
 */
function drawChibiHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  skinBase: string,
  skinShade: string,
  angle = 0,
  mirrorThumb = false,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(mirrorThumb ? -scale : scale, scale);

  const traceHand = () => {
    ctx.beginPath();
    ctx.moveTo(-2.5, -3.0);
    ctx.bezierCurveTo(-4.0, -0.2, -4.0, 4.0, -1.5, 5.6);
    ctx.quadraticCurveTo(0.4, 6.4, 1.8, 4.9);
    ctx.quadraticCurveTo(2.5, 3.8, 2.5, 2.0);
    ctx.quadraticCurveTo(4.2, 1.9, 4.1, 0.2);
    ctx.quadraticCurveTo(3.8, -1.4, 2.2, -3.0);
    ctx.closePath();
  };

  fillShadedAndStroke(ctx, traceHand, skinBase, 1.38, INK, () => {
    ctx.fillStyle = skinShade;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.arc(-1.4, 2.4, 3.3, 0, Math.PI * 2);
    ctx.fill();
  });

  drawTaperedQuad(ctx, -1.2, 5.0, -1.1, 3.8, -0.9, 2.8, 0.28, 0.6, 0.18, INK_SOFT, 0.42, 6);

  ctx.restore();
}

/**
 * Cozy cream-ivory sneakers harmonized with kos room pillows/curtains (zero sterile cold white!)
 */
function drawSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mode: 'front' | 'front_step' | 'side' | 'back' | 'back_lifted',
  upperCol: string,
  mirrorSide = false
) {
  const shadeCol = warmShade(upperCol, 0.22);
  const soleCol = '#FBF3E4';
  ctx.save();
  ctx.translate(x, y);
  if (mirrorSide) ctx.scale(-1, 1);

  if (mode === 'side') {
    const traceSideShoe = () => {
      ctx.beginPath();
      ctx.moveTo(-6.8, -6.6);
      ctx.lineTo(-0.4, -6.8);
      ctx.quadraticCurveTo(4.4, -5.6, 8.8, -3.0);
      ctx.quadraticCurveTo(10.1, -1.6, 9.0, 0.2);
      ctx.lineTo(-7.2, 0.2);
      ctx.quadraticCurveTo(-8.1, -3.2, -6.8, -6.6);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceSideShoe, upperCol, LW_OUTER, INK, () => {
      ctx.fillStyle = shadeCol;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(-9, -7.2, 4.4, 5.2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = soleCol;
      ctx.fillRect(-10, -2.3, 22, 3.2);
    });

    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.beginPath();
    ctx.moveTo(-7.3, -2.2);
    ctx.lineTo(9.2, -2.2);
    ctx.moveTo(1.2, -5.6);
    ctx.lineTo(2.9, -4.4);
    ctx.moveTo(3.4, -4.7);
    ctx.lineTo(5.0, -3.6);
    ctx.stroke();
  } else if (mode === 'back_lifted') {
    const traceSole = () => {
      ctx.beginPath();
      ctx.ellipse(0, -3.3, 5.3, 6.4, 0.14, 0, Math.PI * 2);
    };
    fillShadedAndStroke(ctx, traceSole, '#D6C7B2', LW_OUTER, INK);

    ctx.fillStyle = '#F5EAD6';
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.beginPath();
    ctx.ellipse(0, -3.2, 3.6, 4.6, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mode === 'back') {
    const traceBackShoe = () => {
      ctx.beginPath();
      ctx.moveTo(-5.3, -6.4);
      ctx.lineTo(5.3, -6.4);
      ctx.quadraticCurveTo(6.3, -2.6, 5.3, 0.2);
      ctx.lineTo(-5.3, 0.2);
      ctx.quadraticCurveTo(-6.3, -2.6, -5.3, -6.4);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceBackShoe, upperCol, LW_OUTER, INK, () => {
      ctx.fillStyle = shadeCol;
      ctx.globalAlpha = 0.34;
      ctx.fillRect(-7, -6.8, 14, 2.0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = soleCol;
      ctx.fillRect(-8, -2.3, 16, 3.0);
    });
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.beginPath();
    ctx.moveTo(-5.5, -2.2);
    ctx.lineTo(5.5, -2.2);
    ctx.stroke();
  } else if (mode === 'front_step') {
    const traceStepShoe = () => {
      ctx.beginPath();
      ctx.moveTo(-4.9, -6.6);
      ctx.lineTo(4.9, -6.6);
      ctx.bezierCurveTo(6.8, -3.8, 6.2, 0.6, 0.2, 0.8);
      ctx.bezierCurveTo(-6.2, 0.6, -6.8, -3.8, -4.9, -6.6);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceStepShoe, upperCol, LW_OUTER, INK, () => {
      ctx.fillStyle = shadeCol;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(-7, -6.8, 14, 2.2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = soleCol;
      ctx.fillRect(-8, -2.2, 16, 3.6);
    });
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.beginPath();
    ctx.moveTo(-5.4, -2.1);
    ctx.quadraticCurveTo(0, -1.0, 5.4, -2.1);
    ctx.moveTo(-2.2, -5.0);
    ctx.lineTo(2.2, -5.0);
    ctx.moveTo(-2.4, -3.6);
    ctx.lineTo(2.4, -3.6);
    ctx.stroke();
  } else {
    const traceFrontShoe = () => {
      ctx.beginPath();
      ctx.moveTo(-4.8, -6.4);
      ctx.lineTo(3.8, -6.4);
      ctx.bezierCurveTo(7.4, -5.2, 8.7, -2.3, 7.2, -0.1);
      ctx.quadraticCurveTo(1.4, 0.7, -5.3, 0.1);
      ctx.quadraticCurveTo(-6.6, -2.9, -4.8, -6.4);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceFrontShoe, upperCol, LW_OUTER, INK, () => {
      ctx.fillStyle = shadeCol;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(-8, -6.6, 14, 2.2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = soleCol;
      ctx.fillRect(-9, -2.2, 20, 3.4);
    });
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.beginPath();
    ctx.moveTo(-5.5, -2.1);
    ctx.quadraticCurveTo(1.4, -1.3, 7.5, -1.9);
    ctx.moveTo(-1.7, -5.0);
    ctx.lineTo(2.2, -4.5);
    ctx.moveTo(-1.0, -3.7);
    ctx.lineTo(3.1, -3.3);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Hand-drawn anime-chibi head silhouette:
 * Smooth G1-continuous temple -> soft organic apple-cheek cushion -> graceful jawline sweep
 * into a delicate rounded chin (zero harsh circular rounding or pinched corners).
 */
function traceHeadPath(ctx: CanvasRenderingContext2D, pose: Pose) {
  const cx = pose.cx;
  const hy = pose.headY;

  if (pose.view === 'side') {
    ctx.beginPath();
    // Softly domed crown curving down forehead to a subtle concave eye-bridge
    ctx.moveTo(cx + 0.4, hy - 21.6);
    ctx.bezierCurveTo(cx + 11.4, hy - 21.5, cx + 16.0, hy - 12.2, cx + 15.6, hy + 0.8);
    // Smooth organic S-curve out to petite rounded chibi nose tip and gently back in
    ctx.bezierCurveTo(cx + 17.4, hy + 2.6, cx + 18.9, hy + 4.4, cx + 18.3, hy + 5.6);
    ctx.bezierCurveTo(cx + 17.9, hy + 6.5, cx + 16.7, hy + 6.9, cx + 16.8, hy + 7.9);
    // Sleekly tapered lower cheek & lip curve sweeping cleanly into a softly tucked chin
    ctx.bezierCurveTo(cx + 16.9, hy + 10.8, cx + 14.8, hy + 16.6, cx + 10.2, hy + 19.6);
    // Crisp diagonal hand-drawn anime jawline sweeping back toward ear and nape
    ctx.bezierCurveTo(cx + 4.2, hy + 20.6, cx - 6.6, hy + 18.4, cx - 14.8, hy + 11.2);
    // Natural rounded back of skull up to crown
    ctx.bezierCurveTo(cx - 19.2, hy + 4.6, cx - 19.5, hy - 13.0, cx - 10.6, hy - 20.8);
    ctx.quadraticCurveTo(cx - 5.4, hy - 21.8, cx + 0.4, hy - 21.6);
    ctx.closePath();
  } else if (pose.view === 'back') {
    ctx.beginPath();
    // Clean back-of-head cranium tucked neatly inside the back hair (NO front chin sticking out!)
    ctx.moveTo(cx, hy - 21.8);
    ctx.bezierCurveTo(cx + 13.6, hy - 21.8, cx + 18.8, hy - 11.8, cx + 18.2, hy + 3.2);
    ctx.bezierCurveTo(cx + 17.6, hy + 11.6, cx + 11.8, hy + 16.6, cx, hy + 16.8);
    ctx.bezierCurveTo(cx - 11.8, hy + 16.6, cx - 17.6, hy + 11.6, cx - 18.2, hy + 3.2);
    ctx.bezierCurveTo(cx - 18.8, hy - 11.8, cx - 13.6, hy - 21.8, cx, hy - 21.8);
    ctx.closePath();
  } else {
    ctx.beginPath();
    // Sleek hand-drawn anime-chibi face:
    // Upper crown -> slim temple -> gentle non-bulbous cheek taper -> crisp G1-smooth jaw to petite chin
    ctx.moveTo(cx, hy - 21.8);
    ctx.bezierCurveTo(cx + 13.0, hy - 21.8, cx + 18.2, hy - 12.6, cx + 17.8, hy + 1.2);
    // Soft cheek transition that begins tapering cleanly inward below eye level (zero bulbous puff)
    ctx.bezierCurveTo(cx + 17.8, hy + 4.0, cx + 17.9, hy + 6.2, cx + 17.0, hy + 8.8);
    // Sleek G1-continuous anime jawline sweeping cleanly into a petite softly-rounded chin
    ctx.bezierCurveTo(cx + 15.4, hy + 13.4, cx + 9.2, hy + 19.2, cx + 3.4, hy + 21.0);
    ctx.bezierCurveTo(cx + 1.4, hy + 21.6, cx - 1.4, hy + 21.6, cx - 3.4, hy + 21.0);
    ctx.bezierCurveTo(cx - 9.2, hy + 19.2, cx - 15.4, hy + 13.4, cx - 17.0, hy + 8.8);
    ctx.bezierCurveTo(cx - 17.9, hy + 6.2, cx - 17.8, hy + 4.0, cx - 17.8, hy + 1.2);
    ctx.bezierCurveTo(cx - 18.2, hy - 12.6, cx - 13.0, hy - 21.8, cx, hy - 21.8);
    ctx.closePath();
  }
}

/**
 * Hand-drawn expressive anime-chibi face features:
 * Organic soft-arch eye openings (clipped iris inside curved eyelids, NOT stamped ellipses),
 * softly tapered natural eyebrows, delicate peachy cheek blush, tiny nose & gentle calm smile.
 */
function drawFaceFeatures(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  pose: Pose
) {
  const skin = SKIN_PALETTES[appearance.skinTone] || SKIN_PALETTES.kuning_langsat;
  const isGirl = appearance.gender === 'cewek';
  const browColor = mixHex(harmonizeWarm(appearance.hairColor || '#4B3222', 0.08), INK, 0.45);

  const drawSoftRadialBlush = (bx: number, by: number, rx: number, ry: number, tilt = 0) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    grad.addColorStop(0, hexToRgba(skin.blush, 0.38));
    grad.addColorStop(0.55, hexToRgba(skin.blush, 0.17));
    grad.addColorStop(1, hexToRgba(skin.blush, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawSparklingEye = (ex: number, ey: number, rx: number, ry: number, side: -1 | 0 | 1) => {
    ctx.save();

    // Hand-drawn organic anime eye opening: graceful higher outer-upper arch + softer gently-flattened lower lid
    const outerSign = side === 0 ? -1 : side;
    const traceEyeOpening = () => {
      ctx.beginPath();
      ctx.moveTo(ex - rx, ey + ry * 0.06);
      ctx.bezierCurveTo(
        ex - rx * 0.82,
        ey - ry * (outerSign < 0 ? 1.18 : 0.96),
        ex + rx * 0.82,
        ey - ry * (outerSign > 0 ? 1.18 : 0.96),
        ex + rx,
        ey + ry * 0.06
      );
      ctx.bezierCurveTo(
        ex + rx * 0.78,
        ey + ry * 1.02,
        ex - rx * 0.78,
        ey + ry * 1.02,
        ex - rx,
        ey + ry * 0.06
      );
      ctx.closePath();
    };

    // Soft warm-ivory sclera filled inside organic eye shape
    traceEyeOpening();
    ctx.fillStyle = '#FDF8EE';
    ctx.fill();

    // Clip iris, upper lid shadow, pupil & catchlights cleanly inside the hand-drawn eye opening
    ctx.save();
    traceEyeOpening();
    ctx.clip();

    const irisRx = rx * (side === 0 ? 0.84 : 0.82);
    const irisRy = ry * 0.92;
    const irisShiftX = side === 0 ? 0.32 : -side * 0.36;
    const ix = ex + irisShiftX;
    const iy = ey + 0.08;

    const irisGrad = ctx.createLinearGradient(ix, iy - irisRy, ix, iy + irisRy);
    irisGrad.addColorStop(0, '#2B160C');
    irisGrad.addColorStop(0.54, '#482917');
    irisGrad.addColorStop(0.84, '#6E4024');
    irisGrad.addColorStop(1, '#8C5633');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ix, iy, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep warm-chocolate pupil
    ctx.fillStyle = '#1E0F07';
    ctx.beginPath();
    ctx.ellipse(ix, iy - 0.12, irisRx * 0.48, irisRy * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft warm amber glow along lower crescent of iris
    ctx.fillStyle = 'rgba(232, 170, 114, 0.32)';
    ctx.beginPath();
    ctx.ellipse(ix, iy + irisRy * 0.56, irisRx * 0.46, irisRy * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper-eyelid depth shadow across top of sclera/iris
    ctx.fillStyle = 'rgba(48, 26, 14, 0.22)';
    ctx.fillRect(ex - rx - 1, ey - ry - 1, rx * 2 + 2, ry * 0.45);

    // Crisp bright cream-white primary catchlight (upper-left) + tiny soft lower-right sparkle
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(
      ix - irisRx * 0.3,
      iy - irisRy * 0.32,
      Math.max(1.0, irisRx * 0.36),
      Math.max(0.95, irisRy * 0.32),
      -0.2,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 253, 246, 0.62)';
    ctx.beginPath();
    ctx.arc(ix + irisRx * 0.28, iy + irisRy * 0.34, Math.max(0.42, irisRx * 0.14), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Calligraphic hand-drawn upper eyelid line (slightly fuller toward outer arch, gracefully tapered ends)
    drawTaperedQuad(
      ctx,
      ex - rx * 1.04,
      ey + ry * 0.04,
      ex + outerSign * (rx * 0.12),
      ey - ry * 1.38,
      ex + rx * 1.04,
      ey + ry * 0.04,
      0.52,
      1.86,
      0.52,
      INK,
      1,
      16
    );

    // Subtle feminine outer lash flick for girl characters
    if (isGirl) {
      if (side !== 0) {
        drawTaperedQuad(
          ctx,
          ex + side * (rx * 0.84),
          ey - 0.9,
          ex + side * (rx + 0.9),
          ey - 1.7,
          ex + side * (rx + 1.8),
          ey - 2.2,
          0.88,
          0.56,
          0.16,
          INK,
          0.88,
          8
        );
      } else {
        drawTaperedQuad(
          ctx,
          ex - rx * 0.84,
          ey - 0.9,
          ex - rx - 0.7,
          ey - 1.6,
          ex - rx - 1.5,
          ey - 2.2,
          0.88,
          0.56,
          0.16,
          INK,
          0.88,
          8
        );
      }
    }

    // Whisper-thin lower lid hint that softens the transition to the cheek
    drawTaperedQuad(
      ctx,
      ex - rx * 0.56,
      ey + ry * 0.84,
      ex,
      ey + ry * 1.04,
      ex + rx * 0.56,
      ey + ry * 0.84,
      0.16,
      0.56,
      0.16,
      INK_SOFT,
      0.28,
      10
    );

    ctx.restore();
  };

  ctx.save();

  if (pose.view === 'front') {
    const eyeY = pose.headY + 4.9;
    const eyeSpan = 7.9;

    // Gentle forehead cast shadow beneath bangs
    ctx.fillStyle = skin.shade;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    if (appearance.hairStyle === 'belah_tengah') {
      ctx.moveTo(pose.cx - 18.0, pose.headY - 10.4);
      ctx.quadraticCurveTo(pose.cx - 9.6, pose.headY - 2.8, pose.cx - 3.9, pose.headY - 8.8);
      ctx.quadraticCurveTo(pose.cx, pose.headY - 14.0, pose.cx + 3.9, pose.headY - 8.8);
      ctx.quadraticCurveTo(pose.cx + 9.6, pose.headY - 2.8, pose.cx + 18.0, pose.headY - 10.4);
    } else {
      ctx.moveTo(pose.cx - 18.0, pose.headY - 10.4);
      ctx.quadraticCurveTo(pose.cx - 8.8, pose.headY - 2.6, pose.cx, pose.headY - 4.2);
      ctx.quadraticCurveTo(pose.cx + 8.8, pose.headY - 2.6, pose.cx + 18.0, pose.headY - 10.4);
    }
    ctx.lineTo(pose.cx + 19, pose.headY - 21);
    ctx.lineTo(pose.cx - 19, pose.headY - 21);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Softly feathered peachy cheek blush nestled cleanly inside the sleekly tapered lower cheek
    drawSoftRadialBlush(pose.cx - 10.7, eyeY + 4.5, 4.8, 2.5, 0.1);
    drawSoftRadialBlush(pose.cx + 10.7, eyeY + 4.5, 4.8, 2.5, -0.1);

    // Expressive hand-drawn eyes (or calm sleeping arcs)
    if (pose.isSleep) {
      drawTaperedQuad(ctx, pose.cx - eyeSpan - 3.4, eyeY + 0.2, pose.cx - eyeSpan, eyeY + 3.4, pose.cx - eyeSpan + 3.4, eyeY + 0.2, 0.62, 1.44, 0.62, INK, 1);
      drawTaperedQuad(ctx, pose.cx + eyeSpan - 3.4, eyeY + 0.2, pose.cx + eyeSpan, eyeY + 3.4, pose.cx + eyeSpan + 3.4, eyeY + 0.2, 0.62, 1.44, 0.62, INK, 1);
    } else {
      drawSparklingEye(pose.cx - eyeSpan, eyeY, 3.65, 4.2, -1);
      drawSparklingEye(pose.cx + eyeSpan, eyeY, 3.65, 4.2, 1);
    }

    // Natural hand-drawn arched eyebrows (delicately tapered ends, friendly relaxed curve)
    drawTaperedQuad(
      ctx,
      pose.cx - eyeSpan - 3.3,
      eyeY - 6.3,
      pose.cx - eyeSpan - 0.5,
      eyeY - 8.1,
      pose.cx - eyeSpan + 2.9,
      eyeY - 6.8,
      0.56,
      1.48,
      0.52,
      browColor,
      0.92
    );
    drawTaperedQuad(
      ctx,
      pose.cx + eyeSpan - 2.9,
      eyeY - 6.8,
      pose.cx + eyeSpan + 0.5,
      eyeY - 8.1,
      pose.cx + eyeSpan + 3.3,
      eyeY - 6.3,
      0.52,
      1.48,
      0.56,
      browColor,
      0.92
    );

    // Tiny delicate hand-drawn nose accent (warm shadow dot/tick)
    ctx.strokeStyle = skin.deep;
    ctx.globalAlpha = 0.64;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(pose.cx - 0.5, eyeY + 3.0);
    ctx.quadraticCurveTo(pose.cx, eyeY + 3.55, pose.cx + 0.5, eyeY + 3.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Warm, natural hand-drawn chibi smile balanced cleanly above the soft chin
    drawTaperedQuad(
      ctx,
      pose.cx - 3.2,
      eyeY + 7.2,
      pose.cx,
      eyeY + 9.0,
      pose.cx + 3.2,
      eyeY + 7.2,
      0.38,
      1.08,
      0.38,
      INK,
      0.9
    );

    if (appearance.outfit === 'celemek_warteg') {
      drawTaperedQuad(ctx, pose.cx - 5.0, eyeY + 5.5, pose.cx, eyeY + 3.5, pose.cx + 5.0, eyeY + 5.5, 0.85, 1.95, 0.85, '#4A3628', 1);
    }
  } else if (pose.view === 'side') {
    const ex = pose.cx + 10.6;
    const eyeY = pose.headY + 4.7;

    // Warm peachy cheek blush nestled along side cheek
    drawSoftRadialBlush(pose.cx + 7.8, eyeY + 4.9, 4.4, 2.4, -0.06);

    if (pose.isSleep) {
      drawTaperedQuad(ctx, ex - 3.0, eyeY + 0.2, ex, eyeY + 3.2, ex + 3.0, eyeY + 0.2, 0.6, 1.38, 0.6, INK, 1);
    } else {
      drawSparklingEye(ex, eyeY, 2.38, 4.0, 0);
    }

    // Matching softly tapered arched side eyebrow
    drawTaperedQuad(
      ctx,
      ex - 2.7,
      eyeY - 6.3,
      ex + 0.2,
      eyeY - 7.9,
      ex + 2.9,
      eyeY - 6.5,
      0.54,
      1.42,
      0.52,
      browColor,
      0.92
    );

    // Delicate side-profile upturned smile cleanly nestled above the sleekly tucked chin
    drawTaperedQuad(
      ctx,
      pose.cx + 12.0,
      eyeY + 7.2,
      pose.cx + 13.9,
      eyeY + 8.1,
      pose.cx + 15.5,
      eyeY + 6.6,
      0.38,
      1.02,
      0.38,
      INK,
      0.9
    );
  }

  ctx.restore();
}

/**
 * Clean single tapered trouser leg with warm painterly upper-right lit / lower-left shaded gradient
 */
function drawTaperedPantLeg(
  ctx: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  botX: number,
  botY: number,
  topW: number,
  botW: number,
  pantsCol: string,
  pantsShade: string,
  cuffCol: string
) {
  const dx = botX - topX;
  const dy = botY - topY;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;

  const tlX = topX - px * (topW / 2);
  const tlY = topY - py * (topW / 2);
  const trX = topX + px * (topW / 2);
  const trY = topY + py * (topW / 2);

  const blX = botX - px * (botW / 2);
  const blY = botY - py * (botW / 2);
  const brX = botX + px * (botW / 2);
  const brY = botY + py * (botW / 2);

  const midL_X = (tlX + blX) * 0.5 - px * 0.45;
  const midL_Y = (tlY + blY) * 0.5 - py * 0.45;
  const midR_X = (trX + brX) * 0.5 + px * 0.45;
  const midR_Y = (trY + brY) * 0.5 + py * 0.45;

  const ux = dx / len;
  const uy = dy / len;
  const cuffH = 3.2;
  const cTopX = botX - ux * cuffH;
  const cTopY = botY - uy * cuffH;

  const traceLeg = () => {
    ctx.beginPath();
    ctx.moveTo(tlX, tlY);
    ctx.quadraticCurveTo(midL_X, midL_Y, blX, blY);
    ctx.lineTo(brX, brY);
    ctx.quadraticCurveTo(midR_X, midR_Y, trX, trY);
    ctx.closePath();
  };

  ctx.save();
  // Soft painterly diagonal denim gradient (sunlit upper-right -> warm shaded lower-left)
  const legGrad = ctx.createLinearGradient(trX, trY, blX, blY);
  legGrad.addColorStop(0, warmLit(pantsCol, 0.14));
  legGrad.addColorStop(0.55, pantsCol);
  legGrad.addColorStop(1, pantsShade);

  fillShadedAndStroke(ctx, traceLeg, legGrad, LW_OUTER, INK, () => {
    ctx.fillStyle = pantsShade;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(tlX - px * 2, tlY - py * 2);
    ctx.lineTo(topX, topY);
    ctx.lineTo(botX, botY);
    ctx.lineTo(blX - px * 2, blY - py * 2);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = cuffCol;
    ctx.beginPath();
    ctx.moveTo(cTopX - px * (botW * 0.7), cTopY - py * (botW * 0.7));
    ctx.lineTo(cTopX + px * (botW * 0.7), cTopY + py * (botW * 0.7));
    ctx.lineTo(botX + px * (botW * 0.7), botY + py * (botW * 0.7));
    ctx.lineTo(botX - px * (botW * 0.7), botY - py * (botW * 0.7));
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.moveTo(cTopX - px * (botW * 0.6), cTopY - py * (botW * 0.6));
    ctx.lineTo(cTopX + px * (botW * 0.6), cTopY + py * (botW * 0.6));
    ctx.stroke();
  });

  drawTaperedQuad(
    ctx,
    midL_X + px * 2.4,
    midL_Y + py * 2.4,
    (midL_X + midR_X) * 0.5,
    (midL_Y + midR_Y) * 0.5 + 0.6,
    midR_X - px * 2.4,
    midR_Y - py * 2.4,
    0.22,
    0.65,
    0.22,
    INK_SOFT,
    0.38,
    8
  );

  ctx.restore();
}

/**
 * Seamless unified standing jeans with room-matching upper-right sunlight -> lower-left warm shading
 */
function drawUnifiedStandingPants(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  pantsCol: string,
  pantsDark: string,
  pantsCuff: string,
  isBack: boolean
) {
  const cx = pose.cx;
  const topY = pose.hipY - 3.5;
  const crotchY = pose.hipY + 8.5;
  const botY = pose.footY - 5.0;

  const tracePants = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 12.6, topY);
    ctx.lineTo(cx + 12.6, topY);
    ctx.bezierCurveTo(cx + 13.6, pose.hipY + 8, cx + 13.0, pose.hipY + 20, cx + 11.6, botY);
    ctx.quadraticCurveTo(cx + 7.2, botY + 0.8, cx + 2.8, botY);
    ctx.quadraticCurveTo(cx + 2.2, pose.hipY + 15, cx + 1.0, crotchY);
    ctx.quadraticCurveTo(cx, crotchY - 1.4, cx - 1.0, crotchY);
    ctx.quadraticCurveTo(cx - 2.2, pose.hipY + 15, cx - 2.8, botY);
    ctx.quadraticCurveTo(cx - 7.2, botY + 0.8, cx - 11.6, botY);
    ctx.bezierCurveTo(cx - 13.0, pose.hipY + 20, cx - 13.6, pose.hipY + 8, cx - 12.6, topY);
    ctx.closePath();
  };

  ctx.save();
  // Diagonal storybook watercolor gradient matching window light (bright top-right -> cozy shaded left)
  const pantsGrad = ctx.createLinearGradient(cx + 13, topY, cx - 12, botY);
  pantsGrad.addColorStop(0, warmLit(pantsCol, 0.14));
  pantsGrad.addColorStop(0.5, pantsCol);
  pantsGrad.addColorStop(1, pantsDark);

  fillShadedAndStroke(ctx, tracePants, pantsGrad, LW_OUTER, INK, () => {
    ctx.fillStyle = pantsDark;
    ctx.globalAlpha = 0.28;
    // Under-hoodie shadow + LEFT-side ambient shadow matching room window direction!
    ctx.fillRect(cx - 15, topY - 1, 30, 4.8);
    ctx.fillRect(cx - 14.5, topY, 6.2, botY - topY + 2);
    ctx.fillRect(cx - 3.6, crotchY - 1, 7.2, botY - crotchY + 2);
    ctx.globalAlpha = 1;

    ctx.fillStyle = pantsCuff;
    ctx.fillRect(cx - 14, botY - 3.0, 28, 4.0);

    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.moveTo(cx - 12.2, botY - 2.9);
    ctx.quadraticCurveTo(cx - 7.2, botY - 2.3, cx - 2.4, botY - 2.9);
    ctx.moveTo(cx + 2.4, botY - 2.9);
    ctx.quadraticCurveTo(cx + 7.2, botY - 2.3, cx + 12.2, botY - 2.9);
    ctx.stroke();
  });

  if (isBack) {
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = LW_FINE;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, topY + 2);
    ctx.lineTo(cx, crotchY - 0.8);
    ctx.moveTo(cx - 9.6, pose.hipY + 0.5);
    ctx.lineTo(cx - 3.8, pose.hipY + 0.5);
    ctx.lineTo(cx - 4.4, pose.hipY + 5.0);
    ctx.lineTo(cx - 6.7, pose.hipY + 6.2);
    ctx.lineTo(cx - 9.0, pose.hipY + 5.0);
    ctx.closePath();
    ctx.moveTo(cx + 3.8, pose.hipY + 0.5);
    ctx.lineTo(cx + 9.6, pose.hipY + 0.5);
    ctx.lineTo(cx + 9.0, pose.hipY + 5.0);
    ctx.lineTo(cx + 6.7, pose.hipY + 6.2);
    ctx.lineTo(cx + 4.4, pose.hipY + 5.0);
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    drawTaperedQuad(ctx, cx, topY + 2.4, cx, topY + 5.8, cx, crotchY - 1.2, 0.45, 0.75, 0.3, INK_SOFT, 0.48, 8);
    drawTaperedQuad(ctx, cx - 9.8, pose.hipY + 17.5, cx - 7.2, pose.hipY + 18.1, cx - 4.8, pose.hipY + 17.4, 0.18, 0.6, 0.18, INK_SOFT, 0.35, 8);
    drawTaperedQuad(ctx, cx + 4.8, pose.hipY + 17.4, cx + 7.2, pose.hipY + 18.1, cx + 9.8, pose.hipY + 17.5, 0.18, 0.6, 0.18, INK_SOFT, 0.35, 8);
  }

  ctx.restore();
}

/**
 * LAYER 1: Base Body, Long-Hair Back Layer, Harmonized Jeans, Warm-Cream Sneakers,
 * Coupled Hands, Clean Neck, Cute Ears & Sunlit Chibi Head/Face.
 */
export function drawBaseBodyLayer(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  dir: Direction,
  frame: number
) {
  const { pose, mirrorX } = getPose(dir, frame);
  const skin = SKIN_PALETTES[appearance.skinTone] || SKIN_PALETTES.kuning_langsat;
  const pantsCol = harmonizeWarm(appearance.pantsColor || '#4B5B6E', 0.15);
  const pantsDark = warmShade(pantsCol, 0.28);
  const pantsCuff = warmLit(pantsCol, 0.16);
  // Warm cream-ivory sneakers matching the illustrated pillows & curtains in kos rooms!
  const shoeCol =
    appearance.outfit === 'sporty_lari'
      ? harmonizeWarm('#D97254', 0.16)
      : appearance.outfit === 'kemeja_kuliah' || appearance.outfit === 'blazer_modis'
        ? '#72523E'
        : '#F4EBD9';

  withViewTransform(ctx, mirrorX, () => {
    // 0. BACK HAIR SUB-LAYER (only for long hair styles)
    if (pose.view === 'front' && (appearance.hairStyle === 'panjang' || appearance.hairStyle === 'bob')) {
      const hairBase = harmonizeWarm(appearance.hairColor || '#4B3222', 0.08);
      const hairDark = warmShade(hairBase, 0.25);
      const bottomY = appearance.hairStyle === 'panjang' ? pose.headY + 44 : pose.headY + 23;
      const traceBackLong = () => {
        ctx.beginPath();
        ctx.moveTo(pose.cx - 24.0, pose.headY - 2);
        ctx.quadraticCurveTo(pose.cx - 26.8, bottomY - 10, pose.cx - 21.0, bottomY);
        ctx.quadraticCurveTo(pose.cx, bottomY + 4.5, pose.cx + 21.0, bottomY);
        ctx.quadraticCurveTo(pose.cx + 26.8, bottomY - 10, pose.cx + 24.0, pose.headY - 2);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceBackLong, hairDark, LW_OUTER, INK);
    }

    // 1. LEGS, JEANS & SNEAKERS
    if (pose.view === 'side') {
      if (pose.isSit) {
        drawTaperedPantLeg(ctx, pose.cx + 1, pose.hipY + 1, pose.cx + 19, pose.hipY + 2, 11.6, 10.2, pantsDark, warmShade(pantsDark, 0.22), warmShade(pantsCuff, 0.22));
        drawTaperedPantLeg(ctx, pose.cx + 18, pose.hipY + 2, pose.cx + 19, pose.footY - 5, 10.2, 9.2, pantsDark, warmShade(pantsDark, 0.22), warmShade(pantsCuff, 0.22));
        drawSneaker(ctx, pose.cx + 21, pose.footY - 1, 'side', warmShade(shoeCol, 0.16));

        drawTaperedPantLeg(ctx, pose.cx - 3, pose.hipY + 2, pose.cx + 14.5, pose.hipY + 3.5, 12.2, 10.8, pantsCol, pantsDark, pantsCuff);
        drawTaperedPantLeg(ctx, pose.cx + 13.5, pose.hipY + 3.5, pose.cx + 14.5, pose.footY - 3, 10.8, 9.6, pantsCol, pantsDark, pantsCuff);
        drawSneaker(ctx, pose.cx + 16.5, pose.footY + 1, 'side', shoeCol);
      } else {
        const farStepX = pose.step === 0 ? 2.2 : -pose.step * 11.8;
        const farStepY = pose.step === 0 ? -1 : pose.step === 1 ? -2.0 : -1.0;
        const nearStepX = pose.step === 0 ? -1.0 : pose.step * 11.8;
        const nearStepY = pose.step === 0 ? 0 : pose.step === -1 ? -2.0 : -0.5;

        drawSneaker(ctx, pose.cx + 2.2 + farStepX, pose.footY - 1 + farStepY, 'side', warmShade(shoeCol, 0.15));
        drawTaperedPantLeg(ctx, pose.cx + 1, pose.hipY - 2, pose.cx + 1 + farStepX, pose.footY - 5.2 + farStepY, 11.8, 9.6, pantsDark, warmShade(pantsDark, 0.22), warmShade(pantsCuff, 0.22));

        drawSneaker(ctx, pose.cx + 0.8 + nearStepX, pose.footY + nearStepY, 'side', shoeCol);
        drawTaperedPantLeg(ctx, pose.cx - 1.2, pose.hipY - 2, pose.cx - 1.2 + nearStepX, pose.footY - 4.6 + nearStepY, 12.4, 10.0, pantsCol, pantsDark, pantsCuff);
      }
    } else if (pose.view === 'back') {
      if (pose.step === 0) {
        drawSneaker(ctx, pose.cx - 7.2, pose.footY, 'back', shoeCol, true);
        drawSneaker(ctx, pose.cx + 7.2, pose.footY, 'back', shoeCol, false);
        drawUnifiedStandingPants(ctx, pose, pantsCol, pantsDark, pantsCuff, true);
      } else {
        const leftBack = pose.step === 1;
        const rightBack = pose.step === -1;

        const tracePelvis = () => {
          ctx.beginPath();
          ctx.moveTo(pose.cx - 12.8, pose.hipY - 3.5);
          ctx.lineTo(pose.cx + 12.8, pose.hipY - 3.5);
          ctx.quadraticCurveTo(pose.cx + 13.2, pose.hipY + 8, pose.cx + 11.2, pose.hipY + 10.2);
          ctx.lineTo(pose.cx - 11.2, pose.hipY + 10.2);
          ctx.quadraticCurveTo(pose.cx - 13.2, pose.hipY + 8, pose.cx - 12.8, pose.hipY - 3.5);
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, tracePelvis, pantsCol, LW_OUTER, INK);

        drawSneaker(ctx, pose.cx - 6.8, pose.footY - (leftBack ? 4.2 : 0), leftBack ? 'back_lifted' : 'back', shoeCol, true);
        drawTaperedPantLeg(ctx, pose.cx - 6.8, pose.hipY + 1, pose.cx - 6.8, pose.footY - (leftBack ? 10.0 : 5.0), 11.4, 9.4, leftBack ? pantsDark : pantsCol, pantsDark, pantsCuff);

        drawSneaker(ctx, pose.cx + 6.8, pose.footY - (rightBack ? 4.2 : 0), rightBack ? 'back_lifted' : 'back', shoeCol, false);
        drawTaperedPantLeg(ctx, pose.cx + 6.8, pose.hipY + 1, pose.cx + 6.8, pose.footY - (rightBack ? 10.0 : 5.0), 11.4, 9.4, rightBack ? pantsDark : pantsCol, pantsDark, pantsCuff);
      }
    } else {
      if (pose.isSit) {
        const traceSitLap = () => {
          ctx.beginPath();
          ctx.moveTo(pose.cx - 13.5, pose.hipY - 3);
          ctx.lineTo(pose.cx + 13.5, pose.hipY - 3);
          ctx.quadraticCurveTo(pose.cx + 15.2, pose.hipY + 12, pose.cx + 12.0, pose.hipY + 16.5);
          ctx.lineTo(pose.cx - 12.0, pose.hipY + 16.5);
          ctx.quadraticCurveTo(pose.cx - 15.2, pose.hipY + 12, pose.cx - 13.5, pose.hipY - 3);
          ctx.closePath();
        };
        drawSneaker(ctx, pose.cx - 7.8, pose.footY - 2, 'front_step', shoeCol, true);
        drawSneaker(ctx, pose.cx + 7.8, pose.footY - 2, 'front_step', shoeCol, false);
        fillShadedAndStroke(ctx, traceSitLap, pantsCol, LW_OUTER, INK);
        drawTaperedQuad(ctx, pose.cx, pose.hipY + 3, pose.cx, pose.hipY + 10, pose.cx, pose.hipY + 16, 0.45, 0.8, 0.4, INK_SOFT, 0.5, 8);
      } else if (pose.step === 0) {
        drawSneaker(ctx, pose.cx - 7.8, pose.footY, 'front', shoeCol, true);
        drawSneaker(ctx, pose.cx + 7.8, pose.footY, 'front', shoeCol, false);
        drawUnifiedStandingPants(ctx, pose, pantsCol, pantsDark, pantsCuff, false);
      } else {
        const leftFwd = pose.step === 1;
        const rightFwd = pose.step === -1;

        ctx.fillStyle = pantsCol;
        ctx.beginPath();
        ctx.moveTo(pose.cx - 12.6, pose.hipY - 3.5);
        ctx.lineTo(pose.cx + 12.6, pose.hipY - 3.5);
        ctx.lineTo(pose.cx + 11.6, pose.hipY + 8.5);
        ctx.lineTo(pose.cx - 11.6, pose.hipY + 8.5);
        ctx.closePath();
        ctx.fill();

        const drawFrontStepLeg = (side: -1 | 1, isFwd: boolean, isBack: boolean) => {
          const topX = pose.cx + side * 6.4;
          const botX = pose.cx + side * (isFwd ? 6.2 : 6.6);
          const botY = pose.footY - (isBack ? 9.0 : isFwd ? 3.8 : 5.0);
          drawSneaker(ctx, botX, pose.footY - (isBack ? 4.0 : isFwd ? -0.8 : 0), 'front_step', isBack ? warmShade(shoeCol, 0.15) : shoeCol, side < 0);
          drawTaperedPantLeg(ctx, topX, pose.hipY + 0.5, botX, botY, 11.6, isBack ? 9.2 : 9.8, isBack ? pantsDark : pantsCol, pantsDark, isBack ? warmShade(pantsCuff, 0.16) : pantsCuff);
        };

        if (leftFwd) {
          drawFrontStepLeg(1, false, true);
          drawFrontStepLeg(-1, true, false);
        } else if (rightFwd) {
          drawFrontStepLeg(-1, false, true);
          drawFrontStepLeg(1, true, false);
        }

        drawTaperedQuad(ctx, pose.cx, pose.hipY - 2.2, pose.cx, pose.hipY + 2.5, pose.cx, pose.hipY + 6.2, 0.45, 0.75, 0.3, INK_SOFT, 0.48, 8);
      }
    }

    // 2. FAR HAND (Side view)
    if (pose.view === 'side') {
      const { far } = getSideArms(pose);
      drawChibiHand(ctx, far.wristX, far.wristY, skin.shade, skin.deep, far.angle * 0.7, false, 0.92);
    }

    // 3. CLEAN SHADED NECK / NAPE
    const neckTopY = pose.view === 'back' ? pose.neckY - 9.0 : pose.neckY - 3.6;
    const neckHalfW = pose.view === 'back' ? 4.8 : 4.4;
    const traceNeck = () => {
      ctx.beginPath();
      ctx.moveTo(pose.cx - neckHalfW, neckTopY);
      ctx.lineTo(pose.cx + neckHalfW, neckTopY);
      ctx.lineTo(pose.cx + 5.4, pose.shoulderY + 3.8);
      ctx.quadraticCurveTo(pose.cx, pose.shoulderY + 6.8, pose.cx - 5.4, pose.shoulderY + 3.8);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceNeck, skin.base, 1.38, INK, () => {
      ctx.fillStyle = skin.shade;
      ctx.beginPath();
      ctx.ellipse(pose.cx - 0.6, pose.view === 'back' ? pose.neckY - 2.4 : pose.neckY - 0.6, 7.6, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. FRONT & BACK HANDS
    if (pose.view !== 'side') {
      const { left, right } = getFrontBackArms(pose);
      drawChibiHand(ctx, left.wristX, left.wristY, skin.base, skin.shade, left.angle * 0.85, false, 0.94);
      drawChibiHand(ctx, right.wristX, right.wristY, skin.base, skin.shade, right.angle * 0.85, true, 0.94);
    }

    // 5. CUTE NATURAL EARS (front view with soft inner fold; back view cleanly peeking out beside nape hair!)
    if (pose.view !== 'side') {
      const isBack = pose.view === 'back';
      [-1, 1].forEach((side) => {
        const ex = pose.cx + side * (isBack ? 19.2 : 18.1);
        const ey = pose.headY + (isBack ? 5.2 : 4.7);
        const traceEar = () => {
          ctx.beginPath();
          ctx.ellipse(ex, ey, isBack ? 3.5 : 3.2, isBack ? 4.3 : 4.1, side * (isBack ? 0.16 : 0.12), 0, Math.PI * 2);
        };
        fillShadedAndStroke(ctx, traceEar, skin.base, LW_OUTER, INK, () => {
          ctx.fillStyle = skin.shade;
          ctx.globalAlpha = isBack ? 0.34 : side < 0 ? 0.42 : 0.24;
          ctx.beginPath();
          ctx.arc(ex - side * 1.0, ey + 0.9, 2.7, 0, Math.PI * 2);
          ctx.fill();
        });

        if (!isBack) {
          drawTaperedQuad(ctx, ex + side * 0.55, ey - 1.5, ex - side * 0.95, ey + 0.2, ex + side * 0.3, ey + 1.6, 0.28, 0.7, 0.28, INK_SOFT, 0.56, 8);
        }
      });
    }

    // 6. SLEEK TAPERED ANIME-CHIBI HEAD WITH UPPER-RIGHT WINDOW SUNLIGHT -> LOWER-LEFT WARM SHADE!
    const headGrad = ctx.createLinearGradient(
      pose.cx + 15,
      pose.headY - 18,
      pose.cx - 15,
      pose.headY + 20
    );
    headGrad.addColorStop(0, warmLit(skin.base, 0.16));
    headGrad.addColorStop(0.56, skin.base);
    headGrad.addColorStop(1, mixHex(skin.base, skin.shade, 0.38));

    fillShadedAndStroke(ctx, () => traceHeadPath(ctx, pose), headGrad, LW_OUTER, INK, () => {
      // Soft lower-left warm jawline shadow accentuating the tapered chin
      ctx.fillStyle = skin.shade;
      ctx.globalAlpha = 0.22;
      if (pose.view === 'side') {
        ctx.beginPath();
        ctx.ellipse(pose.cx - 7.5, pose.headY + 12.0, 18.0, 13.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(pose.cx - 3.8, pose.headY + 19.2, 16.2, 7.6, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Side profile ear (tucked snugly behind sideburn like reference row 2)
    if (pose.view === 'side') {
      const traceSideEar = () => {
        ctx.beginPath();
        ctx.ellipse(pose.cx - 2.2, pose.headY + 5.4, 3.2, 4.2, -0.08, 0, Math.PI * 2);
      };
      fillShadedAndStroke(ctx, traceSideEar, skin.base, LW_OUTER, INK, () => {
        ctx.fillStyle = skin.shade;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(pose.cx - 1.5, pose.headY + 6.0, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
      drawTaperedQuad(ctx, pose.cx - 2.9, pose.headY + 3.8, pose.cx - 1.3, pose.headY + 5.5, pose.cx - 2.7, pose.headY + 7.0, 0.28, 0.7, 0.28, INK_SOFT, 0.54, 8);
    }

    // 7. FACIAL FEATURES
    if (pose.view !== 'back') {
      drawFaceFeatures(ctx, appearance, pose);
    }
  });
}

/**
 * Clean curved organic sleeve with directional upper-right warm light & lower-left cocoa shade
 */
function drawCurvedSleeve(
  ctx: CanvasRenderingContext2D,
  arm: ArmSpec,
  col: string,
  colShade: string,
  colCuff: string,
  isShortSleeve: boolean,
  skinBase: string,
  isLeftArm = false
) {
  ctx.save();
  ctx.translate(arm.sx, arm.sy);
  ctx.rotate(arm.angle);

  const length = arm.len;
  const topW = arm.topW;
  const cuffW = arm.cuffW;
  const curveBend = arm.bend;
  const drawLen = isShortSleeve ? length * 0.54 : length;

  if (isShortSleeve) {
    const traceBareArm = () => {
      ctx.beginPath();
      ctx.moveTo(-3.2, drawLen - 2);
      ctx.quadraticCurveTo(-3.3 + curveBend * 0.3, length * 0.78, -2.5, length + 2.0);
      ctx.lineTo(2.5, length + 2.0);
      ctx.quadraticCurveTo(3.3 + curveBend * 0.3, length * 0.78, 3.2, drawLen - 2);
      ctx.closePath();
    };
    fillShadedAndStroke(ctx, traceBareArm, skinBase, 1.38, INK);
  }

  const traceSleeve = () => {
    ctx.beginPath();
    ctx.moveTo(-topW * 0.5, 0);
    ctx.bezierCurveTo(
      -topW * 0.58 + curveBend,
      drawLen * 0.36,
      -cuffW * 0.62 + curveBend,
      drawLen * 0.75,
      -cuffW * 0.5,
      drawLen
    );
    ctx.quadraticCurveTo(0, drawLen + 1.8, cuffW * 0.5, drawLen);
    ctx.bezierCurveTo(
      cuffW * 0.62 + curveBend,
      drawLen * 0.75,
      topW * 0.58 + curveBend,
      drawLen * 0.36,
      topW * 0.5,
      0
    );
    ctx.closePath();
  };

  // Warm sunlight hits top-right sleeve; left sleeve carries cozy indoor shade
  const sleeveGrad = ctx.createLinearGradient(topW * 0.5, 0, -cuffW * 0.6, drawLen);
  sleeveGrad.addColorStop(0, isLeftArm ? col : warmLit(col, 0.22));
  sleeveGrad.addColorStop(0.55, isLeftArm ? mixHex(col, colShade, 0.22) : col);
  sleeveGrad.addColorStop(1, colShade);

  fillShadedAndStroke(ctx, traceSleeve, sleeveGrad, LW_OUTER, INK, () => {
    // Left-side warm ambient shadow matching room window direction
    ctx.fillStyle = colShade;
    ctx.globalAlpha = isLeftArm ? 0.3 : 0.22;
    ctx.beginPath();
    ctx.moveTo(-topW, -1);
    ctx.lineTo(-0.2, -1);
    ctx.lineTo(-0.8, drawLen + 3);
    ctx.lineTo(-cuffW, drawLen + 3);
    ctx.closePath();
    ctx.fill();

    if (!isShortSleeve) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = colCuff;
      ctx.beginPath();
      ctx.moveTo(-cuffW * 0.7, drawLen - 3.4);
      ctx.quadraticCurveTo(0, drawLen - 2.2, cuffW * 0.7, drawLen - 3.4);
      ctx.lineTo(cuffW * 0.7, drawLen + 3);
      ctx.lineTo(-cuffW * 0.7, drawLen + 3);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = LW_FINE;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(-cuffW * 0.52, drawLen - 3.3);
      ctx.quadraticCurveTo(0, drawLen - 2.1, cuffW * 0.52, drawLen - 3.3);
      ctx.stroke();
    }
  });

  if (!isShortSleeve) {
    drawTaperedQuad(
      ctx,
      -cuffW * 0.25 + curveBend * 0.45,
      drawLen * 0.56,
      0.3 + curveBend * 0.45,
      drawLen * 0.6,
      cuffW * 0.3 + curveBend * 0.45,
      drawLen * 0.54,
      0.2,
      0.66,
      0.2,
      INK_SOFT,
      0.42,
      8
    );
  }

  ctx.restore();
}

/**
 * LAYER 2: Storybook-Harmonized Outfits with Upper-Right Window Sunlight & Lower-Left Warm Shading
 */
export function drawOutfitLayer(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  dir: Direction,
  frame: number
) {
  const { pose, mirrorX } = getPose(dir, frame);
  const skin = SKIN_PALETTES[appearance.skinTone] || SKIN_PALETTES.kuning_langsat;
  // Harmonize outfit color into the warm sunlit kos-room color world!
  const col = harmonizeWarm(appearance.outfitColor || '#87A6BD', 0.16);
  const colDark = warmShade(col, 0.28);
  const colLight = warmLit(col, 0.22);
  const pantsCol = harmonizeWarm(appearance.pantsColor || '#4B5B6E', 0.15);
  const isShortSleeve =
    appearance.outfit === 'kaos_santai' ||
    appearance.outfit === 'smart_polo' ||
    appearance.outfit === 'daster_batik';
  const hasHood = appearance.outfit === 'jaket_terbuka' || appearance.outfit === 'hoodie';

  withViewTransform(ctx, mirrorX, () => {
    if (appearance.accessory === 'backpack' && pose.view === 'front') {
      const tracePack = () => {
        ctx.beginPath();
        ctx.moveTo(pose.cx - 16, pose.shoulderY + 2);
        ctx.quadraticCurveTo(pose.cx - 20, pose.shoulderY + 14, pose.cx - 15, pose.hipY - 3);
        ctx.lineTo(pose.cx + 15, pose.hipY - 3);
        ctx.quadraticCurveTo(pose.cx + 20, pose.shoulderY + 14, pose.cx + 16, pose.shoulderY + 2);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, tracePack, '#926746', LW_OUTER, INK);
    }

    if (pose.view === 'side' && (pose.isSit || pose.step !== 0)) {
      const { far } = getSideArms(pose);
      drawCurvedSleeve(ctx, far, colDark, warmShade(colDark, 0.2), warmLit(colDark, 0.12), isShortSleeve, skin.shade, true);
    }

    if (appearance.outfit === 'daster_batik' || appearance.outfit === 'baju_koko') {
      const hw = pose.view === 'side' ? 10.5 : 15.8;
      const traceHem = () => {
        ctx.beginPath();
        ctx.moveTo(pose.cx - hw + 2, pose.hipY - 3);
        ctx.lineTo(pose.cx + hw - 2, pose.hipY - 3);
        ctx.lineTo(pose.cx + hw + 1.2, pose.hipY + 10.5);
        ctx.quadraticCurveTo(pose.cx, pose.hipY + 13.0, pose.cx - hw - 1.2, pose.hipY + 10.5);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceHem, appearance.outfit === 'daster_batik' ? col : pantsCol, LW_OUTER, INK);
    }

    if (pose.view !== 'side') {
      const { left, right } = getFrontBackArms(pose);
      drawCurvedSleeve(ctx, left, col, colDark, colLight, isShortSleeve, skin.base, true);
      drawCurvedSleeve(ctx, right, col, colDark, colLight, isShortSleeve, skin.base, false);
    }

    const sy = pose.shoulderY;
    const hy = pose.hipY + 1.2;

    const traceTorso = () => {
      ctx.beginPath();
      if (pose.view === 'side') {
        ctx.moveTo(pose.cx - 8.0, sy + 1.0);
        ctx.quadraticCurveTo(pose.cx + 1.0, sy - 1.8, pose.cx + 8.0, sy + 1.4);
        ctx.bezierCurveTo(pose.cx + 10.5, sy + 10, pose.cx + 10.6, hy - 7, pose.cx + 9.5, hy);
        ctx.quadraticCurveTo(pose.cx, hy + 2.2, pose.cx - 9.8, hy - 0.4);
        ctx.bezierCurveTo(pose.cx - 11.4, hy - 9, pose.cx - 10.8, sy + 9, pose.cx - 8.0, sy + 1.0);
      } else {
        ctx.moveTo(pose.cx - 11.2, sy + 1.4);
        ctx.quadraticCurveTo(pose.cx, sy - 2.2, pose.cx + 11.2, sy + 1.4);
        ctx.bezierCurveTo(pose.cx + 14.2, sy + 9.5, pose.cx + 14.8, hy - 6, pose.cx + 13.8, hy);
        ctx.quadraticCurveTo(pose.cx, hy + 2.2, pose.cx - 13.8, hy);
        ctx.bezierCurveTo(pose.cx - 14.8, hy - 6, pose.cx - 14.2, sy + 9.5, pose.cx - 11.2, sy + 1.4);
      }
      ctx.closePath();
    };

    // Painterly upper-right sunlit -> lower-left warm shaded torso gradient!
    const torsoGrad = ctx.createLinearGradient(pose.cx + 14, sy, pose.cx - 14, hy);
    torsoGrad.addColorStop(0, colLight);
    torsoGrad.addColorStop(0.52, col);
    torsoGrad.addColorStop(1, mixHex(col, colDark, 0.55));

    fillShadedAndStroke(ctx, traceTorso, torsoGrad, LW_OUTER, INK, () => {
      // Soft LEFT-SIDE + bottom-hem warm indoor shadow matching window sunlight!
      ctx.fillStyle = colDark;
      ctx.globalAlpha = 0.24;
      if (pose.view === 'side') {
        ctx.fillRect(pose.cx - 13, sy - 4, 8.5, hy - sy + 10);
      } else {
        ctx.fillRect(pose.cx - 16.5, sy - 4, 9.2, hy - sy + 10);
      }
      ctx.fillRect(pose.cx - 18, hy - 4.4, 36, 7.0);
      ctx.globalAlpha = 1;

      if (pose.view === 'front') {
        switch (appearance.outfit) {
          case 'jaket_terbuka':
          case 'cardigan_blus':
          case 'blazer_modis': {
            // Cozy sunlit warm-cream inner tee (matches room pillows/curtains!)
            const teeGrad = ctx.createLinearGradient(pose.cx + 6, sy, pose.cx - 6, hy);
            teeGrad.addColorStop(0, '#FBF3E2');
            teeGrad.addColorStop(0.65, '#F3E8D3');
            teeGrad.addColorStop(1, '#E2D0B6');
            ctx.fillStyle = teeGrad;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 6.0, sy - 2);
            ctx.lineTo(pose.cx + 6.0, sy - 2);
            ctx.lineTo(pose.cx + 5.2, hy + 3);
            ctx.lineTo(pose.cx - 5.2, hy + 3);
            ctx.closePath();
            ctx.fill();

            // Soft left-edge inner shadow cast by jacket flap
            ctx.fillStyle = '#DBC7AA';
            ctx.globalAlpha = 0.55;
            ctx.fillRect(pose.cx - 6.0, sy - 2, 2.8, hy - sy + 6);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = INK;
            ctx.lineWidth = LW_MED;
            ctx.beginPath();
            ctx.arc(pose.cx, sy - 0.5, 5.0, 0.14 * Math.PI, 0.86 * Math.PI);
            ctx.stroke();

            drawTaperedQuad(ctx, pose.cx - 3.2, hy - 5.8, pose.cx - 0.4, hy - 4.8, pose.cx + 2.4, hy - 6.0, 0.18, 0.6, 0.18, INK_SOFT, 0.34, 8);

            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.18;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 5.8, sy);
            ctx.quadraticCurveTo(pose.cx - 4.9, sy + 14, pose.cx - 5.2, hy + 2);
            ctx.moveTo(pose.cx + 5.8, sy);
            ctx.quadraticCurveTo(pose.cx + 4.9, sy + 14, pose.cx + 5.2, hy + 2);
            ctx.stroke();

            if (appearance.outfit === 'jaket_terbuka') {
              drawTaperedQuad(ctx, pose.cx - 11.8, hy - 9.2, pose.cx - 9.2, hy - 6.2, pose.cx - 8.5, hy - 3.4, 0.3, 0.76, 0.3, INK_SOFT, 0.66, 8);
              drawTaperedQuad(ctx, pose.cx + 11.8, hy - 9.2, pose.cx + 9.2, hy - 6.2, pose.cx + 8.5, hy - 3.4, 0.3, 0.76, 0.3, INK_SOFT, 0.66, 8);

              ctx.strokeStyle = INK_SOFT;
              ctx.lineWidth = LW_FINE;
              ctx.globalAlpha = 0.66;
              ctx.beginPath();
              ctx.moveTo(pose.cx - 15, hy - 3.2);
              ctx.lineTo(pose.cx - 5.3, hy - 3.2);
              ctx.moveTo(pose.cx + 5.3, hy - 3.2);
              ctx.lineTo(pose.cx + 15, hy - 3.2);
              ctx.stroke();
              ctx.globalAlpha = 1;
            } else if (appearance.outfit === 'blazer_modis') {
              ctx.fillStyle = colLight;
              ctx.strokeStyle = INK;
              ctx.lineWidth = LW_MED;
              [-1, 1].forEach((s) => {
                ctx.beginPath();
                ctx.moveTo(pose.cx + s * 5.8, sy);
                ctx.lineTo(pose.cx + s * 10.2, sy + 8.2);
                ctx.lineTo(pose.cx + s * 5.4, sy + 14.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              });
            } else {
              ctx.fillStyle = '#FBF2E1';
              [11, 17.5, 24].forEach((dy) => {
                ctx.beginPath();
                ctx.arc(pose.cx - 7.5, sy + dy, 1.15, 0, Math.PI * 2);
                ctx.fill();
              });
            }
            break;
          }
          case 'hoodie': {
            ctx.fillStyle = colDark;
            ctx.globalAlpha = 0.2;
            ctx.fillRect(pose.cx - 15, hy - 3.8, 30, 5);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = LW_FINE;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 14.5, hy - 3.6);
            ctx.quadraticCurveTo(pose.cx, hy - 2.4, pose.cx + 14.5, hy - 3.6);
            ctx.stroke();

            ctx.fillStyle = warmShade(col, 0.12);
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 8.6, hy - 12.2);
            ctx.lineTo(pose.cx + 8.6, hy - 12.2);
            ctx.lineTo(pose.cx + 10.4, hy - 3.8);
            ctx.lineTo(pose.cx - 10.4, hy - 3.8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
          }
          case 'kemeja_kuliah':
          case 'smart_polo':
          case 'baju_koko': {
            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = LW_FINE;
            ctx.beginPath();
            ctx.moveTo(pose.cx, sy + 4);
            ctx.lineTo(pose.cx, hy + 1);
            ctx.stroke();

            ctx.fillStyle = '#FBF2E1';
            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = 0.7;
            [9.5, 16, 22.5].forEach((dy) => {
              ctx.beginPath();
              ctx.arc(pose.cx, sy + dy, 1.1, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            });

            ctx.fillStyle = colLight;
            ctx.strokeStyle = INK;
            ctx.lineWidth = LW_MED;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 7.8, sy - 0.5);
            ctx.lineTo(pose.cx - 2.2, sy + 6.4);
            ctx.lineTo(pose.cx, sy + 2.2);
            ctx.lineTo(pose.cx + 2.2, sy + 6.4);
            ctx.lineTo(pose.cx + 7.8, sy - 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
          }
          case 'sweater_pastel': {
            ctx.fillStyle = '#FBF2E1';
            ctx.strokeStyle = INK;
            ctx.lineWidth = LW_MED;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 7.0, sy - 0.5);
            ctx.quadraticCurveTo(pose.cx - 4.2, sy + 5.8, pose.cx, sy + 2.8);
            ctx.quadraticCurveTo(pose.cx + 4.2, sy + 5.8, pose.cx + 7.0, sy - 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = LW_FINE;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 14.5, hy - 3.8);
            ctx.quadraticCurveTo(pose.cx, hy - 2.4, pose.cx + 14.5, hy - 3.8);
            ctx.stroke();
            break;
          }
          case 'jaket_outdoor': {
            ctx.fillStyle = '#F2E4CC';
            ctx.fillRect(pose.cx - 16, sy + 8.2, 32, 6.4);
            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(pose.cx, sy - 1);
            ctx.lineTo(pose.cx, hy + 2);
            ctx.stroke();
            break;
          }
          case 'jaket_ojol': {
            ctx.fillStyle = '#2E3133';
            ctx.fillRect(pose.cx - 16, sy + 12, 32, 7.6);
            ctx.fillStyle = '#A8D8A6';
            ctx.fillRect(pose.cx - 16, sy + 9.5, 32, 2.5);
            break;
          }
          case 'celemek_warteg': {
            ctx.fillStyle = '#EFE2CB';
            ctx.strokeStyle = INK;
            ctx.lineWidth = LW_MED;
            ctx.beginPath();
            ctx.moveTo(pose.cx - 8.8, sy + 5);
            ctx.lineTo(pose.cx + 8.8, sy + 5);
            ctx.lineTo(pose.cx + 9.6, hy + 2);
            ctx.lineTo(pose.cx - 9.6, hy + 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
          }
          case 'batik_dosen':
          case 'daster_batik': {
            ctx.fillStyle = '#E8C588';
            for (let bx = -7.5; bx <= 7.5; bx += 7.5) {
              ctx.beginPath();
              ctx.moveTo(pose.cx + bx, sy + 8);
              ctx.lineTo(pose.cx + bx + 2.6, sy + 12);
              ctx.lineTo(pose.cx + bx, sy + 16);
              ctx.lineTo(pose.cx + bx - 2.6, sy + 12);
              ctx.closePath();
              ctx.fill();
            }
            break;
          }
          case 'sporty_lari': {
            ctx.fillStyle = '#F4DF9E';
            ctx.fillRect(pose.cx - 16, sy + 7, 32, 5.0);
            break;
          }
          default: {
            ctx.strokeStyle = INK;
            ctx.lineWidth = LW_MED;
            ctx.beginPath();
            ctx.arc(pose.cx, sy - 0.5, 5.2, 0.14 * Math.PI, 0.86 * Math.PI);
            ctx.stroke();
            ctx.strokeStyle = INK_SOFT;
            ctx.lineWidth = LW_FINE;
            ctx.beginPath();
            ctx.moveTo(pose.cx + 3.2, sy + 8.8);
            ctx.lineTo(pose.cx + 8.8, sy + 8.8);
            ctx.lineTo(pose.cx + 8.8, sy + 14.0);
            ctx.quadraticCurveTo(pose.cx + 6.0, sy + 15.5, pose.cx + 3.2, sy + 14.0);
            ctx.closePath();
            ctx.stroke();
            break;
          }
        }
      } else if (pose.view === 'side') {
        if (
          appearance.outfit === 'jaket_terbuka' ||
          appearance.outfit === 'cardigan_blus' ||
          appearance.outfit === 'blazer_modis'
        ) {
          ctx.fillStyle = '#F6ECD8';
          ctx.beginPath();
          ctx.moveTo(pose.cx + 4.4, sy - 2);
          ctx.lineTo(pose.cx + 11.5, sy - 2);
          ctx.lineTo(pose.cx + 11.5, hy + 4);
          ctx.lineTo(pose.cx + 3.8, hy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = LW_MED;
          ctx.beginPath();
          ctx.moveTo(pose.cx + 4.4, sy);
          ctx.quadraticCurveTo(pose.cx + 5.0, sy + 14, pose.cx + 3.8, hy + 2);
          ctx.stroke();
        }
        if (hasHood) {
          ctx.strokeStyle = INK_SOFT;
          ctx.lineWidth = LW_FINE;
          ctx.beginPath();
          ctx.moveTo(pose.cx - 11.5, hy - 3.4);
          ctx.lineTo(pose.cx + 4.5, hy - 3.4);
          ctx.moveTo(pose.cx + 0.5, hy - 10.2);
          ctx.quadraticCurveTo(pose.cx + 2.4, hy - 7.0, pose.cx + 2.2, hy - 3.6);
          ctx.stroke();
        }
      } else if (hasHood || appearance.outfit === 'sweater_pastel') {
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = LW_FINE;
        ctx.beginPath();
        ctx.moveTo(pose.cx - 14.5, hy - 3.4);
        ctx.quadraticCurveTo(pose.cx, hy - 2.2, pose.cx + 14.5, hy - 3.4);
        ctx.stroke();
      }
    });

    // HOOD COLLAR & WARM-CREAM DRAWSTRINGS
    if (hasHood) {
      if (pose.view === 'front') {
        [-1, 1].forEach((s) => {
          const traceCollar = () => {
            ctx.beginPath();
            ctx.moveTo(pose.cx + s * 4.4, sy - 2.3);
            ctx.quadraticCurveTo(pose.cx + s * 10.0, sy - 2.0, pose.cx + s * 10.6, sy + 3.8);
            ctx.quadraticCurveTo(pose.cx + s * 7.2, sy + 6.8, pose.cx + s * 5.4, sy + 2.8);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceCollar, s > 0 ? colLight : col, LW_MED, INK);

          ctx.beginPath();
          ctx.moveTo(pose.cx + s * 6.5, sy + 3.0);
          ctx.quadraticCurveTo(pose.cx + s * 7.3, sy + 8.4, pose.cx + s * 6.9, sy + 13.0);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.strokeStyle = '#FBF3E2';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });
      } else if (pose.view === 'side') {
        const traceSideHood = () => {
          ctx.beginPath();
          ctx.moveTo(pose.cx - 1.4, sy - 2.0);
          ctx.bezierCurveTo(pose.cx - 10.8, sy - 5.0, pose.cx - 15.2, sy + 2.5, pose.cx - 11.4, sy + 9.2);
          ctx.quadraticCurveTo(pose.cx - 6.0, sy + 10.6, pose.cx + 0.5, sy + 3.8);
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceSideHood, col, LW_OUTER, INK);
        drawTaperedQuad(ctx, pose.cx - 10.2, sy + 3.0, pose.cx - 6.0, sy + 0.8, pose.cx - 1.8, sy + 3.6, 0.28, 0.74, 0.28, INK_SOFT, 0.54, 8);
      } else {
        // Natural shoulder-to-shoulder draped hood matching Row 3 of reference
        const traceBackHood = () => {
          ctx.beginPath();
          ctx.moveTo(pose.cx - 10.6, sy - 1.2);
          ctx.quadraticCurveTo(pose.cx, sy - 3.6, pose.cx + 10.6, sy - 1.2);
          ctx.bezierCurveTo(pose.cx + 14.2, sy + 2.8, pose.cx + 13.0, sy + 9.2, pose.cx + 6.2, sy + 11.4);
          ctx.quadraticCurveTo(pose.cx, sy + 13.0, pose.cx - 6.2, sy + 11.4);
          ctx.bezierCurveTo(pose.cx - 13.0, sy + 9.2, pose.cx - 14.2, sy + 2.8, pose.cx - 10.6, sy - 1.2);
          ctx.closePath();
        };
        const hoodGrad = ctx.createLinearGradient(pose.cx + 12, sy - 2, pose.cx - 12, sy + 12);
        hoodGrad.addColorStop(0, colLight);
        hoodGrad.addColorStop(0.55, col);
        hoodGrad.addColorStop(1, mixHex(col, colDark, 0.45));
        fillShadedAndStroke(ctx, traceBackHood, hoodGrad, LW_OUTER, INK, () => {
          ctx.fillStyle = colDark;
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.ellipse(pose.cx - 2.5, sy + 10.0, 14.0, 4.6, -0.06, 0, Math.PI * 2);
          ctx.fill();
        });
        // Soft natural folded cloth seam & U-drape creases across the hood
        drawTaperedQuad(ctx, pose.cx - 9.4, sy + 2.6, pose.cx, sy + 8.6, pose.cx + 9.4, sy + 2.6, 0.3, 0.78, 0.3, INK_SOFT, 0.52, 10);
        drawTaperedQuad(ctx, pose.cx - 5.0, sy + 0.6, pose.cx, sy + 3.4, pose.cx + 5.0, sy + 0.6, 0.24, 0.6, 0.24, INK_SOFT, 0.36, 8);
      }
    }

    if (pose.view === 'side') {
      const { near } = getSideArms(pose);
      drawChibiHand(ctx, near.wristX, near.wristY, skin.base, skin.shade, near.angle * 0.72, false, 0.94);
      drawCurvedSleeve(ctx, near, col, colDark, colLight, isShortSleeve, skin.base, false);
    }

    if (appearance.accessory === 'backpack' && pose.view !== 'front') {
      const tracePack = () => {
        ctx.beginPath();
        if (pose.view === 'back') {
          ctx.moveTo(pose.cx - 10.5, sy + 4);
          ctx.quadraticCurveTo(pose.cx, sy + 1, pose.cx + 10.5, sy + 4);
          ctx.quadraticCurveTo(pose.cx + 12.5, sy + 16, pose.cx + 10.5, hy - 1);
          ctx.quadraticCurveTo(pose.cx, hy + 2, pose.cx - 10.5, hy - 1);
          ctx.quadraticCurveTo(pose.cx - 12.5, sy + 16, pose.cx - 10.5, sy + 4);
        } else {
          ctx.moveTo(pose.cx - 10.5, sy + 4);
          ctx.quadraticCurveTo(pose.cx - 18, sy + 12, pose.cx - 15, hy - 1);
          ctx.lineTo(pose.cx - 8.5, hy - 1);
        }
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, tracePack, '#926746', LW_OUTER, INK);
    }

    if (appearance.accessory === 'totebag') {
      const bx = pose.view === 'side' ? pose.cx - 11.5 : pose.cx + 9.5;
      const traceTote = () => {
        ctx.beginPath();
        ctx.moveTo(bx, sy + 14);
        ctx.lineTo(bx + 10.8, sy + 14);
        ctx.lineTo(bx + 11.8, hy + 2);
        ctx.quadraticCurveTo(bx + 5.5, hy + 3.8, bx - 1, hy + 2);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceTote, '#EBDCBF', LW_OUTER, INK);
    }

    if (appearance.accessory === 'towel') {
      const traceTowel = () => {
        ctx.beginPath();
        ctx.moveTo(pose.cx - 12.8, sy - 2);
        ctx.lineTo(pose.cx - 5.6, sy - 2);
        ctx.lineTo(pose.cx - 6.0, sy + 15.5);
        ctx.lineTo(pose.cx - 13.2, sy + 15.5);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceTowel, '#F5EBDA', LW_OUTER, INK);
    }

    if (appearance.accessory === 'watch' && pose.view !== 'back') {
      ctx.fillStyle = '#D6AF4A';
      ctx.fillRect(pose.cx + (pose.view === 'side' ? -4 : 14), sy + 19.5, 4.2, 2.3);
    }
  });
}

/**
 * LAYER 3: Clean, Fluffy, Storybook-Lit Hair / Hijab / Peci
 * Warm walnut-umber outlines + upper-right golden window sheen + delicate tapered flow strands
 */
export function drawHairLayer(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  dir: Direction,
  frame: number
) {
  const { pose, mirrorX } = getPose(dir, frame);
  const hairCol = harmonizeWarm(appearance.hairColor || '#4B3222', 0.09);
  const hairTop = warmLit(hairCol, 0.16);
  const hairDark = warmShade(hairCol, 0.24);
  const hairSheen = mixHex(warmLit(hairCol, 0.36), '#9E7354', 0.28);
  const cx = pose.cx;
  const hy = pose.headY;

  const makeHairGrad = (topY = hy - 30, botY = hy + 18) => {
    // Diagonal sunlit crown gradient matching kos room upper-right window!
    const g = ctx.createLinearGradient(cx + 16, topY, cx - 16, botY);
    g.addColorStop(0, hairTop);
    g.addColorStop(0.5, hairCol);
    g.addColorStop(1, hairDark);
    return g;
  };

  const paintHairInterior = (
    sheenY = hy - 14.8,
    flowMode: 'standard' | 'curtain' | 'none' = 'standard'
  ) => {
    // Extra soft warm sunlight kiss along upper-right crown matching kos window!
    const patches =
      flowMode === 'curtain' && pose.view === 'front'
        ? [
            { x: cx - 11.4, y: sheenY - 1.0, rx: 9.0, ry: 3.9, rot: -0.32, a: 0.44 },
            { x: cx + 11.8, y: sheenY - 1.8, rx: 10.4, ry: 4.5, rot: 0.32, a: 0.68 },
            { x: cx + 17.2, y: sheenY + 4.4, rx: 5.6, ry: 2.6, rot: 0.56, a: 0.52 },
          ]
        : pose.view === 'side'
          ? [
              { x: cx - 7.8, y: sheenY + 1.0, rx: 8.4, ry: 3.8, rot: -0.25, a: 0.48 },
              { x: cx + 4.6, y: sheenY - 1.0, rx: 8.0, ry: 3.8, rot: 0.18, a: 0.62 },
            ]
          : [
              { x: cx - 10.0, y: sheenY + 1.0, rx: 8.2, ry: 3.6, rot: -0.2, a: 0.42 },
              { x: cx + 1.5, y: sheenY - 1.6, rx: 7.4, ry: 3.4, rot: 0.06, a: 0.56 },
              { x: cx + 11.2, y: sheenY + 0.6, rx: 8.8, ry: 4.0, rot: 0.24, a: 0.66 },
            ];

    patches.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, p.ry / p.rx);
      const rg = ctx.createRadialGradient(0, 0, p.rx * 0.1, 0, 0, p.rx);
      rg.addColorStop(0, hexToRgba(hairSheen, p.a));
      rg.addColorStop(0.58, hexToRgba(hairSheen, p.a * 0.42));
      rg.addColorStop(1, hexToRgba(hairSheen, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Subtle warm shadow on lower-left hair tips
    ctx.fillStyle = hairDark;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.ellipse(cx - 5, hy + 11.0, 27, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (flowMode === 'curtain' && pose.view === 'front') {
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(cx, hy - 19.6, 3.5, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (flowMode === 'curtain') {
      if (pose.view === 'front') {
        drawTaperedQuad(ctx, cx, hy - 23.6, cx - 0.1, hy - 19.4, cx, hy - 15.6, 0.98, 0.78, 0.22, INK, 0.58, 10);
        drawTaperedQuad(ctx, cx - 1.4, hy - 21.4, cx - 11.2, hy - 17.0, cx - 16.0, hy - 4.4, 0.6, 0.76, 0.18, INK_SOFT, 0.42, 12);
        drawTaperedQuad(ctx, cx - 4.4, hy - 23.6, cx - 16.5, hy - 16.5, cx - 22.0, hy - 3.0, 0.5, 0.7, 0.18, INK_SOFT, 0.36, 12);
        drawTaperedQuad(ctx, cx + 1.4, hy - 21.4, cx + 11.2, hy - 17.0, cx + 16.0, hy - 4.4, 0.6, 0.76, 0.18, INK_SOFT, 0.42, 12);
        drawTaperedQuad(ctx, cx + 4.4, hy - 23.6, cx + 16.5, hy - 16.5, cx + 22.0, hy - 3.0, 0.5, 0.7, 0.18, INK_SOFT, 0.36, 12);
      } else if (pose.view === 'side') {
        drawTaperedQuad(ctx, cx + 2.4, hy - 22.4, cx + 12.0, hy - 15.0, cx + 13.5, hy - 2.0, 0.55, 0.74, 0.18, INK_SOFT, 0.42, 12);
        drawTaperedQuad(ctx, cx - 1.5, hy - 23.0, cx - 11.0, hy - 14.0, cx - 15.0, hy + 1.5, 0.5, 0.7, 0.18, INK_SOFT, 0.36, 12);
      } else {
        drawTaperedQuad(ctx, cx - 7.5, hy - 20.0, cx - 13.0, hy - 6.0, cx - 11.0, hy + 8.0, 0.48, 0.7, 0.18, INK_SOFT, 0.36, 12);
        drawTaperedQuad(ctx, cx + 7.5, hy - 20.0, cx + 13.0, hy - 6.0, cx + 11.0, hy + 8.0, 0.48, 0.7, 0.18, INK_SOFT, 0.36, 12);
      }
    } else if (flowMode === 'standard') {
      if (pose.view === 'front') {
        drawTaperedQuad(ctx, cx - 2, hy - 22.5, cx - 10.5, hy - 14, cx - 13.5, hy - 4.5, 0.5, 0.72, 0.18, INK_SOFT, 0.34, 12);
        drawTaperedQuad(ctx, cx + 3.5, hy - 22.0, cx + 10.5, hy - 13.5, cx + 12.5, hy - 4.5, 0.5, 0.72, 0.18, INK_SOFT, 0.34, 12);
      } else if (pose.view === 'side') {
        drawTaperedQuad(ctx, cx - 2, hy - 21.5, cx - 11.5, hy - 13, cx - 15.5, hy - 1, 0.5, 0.7, 0.18, INK_SOFT, 0.34, 12);
      } else {
        drawTaperedQuad(ctx, cx - 8, hy - 18, cx - 11.5, hy - 4, cx - 9.5, hy + 8, 0.48, 0.68, 0.18, INK_SOFT, 0.34, 12);
        drawTaperedQuad(ctx, cx + 8, hy - 18, cx + 11.5, hy - 4, cx + 9.5, hy + 8, 0.48, 0.68, 0.18, INK_SOFT, 0.34, 12);
      }
    }
  };

  withViewTransform(ctx, mirrorX, () => {
    if (appearance.accessory === 'glasses' && pose.view !== 'back') {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillStyle = 'rgba(255, 248, 232, 0.24)';
      const ey = hy + 4.9;
      if (pose.view === 'front') {
        [-7.9, 7.9].forEach((dx) => {
          ctx.beginPath();
          ctx.arc(cx + dx, ey, 4.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(cx - 3.2, ey);
        ctx.lineTo(cx + 3.2, ey);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(cx + 10.6, ey - 0.2, 3.6, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 7.0, ey - 0.5);
        ctx.lineTo(cx - 1.6, ey + 0.7);
        ctx.stroke();
      }
      ctx.restore();
    }

    switch (appearance.hairStyle) {
      case 'belah_tengah': {
        const traceBelahTengah = () => {
          ctx.beginPath();
          if (pose.view === 'back') {
            // Proportioned fluffy curtain-hair back view: tapers neatly above ears so both ears peek cleanly out!
            ctx.moveTo(cx, hy - 23.6);
            ctx.bezierCurveTo(cx + 6.6, hy - 28.0, cx + 15.6, hy - 25.8, cx + 19.6, hy - 17.8);
            ctx.quadraticCurveTo(cx + 22.0, hy - 13.2, cx + 22.2, hy - 7.2);
            ctx.quadraticCurveTo(cx + 22.2, hy - 1.6, cx + 19.4, hy + 2.4);
            // Tucks gently behind the ear & tapers smoothly to layered nape tufts above the neck
            ctx.quadraticCurveTo(cx + 18.8, hy + 10.8, cx + 14.4, hy + 15.8);
            ctx.quadraticCurveTo(cx + 10.2, hy + 19.0, cx + 6.2, hy + 18.8);
            ctx.quadraticCurveTo(cx + 3.2, hy + 20.6, cx, hy + 19.2);
            ctx.quadraticCurveTo(cx - 3.2, hy + 20.6, cx - 6.2, hy + 18.8);
            ctx.quadraticCurveTo(cx - 10.2, hy + 19.0, cx - 14.4, hy + 15.8);
            ctx.quadraticCurveTo(cx - 18.8, hy + 10.8, cx - 19.4, hy + 2.4);
            ctx.quadraticCurveTo(cx - 22.2, hy - 1.6, cx - 22.2, hy - 7.2);
            ctx.quadraticCurveTo(cx - 22.0, hy - 13.2, cx - 19.6, hy - 17.8);
            ctx.bezierCurveTo(cx - 15.6, hy - 25.8, cx - 6.6, hy - 28.0, cx, hy - 23.6);
          } else if (pose.view === 'side') {
            ctx.moveTo(cx + 12.0, hy - 19.2);
            ctx.bezierCurveTo(cx + 19.0, hy - 13.4, cx + 19.8, hy - 3.2, cx + 15.8, hy + 0.8);
            ctx.quadraticCurveTo(cx + 14.0, hy - 4.4, cx + 10.8, hy - 7.4);
            ctx.quadraticCurveTo(cx + 9.4, hy - 0.6, cx + 5.8, hy + 2.4);
            ctx.quadraticCurveTo(cx + 3.6, hy - 1.6, cx + 0.4, hy - 3.8);
            ctx.quadraticCurveTo(cx - 1.4, hy + 4.0, cx - 4.0, hy + 9.4);
            ctx.quadraticCurveTo(cx - 10.2, hy + 14.6, cx - 16.4, hy + 12.6);
            ctx.quadraticCurveTo(cx - 20.8, hy + 9.6, cx - 22.0, hy + 3.4);
            ctx.bezierCurveTo(cx - 25.2, hy - 5.2, cx - 22.0, hy - 19.4, cx - 10.6, hy - 24.6);
            ctx.quadraticCurveTo(cx - 13.6, hy - 27.2, cx - 10.8, hy - 27.8);
            ctx.quadraticCurveTo(cx - 3.8, hy - 27.6, cx + 2.0, hy - 25.2);
            ctx.bezierCurveTo(cx + 7.2, hy - 24.8, cx + 10.4, hy - 22.2, cx + 12.0, hy - 19.2);
          } else {
            ctx.moveTo(cx, hy - 23.0);
            ctx.bezierCurveTo(cx + 5.6, hy - 28.6, cx + 14.4, hy - 27.6, cx + 19.0, hy - 20.8);
            ctx.quadraticCurveTo(cx + 21.4, hy - 20.2, cx + 22.0, hy - 17.6);
            ctx.quadraticCurveTo(cx + 20.8, hy - 15.6, cx + 20.4, hy - 14.6);
            ctx.bezierCurveTo(cx + 23.4, hy - 10.6, cx + 24.4, hy - 5.4, cx + 24.6, hy - 3.0);
            ctx.quadraticCurveTo(cx + 22.6, hy - 2.0, cx + 21.4, hy - 1.2);
            ctx.quadraticCurveTo(cx + 22.4, hy + 1.6, cx + 21.0, hy + 3.4);
            ctx.quadraticCurveTo(cx + 19.8, hy + 2.8, cx + 19.0, hy + 2.4);
            ctx.quadraticCurveTo(cx + 19.0, hy + 6.0, cx + 17.6, hy + 7.6);
            ctx.quadraticCurveTo(cx + 16.4, hy + 4.2, cx + 15.4, hy + 0.4);
            ctx.quadraticCurveTo(cx + 13.6, hy + 1.4, cx + 11.6, hy + 0.2);
            ctx.quadraticCurveTo(cx + 12.0, hy - 2.8, cx + 10.4, hy - 5.2);
            ctx.quadraticCurveTo(cx + 8.6, hy - 1.6, cx + 6.4, hy - 2.6);
            ctx.bezierCurveTo(cx + 5.2, hy - 7.8, cx + 3.8, hy - 13.4, cx + 0.4, hy - 15.8);
            ctx.quadraticCurveTo(cx, hy - 16.8, cx - 0.4, hy - 15.8);
            ctx.bezierCurveTo(cx - 3.8, hy - 13.4, cx - 5.2, hy - 7.8, cx - 6.4, hy - 2.6);
            ctx.quadraticCurveTo(cx - 8.6, hy - 1.6, cx - 10.4, hy - 5.2);
            ctx.quadraticCurveTo(cx - 12.0, hy - 2.8, cx - 11.6, hy + 0.2);
            ctx.quadraticCurveTo(cx - 13.6, hy + 1.4, cx - 15.4, hy + 0.4);
            ctx.quadraticCurveTo(cx - 16.4, hy + 4.2, cx - 17.6, hy + 7.6);
            ctx.quadraticCurveTo(cx - 19.0, hy + 6.0, cx - 19.0, hy + 2.4);
            ctx.quadraticCurveTo(cx - 19.8, hy + 2.8, cx - 21.0, hy + 3.4);
            ctx.quadraticCurveTo(cx - 22.4, hy + 1.6, cx - 21.4, hy - 1.2);
            ctx.quadraticCurveTo(cx - 22.6, hy - 2.0, cx - 24.6, hy - 3.0);
            ctx.bezierCurveTo(cx - 24.4, hy - 5.4, cx - 23.4, hy - 10.6, cx - 20.4, hy - 14.6);
            ctx.quadraticCurveTo(cx - 22.0, hy - 17.6, cx - 20.6, hy - 20.0);
            ctx.quadraticCurveTo(cx - 18.8, hy - 19.8, cx - 18.2, hy - 20.8);
            ctx.bezierCurveTo(cx - 14.0, hy - 27.6, cx - 5.2, hy - 28.6, cx, hy - 23.0);
          }
          ctx.closePath();
        };

        fillShadedAndStroke(ctx, traceBelahTengah, makeHairGrad(hy - 30, hy + 14), LW_OUTER, INK, () => {
          paintHairInterior(hy - 14.6, 'curtain');
        });
        break;
      }

      case 'hijab': {
        const skin = SKIN_PALETTES[appearance.skinTone] || SKIN_PALETTES.kuning_langsat;
        if (pose.view === 'back') {
          const traceTail = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 14, hy + 19);
            ctx.quadraticCurveTo(cx - 16, hy + 33, cx - 12, hy + 37);
            ctx.lineTo(cx - 4, hy + 34);
            ctx.lineTo(cx - 6, hy + 19);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceTail, hairDark, LW_OUTER, INK);

          const traceDome = () => {
            ctx.beginPath();
            ctx.moveTo(cx, hy - 26.2);
            ctx.bezierCurveTo(cx + 18.8, hy - 26.2, cx + 26.4, hy - 12.2, cx + 25.4, hy + 6);
            ctx.bezierCurveTo(cx + 24.4, hy + 18.8, cx + 13.8, hy + 25.6, cx, hy + 26.0);
            ctx.bezierCurveTo(cx - 13.8, hy + 25.6, cx - 24.4, hy + 18.8, cx - 25.4, hy + 6);
            ctx.bezierCurveTo(cx - 26.4, hy - 12.2, cx - 18.8, hy - 26.2, cx, hy - 26.2);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceDome, makeHairGrad(hy - 27, hy + 27), LW_OUTER, INK, () => {
            paintHairInterior(hy - 15.5, 'none');
          });

          const traceFold = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 16.5, hy + 19.5);
            ctx.quadraticCurveTo(cx, hy + 29, cx + 16.5, hy + 19.5);
            ctx.quadraticCurveTo(cx + 12.5, hy + 28, cx, hy + 30);
            ctx.quadraticCurveTo(cx - 12.5, hy + 28, cx - 16.5, hy + 19.5);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceFold, hairDark, LW_OUTER, INK);
        } else if (pose.view === 'side') {
          const traceSideTail = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 14, hy + 16);
            ctx.quadraticCurveTo(cx - 21.5, hy + 27.5, cx - 16.5, hy + 35);
            ctx.lineTo(cx - 8, hy + 30.5);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceSideTail, hairDark, LW_OUTER, INK);

          const traceSideHijab = () => {
            ctx.beginPath();
            ctx.moveTo(cx + 14.8, hy - 20.0);
            ctx.bezierCurveTo(cx + 23.4, hy - 10.8, cx + 23.0, hy + 11.8, cx + 12.0, hy + 23.0);
            ctx.quadraticCurveTo(cx + 4, hy + 28.8, cx - 11.8, hy + 26.8);
            ctx.bezierCurveTo(cx - 26.0, hy + 20.5, cx - 27.8, hy + 2, cx - 25.4, hy - 10);
            ctx.bezierCurveTo(cx - 21.6, hy - 23.0, cx - 5, hy - 26.8, cx + 14.8, hy - 20.0);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceSideHijab, makeHairGrad(hy - 27, hy + 27), LW_OUTER, INK, () => {
            paintHairInterior(hy - 15.5, 'none');
          });

          const traceSideFace = () => {
            ctx.beginPath();
            ctx.moveTo(cx + 6.2, hy - 13.4);
            ctx.bezierCurveTo(cx + 14.4, hy - 12.4, cx + 16.0, hy - 6.0, cx + 15.6, hy + 0.8);
            ctx.bezierCurveTo(cx + 17.4, hy + 2.6, cx + 18.8, hy + 4.4, cx + 18.2, hy + 5.6);
            ctx.bezierCurveTo(cx + 17.8, hy + 6.5, cx + 16.7, hy + 6.9, cx + 16.8, hy + 7.9);
            ctx.bezierCurveTo(cx + 16.8, hy + 10.8, cx + 14.6, hy + 16.4, cx + 9.8, hy + 19.2);
            ctx.quadraticCurveTo(cx + 0.6, hy + 14.0, cx + 0.2, hy - 1.5);
            ctx.quadraticCurveTo(cx + 0.8, hy - 11.6, cx + 6.2, hy - 13.4);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceSideFace, skin.base, LW_OUTER, INK);
          drawTaperedQuad(ctx, cx + 10.2, hy + 22.8, cx + 1, hy + 25.2, cx - 11.0, hy + 22.4, 0.32, 0.84, 0.28, INK_SOFT, 0.58, 10);
          drawFaceFeatures(ctx, appearance, pose);
        } else {
          const traceFrontHijab = () => {
            ctx.beginPath();
            ctx.moveTo(cx, hy - 25.0);
            ctx.bezierCurveTo(cx + 16.2, hy - 25.0, cx + 22.4, hy - 11.4, cx + 21.4, hy + 5.6);
            ctx.bezierCurveTo(cx + 20.4, hy + 17.6, cx + 11.8, hy + 23.8, cx, hy + 24.4);
            ctx.bezierCurveTo(cx - 11.8, hy + 23.8, cx - 20.4, hy + 17.6, cx - 21.4, hy + 5.6);
            ctx.bezierCurveTo(cx - 22.4, hy - 11.4, cx - 16.2, hy - 25.0, cx, hy - 25.0);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceFrontHijab, makeHairGrad(hy - 27, hy + 27), LW_OUTER, INK, () => {
            paintHairInterior(hy - 16.0, 'none');
          });

          const traceDrape = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 17.0, hy + 17.2);
            ctx.quadraticCurveTo(cx, hy + 27.4, cx + 17.0, hy + 17.2);
            ctx.quadraticCurveTo(cx + 14.4, hy + 28.8, cx, hy + 30.8);
            ctx.quadraticCurveTo(cx - 14.4, hy + 28.8, cx - 17.0, hy + 17.2);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceDrape, warmShade(hairCol, 0.14), LW_OUTER, INK);

          const traceFaceWindow = () => {
            ctx.beginPath();
            ctx.moveTo(cx, hy - 13.8);
            ctx.bezierCurveTo(cx + 11.2, hy - 13.8, cx + 15.4, hy - 5.0, cx + 15.1, hy + 1.8);
            ctx.bezierCurveTo(cx + 15.1, hy + 4.4, cx + 15.2, hy + 6.4, cx + 14.4, hy + 8.8);
            ctx.bezierCurveTo(cx + 13.0, hy + 13.2, cx + 8.0, hy + 18.6, cx + 3.0, hy + 20.3);
            ctx.bezierCurveTo(cx + 1.2, hy + 20.8, cx - 1.2, hy + 20.8, cx - 3.0, hy + 20.3);
            ctx.bezierCurveTo(cx - 8.0, hy + 18.6, cx - 13.0, hy + 13.2, cx - 14.4, hy + 8.8);
            ctx.bezierCurveTo(cx - 15.2, hy + 6.4, cx - 15.1, hy + 4.4, cx - 15.1, hy + 1.8);
            ctx.bezierCurveTo(cx - 15.4, hy - 5.0, cx - 11.2, hy - 13.8, cx, hy - 13.8);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceFaceWindow, skin.base, LW_OUTER, INK);

          ctx.fillStyle = hairDark;
          ctx.beginPath();
          ctx.moveTo(cx - 15.8, hy - 7.0);
          ctx.quadraticCurveTo(cx, hy - 18.6, cx + 15.8, hy - 7.0);
          ctx.quadraticCurveTo(cx, hy - 12.2, cx - 15.8, hy - 7.0);
          ctx.closePath();
          ctx.fill();

          drawFaceFeatures(ctx, appearance, pose);
        }
        break;
      }

      case 'panjang':
      case 'bob': {
        const isLong = appearance.hairStyle === 'panjang';
        const bottomY = isLong ? hy + 44 : hy + 23;

        const traceShape = () => {
          ctx.beginPath();
          if (pose.view === 'back') {
            ctx.moveTo(cx, hy - 26.5);
            ctx.bezierCurveTo(cx + 18.4, hy - 26.5, cx + 26.4, hy - 12.8, cx + 25.4, hy + 4);
            ctx.quadraticCurveTo(cx + 25.8, bottomY - 8, cx + (isLong ? 21.4 : 23.4), bottomY);
            ctx.quadraticCurveTo(cx, bottomY + 4.5, cx - (isLong ? 21.4 : 23.4), bottomY);
            ctx.quadraticCurveTo(cx - 25.8, bottomY - 8, cx - 25.4, hy + 4);
            ctx.bezierCurveTo(cx - 26.4, hy - 12.8, cx - 18.4, hy - 26.5, cx, hy - 26.5);
          } else if (pose.view === 'side') {
            ctx.moveTo(cx + 15.8, hy - 19.2);
            ctx.bezierCurveTo(cx + 22.4, hy - 12.6, cx + 22.0, hy - 2.5, cx + 16.4, hy + 1.8);
            ctx.quadraticCurveTo(cx + 13.8, hy - 3.5, cx + 11.0, hy - 6.6);
            ctx.quadraticCurveTo(cx + 9.2, hy + 1.0, cx + 6.0, hy + 4.8);
            ctx.quadraticCurveTo(cx + 2.2, hy + 18.5, cx - 1.5, bottomY - 2);
            ctx.quadraticCurveTo(cx - 16.5, bottomY + 3, cx - 23.0, bottomY - 7);
            ctx.bezierCurveTo(cx - 28.2, hy + 11.5, cx - 27.2, hy - 14.8, cx - 11.4, hy - 24.5);
            ctx.bezierCurveTo(cx - 0.5, hy - 28.2, cx + 10.6, hy - 24.5, cx + 15.8, hy - 19.2);
          } else {
            ctx.moveTo(cx, hy - 26.5);
            ctx.bezierCurveTo(cx + 17.8, hy - 26.5, cx + 25.8, hy - 13.0, cx + 24.8, hy + 2.5);
            ctx.quadraticCurveTo(cx + 24.6, hy + 17.0, cx + 19.4, Math.min(bottomY - 2, hy + 27));
            ctx.quadraticCurveTo(cx + 16.8, hy + 12.0, cx + 17.4, hy - 2.5);
            ctx.quadraticCurveTo(cx + 14.5, hy + 0.5, cx + 11.2, hy - 0.5);
            ctx.quadraticCurveTo(cx + 9.5, hy - 6.0, cx + 7.2, hy - 8.2);
            ctx.quadraticCurveTo(cx + 4.5, hy - 2.2, cx + 1.0, hy - 0.5);
            ctx.quadraticCurveTo(cx - 0.5, hy - 6.0, cx - 2.5, hy - 8.4);
            ctx.quadraticCurveTo(cx - 6.5, hy - 2.0, cx - 11.2, hy - 0.5);
            ctx.quadraticCurveTo(cx - 14.5, hy - 4.5, cx - 17.4, hy - 2.5);
            ctx.quadraticCurveTo(cx - 16.8, hy + 12.0, cx - 19.4, Math.min(bottomY - 2, hy + 27));
            ctx.quadraticCurveTo(cx - 24.6, hy + 17.0, cx - 24.8, hy + 2.5);
            ctx.bezierCurveTo(cx - 25.8, hy - 13.0, cx - 17.8, hy - 26.5, cx, hy - 26.5);
          }
          ctx.closePath();
        };

        fillShadedAndStroke(ctx, traceShape, makeHairGrad(hy - 27, bottomY), LW_OUTER, INK, () => {
          paintHairInterior(hy - 14.2, 'standard');
        });
        break;
      }

      case 'ponytail': {
        const sway = pose.step * 2.2;
        if (pose.view === 'back') {
          const traceCrown = () => {
            ctx.beginPath();
            ctx.moveTo(cx, hy - 26.2);
            ctx.bezierCurveTo(cx + 17.8, hy - 26.2, cx + 25.4, hy - 12.0, cx + 24.2, hy + 4);
            ctx.quadraticCurveTo(cx + 17.8, hy + 17.5, cx, hy + 18.5);
            ctx.quadraticCurveTo(cx - 17.8, hy + 17.5, cx - 24.2, hy + 4);
            ctx.bezierCurveTo(cx - 25.4, hy - 12.0, cx - 17.8, hy - 26.2, cx, hy - 26.2);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceCrown, makeHairGrad(hy - 27, hy + 19), LW_OUTER, INK, () => {
            paintHairInterior(hy - 14.2, 'standard');
          });

          const traceTail = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 5.0, hy + 2);
            ctx.bezierCurveTo(cx - 13.8 + sway, hy + 12, cx - 10.8 + sway, hy + 27, cx + sway, hy + 33.5);
            ctx.bezierCurveTo(cx + 10.8 + sway, hy + 27, cx + 13.8 + sway, hy + 12, cx + 5.0, hy + 2);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceTail, hairDark, LW_OUTER, INK);
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.ellipse(cx, hy + 2, 6.0, 3.4, 0, 0, Math.PI * 2); }, '#D97B5E', LW_MED, INK);
        } else if (pose.view === 'side') {
          const traceTail = () => {
            ctx.beginPath();
            ctx.moveTo(cx - 19.5, hy - 4);
            ctx.bezierCurveTo(cx - 34.0, hy - 1, cx - 35.0 + sway, hy + 15.5, cx - 26.5 + sway, hy + 27.0);
            ctx.quadraticCurveTo(cx - 19.0, hy + 17.0, cx - 17.2, hy + 4);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceTail, hairDark, LW_OUTER, INK);
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.arc(cx - 21.0, hy - 2, 3.8, 0, Math.PI * 2); }, '#D97B5E', LW_MED, INK);

          const traceSide = () => {
            ctx.beginPath();
            ctx.moveTo(cx + 15.4, hy - 18.8);
            ctx.bezierCurveTo(cx + 22.0, hy - 12.6, cx + 21.6, hy - 2.5, cx + 15.6, hy + 1.2);
            ctx.quadraticCurveTo(cx + 13.2, hy - 4, cx + 10.5, hy - 6.8);
            ctx.quadraticCurveTo(cx + 8.8, hy + 0.2, cx + 5.2, hy + 2.8);
            ctx.quadraticCurveTo(cx + 2.2, hy - 1.8, cx - 0.5, hy - 4.6);
            ctx.quadraticCurveTo(cx - 8.8, hy + 14.0, cx - 22.0, hy + 6.0);
            ctx.bezierCurveTo(cx - 26.4, hy - 11.8, cx - 15.4, hy - 26.2, cx + 0.5, hy - 26.6);
            ctx.bezierCurveTo(cx + 8.6, hy - 26.6, cx + 13.5, hy - 22.4, cx + 15.4, hy - 18.8);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceSide, makeHairGrad(hy - 27, hy + 15), LW_OUTER, INK, () => {
            paintHairInterior(hy - 14.2, 'standard');
          });
        } else {
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.ellipse(cx + 23.4, hy + 7.0, 6.8, 13.8, -0.3, 0, Math.PI * 2); }, hairDark, LW_OUTER, INK);
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.arc(cx + 19.8, hy - 4.4, 3.6, 0, Math.PI * 2); }, '#D97B5E', LW_MED, INK);

          const traceFront = () => {
            ctx.beginPath();
            ctx.moveTo(cx, hy - 26.2);
            ctx.bezierCurveTo(cx + 17.8, hy - 26.2, cx + 25.4, hy - 13.0, cx + 23.2, hy + 2.8);
            ctx.quadraticCurveTo(cx + 20.6, hy + 4.8, cx + 17.8, hy - 2.2);
            ctx.quadraticCurveTo(cx + 14.6, hy + 0.5, cx + 10.8, hy - 0.6);
            ctx.quadraticCurveTo(cx + 9.2, hy - 6.0, cx + 6.8, hy - 8.2);
            ctx.quadraticCurveTo(cx + 4.0, hy - 2.0, cx + 0.5, hy - 0.4);
            ctx.quadraticCurveTo(cx - 1.0, hy - 6.0, cx - 3.2, hy - 8.2);
            ctx.quadraticCurveTo(cx - 7.0, hy - 2.0, cx - 11.4, hy - 0.6);
            ctx.quadraticCurveTo(cx - 14.8, hy - 4.8, cx - 17.8, hy - 2.2);
            ctx.quadraticCurveTo(cx - 20.6, hy + 4.8, cx - 23.2, hy + 2.8);
            ctx.bezierCurveTo(cx - 25.4, hy - 13.0, cx - 17.8, hy - 26.2, cx, hy - 26.2);
            ctx.closePath();
          };
          fillShadedAndStroke(ctx, traceFront, makeHairGrad(hy - 27, hy + 10), LW_OUTER, INK, () => {
            paintHairInterior(hy - 14.2, 'standard');
          });
        }
        break;
      }

      case 'gondrong': {
        const traceGondrong = () => {
          ctx.beginPath();
          if (pose.view === 'back') {
            ctx.moveTo(cx, hy - 26.5);
            ctx.bezierCurveTo(cx + 18.8, hy - 26.5, cx + 26.8, hy - 12.8, cx + 25.4, hy + 4.2);
            ctx.quadraticCurveTo(cx + 26.4, hy + 15.0, cx + 22.4, hy + 22.2);
            ctx.quadraticCurveTo(cx + 17.2, hy + 18.8, cx + 13.8, hy + 19.2);
            ctx.quadraticCurveTo(cx + 10.5, hy + 23.5, cx + 6.2, hy + 24.4);
            ctx.quadraticCurveTo(cx + 2.2, hy + 20.4, cx, hy + 19.8);
            ctx.quadraticCurveTo(cx - 3.2, hy + 24.0, cx - 8.0, hy + 24.4);
            ctx.quadraticCurveTo(cx - 12.8, hy + 19.2, cx - 15.8, hy + 18.8);
            ctx.quadraticCurveTo(cx - 19.8, hy + 22.2, cx - 22.4, hy + 22.2);
            ctx.quadraticCurveTo(cx - 26.4, hy + 15.0, cx - 25.4, hy + 4.2);
            ctx.bezierCurveTo(cx - 26.8, hy - 12.8, cx - 18.8, hy - 26.5, cx, hy - 26.5);
          } else if (pose.view === 'side') {
            ctx.moveTo(cx + 15.8, hy - 18.8);
            ctx.bezierCurveTo(cx + 22.8, hy - 12.0, cx + 22.0, hy - 1.5, cx + 15.4, hy + 2.0);
            ctx.quadraticCurveTo(cx + 12.8, hy - 3.5, cx + 10.0, hy - 6.6);
            ctx.quadraticCurveTo(cx + 8.2, hy + 1.2, cx + 4.2, hy + 6.2);
            ctx.quadraticCurveTo(cx + 1, hy + 2.6, cx - 2.4, hy + 2.4);
            ctx.quadraticCurveTo(cx - 5.2, hy + 14.5, cx - 9.5, hy + 22.8);
            ctx.quadraticCurveTo(cx - 16.4, hy + 21.0, cx - 21.4, hy + 18.8);
            ctx.bezierCurveTo(cx - 28.4, hy + 2, cx - 26.4, hy - 17.8, cx - 10.0, hy - 25.5);
            ctx.bezierCurveTo(cx + 2, hy - 28.8, cx + 11.0, hy - 24.2, cx + 15.8, hy - 18.8);
          } else {
            ctx.moveTo(cx, hy - 26.5);
            ctx.bezierCurveTo(cx + 18.4, hy - 26.5, cx + 26.4, hy - 12.8, cx + 25.4, hy + 4);
            ctx.quadraticCurveTo(cx + 25.4, hy + 12.8, cx + 21.8, hy + 17.6);
            ctx.quadraticCurveTo(cx + 18.4, hy + 11.8, cx + 17.4, hy - 1.8);
            ctx.quadraticCurveTo(cx + 14.4, hy + 0.8, cx + 10.6, hy - 0.6);
            ctx.quadraticCurveTo(cx + 9.0, hy - 6.0, cx + 6.4, hy - 8.4);
            ctx.quadraticCurveTo(cx + 3.4, hy - 1.8, cx - 0.2, hy - 0.2);
            ctx.quadraticCurveTo(cx - 1.8, hy - 6.0, cx - 4.4, hy - 8.4);
            ctx.quadraticCurveTo(cx - 8.2, hy - 1.6, cx - 12.0, hy - 0.4);
            ctx.quadraticCurveTo(cx - 15.0, hy - 4.5, cx - 17.4, hy - 1.8);
            ctx.quadraticCurveTo(cx - 18.4, hy + 11.8, cx - 21.8, hy + 17.6);
            ctx.quadraticCurveTo(cx - 25.4, hy + 12.8, cx - 25.4, hy + 4);
            ctx.bezierCurveTo(cx - 26.4, hy - 12.8, cx - 18.4, hy - 26.5, cx, hy - 26.5);
          }
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceGondrong, makeHairGrad(hy - 27, hy + 23), LW_OUTER, INK, () => {
          paintHairInterior(hy - 14.2, 'standard');
        });
        break;
      }

      case 'sanggul': {
        if (pose.view === 'side') {
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.arc(cx - 22.5, hy - 7.4, 9.0, 0, Math.PI * 2); }, hairDark, LW_OUTER, INK);
        } else {
          fillShadedAndStroke(ctx, () => { ctx.beginPath(); ctx.arc(cx, hy - 22.6, 9.5, 0, Math.PI * 2); }, hairDark, LW_OUTER, INK);
        }
        const traceBunBase = () => {
          ctx.beginPath();
          ctx.arc(cx, hy - 4, 24.0, Math.PI * 0.94, Math.PI * 2.06);
          if (pose.view === 'back') {
            ctx.quadraticCurveTo(cx, hy + 18.0, cx - 23.4, hy - 2);
          } else {
            ctx.quadraticCurveTo(cx + 10.0, hy - 10, cx, hy - 13.0);
            ctx.quadraticCurveTo(cx - 10.0, hy - 10, cx - 23.4, hy - 2);
          }
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceBunBase, makeHairGrad(hy - 27, hy + 15), LW_OUTER, INK, () => {
          paintHairInterior(hy - 13.8, 'none');
        });
        break;
      }

      case 'peci': {
        const tracePeciHair = () => {
          ctx.beginPath();
          ctx.arc(cx, hy - 3, 21.4, Math.PI * 0.95, Math.PI * 2.05);
          if (pose.view === 'back') {
            ctx.quadraticCurveTo(cx, hy + 14.2, cx - 20.8, hy - 2);
          }
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, tracePeciHair, '#3C322C', LW_OUTER, INK);

        const traceCap = () => {
          ctx.beginPath();
          ctx.moveTo(cx - 16.8, hy - 14.8);
          ctx.lineTo(cx - 15.4, hy - 29.6);
          ctx.quadraticCurveTo(cx, hy - 31.8, cx + 15.4, hy - 29.6);
          ctx.lineTo(cx + 16.8, hy - 14.8);
          ctx.quadraticCurveTo(cx, hy - 12.2, cx - 16.8, hy - 14.8);
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceCap, hairCol, LW_OUTER, INK);
        break;
      }

      case 'cepak': {
        const traceCepak = () => {
          ctx.beginPath();
          if (pose.view === 'back') {
            // Neat tapered crew-cut back view with ears cleanly visible & soft nape hairline
            ctx.moveTo(cx, hy - 24.8);
            ctx.bezierCurveTo(cx + 14.8, hy - 24.8, cx + 20.6, hy - 12.2, cx + 19.0, hy + 2.0);
            ctx.quadraticCurveTo(cx + 17.8, hy + 10.2, cx + 14.6, hy + 14.6);
            ctx.quadraticCurveTo(cx, hy + 18.2, cx - 14.6, hy + 14.6);
            ctx.quadraticCurveTo(cx - 17.8, hy + 10.2, cx - 19.0, hy + 2.0);
            ctx.bezierCurveTo(cx - 20.6, hy - 12.2, cx - 14.8, hy - 24.8, cx, hy - 24.8);
          } else if (pose.view === 'side') {
            ctx.moveTo(cx + 13.6, hy - 18.2);
            ctx.quadraticCurveTo(cx + 19.0, hy - 12.8, cx + 15.8, hy - 5.8);
            ctx.quadraticCurveTo(cx + 9.6, hy - 9.8, cx + 3.8, hy - 8.4);
            ctx.quadraticCurveTo(cx + 1.6, hy - 4.0, cx - 0.5, hy - 1.2);
            ctx.quadraticCurveTo(cx - 3.4, hy + 4.8, cx - 5.8, hy + 8.4);
            ctx.quadraticCurveTo(cx - 16.8, hy + 10.0, cx - 20.2, hy + 1.6);
            ctx.bezierCurveTo(cx - 23.2, hy - 12.4, cx - 14.0, hy - 24.8, cx, hy - 25.4);
            ctx.bezierCurveTo(cx + 8.0, hy - 25.4, cx + 11.8, hy - 22.0, cx + 13.6, hy - 18.2);
          } else {
            ctx.moveTo(cx, hy - 25.0);
            ctx.bezierCurveTo(cx + 15.6, hy - 25.0, cx + 22.0, hy - 12.0, cx + 20.0, hy + 1.4);
            ctx.quadraticCurveTo(cx + 18.2, hy + 3.0, cx + 16.6, hy - 2.2);
            ctx.quadraticCurveTo(cx + 9.6, hy - 10.6, cx + 1.4, hy - 8.8);
            ctx.quadraticCurveTo(cx - 2.2, hy - 4.8, cx - 5.8, hy - 4.4);
            ctx.quadraticCurveTo(cx - 11.0, hy - 10.8, cx - 16.6, hy - 2.2);
            ctx.quadraticCurveTo(cx - 18.2, hy + 3.0, cx - 20.0, hy + 1.4);
            ctx.bezierCurveTo(cx - 22.0, hy - 12.0, cx - 15.6, hy - 25.0, cx, hy - 25.0);
          }
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceCepak, makeHairGrad(hy - 27, hy + 12), LW_OUTER, INK, () => {
          paintHairInterior(hy - 14.2, 'standard');
        });
        break;
      }

      case 'berantakan':
      default: {
        const traceFluffy = () => {
          ctx.beginPath();
          if (pose.view === 'back') {
            // Clean fluffy back view matching Row 3 of reference: cute crown cowlicks, peeking ears, tapered wispy nape!
            ctx.moveTo(cx - 9.2, hy - 24.0);
            ctx.quadraticCurveTo(cx - 13.8, hy - 27.6, cx - 16.2, hy - 25.4);
            ctx.quadraticCurveTo(cx - 13.0, hy - 22.4, cx - 11.2, hy - 21.6);
            ctx.bezierCurveTo(cx - 4.2, hy - 27.6, cx + 4.0, hy - 27.6, cx + 8.8, hy - 24.8);
            ctx.quadraticCurveTo(cx + 12.6, hy - 28.8, cx + 14.4, hy - 26.8);
            ctx.quadraticCurveTo(cx + 13.6, hy - 23.4, cx + 12.6, hy - 22.0);
            ctx.bezierCurveTo(cx + 20.4, hy - 16.8, cx + 22.0, hy - 5.2, cx + 19.2, hy + 2.4);
            ctx.quadraticCurveTo(cx + 18.6, hy + 10.6, cx + 14.4, hy + 15.6);
            ctx.quadraticCurveTo(cx + 9.6, hy + 18.8, cx + 5.6, hy + 18.6);
            ctx.quadraticCurveTo(cx + 2.4, hy + 20.4, cx, hy + 18.8);
            ctx.quadraticCurveTo(cx - 2.4, hy + 20.4, cx - 5.6, hy + 18.6);
            ctx.quadraticCurveTo(cx - 9.6, hy + 18.8, cx - 14.4, hy + 15.6);
            ctx.quadraticCurveTo(cx - 18.6, hy + 10.6, cx - 19.2, hy + 2.4);
            ctx.bezierCurveTo(cx - 22.0, hy - 5.2, cx - 20.4, hy - 16.8, cx - 9.2, hy - 24.0);
          } else if (pose.view === 'side') {
            ctx.moveTo(cx + 12.2, hy - 18.2);
            ctx.bezierCurveTo(cx + 18.4, hy - 12.4, cx + 18.8, hy - 3.2, cx + 15.6, hy + 0.0);
            ctx.quadraticCurveTo(cx + 13.4, hy - 4.8, cx + 11.0, hy - 7.0);
            ctx.quadraticCurveTo(cx + 9.4, hy - 1.2, cx + 6.6, hy + 1.0);
            ctx.quadraticCurveTo(cx + 4.6, hy - 4.4, cx + 2.0, hy - 6.4);
            ctx.quadraticCurveTo(cx + 0.2, hy - 0.8, cx - 1.8, hy - 2.8);
            ctx.quadraticCurveTo(cx - 3.4, hy + 5.2, cx - 6.0, hy + 10.4);
            ctx.quadraticCurveTo(cx - 13.2, hy + 14.6, cx - 19.0, hy + 8.8);
            ctx.bezierCurveTo(cx - 24.0, hy - 2.0, cx - 22.8, hy - 15.8, cx - 14.0, hy - 22.2);
            ctx.quadraticCurveTo(cx - 17.6, hy - 25.6, cx - 15.4, hy - 27.0);
            ctx.quadraticCurveTo(cx - 10.4, hy - 25.0, cx - 8.0, hy - 24.4);
            ctx.bezierCurveTo(cx - 0.5, hy - 27.6, cx + 7.6, hy - 24.0, cx + 12.2, hy - 18.2);
          } else {
            ctx.moveTo(cx - 11.4, hy - 21.6);
            ctx.quadraticCurveTo(cx - 16.4, hy - 22.8, cx - 18.2, hy - 24.4);
            ctx.quadraticCurveTo(cx - 14.2, hy - 26.2, cx - 8.4, hy - 25.0);
            ctx.bezierCurveTo(cx - 2.8, hy - 28.6, cx + 4.6, hy - 28.4, cx + 9.0, hy - 26.0);
            ctx.quadraticCurveTo(cx + 10.6, hy - 29.2, cx + 12.6, hy - 28.4);
            ctx.quadraticCurveTo(cx + 13.0, hy - 25.6, cx + 12.6, hy - 24.2);
            ctx.bezierCurveTo(cx + 20.6, hy - 19.2, cx + 23.0, hy - 8.0, cx + 22.2, hy + 0.6);
            ctx.quadraticCurveTo(cx + 20.6, hy + 0.6, cx + 19.4, hy + 1.4);
            ctx.quadraticCurveTo(cx + 19.2, hy + 5.4, cx + 18.0, hy + 7.2);
            ctx.quadraticCurveTo(cx + 16.6, hy + 3.6, cx + 15.4, hy - 2.4);
            ctx.quadraticCurveTo(cx + 13.0, hy + 0.2, cx + 10.0, hy - 0.4);
            ctx.quadraticCurveTo(cx + 9.6, hy - 5.2, cx + 7.4, hy - 8.2);
            ctx.quadraticCurveTo(cx + 4.8, hy - 2.0, cx + 1.0, hy + 0.0);
            ctx.quadraticCurveTo(cx + 0.2, hy - 5.2, cx - 1.8, hy - 8.2);
            ctx.quadraticCurveTo(cx - 5.4, hy - 1.8, cx - 10.0, hy - 0.4);
            ctx.quadraticCurveTo(cx - 10.6, hy - 4.8, cx - 12.2, hy - 7.0);
            ctx.quadraticCurveTo(cx - 13.8, hy - 2.2, cx - 15.4, hy - 2.0);
            ctx.quadraticCurveTo(cx - 16.6, hy + 3.6, cx - 18.0, hy + 7.2);
            ctx.quadraticCurveTo(cx - 19.2, hy + 5.4, cx - 19.4, hy + 1.4);
            ctx.quadraticCurveTo(cx - 20.6, hy + 0.6, cx - 22.2, hy + 0.6);
            ctx.bezierCurveTo(cx - 23.0, hy - 8.0, cx - 20.4, hy - 17.4, cx - 11.4, hy - 21.6);
          }
          ctx.closePath();
        };

        fillShadedAndStroke(ctx, traceFluffy, makeHairGrad(hy - 30, hy + 18), LW_OUTER, INK, () => {
          paintHairInterior(hy - 14.8, 'standard');
        });
        break;
      }
    }

    if (appearance.accessory === 'headband') {
      const traceBand = () => {
        ctx.beginPath();
        ctx.moveTo(cx - 22.0, hy - 13.6);
        ctx.quadraticCurveTo(cx, hy - 16.0, cx + 22.0, hy - 13.6);
        ctx.lineTo(cx + 22.0, hy - 8.4);
        ctx.quadraticCurveTo(cx, hy - 10.8, cx - 22.0, hy - 8.4);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceBand, '#E59B38', LW_OUTER, INK);
    }

    if (appearance.accessory === 'helmet') {
      const traceHelmet = () => {
        ctx.beginPath();
        ctx.arc(cx, hy - 4.5, 26.2, Math.PI * 0.95, Math.PI * 2.05);
        ctx.closePath();
      };
      fillShadedAndStroke(ctx, traceHelmet, '#428A5D', LW_OUTER, INK);
      if (pose.view !== 'back') {
        const vx = pose.view === 'side' ? cx + 3 : cx - 18.4;
        const vw = pose.view === 'side' ? 18.4 : 36.8;
        const traceVisor = () => {
          ctx.beginPath();
          ctx.moveTo(vx, hy - 11.6);
          ctx.lineTo(vx + vw, hy - 11.6);
          ctx.lineTo(vx + vw - 2, hy - 5.4);
          ctx.lineTo(vx + 2, hy - 5.4);
          ctx.closePath();
        };
        fillShadedAndStroke(ctx, traceVisor, '#2E2D2C', LW_MED, INK);
      }
    }
  });
}

/**
 * High-craft HTML Canvas preview renderer with storybook warm sunlight & subtle gouache grain
 */
export function renderCharacterToCanvas(
  canvas: HTMLCanvasElement,
  appearance: CharacterAppearance,
  dir: Direction = 'down_right',
  frame = 0
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const scale = Math.min(canvas.width / CHAR_FRAME_W, canvas.height / CHAR_FRAME_H);
  const ox = (canvas.width - CHAR_FRAME_W * scale) / 2;
  const oy = (canvas.height - CHAR_FRAME_H * scale) / 2;

  // Render character onto an offscreen canvas first so storybook paper glaze applies cleanly ONLY to character
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const octx = off.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.save();
    octx.translate(ox, oy);
    octx.scale(scale, scale);
    drawBaseBodyLayer(octx, appearance, dir, frame);
    drawOutfitLayer(octx, appearance, dir, frame);
    drawHairLayer(octx, appearance, dir, frame);
    octx.restore();
    applyStorybookFinish(octx, off.width, off.height);
  }

  // Soft warm directional grounded shadow matching kos room cast shadows (angled gently lower-left)
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Subtle angled cast shadow
  ctx.save();
  ctx.translate(CHAR_FRAME_W / 2 - 4, CHAR_FRAME_H - 7.4);
  ctx.rotate(-0.14);
  ctx.scale(1, 0.27);
  const castGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
  castGrad.addColorStop(0, 'rgba(94, 58, 36, 0.16)');
  castGrad.addColorStop(0.68, 'rgba(94, 58, 36, 0.08)');
  castGrad.addColorStop(1, 'rgba(94, 58, 36, 0)');
  ctx.fillStyle = castGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Snug contact shadow directly beneath both sneakers
  ctx.save();
  ctx.translate(CHAR_FRAME_W / 2, CHAR_FRAME_H - 8.2);
  ctx.scale(1, 0.27);
  const contactGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 19);
  contactGrad.addColorStop(0, 'rgba(77, 49, 34, 0.22)');
  contactGrad.addColorStop(0.7, 'rgba(77, 49, 34, 0.10)');
  contactGrad.addColorStop(1, 'rgba(77, 49, 34, 0)');
  ctx.fillStyle = contactGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  if (octx) {
    ctx.drawImage(off, 0, 0);
  }
}

/**
 * Bakes 3 separate 2x HiDPI Phaser SpriteSheet textures (Base Body -> Outfit -> Hair)
 * each unified with the warm sunlit window glaze & subtle storybook paper tooth of kos rooms!
 */
export function bakeLayeredCharacterTextures(
  scene: Phaser.Scene,
  keyPrefix: string,
  appearance: CharacterAppearance
): { baseKey: string; outfitKey: string; hairKey: string } {
  const baseKey = `${keyPrefix}_base`;
  const outfitKey = `${keyPrefix}_outfit`;
  const hairKey = `${keyPrefix}_hair`;

  const cols = FRAMES_PER_DIR;
  const rows = DIRECTIONS.length;
  const fw = CHAR_FRAME_W * CHAR_BAKE_SCALE;
  const fh = CHAR_FRAME_H * CHAR_BAKE_SCALE;
  const sheetW = fw * cols;
  const sheetH = fh * rows;

  const bakeLayer = (
    key: string,
    drawer: (ctx: CanvasRenderingContext2D, a: CharacterAppearance, d: Direction, f: number) => void
  ) => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const canvas = document.createElement('canvas');
    canvas.width = sheetW;
    canvas.height = sheetH;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Frame-level offscreen canvas ensures directional window glaze applies per-frame cleanly
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = fw;
    frameCanvas.height = fh;
    const fctx = frameCanvas.getContext('2d')!;
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';

    DIRECTIONS.forEach((dir, rIdx) => {
      for (let f = 0; f < cols; f++) {
        fctx.clearRect(0, 0, fw, fh);
        fctx.save();
        fctx.scale(CHAR_BAKE_SCALE, CHAR_BAKE_SCALE);
        drawer(fctx, appearance, dir, f);
        fctx.restore();

        applyStorybookFinish(fctx, fw, fh);
        ctx.drawImage(frameCanvas, f * fw, rIdx * fh);
      }
    });

    const tex = scene.textures.addCanvas(key, canvas);
    if (tex) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const frameIdx = r * cols + c;
          tex.add(frameIdx, 0, c * fw, r * fh, fw, fh);
        }
      }
    }
  };

  bakeLayer(baseKey, drawBaseBodyLayer);
  bakeLayer(outfitKey, drawOutfitLayer);
  bakeLayer(hairKey, drawHairLayer);

  return { baseKey, outfitKey, hairKey };
}

export function getCharacterFrameIndex(dir: Direction, frameInDir: number): number {
  const row = DIRECTIONS.indexOf(dir);
  return Math.max(0, row) * FRAMES_PER_DIR + frameInDir;
}
