import type Phaser from 'phaser';
import type { KosTier, LocationConfig } from '../types';
import { INK } from './CharacterPainter';

function drawRoundedRect(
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

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  rx: number,
  ry: number,
  height: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  lineWidth = 2.2
) {
  // Left face
  ctx.fillStyle = leftCol;
  ctx.beginPath();
  ctx.moveTo(cx - rx, bottomY - ry);
  ctx.lineTo(cx, bottomY);
  ctx.lineTo(cx, bottomY - height);
  ctx.lineTo(cx - rx, bottomY - ry - height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Right face
  ctx.fillStyle = rightCol;
  ctx.beginPath();
  ctx.moveTo(cx, bottomY);
  ctx.lineTo(cx + rx, bottomY - ry);
  ctx.lineTo(cx + rx, bottomY - ry - height);
  ctx.lineTo(cx, bottomY - height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top face
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(cx, bottomY - ry * 2 - height);
  ctx.lineTo(cx + rx, bottomY - ry - height);
  ctx.lineTo(cx, bottomY - height);
  ctx.lineTo(cx - rx, bottomY - ry - height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/**
 * Draws an intimate 960x1040 2.5D isometric Indonesian neighborhood alley ("per area kecil")
 * with lush neighboring houses/rooftops, textured courtyards, diagonal paving-block street,
 * raised curbs, polisi tidur, garden walls with bougainvillea, zone-specific landmarks
 * (Warkop stall, Pos Ojol, Kafe patio umbrellas, Campus mading & planters), and framing foliage.
 */
export function bakeOutdoorGangTexture(
  scene: Phaser.Scene,
  key: string,
  loc: LocationConfig,
  _kosTier: KosTier
) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const W = loc.width;
  const H = loc.height;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Street diagonal coordinate helpers along exact 2:1 isometric alley:
  // s = distance along the alley (0 = bottom-left -> 1200 = top-right)
  // t = perpendicular offset across the alley (negative = upper-left side, positive = lower-right side)
  const UX = 0.8944;
  const UY = -0.4472;
  const VX = 0.4472;
  const VY = 0.8944;
  const OX = -40;
  const OY = 760;

  const st = (s: number, t: number): [number, number] => [
    OX + s * UX + t * VX,
    OY + s * UY + t * VY,
  ];

  const traceST = (s0: number, t0: number, s1: number, t1: number) => {
    const p1 = st(s0, t0);
    const p2 = st(s1, t0);
    const p3 = st(s1, t1);
    const p4 = st(s0, t1);
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.closePath();
  };

  // Subtle palette tint per small area so each neighborhood zone feels distinct yet unified
  const zonePalette =
    loc.id === 'area_kafe'
      ? { grassA: '#B8CB89', grassB: '#95AE66', yard: '#E4D8BE', wall: '#EFE4CE', pave: '#DFCEB6' }
      : loc.id === 'area_kampus'
        ? { grassA: '#B0C684', grassB: '#8FA963', yard: '#DFD6C2', wall: '#EBE2D0', pave: '#DCD0BC' }
        : { grassA: '#B4C783', grassB: '#93AB63', yard: '#E6D8BC', wall: '#F2E5CB', pave: '#DFCEB4' };

  // 1. Warm sunlit tropical garden ground base with gentle sunlight gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, zonePalette.grassA);
  bgGrad.addColorStop(0.55, '#A7BE78');
  bgGrad.addColorStop(1, zonePalette.grassB);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle organic lawn & sunlit foliage patches + delicate grass tufts & tiny wildflowers
  for (let i = 0; i < 95; i++) {
    const bx = ((i * 157 + 43) % (W - 30)) + 15;
    const by = ((i * 223 + 31) % (H - 30)) + 15;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(90, 122, 58, 0.22)'
        : i % 3 === 1
          ? 'rgba(156, 184, 96, 0.24)'
          : 'rgba(116, 146, 72, 0.18)';
    ctx.beginPath();
    ctx.ellipse(bx, by, 28 + (i % 22), 14 + (i % 10), -0.28, 0, Math.PI * 2);
    ctx.fill();

    // Small crisp grass tufts
    if (i % 2 === 0) {
      ctx.strokeStyle = 'rgba(72, 102, 46, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 3, by - 6);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 2, by - 7);
      ctx.moveTo(bx + 3, by + 1);
      ctx.lineTo(bx + 6, by - 4);
      ctx.stroke();
    }
    // Tiny sunlit wildflowers on outer lawns
    if (i % 7 === 0) {
      ctx.fillStyle = i % 14 === 0 ? '#FFF3C4' : '#F6B6C2';
      ctx.beginPath();
      ctx.arc(bx + 6, by - 3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Helper: Draw a lush tropical bush cluster with optional bougainvillea / marigold blossoms
  const drawBushCluster = (
    cx: number,
    cy: number,
    scale = 1,
    flowerCol?: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Ground shadow
    ctx.fillStyle = 'rgba(58, 76, 40, 0.25)';
    ctx.beginPath();
    ctx.ellipse(3, 8, 28, 12, -0.15, 0, Math.PI * 2);
    ctx.fill();

    const puffs = [
      { x: -16, y: 0, r: 14, col: '#5C8C46' },
      { x: 15, y: 2, r: 13, col: '#52803E' },
      { x: -4, y: -7, r: 16, col: '#6E9F53' },
      { x: 7, y: -4, r: 14, col: '#7AB05C' },
    ];
    puffs.forEach((pf) => {
      ctx.fillStyle = pf.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    // Sunlit leaf highlights
    ctx.fillStyle = 'rgba(218, 240, 162, 0.35)';
    ctx.beginPath();
    ctx.arc(-7, -11, 6, 0, Math.PI * 2);
    ctx.arc(9, -8, 5, 0, Math.PI * 2);
    ctx.fill();

    if (flowerCol) {
      ctx.fillStyle = flowerCol;
      [
        [-12, -4],
        [-3, -12],
        [8, -6],
        [15, 1],
        [-1, 1],
      ].forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  };

  // Helper: Draw a charming isometric Indonesian neighboring house (terracotta genteng roof + plaster walls)
  const drawNeighborHouse = (
    cx: number,
    by: number,
    rx: number,
    ry: number,
    wallH: number,
    roofCol: string,
    roofShade: string,
    wallL: string,
    wallR: string
  ) => {
    ctx.save();
    // Soft cast shadow
    ctx.fillStyle = 'rgba(56, 68, 38, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 8, by - ry * 0.4, rx * 1.05, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base house body
    drawIsoBox(ctx, cx, by, rx, ry, wallH, wallL, wallL, wallR, 2);

    // Warm shuttered windows on right/left wall
    ctx.fillStyle = '#6D8DA1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.25, by - wallH * 0.65 - ry * 0.25);
    ctx.lineTo(cx + rx * 0.68, by - wallH * 0.65 - ry * 0.68);
    ctx.lineTo(cx + rx * 0.68, by - wallH * 0.28 - ry * 0.68);
    ctx.lineTo(cx + rx * 0.25, by - wallH * 0.28 - ry * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Classic Indonesian pitched hip/gable terracotta roof overhanging walls
    const overhang = 9;
    const orx = rx + overhang;
    const ory = ry + overhang * 0.5;
    const roofBaseY = by - wallH + 4;
    const peakH = Math.round(rx * 0.48);

    // Left sunlit roof slope
    ctx.fillStyle = roofCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - orx, roofBaseY - ory);
    ctx.lineTo(cx, roofBaseY);
    ctx.lineTo(cx, roofBaseY - ory - peakH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right shaded roof slope
    ctx.fillStyle = roofShade;
    ctx.beginPath();
    ctx.moveTo(cx, roofBaseY);
    ctx.lineTo(cx + orx, roofBaseY - ory);
    ctx.lineTo(cx, roofBaseY - ory - peakH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back top roof slope
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.moveTo(cx - orx, roofBaseY - ory);
    ctx.lineTo(cx, roofBaseY - ory * 2);
    ctx.lineTo(cx + orx, roofBaseY - ory);
    ctx.lineTo(cx, roofBaseY - ory - peakH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle genteng tile horizontal rib lines on front-left & front-right slopes
    ctx.strokeStyle = 'rgba(74, 42, 28, 0.26)';
    ctx.lineWidth = 1.2;
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      ctx.beginPath();
      ctx.moveTo(cx - orx * f, roofBaseY - ory - peakH * (1 - f));
      ctx.lineTo(cx, roofBaseY - (ory + peakH) * (1 - f));
      ctx.lineTo(cx + orx * f, roofBaseY - ory - peakH * (1 - f));
      ctx.stroke();
    }

    // Terracotta ridge cap
    ctx.fillStyle = '#EFE2CE';
    ctx.beginPath();
    ctx.arc(cx, roofBaseY - ory - peakH, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 2. Background Neighboring Indonesian Houses tucked in the far outer quadrants
  // (gives cozy lived-in kampung skyline depth behind the main buildings!)
  // Far upper-left row
  drawNeighborHouse(95, 190, 68, 34, 42, '#C86D4A', '#A85537', '#F4E8D4', '#E0D0B6');
  drawNeighborHouse(245, 118, 72, 36, 44, '#B96447', '#994E35', '#EFE5D1', '#DACAA9');
  drawNeighborHouse(420, 62, 66, 33, 38, '#5E8577', '#4B6C60', '#F5EDE0', '#DFD3BE');
  // Far top-right corner
  drawNeighborHouse(918, 128, 74, 37, 46, '#C9734E', '#A85A3A', '#F3E7D2', '#DDD0B8');
  // Far bottom-left backdrop
  drawNeighborHouse(66, 980, 70, 35, 42, '#C26C4A', '#A15336', '#F2E4CE', '#DFCEB4');
  // Far bottom-right backdrop
  drawNeighborHouse(900, 1020, 76, 38, 44, '#B86649', '#994F37', '#EFE4CE', '#D9CBB2');

  // Soft garden hedges bordering the neighbor houses
  drawBushCluster(38, 252, 1.15, '#E4728F');
  drawBushCluster(168, 178, 0.95);
  drawBushCluster(335, 120, 1.05, '#F5C453');
  drawBushCluster(555, 62, 1.0, '#E4728F');
  drawBushCluster(785, 66, 1.1);
  drawBushCluster(910, 215, 0.95, '#F5C453');
  drawBushCluster(42, 795, 1.1, '#E4728F');
  drawBushCluster(915, 610, 1.1, '#F27D98');
  drawBushCluster(924, 710, 1.0);
  drawBushCluster(475, 985, 1.2, '#F5C453');
  drawBushCluster(610, 995, 1.1, '#E4728F');

  // 3. Warm tiled/stone courtyard pads tucked behind the walls under the buildings
  const drawTiledCourtyard = (s0: number, t0: number, s1: number, t1: number) => {
    ctx.save();
    traceST(s0, t0, s1, t1);
    ctx.fillStyle = zonePalette.yard;
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 84, 58, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();

    // Subtle stone courtyard slab grid
    ctx.strokeStyle = 'rgba(130, 102, 74, 0.18)';
    ctx.lineWidth = 1.2;
    for (let s = s0; s <= s1; s += 44) {
      const a = st(s, t0);
      const b = st(s, t1);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (let t = t0; t <= t1; t += 44) {
      const a = st(s0, t);
      const b = st(s1, t);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawTiledCourtyard(100, -450, 1140, -108);
  drawTiledCourtyard(210, 108, 1100, 420);

  // 4. Raised concrete sidewalk aprons & curbs (kanstin) on BOTH sides of the diagonal gang
  traceST(-80, -112, 1260, 112);
  ctx.fillStyle = '#D5C8B1';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Sidewalk slab joints
  ctx.strokeStyle = 'rgba(92, 68, 48, 0.28)';
  ctx.lineWidth = 1.4;
  for (let s = -40; s <= 1220; s += 56) {
    const a1 = st(s, -112);
    const b1 = st(s, -78);
    ctx.beginPath();
    ctx.moveTo(a1[0], a1[1]);
    ctx.lineTo(b1[0], b1[1]);
    ctx.stroke();

    const a2 = st(s, 78);
    const b2 = st(s, 112);
    ctx.beginPath();
    ctx.moveTo(a2[0], a2[1]);
    ctx.lineTo(b2[0], b2[1]);
    ctx.stroke();
  }

  // 5. Main warm paving-block roadway (staggered conblock bricks!)
  ctx.save();
  traceST(-80, -78, 1260, 78);
  ctx.fillStyle = zonePalette.pave;
  ctx.fill();
  ctx.clip();

  const brickLen = 28;
  const brickWid = 16;
  const brickTones = ['#E3D3BA', '#D9C5A9', '#E9DBC4', '#D4C0A3', '#DFCEB4'];
  let rowIdx = 0;
  for (let t = -80; t < 80; t += brickWid) {
    const stagger = (rowIdx % 2) * (brickLen * 0.5);
    let colIdx = 0;
    for (let s = -80 - stagger; s < 1260; s += brickLen) {
      traceST(s, t, s + brickLen, t + brickWid);
      ctx.fillStyle = brickTones[(rowIdx * 7 + colIdx * 3) % brickTones.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(104, 78, 56, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      colIdx++;
    }
    rowIdx++;
  }

  // Classic Indonesian "Polisi Tidur" (weathered yellow-charcoal speed bump strips)
  const drawSpeedBump = (sCenter: number) => {
    for (let i = 0; i < 6; i++) {
      const tStart = -72 + i * 24;
      traceST(sCenter - 8, tStart, sCenter + 8, tStart + 24);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 184, 74, 0.72)' : 'rgba(66, 56, 48, 0.55)';
      ctx.fill();
    }
    traceST(sCenter - 8, -72, sCenter + 8, 72);
    ctx.strokeStyle = 'rgba(74, 52, 36, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  drawSpeedBump(470);
  drawSpeedBump(805);

  // Subtle dappled afternoon tree & building shadows falling onto the paving blocks
  traceST(420, 12, 920, 78);
  ctx.fillStyle = 'rgba(84, 58, 42, 0.12)';
  ctx.fill();
  const [sh1x, sh1y] = st(240, -35);
  ctx.fillStyle = 'rgba(64, 84, 46, 0.11)';
  ctx.beginPath();
  ctx.ellipse(sh1x, sh1y, 58, 26, -0.45, 0, Math.PI * 2);
  ctx.fill();
  const [sh2x, sh2y] = st(620, 28);
  ctx.beginPath();
  ctx.ellipse(sh2x, sh2y, 64, 28, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp inner curb step lines
  const drawCurbLine = (tPos: number, thickness: number, color: string) => {
    const a = st(-80, tPos);
    const b = st(1260, tPos);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  };
  drawCurbLine(-78, 2.4, '#8A7560');
  drawCurbLine(-75, 2.2, 'rgba(255, 250, 240, 0.55)');
  drawCurbLine(78, 2.4, '#8A7560');
  drawCurbLine(81, 2.2, 'rgba(74, 49, 35, 0.25)');

  // 6. Metal storm drainage grates (selokan) nestled along the curbs
  const drawDrainGrate = (sCenter: number, tCenter: number) => {
    traceST(sCenter - 22, tCenter - 9, sCenter + 22, tCenter + 9);
    ctx.fillStyle = '#6D6862';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = '#3D3834';
    ctx.lineWidth = 1.4;
    for (let ds = -15; ds <= 15; ds += 6) {
      const p1 = st(sCenter + ds, tCenter - 6);
      const p2 = st(sCenter + ds, tCenter + 6);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
  };
  drawDrainGrate(240, -68);
  drawDrainGrate(635, 68);
  drawDrainGrate(910, -68);
  drawDrainGrate(365, 68);

  // 7. Cream plastered Indonesian perimeter garden walls (tembok pagar) with terracotta coping
  const drawGardenWall = (s0: number, s1: number, tEdge: number, height = 36, withFlowers = false) => {
    const p1 = st(s0, tEdge);
    const p2 = st(s1, tEdge);
    // Ground contact shadow
    ctx.strokeStyle = 'rgba(74, 49, 35, 0.22)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p1[0] + 4, p1[1] + 5);
    ctx.lineTo(p2[0] + 4, p2[1] + 5);
    ctx.stroke();

    // Front cream plaster face
    ctx.fillStyle = zonePalette.wall;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p2[0], p2[1] - height);
    ctx.lineTo(p1[0], p1[1] - height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Subtle horizontal masonry band
    ctx.strokeStyle = 'rgba(130, 102, 74, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1] - height * 0.42);
    ctx.lineTo(p2[0], p2[1] - height * 0.42);
    ctx.stroke();

    // Top wall coping stone
    const p1b = st(s0, tEdge - 10);
    const p2b = st(s1, tEdge - 10);
    ctx.fillStyle = '#D9C4A7';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1] - height);
    ctx.lineTo(p2[0], p2[1] - height);
    ctx.lineTo(p2b[0], p2b[1] - height);
    ctx.lineTo(p1b[0], p1b[1] - height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cascading bougainvillea greenery along wall top
    if (withFlowers) {
      const mid = st((s0 + s1) * 0.5, tEdge - 5);
      drawBushCluster(mid[0], mid[1] - height - 2, 0.72, '#E05D84');
    }
  };

  // Upper-left cozy fence segments between buildings (with openings for doorways!)
  drawGardenWall(40, 215, -108, 36, true);
  drawGardenWall(535, 650, -108, 34, true);
  drawGardenWall(965, 1140, -108, 36, false);

  // Lower-right low perimeter wall segments framing the bottom edge of the alley
  drawGardenWall(60, 200, 122, 26, true);
  drawGardenWall(940, 1130, 122, 26, true);

  // Cute terracotta potted plants sitting along the sidewalks
  const drawPotPlant = (sPos: number, tPos: number, bloomCol?: string) => {
    const [px, py] = st(sPos, tPos);
    ctx.save();
    ctx.fillStyle = 'rgba(74, 49, 35, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Terracotta pot
    ctx.fillStyle = '#C4714A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px - 9, py - 12);
    ctx.lineTo(px + 9, py - 12);
    ctx.lineTo(px + 6, py + 1);
    ctx.lineTo(px - 6, py + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leafy green fronds
    ctx.fillStyle = '#5D8E49';
    ctx.beginPath();
    ctx.ellipse(px - 6, py - 19, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(px + 6, py - 18, 8, 5, 0.5, 0, Math.PI * 2);
    ctx.ellipse(px, py - 24, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (bloomCol) {
      ctx.fillStyle = bloomCol;
      ctx.beginPath();
      ctx.arc(px - 3, py - 23, 2.5, 0, Math.PI * 2);
      ctx.arc(px + 4, py - 20, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawPotPlant(110, -96, '#F4A2B8');
  drawPotPlant(148, -96);
  drawPotPlant(186, -96, '#F6C958');
  drawPotPlant(585, -96);
  drawPotPlant(622, -96, '#F4A2B8');
  drawPotPlant(995, -96, '#F6C958');
  drawPotPlant(175, 98, '#F4A2B8');
  drawPotPlant(955, 98);

  // Helper: Cozy twin Indonesian trash bins (Organik & Anorganik)
  const drawTrashBins = (sPos: number, tPos: number) => {
    const [bx, by] = st(sPos, tPos);
    ctx.save();
    ctx.fillStyle = 'rgba(74, 49, 35, 0.22)';
    ctx.beginPath();
    ctx.ellipse(bx + 7, by + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawBin = (ox: number, oy: number, col: string) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, bx + ox - 6, by + oy - 18, 12, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3F3A36';
      drawRoundedRect(ctx, bx + ox - 7, by + oy - 21, 14, 5, 2);
      ctx.fill();
      ctx.stroke();
    };
    drawBin(0, 0, '#5D9B5A');
    drawBin(14, -6, '#E2B44B');
    ctx.restore();
  };
  drawTrashBins(555, -96);
  drawTrashBins(1035, 98);

  // Helper: Wooden outdoor bench along the sidewalk
  const drawSidewalkBench = (sPos: number, tPos: number) => {
    const [bx, by] = st(sPos, tPos);
    ctx.save();
    ctx.fillStyle = 'rgba(74, 49, 35, 0.2)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 3, 24, 10, -0.45, 0, Math.PI * 2);
    ctx.fill();
    drawIsoBox(ctx, bx, by, 22, 11, 10, '#C98E59', '#9F6A3F', '#845430', 1.8);
    // Backrest slat
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#B87C48';
    ctx.beginPath();
    ctx.moveTo(bx - 20, by - 19);
    ctx.lineTo(bx + 2, by - 30);
    ctx.lineTo(bx + 2, by - 38);
    ctx.lineTo(bx - 20, by - 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 8. Zone-specific rich outdoor landmarks tucked cleanly outside walkPolygon!
  if (loc.id === 'gang_kos') {
    // A) Cozy Warkop Bang Den outdoor warung stall + striped green-cream awning right behind portal_warkop
    const [wx, wy] = st(465, 168);
    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(64, 46, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(wx + 6, wy + 16, 78, 36, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Wooden warung base counter
    drawIsoBox(ctx, wx, wy + 12, 54, 27, 26, '#D9A773', '#528558', '#3F6A44', 2.2);

    // Corner wooden awning posts
    ctx.fillStyle = '#6E4830';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    [
      [wx - 48, wy - 4],
      [wx + 48, wy - 4],
      [wx, wy + 18],
      [wx, wy - 36],
    ].forEach(([px, py]) => {
      ctx.fillRect(px - 2.5, py - 48, 5, 48);
      ctx.strokeRect(px - 2.5, py - 48, 5, 48);
    });

    // Striped green-cream terpal canopy roof
    const roofY = wy - 44;
    ctx.fillStyle = '#4B8253';
    ctx.beginPath();
    ctx.moveTo(wx, roofY - 34);
    ctx.lineTo(wx + 62, roofY - 4);
    ctx.lineTo(wx, roofY + 28);
    ctx.lineTo(wx - 62, roofY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream awning stripes
    ctx.fillStyle = '#F6EBCE';
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(wx + i * 16, roofY - 26 + Math.abs(i) * 8);
      ctx.lineTo(wx + i * 32, roofY - 18 + Math.abs(i) * 8);
      ctx.lineTo(wx + i * 12, roofY + 18);
      ctx.lineTo(wx + i * 2, roofY + 12);
      ctx.closePath();
      ctx.fill();
    }

    // Dangling colorful coffee sachets (rentengan) under front eaves
    const sachetCols = ['#D95C4A', '#E6B84C', '#5D8FC2', '#F4F1E8', '#7B4F35'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = sachetCols[i % sachetCols.length];
      ctx.fillRect(wx - 34 + i * 11, roofY + 1 + Math.abs(i - 2.5) * 2.5, 6, 9);
    }

    // Cozy signboard "WARKOP BANG DEN"
    ctx.fillStyle = '#3F6F45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, wx - 54, roofY - 22, 108, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8E7';
    ctx.font = '700 10.5px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARKOP BANG DEN', wx, roofY - 7);
    ctx.restore();

    // B) Cute Pangkalan Ojol Kang Epat bamboo shelter behind portal_ojol
    const [ox, oy] = st(290, 168);
    ctx.save();
    ctx.fillStyle = 'rgba(64, 46, 32, 0.2)';
    ctx.beginPath();
    ctx.ellipse(ox, oy + 14, 52, 24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Wooden bench inside pos
    drawIsoBox(ctx, ox, oy + 8, 28, 14, 11, '#CFA06A', '#A87645', '#8C5F34', 1.8);
    // Bamboo posts
    ctx.fillStyle = '#B8955A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(ox - 34, oy - 38, 4.5, 42);
    ctx.strokeRect(ox - 34, oy - 38, 4.5, 42);
    ctx.fillRect(ox + 30, oy - 38, 4.5, 42);
    ctx.strokeRect(ox + 30, oy - 38, 4.5, 42);
    // Green Ojol canopy
    ctx.fillStyle = '#2E8B57';
    ctx.beginPath();
    ctx.moveTo(ox, oy - 62);
    ctx.lineTo(ox + 44, oy - 40);
    ctx.lineTo(ox, oy - 20);
    ctx.lineTo(ox - 44, oy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sign badge
    ctx.fillStyle = '#FFFDF5';
    drawRoundedRect(ctx, ox - 34, oy - 50, 68, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E663E';
    ctx.font = '700 9.5px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POS OJOL', ox, oy - 39);
    ctx.restore();

    // C) Clothesline (jemuran kosan) in far left yard behind wall
    const [jx1, jy1] = st(105, -165);
    const [jx2, jy2] = st(195, -165);
    ctx.save();
    ctx.strokeStyle = '#6B4830';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(jx1, jy1);
    ctx.lineTo(jx1, jy1 - 38);
    ctx.moveTo(jx2, jy2);
    ctx.lineTo(jx2, jy2 - 38);
    ctx.stroke();
    ctx.strokeStyle = '#4A392E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(jx1, jy1 - 34);
    ctx.quadraticCurveTo((jx1 + jx2) / 2, (jy1 + jy2) / 2 - 24, jx2, jy2 - 34);
    ctx.stroke();
    // Hanging shirts
    const laundryCols = ['#E88A78', '#7FAFD1', '#F4DC8B'];
    laundryCols.forEach((lc, i) => {
      const f = 0.25 + i * 0.25;
      const lx = jx1 + (jx2 - jx1) * f;
      const ly = jy1 + (jy2 - jy1) * f - 30;
      ctx.fillStyle = lc;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, lx - 6, ly, 12, 15, 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  } else if (loc.id === 'area_kafe') {
    // Aesthetic cobblestone café pocket plaza on lower-left with patio umbrellas & benches!
    drawTiledCourtyard(220, 114, 520, 265);

    const drawPatioUmbrella = (sPos: number, tPos: number, colA: string, colB: string) => {
      const [ux, uy] = st(sPos, tPos);
      ctx.save();
      // Shadow
      ctx.fillStyle = 'rgba(64, 48, 34, 0.22)';
      ctx.beginPath();
      ctx.ellipse(ux + 5, uy + 5, 34, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bistro table & chairs
      ctx.fillStyle = '#C6905A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ux, uy - 6, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pole
      ctx.fillStyle = '#6E4C35';
      ctx.fillRect(ux - 2, uy - 44, 4, 42);
      // Scalloped umbrella canopy
      ctx.fillStyle = colA;
      ctx.beginPath();
      ctx.ellipse(ux, uy - 44, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Alternating cream wedges
      ctx.fillStyle = colB;
      ctx.beginPath();
      ctx.moveTo(ux, uy - 48);
      ctx.lineTo(ux - 22, uy - 34);
      ctx.lineTo(ux - 6, uy - 27);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ux, uy - 48);
      ctx.lineTo(ux + 24, uy - 38);
      ctx.lineTo(ux + 12, uy - 28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawPatioUmbrella(320, 175, '#C8674B', '#F8EFE0');
    drawPatioUmbrella(445, 175, '#59846B', '#F8EFE0');
    drawSidewalkBench(250, 130);
    drawSidewalkBench(520, 130);

    // Lavender & marigold flowerbed bordering the patio
    drawBushCluster(st(245, 220)[0], st(245, 220)[1], 0.9, '#B084CC');
    drawBushCluster(st(385, 235)[0], st(385, 235)[1], 0.95, '#F2B84B');
    drawBushCluster(st(495, 225)[0], st(495, 225)[1], 0.85, '#B084CC');
  } else if (loc.id === 'area_kampus') {
    // Academic brick planter plaza + Campus Notice Board (Mading) + Benches on lower-left!
    drawTiledCourtyard(220, 114, 520, 245);

    // Brick raised garden bed with clipped hedges
    const [px, py] = st(330, 178);
    drawIsoBox(ctx, px, py + 8, 52, 26, 12, '#6A9B50', '#B36247', '#944F38', 2);
    drawBushCluster(px - 18, py - 14, 0.8, '#FFF4C8');
    drawBushCluster(px + 12, py - 18, 0.85, '#F08A9E');

    // Wooden Campus Bulletin Board (Mading Kampus)
    const [mx, my] = st(460, 152);
    ctx.save();
    ctx.fillStyle = 'rgba(64, 48, 34, 0.2)';
    ctx.beginPath();
    ctx.ellipse(mx, my + 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6D4830';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(mx - 20, my - 42, 4, 44);
    ctx.fillRect(mx + 16, my - 42, 4, 44);
    ctx.fillStyle = '#4B7258';
    drawRoundedRect(ctx, mx - 24, my - 52, 48, 28, 4);
    ctx.fill();
    ctx.stroke();
    // Pinned paper flyers
    ctx.fillStyle = '#FFF8E2';
    ctx.fillRect(mx - 17, my - 46, 11, 13);
    ctx.fillStyle = '#F7C97E';
    ctx.fillRect(mx - 2, my - 45, 11, 10);
    ctx.fillStyle = '#A8D5E5';
    ctx.fillRect(mx + 11, my - 46, 8, 12);
    ctx.restore();

    drawSidewalkBench(255, 134);
    drawSidewalkBench(415, 132);
  }

  // 9. Tropical banana-leaf & foreground framing foliage in extreme corners
  const drawBananaCluster = (cx: number, cy: number, scale = 1) => {
    const leaves = [
      { ang: -2.4, len: 62, wid: 18, col: '#6EA04B' },
      { ang: -1.8, len: 74, wid: 20, col: '#7EB056' },
      { ang: -1.1, len: 68, wid: 19, col: '#639343' },
      { ang: -0.5, len: 56, wid: 16, col: '#84B55D' },
    ];
    leaves.forEach((lf) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.rotate(lf.ang);
      ctx.fillStyle = lf.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lf.len * 0.5, 0, lf.len * 0.5, lf.wid * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(225, 242, 178, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(lf.len - 6, 0);
      ctx.stroke();
      ctx.restore();
    });
  };
  drawBananaCluster(295, 965, 1.08);
  drawBananaCluster(880, 160, 0.92);
  drawBananaCluster(735, 995, 1.0);
  drawBananaCluster(58, 355, 0.85);

  // 10. Subtle overhead neighborhood cables (gang_kos) or warm café string lights (area_kafe) at upper edge
  if (loc.id === 'gang_kos') {
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 44, 36, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(220, 158, 470, 35);
    ctx.moveTo(0, 132);
    ctx.quadraticCurveTo(230, 170, 495, 42);
    ctx.stroke();
    ctx.restore();
  } else if (loc.id === 'area_kafe') {
    ctx.save();
    ctx.strokeStyle = 'rgba(66, 46, 34, 0.42)';
    ctx.lineWidth = 1.5;
    const [fa1x, fa1y] = st(260, 126);
    const [fa2x, fa2y] = st(510, 126);
    ctx.beginPath();
    ctx.moveTo(fa1x, fa1y - 46);
    ctx.quadraticCurveTo((fa1x + fa2x) / 2, (fa1y + fa2y) / 2 - 22, fa2x, fa2y - 46);
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const f = i / 8;
      const bx = fa1x + (fa2x - fa1x) * f;
      const by = fa1y - 46 + (fa2y - fa1y) * f + Math.sin(f * Math.PI) * 14;
      ctx.fillStyle = '#FFE394';
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 11. Subtle warm ground welcome ovals at portals & road-exit mats at both ends
  loc.portals.forEach((portal) => {
    const isZoneExit = Boolean(portal.signText);
    ctx.save();
    ctx.translate(portal.x, portal.y);
    if (isZoneExit) {
      ctx.fillStyle = 'rgba(246, 206, 108, 0.44)';
      ctx.strokeStyle = 'rgba(109, 72, 50, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 19, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(235, 178, 92, 0.36)';
      ctx.strokeStyle = 'rgba(109, 72, 50, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });

  scene.textures.addCanvas(key, canvas);
}

/**
 * Draws a richly framed 2.5D isometric interior room diorama (warm ambient studio backdrop,
 * 3D cutaway wall caps, theme-specific wainscoting/tiles/windows/sunbeams, patterned floor,
 * and exit doormat) that blends seamlessly into the #2B201A outer border.
 */
export function bakeInteriorRoomTexture(scene: Phaser.Scene, key: string, loc: LocationConfig) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const W = loc.width;
  const H = loc.height;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Compute outer diamond from walkPolygon bounding box (supports 4+ vertex custom room polygons)
  const pts = loc.walkPolygon ?? [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of pts) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  const hasValidPoly = pts.length > 0 && Number.isFinite(minX) && Number.isFinite(maxX);
  const cx = hasValidPoly ? (minX + maxX) / 2 : W / 2;
  const cy = hasValidPoly ? (minY + maxY) / 2 : H * 0.56;
  const rx = Math.max(80, (hasValidPoly ? (maxX - minX) / 2 : W * 0.36) + 24);
  const ry = Math.max(45, (hasValidPoly ? (maxY - minY) / 2 : H * 0.22) + 14);
  const wallH = 172;

  const palettes: Record<
    LocationConfig['theme'],
    {
      wallL: string;
      wallR: string;
      wallCap: string;
      floor: string;
      tileLine: string;
      trim: string;
      glowInner: string;
      glowMid: string;
      wainscotL: string;
      wainscotR: string;
    }
  > = {
    outdoor_gang: {
      wallL: '#F5E7CE',
      wallR: '#E6D4B8',
      wallCap: '#D4BFA0',
      floor: '#DFCFAF',
      tileLine: '#C6B391',
      trim: '#8F6242',
      glowInner: 'rgba(246, 206, 142, 0.22)',
      glowMid: 'rgba(130, 92, 62, 0.14)',
      wainscotL: '#DFC7A2',
      wainscotR: '#CEB48D',
    },
    campus_hallway: {
      wallL: '#F4EBDC',
      wallR: '#E7DAC4',
      wallCap: '#D4BFA0',
      floor: '#E9DEC9',
      tileLine: '#D5C5AA',
      trim: '#6E4B32',
      glowInner: 'rgba(255, 245, 214, 0.24)',
      glowMid: 'rgba(110, 75, 50, 0.12)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    campus_classroom: {
      wallL: '#F4EBDC',
      wallR: '#E7DAC4',
      wallCap: '#D4BFA0',
      floor: '#E9DEC9',
      tileLine: '#D5C5AA',
      trim: '#6E4B32',
      glowInner: 'rgba(255, 245, 214, 0.24)',
      glowMid: 'rgba(110, 75, 50, 0.12)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    campus_lab: {
      wallL: '#F4EBDC',
      wallR: '#E7DAC4',
      wallCap: '#D4BFA0',
      floor: '#E9DEC9',
      tileLine: '#D5C5AA',
      trim: '#6E4B32',
      glowInner: 'rgba(255, 245, 214, 0.24)',
      glowMid: 'rgba(110, 75, 50, 0.12)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    campus_tata_boga: {
      wallL: '#F4EBDC',
      wallR: '#E7DAC4',
      wallCap: '#D4BFA0',
      floor: '#E9DEC9',
      tileLine: '#D5C5AA',
      trim: '#6E4B32',
      glowInner: 'rgba(255, 245, 214, 0.24)',
      glowMid: 'rgba(110, 75, 50, 0.12)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    campus_seni: {
      wallL: '#F4EBDC',
      wallR: '#E7DAC4',
      wallCap: '#D4BFA0',
      floor: '#E9DEC9',
      tileLine: '#D5C5AA',
      trim: '#6E4B32',
      glowInner: 'rgba(255, 245, 214, 0.24)',
      glowMid: 'rgba(110, 75, 50, 0.12)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    kos_murah: {
      wallL: '#F5E6CD',
      wallR: '#E8D5B7',
      wallCap: '#CFB89A',
      floor: '#E4D6C1',
      tileLine: '#CAB99F',
      trim: '#8E6245',
      glowInner: 'rgba(244, 198, 134, 0.22)',
      glowMid: 'rgba(116, 82, 56, 0.14)',
      wainscotL: '#E2CCA9',
      wainscotR: '#D4BC96',
    },
    kos_tengah: {
      wallL: '#F6ECE0',
      wallR: '#EAE0D2',
      wallCap: '#D2C2AE',
      floor: '#C99A6B',
      tileLine: '#AE7F52',
      trim: '#7A4F33',
      glowInner: 'rgba(245, 212, 162, 0.24)',
      glowMid: 'rgba(112, 82, 58, 0.14)',
      wainscotL: '#DFCEB7',
      wainscotR: '#D1BEA5',
    },
    kos_mewah: {
      wallL: '#F2ECE4',
      wallR: '#E3DAD0',
      wallCap: '#C9BEB2',
      floor: '#B58963',
      tileLine: '#996F4B',
      trim: '#5B4030',
      glowInner: 'rgba(240, 210, 175, 0.22)',
      glowMid: 'rgba(104, 78, 60, 0.14)',
      wainscotL: '#DDD2C4',
      wainscotR: '#CEC1B2',
    },
    kampus: {
      wallL: '#F1F4EE',
      wallR: '#E2EAE0',
      wallCap: '#C6D0C2',
      floor: '#DDD9CC',
      tileLine: '#C0BBAE',
      trim: '#6B5440',
      glowInner: 'rgba(210, 232, 206, 0.24)',
      glowMid: 'rgba(106, 126, 98, 0.13)',
      wainscotL: '#D4C3A6',
      wainscotR: '#C5B293',
    },
    kafe: {
      wallL: '#EEDBC2',
      wallR: '#DFC5A6',
      wallCap: '#C5A482',
      floor: '#A87953',
      tileLine: '#8D613E',
      trim: '#5A3A25',
      glowInner: 'rgba(245, 186, 108, 0.28)',
      glowMid: 'rgba(138, 86, 48, 0.15)',
      wainscotL: '#7B5237',
      wainscotR: '#68442C',
    },
    warteg: {
      wallL: '#EFF6F0',
      wallR: '#DCECE0',
      wallCap: '#BED3C5',
      floor: '#E3DCCA',
      tileLine: '#C4BBA5',
      trim: '#4A7998',
      glowInner: 'rgba(232, 204, 152, 0.24)',
      glowMid: 'rgba(92, 118, 108, 0.14)',
      wainscotL: '#C4DFDF',
      wainscotR: '#AED0D0',
    },
    warkop: {
      wallL: '#F1E3C8',
      wallR: '#E2D0AF',
      wallCap: '#C9B38D',
      floor: '#CBB89C',
      tileLine: '#AF9B7D',
      trim: '#46744C',
      glowInner: 'rgba(246, 198, 116, 0.26)',
      glowMid: 'rgba(94, 112, 74, 0.15)',
      wainscotL: '#56845A',
      wainscotR: '#466E4A',
    },
    masjid: {
      wallL: '#F4F2E8',
      wallR: '#E6E4D6',
      wallCap: '#D0CCB8',
      floor: '#387B58',
      tileLine: '#2B6345',
      trim: '#C9A04F',
      glowInner: 'rgba(236, 212, 146, 0.26)',
      glowMid: 'rgba(66, 118, 88, 0.16)',
      wainscotL: '#E3DEC8',
      wainscotR: '#D4CEB6',
    },
    kantor: {
      wallL: '#F3ECE2',
      wallR: '#E5DACB',
      wallCap: '#CBBCA8',
      floor: '#D2B48C',
      tileLine: '#B8986E',
      trim: '#4A5D6E',
      glowInner: 'rgba(248, 216, 152, 0.26)',
      glowMid: 'rgba(92, 114, 134, 0.14)',
      wainscotL: '#C9AD88',
      wainscotR: '#B89B75',
    },
    klinik: {
      wallL: '#F6F1E6',
      wallR: '#EAE3D4',
      wallCap: '#D4CCBA',
      floor: '#EFE5D1',
      tileLine: '#DDD0B8',
      trim: '#3E8E7E',
      glowInner: 'rgba(245, 224, 178, 0.24)',
      glowMid: 'rgba(92, 162, 148, 0.14)',
      wainscotL: '#C4DDD6',
      wainscotR: '#B2CEC6',
    },
  };
  const p = palettes[loc.theme];

  // 1. Cozy Atmospheric Framed Backdrop (fades cleanly to #2B201A at edges!)
  ctx.fillStyle = '#2B201A';
  ctx.fillRect(0, 0, W, H);

  const haloR1 = Math.max(32, Math.max(W, H) * 0.54);
  const halo = ctx.createRadialGradient(cx, cy - 35, 30, cx, cy - 10, haloR1);
  halo.addColorStop(0, p.glowInner);
  halo.addColorStop(0.55, p.glowMid);
  halo.addColorStop(1, 'rgba(43, 32, 26, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative neighborhood / botanical silhouette framing the upper & lower vignette
  ctx.save();
  ctx.fillStyle = 'rgba(246, 224, 186, 0.045)';
  for (let i = 0; i < 6; i++) {
    const sx = cx - rx + i * ((rx * 2) / 5);
    const sy = cy - ry - wallH - 18 + (i % 2) * 14;
    ctx.beginPath();
    ctx.arc(sx, sy, 48 + (i % 3) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle framing corner leaf silhouettes in the dark studio margin
  const drawMarginLeaf = (lx: number, ly: number, ang: number) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(235, 206, 164, 0.06)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawMarginLeaf(58, 76, 0.55);
  drawMarginLeaf(95, 58, 0.9);
  drawMarginLeaf(W - 58, 76, -0.55);
  drawMarginLeaf(W - 95, 58, -0.9);
  drawMarginLeaf(64, H - 72, -0.6);
  drawMarginLeaf(W - 64, H - 72, 0.6);
  ctx.restore();

  // Soft ambient occlusion ground shadow floating beneath the 3D diorama
  const dropR0 = Math.max(1, rx * 0.25);
  const dropR1 = Math.max(dropR0 + 1, rx * 1.18);
  const dropSh = ctx.createRadialGradient(cx, cy + 28, dropR0, cx, cy + 28, dropR1);
  dropSh.addColorStop(0, 'rgba(14, 9, 6, 0.58)');
  dropSh.addColorStop(0.7, 'rgba(14, 9, 6, 0.22)');
  dropSh.addColorStop(1, 'rgba(14, 9, 6, 0)');
  ctx.fillStyle = dropSh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 32, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Floor slab thickness (3D diorama lip with shaded left/right bevel!)
  // Left slab bevel
  ctx.fillStyle = '#6A4E3C';
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx, cy + ry + 24);
  ctx.lineTo(cx - rx, cy + 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Right slab bevel (slightly darker for 3D depth)
  ctx.fillStyle = '#533B2D';
  ctx.beginPath();
  ctx.moveTo(cx, cy + ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx + rx, cy + 24);
  ctx.lineTo(cx, cy + ry + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Back-Left Wall & Back-Right Wall
  ctx.fillStyle = p.wallL;
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx, cy - ry);
  ctx.lineTo(cx, cy - ry - wallH);
  ctx.lineTo(cx - rx, cy - wallH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = p.wallR;
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx + rx, cy - wallH);
  ctx.lineTo(cx, cy - ry - wallH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3D Cutaway Wall Top Cap & Outer Side Thickness (gives polished diorama volume!)
  const capT = 11;
  ctx.fillStyle = p.wallCap;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  // Left wall top cap
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - wallH);
  ctx.lineTo(cx, cy - ry - wallH);
  ctx.lineTo(cx, cy - ry - wallH - capT);
  ctx.lineTo(cx - rx - capT, cy - wallH - capT * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right wall top cap
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry - wallH);
  ctx.lineTo(cx + rx, cy - wallH);
  ctx.lineTo(cx + rx + capT, cy - wallH - capT * 0.5);
  ctx.lineTo(cx, cy - ry - wallH - capT);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Left outer wall thickness
  ctx.fillStyle = '#5F4637';
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, cy - wallH);
  ctx.lineTo(cx - rx - capT, cy - wallH - capT * 0.5);
  ctx.lineTo(cx - rx - capT, cy + 20);
  ctx.lineTo(cx - rx, cy + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right outer wall thickness
  ctx.fillStyle = '#4B3629';
  ctx.beginPath();
  ctx.moveTo(cx + rx, cy);
  ctx.lineTo(cx + rx, cy - wallH);
  ctx.lineTo(cx + rx + capT, cy - wallH - capT * 0.5);
  ctx.lineTo(cx + rx + capT, cy + 20);
  ctx.lineTo(cx + rx, cy + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Helper: Interpolate point on left wall (u: 0=far-left -> 1=center, h: 0=floor -> wallH=top)
  const leftWallPt = (u: number, h: number): [number, number] => [
    cx - rx * (1 - u),
    cy - ry * u - h,
  ];
  // Helper: Interpolate point on right wall (u: 0=center -> 1=far-right, h: 0=floor -> wallH=top)
  const rightWallPt = (u: number, h: number): [number, number] => [
    cx + rx * u,
    cy - ry * (1 - u) - h,
  ];

  // 4. Lower Wainscoting / Half-Wall Paneling on Both Walls
  const wainH = loc.theme === 'warteg' ? 68 : loc.theme === 'kafe' ? 62 : 54;
  ctx.save();
  // Left wainscot
  ctx.fillStyle = p.wainscotL;
  ctx.beginPath();
  ctx.moveTo(...leftWallPt(0, 0));
  ctx.lineTo(...leftWallPt(1, 0));
  ctx.lineTo(...leftWallPt(1, wainH));
  ctx.lineTo(...leftWallPt(0, wainH));
  ctx.closePath();
  ctx.fill();
  // Right wainscot
  ctx.fillStyle = p.wainscotR;
  ctx.beginPath();
  ctx.moveTo(...rightWallPt(0, 0));
  ctx.lineTo(...rightWallPt(1, 0));
  ctx.lineTo(...rightWallPt(1, wainH));
  ctx.lineTo(...rightWallPt(0, wainH));
  ctx.closePath();
  ctx.fill();

  // Chair-rail molding line on top of wainscot
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(...leftWallPt(0, wainH));
  ctx.lineTo(...leftWallPt(1, wainH));
  ctx.lineTo(...rightWallPt(1, wainH));
  ctx.stroke();

  // Vertical paneling / ceramic tile grid inside wainscot
  ctx.strokeStyle = 'rgba(65, 45, 32, 0.16)';
  ctx.lineWidth = 1.2;
  const panelCount = loc.theme === 'warteg' ? 12 : 8;
  for (let i = 1; i < panelCount; i++) {
    const u = i / panelCount;
    ctx.beginPath();
    ctx.moveTo(...leftWallPt(u, 0));
    ctx.lineTo(...leftWallPt(u, wainH));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...rightWallPt(u, 0));
    ctx.lineTo(...rightWallPt(u, wainH));
    ctx.stroke();
  }
  if (loc.theme === 'warteg') {
    for (let h = 18; h < wainH; h += 18) {
      ctx.beginPath();
      ctx.moveTo(...leftWallPt(0, h));
      ctx.lineTo(...leftWallPt(1, h));
      ctx.lineTo(...rightWallPt(1, h));
      ctx.stroke();
    }
  }
  ctx.restore();

  // Soft interior corner shading where left & right walls meet
  const cornerL = ctx.createLinearGradient(cx - 48, 0, cx, 0);
  cornerL.addColorStop(0, 'rgba(62, 42, 28, 0)');
  cornerL.addColorStop(1, 'rgba(62, 42, 28, 0.13)');
  ctx.fillStyle = cornerL;
  ctx.beginPath();
  ctx.moveTo(...leftWallPt(0.75, 0));
  ctx.lineTo(...leftWallPt(1, 0));
  ctx.lineTo(...leftWallPt(1, wallH));
  ctx.lineTo(...leftWallPt(0.75, wallH));
  ctx.closePath();
  ctx.fill();

  // 5. Theme-Specific Wall Art, Windows, & Cozy Architectural Details
  if (loc.theme === 'kampus') {
    // Two tall sunny classroom windows on right wall
    const drawCampusWin = (u0: number, u1: number) => {
      ctx.fillStyle = '#BDE1F2';
      ctx.strokeStyle = '#6B523E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(...rightWallPt(u0, 74));
      ctx.lineTo(...rightWallPt(u1, 74));
      ctx.lineTo(...rightWallPt(u1, 146));
      ctx.lineTo(...rightWallPt(u0, 146));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sky highlight & leafy tree top visible outside window
      ctx.fillStyle = 'rgba(130, 178, 98, 0.55)';
      ctx.beginPath();
      ctx.moveTo(...rightWallPt(u0 + 0.02, 76));
      ctx.lineTo(...rightWallPt(u1 - 0.02, 76));
      ctx.lineTo(...rightWallPt(u1 - 0.02, 98));
      ctx.lineTo(...rightWallPt(u0 + 0.02, 92));
      ctx.closePath();
      ctx.fill();
      // Mullion crossbar
      const um = (u0 + u1) * 0.5;
      ctx.beginPath();
      ctx.moveTo(...rightWallPt(um, 74));
      ctx.lineTo(...rightWallPt(um, 146));
      ctx.moveTo(...rightWallPt(u0, 110));
      ctx.lineTo(...rightWallPt(u1, 110));
      ctx.stroke();
    };
    drawCampusWin(0.18, 0.44);
    drawCampusWin(0.56, 0.82);

    // Campus green notice board (Papan Pengumuman) on upper-left corner
    ctx.fillStyle = '#4B7458';
    ctx.strokeStyle = '#7C573B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...leftWallPt(0.1, 82));
    ctx.lineTo(...leftWallPt(0.32, 82));
    ctx.lineTo(...leftWallPt(0.32, 134));
    ctx.lineTo(...leftWallPt(0.1, 134));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pinned colorful notices
    ctx.fillStyle = '#FFF6DF';
    ctx.beginPath();
    ctx.moveTo(...leftWallPt(0.13, 94));
    ctx.lineTo(...leftWallPt(0.2, 94));
    ctx.lineTo(...leftWallPt(0.2, 122));
    ctx.lineTo(...leftWallPt(0.13, 122));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F3C77A';
    ctx.beginPath();
    ctx.moveTo(...leftWallPt(0.22, 98));
    ctx.lineTo(...leftWallPt(0.29, 98));
    ctx.lineTo(...leftWallPt(0.29, 125));
    ctx.lineTo(...leftWallPt(0.22, 125));
    ctx.closePath();
    ctx.fill();
  } else if (loc.theme === 'kafe') {
    // Exposed warm terracotta brick accent patch on left wall
    ctx.save();
    ctx.fillStyle = 'rgba(182, 98, 68, 0.22)';
    for (let row = 0; row < 6; row++) {
      const h0 = 72 + row * 12;
      for (let col = 0; col < 5; col++) {
        const u0 = 0.06 + col * 0.16 + (row % 2) * 0.06;
        if (u0 + 0.12 > 0.92) continue;
        ctx.beginPath();
        ctx.moveTo(...leftWallPt(u0, h0));
        ctx.lineTo(...leftWallPt(u0 + 0.11, h0));
        ctx.lineTo(...leftWallPt(u0 + 0.11, h0 + 8));
        ctx.lineTo(...leftWallPt(u0, h0 + 8));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Warm Edison pendant lights hanging from upper wall edges!
    const drawPendant = (x: number, yTop: number, cordLen: number) => {
      ctx.strokeStyle = '#3B2C24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yTop + cordLen);
      ctx.stroke();
      // Warm glow halo
      const g = ctx.createRadialGradient(x, yTop + cordLen + 5, 2, x, yTop + cordLen + 5, 28);
      g.addColorStop(0, 'rgba(255, 224, 140, 0.72)');
      g.addColorStop(1, 'rgba(255, 200, 100, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, yTop + cordLen + 5, 28, 0, Math.PI * 2);
      ctx.fill();
      // Brass lamp shade & bulb
      ctx.fillStyle = '#533A2A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, yTop + cordLen, 8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF1B8';
      ctx.beginPath();
      ctx.arc(x, yTop + cordLen + 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };
    const p1 = leftWallPt(0.32, wallH);
    const p2 = leftWallPt(0.72, wallH);
    const p3 = rightWallPt(0.28, wallH);
    drawPendant(p1[0], p1[1], 24);
    drawPendant(p2[0], p2[1], 30);
    drawPendant(p3[0], p3[1], 26);
  } else if (loc.theme === 'warteg') {
    // Classic Warteg arched kitchen curtain doorway on back-right wall
    ctx.fillStyle = '#5B3D2C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(...rightWallPt(0.58, 0));
    ctx.lineTo(...rightWallPt(0.84, 0));
    ctx.lineTo(...rightWallPt(0.84, 108));
    ctx.lineTo(...rightWallPt(0.58, 108));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Striped kitchen curtain valance
    ctx.fillStyle = '#D97B54';
    ctx.beginPath();
    ctx.moveTo(...rightWallPt(0.58, 86));
    ctx.lineTo(...rightWallPt(0.84, 86));
    ctx.lineTo(...rightWallPt(0.84, 108));
    ctx.lineTo(...rightWallPt(0.58, 108));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden spice & plate wall shelf on right wall
    ctx.fillStyle = '#A87346';
    ctx.beginPath();
    ctx.moveTo(...rightWallPt(0.14, 96));
    ctx.lineTo(...rightWallPt(0.46, 96));
    ctx.lineTo(...rightWallPt(0.46, 104));
    ctx.lineTo(...rightWallPt(0.14, 104));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ceramic jars on shelf
    const jarCols = ['#E8A84C', '#D6654E', '#6EA485', '#EFE7D6'];
    jarCols.forEach((jc, idx) => {
      const [jx, jy] = rightWallPt(0.19 + idx * 0.075, 104);
      ctx.fillStyle = jc;
      drawRoundedRect(ctx, jx - 4, jy - 12, 8, 12, 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (loc.theme === 'warkop') {
    // Festive warm string bulbs draped across both back walls!
    const drawStringLights = (pStart: [number, number], pEnd: [number, number]) => {
      ctx.strokeStyle = '#3E2F26';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pStart[0], pStart[1]);
      ctx.quadraticCurveTo(
        (pStart[0] + pEnd[0]) / 2,
        (pStart[1] + pEnd[1]) / 2 + 22,
        pEnd[0],
        pEnd[1]
      );
      ctx.stroke();
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const bx = pStart[0] + (pEnd[0] - pStart[0]) * t;
        const by = pStart[1] + (pEnd[1] - pStart[1]) * t + Math.sin(t * Math.PI) * 16;
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, 14);
        g.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
        g.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF2B6';
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawStringLights(leftWallPt(0.06, 152), leftWallPt(0.95, 152));
    drawStringLights(rightWallPt(0.05, 152), rightWallPt(0.94, 152));

    // Iconic hanging coffee & tea sachets (rentengan warkop) on right wall!
    const sachetCols = ['#D95944', '#E6B948', '#4F89B8', '#529460', '#8C583A', '#D95944'];
    for (let i = 0; i < 6; i++) {
      const [sx, sy] = rightWallPt(0.18 + i * 0.11, 126);
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = sachetCols[(i + row) % sachetCols.length];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.fillRect(sx - 5, sy + row * 12, 10, 10);
        ctx.strokeRect(sx - 5, sy + row * 12, 10, 10);
      }
    }
  } else if (loc.theme === 'masjid') {
    // Serene arched Islamic niches & sunlit lattice windows on right wall!
    const drawArchedWindow = (u0: number, u1: number) => {
      const pBL = rightWallPt(u0, 68);
      const pBR = rightWallPt(u1, 68);
      const pTL = rightWallPt(u0, 132);
      const pTR = rightWallPt(u1, 132);
      const pPeak = rightWallPt((u0 + u1) * 0.5, 152);
      ctx.fillStyle = '#DCEFE4';
      ctx.strokeStyle = '#C69D4F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pBL[0], pBL[1]);
      ctx.lineTo(pBR[0], pBR[1]);
      ctx.lineTo(pTR[0], pTR[1]);
      ctx.quadraticCurveTo(pPeak[0], pPeak[1], pTL[0], pTL[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden Islamic lattice diamond inside window
      const mid = rightWallPt((u0 + u1) * 0.5, 106);
      ctx.strokeStyle = 'rgba(198, 157, 79, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mid[0], mid[1] - 18);
      ctx.lineTo(mid[0] + 10, mid[1]);
      ctx.lineTo(mid[0], mid[1] + 18);
      ctx.lineTo(mid[0] - 10, mid[1]);
      ctx.closePath();
      ctx.stroke();
    };
    drawArchedWindow(0.18, 0.42);
    drawArchedWindow(0.56, 0.8);

    // Subtle decorative calligraphy frame on upper-left wall
    ctx.fillStyle = '#2B684A';
    ctx.strokeStyle = '#C9A253';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...leftWallPt(0.56, 86));
    ctx.lineTo(...leftWallPt(0.84, 86));
    ctx.lineTo(...leftWallPt(0.84, 134));
    ctx.lineTo(...leftWallPt(0.56, 134));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stylized gold emblem inside frame
    const [ex, ey] = leftWallPt(0.7, 110);
    ctx.strokeStyle = '#F2D78C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Warm baseboard trim along walls
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - rx + 2, cy - 3);
  ctx.lineTo(cx, cy - ry - 3);
  ctx.lineTo(cx + rx - 2, cy - 3);
  ctx.stroke();

  // 6. Isometric Floor Diamond with Rich Theme Texture & Sunbeams!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fillStyle = p.floor;
  ctx.fill();
  ctx.clip();

  // Subtle floor tile shading variation / wood plank warmth
  const steps = 10;
  for (let r = 0; r < steps; r++) {
    for (let c = 0; c < steps; c++) {
      if ((r + c) % 2 === 0 && (loc.theme === 'warteg' || loc.theme === 'kampus')) {
        const u0 = r / steps;
        const u1 = (r + 1) / steps;
        const v0 = c / steps;
        const v1 = (c + 1) / steps;
        const isoPt = (u: number, v: number): [number, number] => [
          cx + (u - v) * rx,
          cy - ry + (u + v) * ry,
        ];
        ctx.fillStyle = loc.theme === 'warteg' ? 'rgba(255, 252, 244, 0.35)' : 'rgba(255, 255, 250, 0.22)';
        ctx.beginPath();
        ctx.moveTo(...isoPt(u0, v0));
        ctx.lineTo(...isoPt(u1, v0));
        ctx.lineTo(...isoPt(u1, v1));
        ctx.lineTo(...isoPt(u0, v1));
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Isometric Floor Grid / Wood Plank Lines / Masjid Saf Carpet Stripes
  if (loc.theme === 'masjid') {
    // Rich woven emerald carpet saf stripes with golden border lines!
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.strokeStyle = 'rgba(214, 178, 94, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - rx * (1 - t), cy - ry * t);
      ctx.lineTo(cx + rx * t, cy + ry * (1 - t));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(25, 68, 46, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - rx * (1 - t) + 5, cy - ry * t + 3);
      ctx.lineTo(cx + rx * t + 5, cy + ry * (1 - t) + 3);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = p.tileLine;
    ctx.lineWidth = 1.4;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      ctx.beginPath();
      ctx.moveTo(cx - rx * (1 - t), cy - ry * t);
      ctx.lineTo(cx + rx * t, cy + ry * (1 - t));
      ctx.stroke();
      if (loc.theme !== 'kafe') {
        ctx.beginPath();
        ctx.moveTo(cx + rx * (1 - t), cy - ry * t);
        ctx.lineTo(cx - rx * t, cy + ry * (1 - t));
        ctx.stroke();
      }
    }
  }

  // Soft warm diagonal sunbeam streaming from right-wall windows onto the floor!
  if (loc.theme === 'kampus' || loc.theme === 'kafe' || loc.theme === 'masjid') {
    const beamGrad = ctx.createLinearGradient(cx + rx * 0.55, cy - ry * 0.45, cx - rx * 0.25, cy + ry * 0.45);
    beamGrad.addColorStop(0, 'rgba(255, 244, 200, 0.28)');
    beamGrad.addColorStop(0.65, 'rgba(255, 238, 185, 0.12)');
    beamGrad.addColorStop(1, 'rgba(255, 238, 185, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.15, cy - ry * 0.85);
    ctx.lineTo(cx + rx * 0.85, cy - ry * 0.15);
    ctx.lineTo(cx + rx * 0.15, cy + ry * 0.65);
    ctx.lineTo(cx - rx * 0.45, cy + ry * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  // Soft inner wall-floor contact shadow along top edges
  ctx.strokeStyle = 'rgba(54, 34, 22, 0.2)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.stroke();
  ctx.restore();

  // Floor outline
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Exit Doormat(s)
  loc.portals.forEach((portal) => {
    ctx.save();
    ctx.translate(portal.x, portal.y);
    ctx.fillStyle = '#B86A42';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(28, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FCECD5';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KELUAR', 0, 3);
    ctx.restore();
  });

  scene.textures.addCanvas(key, canvas);
}

/**
 * Bakes all cozy isometric furniture & prop sprites (including split 3-layer sandwich chairs!)
 */
export function bakeAllFurnitureTextures(scene: Phaser.Scene) {
  const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx, w, h);
    scene.textures.addCanvas(key, c);
  };

  // BEDS (Single, Comfy, Luxury)
  const drawBed = (blanket: string, pillow: string, frame: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const cx = w / 2;
    const by = h - 8;
    // Soft shadow
    ctx.fillStyle = 'rgba(74,49,35,0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 14, 48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden frame + mattress
    drawIsoBox(ctx, cx, by, 44, 22, 16, '#FAF6EF', frame, '#926341');
    // Headboard
    drawIsoBox(ctx, cx - 22, by - 26, 22, 11, 22, frame, '#7F5234', frame);
    // Cozy Blanket
    drawIsoBox(ctx, cx + 8, by - 6, 32, 16, 8, blanket, blanket, '#4D3B32', 2);
    // Pillow
    ctx.fillStyle = pillow;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx - 14, by - 32, 14, 7.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  make('furn_bed_single', 112, 92, drawBed('#7BA7C2', '#FFF9F0', '#A8744E'));
  make('furn_bed_comfy', 118, 96, drawBed('#6E9B77', '#FFF8EE', '#8E5F3E'));
  make('furn_bed_luxury', 124, 102, drawBed('#B6765C', '#FFFDF8', '#5E4232'));

  // STUDY DESK & CAMPUS DESK
  make('furn_study_desk', 96, 84, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    // Legs
    ctx.fillStyle = '#7D5136';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 28, by - 28, 6, 20);
    ctx.strokeRect(cx - 28, by - 28, 6, 20);
    ctx.fillRect(cx + 22, by - 28, 6, 20);
    ctx.strokeRect(cx + 22, by - 28, 6, 20);
    ctx.fillRect(cx - 3, by - 18, 6, 16);
    ctx.strokeRect(cx - 3, by - 18, 6, 16);
    // Tabletop
    drawIsoBox(ctx, cx, by - 18, 34, 17, 7, '#D8A675', '#B98454', '#9E6B40');
    // Open notebook & study lamp
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, cx - 10, by - 40, 16, 10, 2);
    ctx.fill();
    ctx.stroke();
    // Mini desk lamp
    ctx.fillStyle = '#E5B453';
    ctx.beginPath();
    ctx.arc(cx + 14, by - 46, 6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  });

  make('furn_campus_desk', 86, 74, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = '#6A5B52';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 22, by - 24, 5, 18);
    ctx.fillRect(cx + 18, by - 24, 5, 18);
    drawIsoBox(ctx, cx, by - 16, 30, 15, 6, '#D9B182', '#B5895A', '#9A7047');
  });

  // PC WORKSTATION (Tier 3)
  make('furn_pc_workstation', 104, 92, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by - 14, 38, 19, 8, '#C89B6E', '#9C6D46', '#7E5434');
    // Legs
    ctx.fillStyle = '#3C3938';
    ctx.fillRect(cx - 32, by - 22, 5, 18);
    ctx.fillRect(cx + 27, by - 22, 5, 18);
    // Wide monitor
    ctx.fillStyle = '#343A40';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cx - 18, by - 58, 34, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#88C9D4';
    ctx.fillRect(cx - 15, by - 55, 28, 15);
    // Stand
    ctx.fillStyle = '#5B5F63';
    ctx.fillRect(cx - 3, by - 36, 6, 6);
  });

  // WARDROBE
  make('furn_wardrobe', 86, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by, 28, 14, 62, '#C89263', '#A67247', '#8D5C37');
    // Door divider line & handles
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 14, by - 7);
    ctx.lineTo(cx + 14, by - 68);
    ctx.stroke();
    ctx.fillStyle = '#F2D08B';
    ctx.beginPath();
    ctx.arc(cx + 10, by - 36, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 18, by - 40, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // BOOKSHELF
  make('furn_bookshelf', 78, 96, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by, 24, 12, 52, '#C28D5E', '#9F6D42', '#825431');
    // Colorful books on shelves
    const bookColors = ['#D46A56', '#5F8FB4', '#7DA463', '#E4B85A'];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = bookColors[(i + row) % bookColors.length];
        ctx.fillRect(cx + 3 + i * 5, by - 22 - row * 18 - i * 2.2, 4, 11);
      }
    }
  });

  // STANDING FAN
  make('furn_fan', 52, 74, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = '#E5DFD5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 2, by - 34, 4, 30);
    ctx.strokeRect(cx - 2, by - 34, 4, 30);
    ctx.fillStyle = '#C7DFEA';
    ctx.beginPath();
    ctx.arc(cx, by - 42, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // PLANTS (Regular & Monstera)
  const drawPlant = (leafColor: string, size: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const cx = w / 2;
    const by = h - 6;
    // Terracotta pot
    ctx.fillStyle = '#C46C46';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, by - 18);
    ctx.lineTo(cx + 10, by - 18);
    ctx.lineTo(cx + 7, by - 2);
    ctx.lineTo(cx - 7, by - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Leaves
    ctx.fillStyle = leafColor;
    [
      [-10, -28, -0.5],
      [10, -28, 0.5],
      [0, -34, 0],
      [-5, -22, -0.2],
      [6, -22, 0.2],
    ].forEach(([lx, ly, ang]) => {
      ctx.save();
      ctx.translate(cx + lx, by + ly);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 1.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  };
  make('furn_plant_pot', 62, 66, drawPlant('#6D9D55', 6.5));
  make('furn_plant_monstera', 72, 76, drawPlant('#4C8548', 8.5));

  // RUGS & SAJADAH
  const drawRug = (c1: string, c2: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = c1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 60, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx - 60, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx + 36, cy);
    ctx.lineTo(cx, cy + 18);
    ctx.lineTo(cx - 36, cy);
    ctx.closePath();
    ctx.fill();
  };
  make('furn_rug_cozy', 136, 76, drawRug('#D99B66', '#F4DFC2'));
  make('furn_rug_luxury', 148, 82, drawRug('#7A5C61', '#EBD8C3'));
  make('furn_sajadah_row', 170, 96, drawRug('#2D6E4E', '#C9A253'));

  // COUNTERS (Warteg, Warkop, Cafe, Podium, Cafe Table)
  make('furn_warteg_etalase', 124, 92, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by, 48, 24, 24, '#C99765', '#A9774A', '#8D5F38');
    // Glass food cabinet on top
    drawIsoBox(ctx, cx, by - 24, 42, 21, 24, 'rgba(220,244,250,0.8)', 'rgba(205,235,245,0.75)', 'rgba(185,220,235,0.75)', 2);
    // Warm lauk dishes inside!
    const dishes = ['#D47B3E', '#7FA854', '#C65341', '#E4B858'];
    dishes.forEach((dc, idx) => {
      ctx.fillStyle = dc;
      ctx.beginPath();
      ctx.ellipse(cx - 18 + idx * 12, by - 46, 5.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  make('furn_warkop_counter', 118, 88, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by, 46, 23, 28, '#D2A16D', '#528258', '#3F6A44');
    // Thermos & jars on top
    ctx.fillStyle = '#D95D48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, cx - 18, by - 64, 11, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E7C6';
    drawRoundedRect(ctx, cx + 8, by - 58, 12, 13, 3);
    ctx.fill();
    ctx.stroke();
  });

  make('furn_cafe_counter', 128, 92, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawIsoBox(ctx, cx, by, 50, 25, 30, '#E9D8C0', '#7B533B', '#613E2A');
    // Espresso machine
    ctx.fillStyle = '#B84A39';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cx - 16, by - 68, 26, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D7DADD';
    ctx.fillRect(cx - 11, by - 56, 16, 6);
  });

  make('furn_cafe_table', 78, 70, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = '#6B4833';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 3, by - 24, 6, 20);
    ctx.strokeRect(cx - 3, by - 24, 6, 20);
    ctx.fillStyle = '#D8A672';
    ctx.beginPath();
    ctx.ellipse(cx, by - 26, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little coffee cup on table
    ctx.fillStyle = '#FFFDF8';
    drawRoundedRect(ctx, cx - 4, by - 33, 8, 7, 2);
    ctx.fill();
    ctx.stroke();
  });

  make('furn_podium_dosen', 84, 86, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    drawIsoBox(ctx, cx, by, 28, 14, 42, '#C8925E', '#9E6A3E', '#7E512D');
  });

  // OUTDOOR PROPS: Motorbike & Street Lamp
  make('furn_motorbike', 92, 74, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.fillStyle = 'rgba(74,49,35,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 34, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#2D2A29';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx - 20, by - 8, 10, 0, Math.PI * 2);
    ctx.arc(cx + 20, by - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Classic bebek body (cream & black)
    ctx.fillStyle = '#F5EFE2';
    ctx.beginPath();
    ctx.moveTo(cx - 24, by - 18);
    ctx.lineTo(cx + 16, by - 36);
    ctx.lineTo(cx + 26, by - 22);
    ctx.lineTo(cx - 10, by - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Seat
    ctx.fillStyle = '#3C322D';
    ctx.beginPath();
    ctx.ellipse(cx - 8, by - 26, 14, 5.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Handlebar & headlight
    ctx.fillStyle = '#EBD282';
    ctx.beginPath();
    ctx.arc(cx + 16, by - 42, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  make('furn_street_lamp', 54, 116, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = '#534A45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 3, by - 86, 6, 82);
    ctx.strokeRect(cx - 3, by - 86, 6, 82);
    // Warm lantern head
    ctx.fillStyle = '#FCE18A';
    drawRoundedRect(ctx, cx - 10, by - 102, 20, 18, 6);
    ctx.fill();
    ctx.stroke();
  });

  // WALL ITEMS (depth = 1, never overlap player head)
  make('furn_wall_window', 74, 68, (ctx, w, h) => {
    ctx.fillStyle = '#8F5F3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, 10, 10, w - 20, h - 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B7DCF0';
    ctx.fillRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = '#8F5F3E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 16);
    ctx.lineTo(w / 2, h - 16);
    ctx.moveTo(16, h / 2);
    ctx.lineTo(w - 16, h / 2);
    ctx.stroke();
  });

  make('furn_wall_window_large', 96, 74, (ctx, w, h) => {
    ctx.fillStyle = '#6E4B35';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C2E2F5';
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#6E4B35';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 14);
    ctx.lineTo(w / 2, h - 14);
    ctx.stroke();
  });

  make('furn_wall_ac', 80, 42, (ctx, w, h) => {
    ctx.fillStyle = '#F7F5F0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 6, 8, w - 12, h - 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#73828E';
    ctx.fillRect(14, h - 15, w - 28, 4);
  });

  make('furn_wall_poster', 52, 62, (ctx, w, h) => {
    ctx.fillStyle = '#F7EAD2';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 8, 6, w - 16, h - 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97C54';
    ctx.beginPath();
    ctx.arc(w / 2, 26, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5F8F63';
    ctx.fillRect(14, 40, w - 28, 8);
  });

  make('furn_wall_menu', 68, 72, (ctx, w, h) => {
    ctx.fillStyle = '#3B342F';
    ctx.strokeStyle = '#9D6C43';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 6, 6, w - 12, h - 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7EFE2';
    for (let y = 18; y <= 54; y += 9) {
      ctx.fillRect(14, y, w - 28, 3);
    }
  });

  make('furn_wall_whiteboard', 106, 66, (ctx, w, h) => {
    ctx.fillStyle = '#F9FAF8';
    ctx.strokeStyle = '#7E5E42';
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, 6, 6, w - 12, h - 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5A84A8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 22);
    ctx.lineTo(70, 22);
    ctx.moveTo(18, 34);
    ctx.lineTo(86, 34);
    ctx.moveTo(18, 46);
    ctx.lineTo(56, 46);
    ctx.stroke();
  });

  make('furn_wall_clock', 42, 42, (ctx, w, h) => {
    ctx.fillStyle = '#FAF4E8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2, h / 2 - 9);
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + 7, h / 2 + 2);
    ctx.stroke();
  });

  make('furn_wall_mihrab', 94, 118, (ctx, w, h) => {
    ctx.fillStyle = '#2E6E4E';
    ctx.strokeStyle = '#C9A253';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(14, h - 8);
    ctx.lineTo(14, 44);
    ctx.arc(w / 2, 44, w / 2 - 14, Math.PI, 0);
    ctx.lineTo(w - 14, h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 3-LAYER SANDWICH CHAIRS (Base = depth y, Seated Character = y+1, Backrest = y+2!)
  const makeChairSandwich = (
    type: string,
    seatColor: string,
    backColor: string,
    w = 64,
    h = 66,
    isWide = false
  ) => {
    const rx = isWide ? 28 : 16;
    const ry = isWide ? 14 : 9;
    // Base (legs + seat cushion)
    make(`furn_${type}_base`, w, h, (ctx, cw, ch) => {
      const cx = cw / 2;
      const by = ch - 6;
      ctx.fillStyle = '#6D4832';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(cx - rx + 4, by - 18, 4.5, 14);
      ctx.fillRect(cx + rx - 8.5, by - 18, 4.5, 14);
      drawIsoBox(ctx, cx, by - 10, rx, ry, 7, seatColor, backColor, '#7E5438', 2);
    });
    // Backrest (renders at depth = y + 2 so away-facing sitting looks completely natural!)
    make(`furn_${type}_back`, w, h, (ctx, cw, ch) => {
      const cx = cw / 2;
      const by = ch - 6;
      ctx.fillStyle = backColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, cx - rx + 2, by - 26, rx * 2 - 4, 13, 4);
      ctx.fill();
      ctx.stroke();
    });
  };

  makeChairSandwich('chair_wood', '#D9A572', '#A87347', 64, 66, false);
  makeChairSandwich('chair_office', '#4B5B6B', '#35424F', 66, 68, false);
  makeChairSandwich('wood_bench', '#CF9964', '#9E693F', 86, 68, true);
  makeChairSandwich('sofa_cozy', '#C97B63', '#A65D47', 102, 74, true);

  // ============================================================================
  // SEPARATED 2-PART ISOMETRIC KAMAR KOS DESK CHAIRS (facing UP-RIGHT toward desk)
  // _base renders beneath seated player (depth = y);
  // _back renders cleanly IN FRONT of player's back along lower-left edge (depth = y + 4)!
  // ============================================================================

  // Helper: Draw a 5-star swivel office base with wheels
  const drawSwivelBase = (ctx: CanvasRenderingContext2D, cx: number, by: number, metalCol: string) => {
    // Ground shadow
    ctx.fillStyle = 'rgba(59, 36, 27, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 5, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5 caster legs
    const legs: [number, number][] = [
      [-20, -4],
      [-10, 1],
      [12, 1],
      [21, -5],
      [0, -12],
    ];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    legs.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, by - 9);
      ctx.lineTo(cx + dx, by - 5 + dy);
      ctx.stroke();
    });
    ctx.strokeStyle = metalCol;
    ctx.lineWidth = 2.6;
    legs.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, by - 9);
      ctx.lineTo(cx + dx, by - 5 + dy);
      ctx.stroke();
      // Little caster wheel
      ctx.fillStyle = '#2B2826';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx + dx, by - 3.5 + dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = metalCol;
      ctx.lineWidth = 2.6;
    });

    // Gas-lift center stem
    ctx.fillStyle = metalCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cx - 3.5, by - 25, 7, 17, 2);
    ctx.fill();
    ctx.stroke();
  };

  // 1) TIER 1: Warm Wooden Kos Study Chair (kos_chair_wood)
  make('furn_kos_chair_wood_base', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    // Soft ground shadow
    ctx.fillStyle = 'rgba(59, 36, 27, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 6, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back-right & back-top wooden legs (drawn behind front legs)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const drawLeg = (lx: number, lyTop: number, lyBot: number, col: string) => {
      ctx.fillStyle = col;
      drawRoundedRect(ctx, lx - 3, lyTop, 6, lyBot - lyTop, 2);
      ctx.fill();
      ctx.stroke();
    };
    drawLeg(cx + 1, by - 36, by - 14, '#7E4F30');
    drawLeg(cx + 19, by - 27, by - 7, '#8E5B39');
    drawLeg(cx - 19, by - 26, by - 6, '#9B6540');
    drawLeg(cx - 1, by - 18, by + 1, '#A97048');

    // Subtle wooden stretchers between legs
    ctx.strokeStyle = '#7E4F30';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 17, by - 12);
    ctx.lineTo(cx - 1, by - 5);
    ctx.lineTo(cx + 17, by - 12);
    ctx.stroke();

    // Thick cozy wooden isometric seat cushion
    drawIsoBox(ctx, cx, by - 17, 23, 12, 6.5, '#D7A06A', '#B27948', '#966137', 2.2);

    // Subtle wood grain highlight on seat top
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10, by - 34);
    ctx.lineTo(cx + 8, by - 25);
    ctx.stroke();
  });

  make('furn_kos_chair_wood_back', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Backrest lies along the LOWER-LEFT edge of the seat: from (cx-21, by-31) down-right to (cx-1, by-20)
    // Two sturdy wooden backrest posts
    const drawPost = (px: number, pyBottom: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - 3, pyBottom);
      ctx.lineTo(px + 3, pyBottom + 1.5);
      ctx.lineTo(px + 1, pyBottom - 36);
      ctx.lineTo(px - 5, pyBottom - 37.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawPost(cx - 19, by - 29, '#A76F42');
    drawPost(cx - 2, by - 20, '#BA804F');

    // Two diagonal wooden backrest slats (parallel to the lower-left edge)
    const drawSlat = (yOff: number, height: number, fillCol: string) => {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.moveTo(cx - 22, by - 30 - yOff);
      ctx.lineTo(cx - 1, by - 19 - yOff);
      ctx.lineTo(cx - 1, by - 19 - yOff - height);
      ctx.lineTo(cx - 22, by - 30 - yOff - height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawSlat(9, 8.5, '#C48A55');
    drawSlat(22, 11.5, '#D49A64');
  });

  // 1b) PUBLIC ILLUSTRATED ROOMS (Kampus & Kafe): True 2-Layer Sandwich Oak Chair facing up_left
  make('furn_chair_campus_ul_base', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Subtle grounded floor contact shadow
    ctx.fillStyle = 'rgba(74, 49, 35, 0.17)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 sturdy square oak legs matching props_kampus_kafe wooden chair
    const drawLeg = (lx: number, lyTop: number, lyBot: number, col: string) => {
      ctx.fillStyle = col;
      drawRoundedRect(ctx, lx - 3, lyTop, 6, lyBot - lyTop, 1.5);
      ctx.fill();
      ctx.stroke();
    };
    drawLeg(cx - 1, by - 36, by - 14, '#9E663A');
    drawLeg(cx - 20, by - 27, by - 7, '#B07645');
    drawLeg(cx + 20, by - 26, by - 6, '#B87E4C');
    drawLeg(cx + 1, by - 18, by + 1, '#C98F5A');

    // Warm honey oak isometric seat cushion
    drawIsoBox(ctx, cx, by - 17, 23, 12, 6.5, '#E0A66D', '#C48A55', '#A96F3F', 2.2);

    // Subtle sunlit top highlight
    ctx.strokeStyle = 'rgba(255, 243, 220, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 11, by - 33);
    ctx.lineTo(cx + 7, by - 24);
    ctx.stroke();
  });

  make('furn_chair_campus_ul_back', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Backrest along LOWER-RIGHT edge of seat: from (cx+1, by-20) up-right to (cx+22, by-32)
    const drawPost = (px: number, pyBottom: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - 3, pyBottom + 1.5);
      ctx.lineTo(px + 3, pyBottom);
      ctx.lineTo(px + 3, pyBottom - 41);
      ctx.lineTo(px - 3, pyBottom - 39.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawPost(cx + 21, by - 30, '#BA804D');
    drawPost(cx + 1, by - 19, '#CE945E');

    // Solid warm honey oak top backrest panel matching Kampus & Kafe chairs
    ctx.fillStyle = '#DBA169';
    ctx.beginPath();
    ctx.moveTo(cx + 1, by - 33);
    ctx.lineTo(cx + 22, by - 45);
    ctx.lineTo(cx + 22, by - 63);
    ctx.lineTo(cx + 1, by - 51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft highlight along top edge of backrest panel
    ctx.strokeStyle = 'rgba(255, 244, 222, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 3, by - 49.5);
    ctx.lineTo(cx + 20, by - 59.5);
    ctx.stroke();
  });

  // Backrest overlays for illustrated public-room chairs (Kampus & Kafe) when player sits facing up_left or up_right
  make('furn_chair_overlay_back_ul', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Backrest lies along the LOWER-RIGHT edge of the seat: from (cx+1, by-20) up-right to (cx+22, by-32)
    const drawPost = (px: number, pyBottom: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - 3, pyBottom + 1.5);
      ctx.lineTo(px + 3, pyBottom);
      ctx.lineTo(px + 3, pyBottom - 39);
      ctx.lineTo(px - 3, pyBottom - 37.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawPost(cx + 21, by - 31, '#B67D4B');
    drawPost(cx + 1, by - 20, '#C98F5A');

    // Warm oak horizontal backrest panel matching Kampus & Kafe illustrated chairs
    const drawSlat = (yOff: number, height: number, fillCol: string) => {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.moveTo(cx + 1, by - 19 - yOff);
      ctx.lineTo(cx + 22, by - 31 - yOff);
      ctx.lineTo(cx + 22, by - 31 - yOff - height);
      ctx.lineTo(cx + 1, by - 19 - yOff - height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawSlat(12, 19, '#D49A64');
    // Subtle top rail highlight
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 3, by - 48);
    ctx.lineTo(cx + 20, by - 58);
    ctx.stroke();
  });

  make('furn_chair_overlay_back_ur', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Mirror: backrest along the LOWER-LEFT edge of the seat
    const drawPost = (px: number, pyBottom: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - 3, pyBottom);
      ctx.lineTo(px + 3, pyBottom + 1.5);
      ctx.lineTo(px + 3, pyBottom - 37.5);
      ctx.lineTo(px - 3, pyBottom - 39);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawPost(cx - 21, by - 31, '#B67D4B');
    drawPost(cx - 1, by - 20, '#C98F5A');

    const drawSlat = (yOff: number, height: number, fillCol: string) => {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.moveTo(cx - 22, by - 31 - yOff);
      ctx.lineTo(cx - 1, by - 19 - yOff);
      ctx.lineTo(cx - 1, by - 19 - yOff - height);
      ctx.lineTo(cx - 22, by - 31 - yOff - height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawSlat(12, 19, '#D49A64');
  });

  // 2) TIER 2: Cozy Cream-Beige Padded Swivel Chair (kos_chair_swivel)
  make('furn_kos_chair_swivel_base', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawSwivelBase(ctx, cx, by, '#5B5450');

    // Plush cream-beige rounded isometric swivel seat
    drawIsoBox(ctx, cx, by - 19, 23.5, 12.5, 8.5, '#EFE0C9', '#D2BDA2', '#BFA78A', 2.2);
    // Soft cushion stitch highlight
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 9, by - 39);
    ctx.lineTo(cx + 10, by - 30);
    ctx.stroke();
  });

  make('furn_kos_chair_swivel_back', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Curved dark-metal spine bar connecting seat to padded backrest
    ctx.fillStyle = '#5B5450';
    ctx.beginPath();
    ctx.moveTo(cx - 14, by - 22);
    ctx.lineTo(cx - 8, by - 19);
    ctx.lineTo(cx - 10, by - 35);
    ctx.lineTo(cx - 16, by - 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plush contoured cream-beige upholstered backrest angled along lower-left edge
    ctx.fillStyle = '#E6D4BC';
    ctx.beginPath();
    ctx.moveTo(cx - 24, by - 34);
    ctx.quadraticCurveTo(cx - 26, by - 58, cx - 20, by - 66);
    ctx.lineTo(cx - 2, by - 56);
    ctx.quadraticCurveTo(cx + 2, by - 46, cx - 1, by - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cushion shadow contour
    ctx.fillStyle = '#CEB89C';
    ctx.beginPath();
    ctx.moveTo(cx - 21, by - 38);
    ctx.lineTo(cx - 4, by - 28);
    ctx.lineTo(cx - 4, by - 37);
    ctx.lineTo(cx - 21, by - 47);
    ctx.closePath();
    ctx.fill();
  });

  // 3) TIER 3: Modern Ergonomic Charcoal Mesh Office Chair (kos_chair_ergo)
  make('furn_kos_chair_ergo_base', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    drawSwivelBase(ctx, cx, by, '#3B3E44');

    // Sleek dark-graphite padded mesh seat
    drawIsoBox(ctx, cx, by - 19, 24, 13, 8, '#555A62', '#3F434A', '#31353B', 2.2);

    // Far-side armrest (upper-left edge, behind seated player)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + 6, by - 35);
    ctx.lineTo(cx + 6, by - 46);
    ctx.lineTo(cx + 18, by - 40);
    ctx.stroke();
    ctx.strokeStyle = '#4B5058';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  });

  make('furn_kos_chair_ergo_back', 96, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Ergonomic high-back frame along lower-left edge
    ctx.fillStyle = '#3C4047';
    ctx.beginPath();
    ctx.moveTo(cx - 23, by - 32);
    ctx.quadraticCurveTo(cx - 27, by - 58, cx - 21, by - 73);
    ctx.lineTo(cx - 2, by - 63);
    ctx.quadraticCurveTo(cx + 2, by - 46, cx - 1, by - 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner breathable charcoal mesh inset + lumbar bar
    ctx.fillStyle = '#535963';
    ctx.beginPath();
    ctx.moveTo(cx - 20, by - 36);
    ctx.lineTo(cx - 18.5, by - 66);
    ctx.lineTo(cx - 4.5, by - 58.5);
    ctx.lineTo(cx - 4, by - 27);
    ctx.closePath();
    ctx.fill();

    // Horizontal lumbar support band
    ctx.strokeStyle = '#2B2E34';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 21, by - 43);
    ctx.lineTo(cx - 3, by - 33.5);
    ctx.stroke();

    // Near-side ergonomic armrest (lower-right edge of backrest)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(cx - 2, by - 24);
    ctx.lineTo(cx - 2, by - 37);
    ctx.lineTo(cx + 11, by - 30);
    ctx.stroke();
    ctx.strokeStyle = '#4E535C';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  });

  // 4) EXTRA COZY INDONESIAN INTERIOR PROPS (Dispenser, Drink Fridge, Floor Lamp, Mosque Lantern, Wall Shelves, Calendar)
  make('furn_water_dispenser', 56, 86, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = 'rgba(59, 36, 27, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // White dispenser cabinet
    drawIsoBox(ctx, cx, by, 14, 7, 36, '#F7F5F0', '#EBE6DC', '#D8D1C4', 2);
    // Hot & cold taps
    ctx.fillStyle = '#D9534F';
    ctx.fillRect(cx + 3, by - 26, 3.5, 4);
    ctx.fillStyle = '#4A90C2';
    ctx.fillRect(cx + 8, by - 24, 3.5, 4);
    // Iconic blue water gallon on top
    ctx.fillStyle = '#7DC3E8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cx - 10, by - 66, 20, 24, 6);
    ctx.fill();
    ctx.stroke();
    // Water highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx - 6, by - 61, 4, 14);
  });

  make('furn_drink_fridge', 74, 106, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = 'rgba(59, 36, 27, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Retro cream/red beverage cooler body
    drawIsoBox(ctx, cx, by, 22, 11, 64, '#E8E3D8', '#D14B3A', '#B53D2E', 2.2);
    // Glass door on right face showing colorful cold bottles
    ctx.fillStyle = '#CFEAF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 3, by - 8);
    ctx.lineTo(cx + 19, by - 16);
    ctx.lineTo(cx + 19, by - 62);
    ctx.lineTo(cx + 3, by - 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rows of cold tea/soda bottles inside
    const bCols = ['#E89E38', '#4F9D69', '#D95D48', '#528BC2'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bCols[(row + i) % bCols.length];
        ctx.fillRect(cx + 5 + i * 4.5, by - 22 - row * 14 - i * 2.1, 3.2, 7.5);
      }
    }
  });

  make('furn_floor_lamp', 58, 108, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = 'rgba(59, 36, 27, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 3, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Base & brass stem
    ctx.fillStyle = '#5D4433';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 2, by - 68, 4, 64);
    ctx.strokeRect(cx - 2, by - 68, 4, 64);
    // Warm amber glow halo
    const g = ctx.createRadialGradient(cx, by - 72, 4, cx, by - 72, 26);
    g.addColorStop(0, 'rgba(255, 224, 138, 0.55)');
    g.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, by - 72, 26, 0, Math.PI * 2);
    ctx.fill();
    // Warm linen lamp shade
    ctx.fillStyle = '#F7DFAB';
    ctx.beginPath();
    ctx.moveTo(cx - 10, by - 88);
    ctx.lineTo(cx + 10, by - 88);
    ctx.lineTo(cx + 15, by - 66);
    ctx.lineTo(cx - 15, by - 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  make('furn_mosque_lantern', 56, 102, (ctx, w, h) => {
    const cx = w / 2;
    const by = h - 6;
    ctx.fillStyle = 'rgba(24, 52, 36, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 3, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brass pedestal
    ctx.fillStyle = '#B88E40';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 2, by - 58, 4, 54);
    ctx.strokeRect(cx - 2, by - 58, 4, 54);
    // Warm golden glow
    const g = ctx.createRadialGradient(cx, by - 68, 3, cx, by - 68, 25);
    g.addColorStop(0, 'rgba(255, 232, 152, 0.62)');
    g.addColorStop(1, 'rgba(255, 212, 104, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, by - 68, 25, 0, Math.PI * 2);
    ctx.fill();
    // Ornate Moroccan/Islamic lantern housing
    ctx.fillStyle = '#FFF0B8';
    drawRoundedRect(ctx, cx - 9, by - 78, 18, 20, 5);
    ctx.fill();
    ctx.stroke();
    // Gold dome cap
    ctx.fillStyle = '#C99E48';
    ctx.beginPath();
    ctx.moveTo(cx - 11, by - 78);
    ctx.quadraticCurveTo(cx, by - 92, cx + 11, by - 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  make('furn_wall_shelves', 84, 54, (ctx, w, h) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    // Two warm wooden floating shelves
    ctx.fillStyle = '#8F5F3D';
    drawRoundedRect(ctx, 6, 22, w - 12, 7, 2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 10, 42, w - 20, 7, 2);
    ctx.fill();
    ctx.stroke();
    // Coffee jars, mugs & mini plant on shelves
    const items = [
      { x: 16, y: 10, w: 9, h: 12, col: '#D67B48' },
      { x: 30, y: 12, w: 10, h: 10, col: '#F6E8CC' },
      { x: 46, y: 9, w: 9, h: 13, col: '#5E8E5A' },
      { x: 60, y: 13, w: 10, h: 9, col: '#B55B4B' },
      { x: 20, y: 31, w: 11, h: 11, col: '#E8B85C' },
      { x: 38, y: 30, w: 12, h: 12, col: '#FFF8EB' },
      { x: 56, y: 32, w: 9, h: 10, col: '#7A543E' },
    ];
    items.forEach((it) => {
      ctx.fillStyle = it.col;
      drawRoundedRect(ctx, it.x, it.y, it.w, it.h, 2);
      ctx.fill();
      ctx.stroke();
    });
  });

  make('furn_wall_calendar', 46, 56, (ctx, w, h) => {
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 7, 6, w - 14, h - 12, 3);
    ctx.fill();
    ctx.stroke();
    // Red calendar header bar
    ctx.fillStyle = '#C94E3E';
    ctx.fillRect(8, 7, w - 16, 12);
    // Date grid lines
    ctx.fillStyle = '#8C7A6B';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(11 + c * 6, 24 + r * 7, 4, 4);
      }
    }
  });
}
