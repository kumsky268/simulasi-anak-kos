import type Phaser from 'phaser';
import {
  CAMPUS_INTERIOR_CONFIG,
  isCampusDioramaLocation,
} from '../data/campusInteriorConfig';
import type { LocationConfig } from '../types';

const WALL_CREAM = '#F4EBDC';
const WALL_SHADE = '#E7DAC4';
const WOOD_DARK = '#6E4B32';
const WOOD_LIGHT = '#9B6F4A';
const FLOOR_TILE = '#E9DEC9';
const FLOOR_GROUT = '#D5C5AA';
const INK = '#4A2E1B';

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawDoorFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  orientation: 'top' | 'bottom' | 'left' | 'right'
) {
  ctx.save();
  ctx.fillStyle = WOOD_DARK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  drawRoundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = WOOD_LIGHT;
  drawRoundRect(ctx, x + 6, y + 6, w - 12, h - 12, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 46, 27, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Doorknob
  ctx.fillStyle = '#F2C97D';
  ctx.beginPath();
  const knobX = orientation === 'right' ? x + 14 : x + w - 16;
  const knobY = y + h * 0.56;
  ctx.arc(knobX, knobY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (label) {
    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    const plaqueW = Math.max(96, ctx.measureText(label).width + 20);
    const plaqueH = 24;
    const px =
      orientation === 'left'
        ? x + w + 8
        : orientation === 'right'
          ? x - plaqueW - 8
          : x + (w - plaqueW) / 2;
    const py =
      orientation === 'bottom'
        ? y - plaqueH - 8
        : orientation === 'top'
          ? y - plaqueH - 6
          : y + (h - plaqueH) / 2;

    ctx.fillStyle = '#FAF3E6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    drawRoundRect(ctx, px, py, plaqueW, plaqueH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + plaqueW / 2, py + plaqueH / 2 + 0.5);
  }
  ctx.restore();
}

function drawSubtleTag(ctx: CanvasRenderingContext2D, cx: number, cy: number, text: string) {
  ctx.save();
  ctx.font = 'bold 10.5px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(250, 243, 230, 0.92)';
  ctx.strokeStyle = 'rgba(74, 46, 27, 0.55)';
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, cx - tw / 2, cy - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5A3A24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawTiledFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tileSize = 44
) {
  ctx.save();
  ctx.fillStyle = FLOOR_TILE;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = FLOOR_GROUT;
  ctx.lineWidth = 1.4;
  for (let gx = x; gx <= x + w; gx += tileSize) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy <= y + h; gy += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  const sun = ctx.createLinearGradient(x, y, x + w, y + h);
  sun.addColorStop(0, 'rgba(255, 245, 214, 0.24)');
  sun.addColorStop(0.5, 'rgba(255, 245, 214, 0.04)');
  sun.addColorStop(1, 'rgba(110, 75, 50, 0.08)');
  ctx.fillStyle = sun;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/**
 * Generates clean 2.5D diorama placeholder rooms matching each room's independent
 * worldWidth x worldHeight in campusInteriorConfig.ts, with proportions consistent
 * with Warkop Bang Den (character scale 0.94) and zero baked story text.
 */
export function bakeCampusInteriorPlaceholder(
  scene: Phaser.Scene,
  key: string,
  loc: LocationConfig
) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const cfg = isCampusDioramaLocation(loc.id) ? CAMPUS_INTERIOR_CONFIG[loc.id] : null;
  const W = cfg ? cfg.worldWidth : loc.width;
  const H = cfg ? cfg.worldHeight : loc.height;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cozy dark-brown diorama outer frame (matches Warkop Bang Den viewport background #2B201A)
  ctx.fillStyle = '#2B201A';
  ctx.fillRect(0, 0, W, H);

  if (loc.id === 'campus_hallway') {
    // 560 x 1080 vertical corridor diorama
    const padX = 40;
    const topWallY = 56;
    const floorTopY = 208;
    const floorBottomY = H - 56;
    const corridorL = 166;
    const corridorR = W - 166;

    // Outer architectural walls
    ctx.fillStyle = WALL_CREAM;
    drawRoundRect(ctx, padX, topWallY, W - padX * 2, H - topWallY - 36, 16);
    ctx.fill();

    // Left & right corridor side walls
    ctx.fillStyle = WALL_SHADE;
    ctx.fillRect(padX, topWallY, corridorL - padX, floorBottomY - topWallY);
    ctx.fillRect(corridorR, topWallY, W - padX - corridorR, floorBottomY - topWallY);

    // Baseboard trim
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(corridorL, floorTopY - 10, corridorR - corridorL, 10);
    ctx.fillRect(corridorL - 10, floorTopY - 10, 10, floorBottomY - floorTopY + 10);
    ctx.fillRect(corridorR, floorTopY - 10, 10, floorBottomY - floorTopY + 10);

    // Tiled corridor floor
    drawTiledFloor(ctx, corridorL, floorTopY, corridorR - corridorL, floorBottomY - floorTopY, 44);

    // Corridor outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(corridorL, floorTopY, corridorR - corridorL, floorBottomY - floorTopY);

    // Top Door: R. DOSEN / BIMBINGAN
    drawDoorFrame(ctx, W / 2 - 49, 98, 98, 108, 'R. DOSEN / BIMBINGAN', 'top');

    // Left Wall: Mading & Spanduk (blank corkboard — text is dynamic!)
    ctx.fillStyle = WOOD_DARK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundRect(ctx, corridorL - 62, 334, 54, 116, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D8B384';
    ctx.fillRect(corridorL - 55, 341, 40, 102);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(corridorL - 50, 350, 30, 24);
    ctx.fillStyle = '#FCE6B9';
    ctx.fillRect(corridorL - 50, 380, 30, 28);
    ctx.fillStyle = '#E5F2EA';
    ctx.fillRect(corridorL - 50, 414, 30, 20);
    drawSubtleTag(ctx, corridorL + 66, 392, 'Mading & Spanduk');

    // Left Door: R. TEORI
    drawDoorFrame(ctx, corridorL - 48, 534, 48, 112, 'R. TEORI', 'left');

    // Right Door: LAB KOMPUTER
    drawDoorFrame(ctx, corridorR, 534, 48, 112, 'LAB KOMPUTER', 'right');

    // Right Corner: Pojok Fotokopi
    ctx.fillStyle = WOOD_LIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundRect(ctx, corridorR + 4, 745, 64, 94, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E6E2DA';
    drawRoundRect(ctx, corridorR + 14, 764, 44, 38, 5);
    ctx.fill();
    ctx.stroke();
    drawSubtleTag(ctx, corridorR - 64, 792, 'Pojok Fotokopi');

    // Bottom Exit Door -> Kawasan Kampus & Masjid
    drawDoorFrame(ctx, W / 2 - 60, floorBottomY - 26, 120, 52, 'KELUAR KAMPUS', 'bottom');
  } else if (loc.id === 'campus_classroom') {
    // 680 x 920 lecture classroom diorama
    const wallX = 48;
    const wallW = W - wallX * 2;
    const floorTopY = 224;
    const floorH = H - floorTopY - 46;

    // Back cream wall + trim
    ctx.fillStyle = WALL_CREAM;
    drawRoundRect(ctx, wallX, 56, wallW, 176, 14);
    ctx.fill();
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(wallX, floorTopY - 10, wallW, 10);

    // Tiled classroom floor
    drawTiledFloor(ctx, wallX, floorTopY, wallW, floorH, 44);

    // Raised wooden podium
    ctx.fillStyle = '#D9C2A3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundRect(ctx, 112, 236, W - 224, 112, 10);
    ctx.fill();
    ctx.stroke();

    // Blank green blackboard (no baked story text!)
    ctx.fillStyle = WOOD_DARK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundRect(ctx, W / 2 - 160, 88, 320, 102, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2F5D46';
    ctx.fillRect(W / 2 - 149, 99, 298, 80);
    drawSubtleTag(ctx, W / 2, 212, 'Papan Tulis');

    // Lecturer desk
    ctx.fillStyle = WOOD_LIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundRect(ctx, W / 2 - 55, 274, 110, 44, 7);
    ctx.fill();
    ctx.stroke();
    drawSubtleTag(ctx, W / 2, 296, 'Meja Dosen');

    // Left & right student desk rows (wide center aisle x: 262..418)
    const rowYs = [438, 548, 658, 760];
    rowYs.forEach((ry, idx) => {
      ctx.fillStyle = idx === 1 ? '#B6804D' : WOOD_LIGHT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      drawRoundRect(ctx, 88, ry, 152, 46, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = WOOD_DARK;
      drawRoundRect(ctx, 102, ry + 51, 124, 21, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = WOOD_LIGHT;
      drawRoundRect(ctx, W - 240, ry, 152, 46, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = WOOD_DARK;
      drawRoundRect(ctx, W - 226, ry + 51, 124, 21, 5);
      ctx.fill();
      ctx.stroke();
    });
    drawSubtleTag(ctx, 164, 571, 'Meja MC (Kuliah)');

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(wallX, floorTopY, wallW, floorH);

    // Bottom Exit Door -> Lorong Kelas
    drawDoorFrame(ctx, W / 2 - 58, floorTopY + floorH - 24, 116, 50, 'KE LORONG KELAS', 'bottom');
  } else if (loc.id === 'campus_lab') {
    // 620 x 820 computer lab diorama
    const wallX = 44;
    const wallW = W - wallX * 2;
    const floorTopY = 222;
    const floorH = H - floorTopY - 46;

    ctx.fillStyle = WALL_CREAM;
    drawRoundRect(ctx, wallX, 56, wallW, 174, 14);
    ctx.fill();
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(wallX, floorTopY - 10, wallW, 10);

    drawTiledFloor(ctx, wallX, floorTopY, wallW, floorH, 44);

    // Blank whiteboard on top-left wall (no baked story text!)
    ctx.fillStyle = WOOD_DARK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundRect(ctx, 106, 92, 236, 94, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(116, 102, 216, 74);
    drawSubtleTag(ctx, 224, 210, 'Whiteboard');

    // Instructor desk + Coffee thermos corner (top-right)
    ctx.fillStyle = WOOD_LIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundRect(ctx, 378, 250, 148, 54, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C96A2B';
    drawRoundRect(ctx, 492, 260, 24, 34, 6);
    ctx.fill();
    ctx.stroke();
    drawSubtleTag(ctx, 440, 277, 'Meja Lab & Kopi');

    // Left & right PC rows (wide center aisle x: 236..384)
    const pcYs = [422, 534, 646];
    pcYs.forEach((py, idx) => {
      ctx.fillStyle = idx === 1 ? '#B6804D' : WOOD_LIGHT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      drawRoundRect(ctx, 74, py, 146, 54, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      drawRoundRect(ctx, 90, py + 11, 44, 26, 4);
      ctx.fill();
      drawRoundRect(ctx, 158, py + 11, 44, 26, 4);
      ctx.fill();

      ctx.fillStyle = WOOD_LIGHT;
      drawRoundRect(ctx, W - 220, py, 146, 54, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      drawRoundRect(ctx, W - 204, py + 11, 44, 26, 4);
      ctx.fill();
      drawRoundRect(ctx, W - 136, py + 11, 44, 26, 4);
      ctx.fill();
    });
    drawSubtleTag(ctx, 147, 560, 'PC Praktikum');

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(wallX, floorTopY, wallW, floorH);

    // Bottom Exit Door -> Lorong Kelas
    drawDoorFrame(ctx, W / 2 - 58, floorTopY + floorH - 24, 116, 50, 'KE LORONG KELAS', 'bottom');
  }

  scene.textures.addCanvas(key, canvas);
}
