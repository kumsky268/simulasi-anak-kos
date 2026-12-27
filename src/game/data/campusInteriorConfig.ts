import type { Direction, LocationId, PlacedFurniture, Point2D } from '../types';

export type CampusRoomId =
  | 'campus_hallway'
  | 'campus_classroom'
  | 'campus_lab'
  | 'campus_tata_boga'
  | 'campus_seni';

export interface CampusPropSpec {
  id: string;
  label: string;
  /** Relative offset inside baseRoom (0..worldWidth, 0..worldHeight) */
  relX: number;
  relY: number;
  /** Recommended final WebP/JPG pixel dimensions matching Warkop Bang Den scale */
  recommendedPx: { w: number; h: number };
  /** Optional floor collision footprint relative to prop anchor */
  footprint?: { w: number; h: number; offsetX?: number; offsetY?: number };
}

export type CampusPlacedFurnitureRel = Omit<PlacedFurniture, 'x' | 'y'> & {
  relX: number;
  relY: number;
};

export interface CampusRoomDioramaConfig {
  id: CampusRoomId;
  name: string;
  subtitle: string;
  bgTextureKey: string;
  bgAssetPath: string;
  /** Actual diorama baseRoom dimensions in pixels (independent per room!) */
  worldWidth: number;
  worldHeight: number;
  /** Origin offset of baseRoom inside Phaser world space */
  floorOffset: Point2D;
  /** Per-room camera zoom calibrated to keep MC/NPC visual scale identical to Warkop Bang Den */
  cameraZoom: number;
  /** Consistent character scale matching Warkop Bang Den (0.94) */
  characterScale: number;
  /** Extra camera bounds padding so top HUD & bottom controls never cover room corners */
  boundsPadding: { top: number; bottom: number; left: number; right: number };
  /** Walkable floor polygons relative to floorOffset */
  walkPolygonsRel: Point2D[][];
  /** Default spawn point relative to floorOffset */
  spawnRel: Point2D;
  /** Door portals relative to floorOffset */
  doorsRel: {
    id: string;
    relX: number;
    relY: number;
    radius: number;
    label: string;
    signLabel: string;
    orientation: 'top' | 'bottom' | 'left' | 'right';
    recommendedPx: { w: number; h: number };
    target: LocationId | 'campus_dosen_door';
    spawnX?: number;
    spawnY?: number;
  }[];
  /** Interactive hotspot props relative to floorOffset */
  propsRel: (CampusPropSpec & { action: string })[];
  /** Separate Y-sorted furniture sprites (desks, PC tables, sittable chairs) relative to floorOffset */
  furnitureRel?: CampusPlacedFurnitureRel[];
  /** Non-interactive obstacle footprints (if any) relative to floorOffset */
  staticObstaclesRel: {
    id: string;
    relX: number;
    relY: number;
    w: number;
    h: number;
    recommendedPx: { w: number; h: number };
  }[];
  /** NPC anchor spots relative to floorOffset */
  npcAnchorsRel: Record<string, { relX: number; relY: number; dir: Direction }>;
}

/**
 * Resolves a baseRoom-relative coordinate to Phaser world coordinates.
 * Keeps portals, walkPolygons, and footprints accurate even if baseRoom origin/size changes.
 */
export function resolveCampusWorldPoint(
  cfg: CampusRoomDioramaConfig,
  relX: number,
  relY: number
): Point2D {
  return {
    x: cfg.floorOffset.x + relX,
    y: cfg.floorOffset.y + relY,
  };
}

/**
 * Isometric cutaway diorama configs for Nawasena University interiors.
 * Uses empty-floor illustrated cutaways (580x773) + separate Y-sorted furniture
 * and sittable chairs so MC/NPCs sort properly and never walk on top of desks.
 */
export const CAMPUS_INTERIOR_CONFIG: Record<CampusRoomId, CampusRoomDioramaConfig> = {
  campus_hallway: {
    id: 'campus_hallway',
    name: 'Lorong Kelas',
    subtitle: 'Nawasena University • R. Teori, Lab Komputer, Lab Dapur & Studio Seni',
    bgTextureKey: 'bg_art_campus_hallway',
    bgAssetPath: 'assets/bg/campus_hallway.jpg',
    worldWidth: 580,
    worldHeight: 773,
    floorOffset: { x: 0, y: 0 },
    cameraZoom: 0.92,
    characterScale: 0.94,
    boundsPadding: { top: 96, bottom: 132, left: 24, right: 24 },
    spawnRel: { x: 356, y: 562 },
    walkPolygonsRel: [
      [
        { x: 290, y: 392 },
        { x: 365, y: 438 },
        { x: 372, y: 470 },
        { x: 444, y: 514 },
        { x: 498, y: 496 },
        { x: 530, y: 526 },
        { x: 290, y: 668 },
        { x: 56, y: 528 },
      ],
    ],
    doorsRel: [
      {
        id: 'exit_campus_hallway',
        relX: 396,
        relY: 582,
        radius: 52,
        label: 'Keluar ke Kawasan Kampus',
        signLabel: 'KELUAR KAMPUS',
        orientation: 'bottom',
        recommendedPx: { w: 120, h: 52 },
        target: 'area_kampus',
        spawnX: 364,
        spawnY: 408,
      },
      {
        id: 'door_campus_classroom',
        relX: 92,
        relY: 496,
        radius: 54,
        label: 'Masuk Ruang Kelas Teori',
        signLabel: 'R. TEORI',
        orientation: 'left',
        recommendedPx: { w: 48, h: 112 },
        target: 'campus_classroom',
        spawnX: 356,
        spawnY: 562,
      },
      {
        id: 'door_campus_tata_boga',
        relX: 242,
        relY: 422,
        radius: 52,
        label: 'Masuk Lab Dapur Kampus',
        signLabel: 'LAB DAPUR',
        orientation: 'left',
        recommendedPx: { w: 48, h: 112 },
        target: 'campus_tata_boga',
        spawnX: 364,
        spawnY: 562,
      },
      {
        id: 'door_campus_lab',
        relX: 338,
        relY: 422,
        radius: 52,
        label: 'Masuk Lab Komputer',
        signLabel: 'LAB KOMPUTER',
        orientation: 'right',
        recommendedPx: { w: 48, h: 112 },
        target: 'campus_lab',
        spawnX: 358,
        spawnY: 564,
      },
      {
        id: 'door_campus_seni',
        relX: 492,
        relY: 522,
        radius: 54,
        label: 'Masuk Studio Seni & Desain',
        signLabel: 'STUDIO SENI',
        orientation: 'right',
        recommendedPx: { w: 48, h: 112 },
        target: 'campus_seni',
        spawnX: 364,
        spawnY: 562,
      },
    ],
    propsRel: [
      {
        id: 'campus_mading',
        label: 'Baca Mading & Spanduk Kampus',
        action: 'campus_hallway_mading',
        relX: 166,
        relY: 458,
        recommendedPx: { w: 80, h: 96 },
      },
      {
        id: 'campus_fotokopi_corner',
        label: 'Cek Pojok Fotokopi Lorong',
        action: 'campus_hallway_fotokopi',
        relX: 410,
        relY: 490,
        recommendedPx: { w: 72, h: 86 },
        footprint: { w: 68, h: 44, offsetY: 0 },
      },
    ],
    furnitureRel: [],
    staticObstaclesRel: [],
    npcAnchorsRel: {},
  },

  campus_classroom: {
    id: 'campus_classroom',
    name: 'Ruang Kelas Teori',
    subtitle: 'Nawasena University • Kuliah Reguler Teknik Informatika',
    bgTextureKey: 'bg_art_campus_classroom',
    bgAssetPath: 'assets/bg/campus_classroom.jpg',
    worldWidth: 580,
    worldHeight: 773,
    floorOffset: { x: 0, y: 0 },
    cameraZoom: 0.92,
    characterScale: 0.94,
    boundsPadding: { top: 96, bottom: 132, left: 24, right: 24 },
    spawnRel: { x: 382, y: 574 },
    walkPolygonsRel: [
      [
        { x: 318, y: 398 },
        { x: 452, y: 468 },
        { x: 466, y: 514 },
        { x: 292, y: 640 },
        { x: 92, y: 512 },
        { x: 152, y: 476 },
        { x: 176, y: 494 },
        { x: 300, y: 416 },
      ],
    ],
    doorsRel: [
      {
        id: 'exit_campus_classroom',
        relX: 402,
        relY: 558,
        radius: 48,
        label: 'Keluar ke Lorong Kelas',
        signLabel: 'KE LORONG KELAS',
        orientation: 'bottom',
        recommendedPx: { w: 116, h: 50 },
        target: 'campus_hallway',
        spawnX: 152,
        spawnY: 522,
      },
    ],
    propsRel: [
      {
        id: 'classroom_podium',
        label: 'Ikut Kuliah / Urus Akademik',
        action: 'attend_class',
        relX: 236,
        relY: 462,
        recommendedPx: { w: 110, h: 46 },
      },
      {
        id: 'classroom_board',
        label: 'Papan Tulis (Mulai Kuliah)',
        action: 'campus_classroom_board',
        relX: 162,
        relY: 496,
        recommendedPx: { w: 180, h: 110 },
      },
    ],
    furnitureRel: [
      {
        uid: 'cls_desk_1',
        type: 'study_desk',
        spriteKey: 'prop_campus_desk',
        displayWidth: 96,
        relX: 236,
        relY: 556,
        depthOffset: -16,
        layer: 'floor',
        footprint: { w: 74, h: 38, offsetY: -20 },
      },
      {
        uid: 'cls_chair_1',
        type: 'chair_campus_ul',
        relX: 282,
        relY: 572,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Kuliah',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -16,
        footprint: { w: 38, h: 24, offsetY: -12 },
      },
      {
        uid: 'cls_desk_2',
        type: 'study_desk',
        spriteKey: 'prop_campus_desk',
        displayWidth: 96,
        relX: 332,
        relY: 492,
        depthOffset: -16,
        layer: 'floor',
        footprint: { w: 74, h: 38, offsetY: -20 },
      },
      {
        uid: 'cls_chair_2',
        type: 'chair_campus_ul',
        relX: 378,
        relY: 508,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Kuliah',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -16,
        footprint: { w: 38, h: 24, offsetY: -12 },
      },
    ],
    staticObstaclesRel: [],
    npcAnchorsRel: {
      pak_bambang: { relX: 224, relY: 468, dir: 'down_right' },
      rendi: { relX: 170, relY: 544, dir: 'up_left' },
      lia: { relX: 422, relY: 512, dir: 'up_left' },
      dinda: { relX: 312, relY: 432, dir: 'down_left' },
    },
  },

  campus_lab: {
    id: 'campus_lab',
    name: 'Lab Komputer',
    subtitle: 'Nawasena University • Praktikum, Coding & Bimbingan Mas Dimas',
    bgTextureKey: 'bg_art_campus_lab',
    bgAssetPath: 'assets/bg/campus_lab.jpg',
    worldWidth: 580,
    worldHeight: 773,
    floorOffset: { x: 0, y: 0 },
    cameraZoom: 0.92,
    characterScale: 0.94,
    boundsPadding: { top: 96, bottom: 132, left: 24, right: 24 },
    spawnRel: { x: 378, y: 572 },
    walkPolygonsRel: [
      [
        { x: 304, y: 416 },
        { x: 466, y: 502 },
        { x: 472, y: 542 },
        { x: 292, y: 650 },
        { x: 88, y: 520 },
        { x: 172, y: 472 },
        { x: 204, y: 488 },
        { x: 280, y: 446 },
      ],
    ],
    doorsRel: [
      {
        id: 'exit_campus_lab',
        relX: 400,
        relY: 562,
        radius: 48,
        label: 'Keluar ke Lorong Kelas',
        signLabel: 'KE LORONG KELAS',
        orientation: 'bottom',
        recommendedPx: { w: 116, h: 50 },
        target: 'campus_hallway',
        spawnX: 332,
        spawnY: 458,
      },
    ],
    propsRel: [
      {
        id: 'lab_whiteboard',
        label: 'Baca Whiteboard Lab Komputer',
        action: 'campus_lab_whiteboard',
        relX: 168,
        relY: 492,
        recommendedPx: { w: 180, h: 110 },
      },
      {
        id: 'lab_pc_station',
        label: 'Pakai PC Lab (Praktikum / Proyek)',
        action: 'campus_lab_pc',
        relX: 254,
        relY: 562,
        recommendedPx: { w: 108, h: 96 },
      },
    ],
    furnitureRel: [
      {
        uid: 'lab_pc_desk_1',
        type: 'study_desk',
        spriteKey: 'prop_lab_pc_desk',
        displayWidth: 108,
        relX: 232,
        relY: 560,
        depthOffset: -16,
        layer: 'floor',
        footprint: { w: 80, h: 42, offsetY: -20 },
      },
      {
        uid: 'lab_pc_chair_1',
        type: 'chair_campus_ul',
        relX: 280,
        relY: 578,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Lab Komputer',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -16,
        footprint: { w: 38, h: 24, offsetY: -12 },
      },
      {
        uid: 'lab_pc_desk_2',
        type: 'study_desk',
        spriteKey: 'prop_lab_pc_desk',
        displayWidth: 108,
        relX: 336,
        relY: 492,
        depthOffset: -16,
        layer: 'floor',
        footprint: { w: 80, h: 42, offsetY: -20 },
      },
      {
        uid: 'lab_pc_chair_2',
        type: 'chair_campus_ul',
        relX: 384,
        relY: 510,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Lab Komputer',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -16,
        footprint: { w: 38, h: 24, offsetY: -12 },
      },
    ],
    staticObstaclesRel: [],
    npcAnchorsRel: {
      dimas: { relX: 246, relY: 468, dir: 'down_right' },
    },
  },

  campus_tata_boga: {
    id: 'campus_tata_boga',
    name: 'Lab Dapur Kampus',
    subtitle: 'Nawasena University • Praktik Kuliner, Resep & Pastry',
    bgTextureKey: 'bg_art_campus_tata_boga',
    bgAssetPath: 'assets/bg/campus_tata_boga.jpg',
    worldWidth: 580,
    worldHeight: 773,
    floorOffset: { x: 0, y: 0 },
    cameraZoom: 0.92,
    characterScale: 0.94,
    boundsPadding: { top: 96, bottom: 132, left: 24, right: 24 },
    spawnRel: { x: 364, y: 562 },
    walkPolygonsRel: [
      [
        { x: 326, y: 404 },
        { x: 530, y: 524 },
        { x: 290, y: 668 },
        { x: 52, y: 526 },
        { x: 194, y: 444 },
        { x: 230, y: 464 },
        { x: 326, y: 408 },
      ],
    ],
    doorsRel: [
      {
        id: 'exit_campus_tata_boga',
        relX: 396,
        relY: 582,
        radius: 50,
        label: 'Keluar ke Lorong Kelas',
        signLabel: 'KE LORONG KELAS',
        orientation: 'bottom',
        recommendedPx: { w: 120, h: 52 },
        target: 'campus_hallway',
        spawnX: 242,
        spawnY: 446,
      },
    ],
    propsRel: [
      {
        id: 'boga_chalkboard',
        label: 'Baca Papan Resep Tata Boga',
        action: 'campus_boga_board',
        relX: 126,
        relY: 480,
        recommendedPx: { w: 150, h: 90 },
      },
      {
        id: 'boga_pantry',
        label: 'Cek Wastafel & Kulkas Bahan',
        action: 'campus_boga_pantry',
        relX: 258,
        relY: 434,
        recommendedPx: { w: 110, h: 90 },
      },
    ],
    furnitureRel: [
      {
        uid: 'boga_island_1',
        type: 'kitchen_island',
        spriteKey: 'prop_boga_island',
        displayWidth: 124,
        relX: 228,
        relY: 536,
        depthOffset: -18,
        layer: 'floor',
        label: 'Meja Kompor Praktik Tata Boga',
        action: 'campus_boga_cook',
        footprint: { w: 94, h: 48, offsetY: -20 },
      },
      {
        uid: 'boga_stool_1',
        type: 'boga_stool',
        spriteKey: 'prop_boga_stool',
        displayWidth: 42,
        relX: 274,
        relY: 562,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Dapur',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -18,
        footprint: { w: 30, h: 20, offsetY: -10 },
      },
      {
        uid: 'boga_baking_1',
        type: 'baking_counter',
        spriteKey: 'prop_boga_baking',
        displayWidth: 112,
        relX: 348,
        relY: 474,
        depthOffset: -18,
        layer: 'floor',
        label: 'Meja Mixer & Pastry',
        action: 'campus_boga_cook',
        footprint: { w: 88, h: 44, offsetY: -18 },
      },
      {
        uid: 'boga_stool_2',
        type: 'boga_stool',
        spriteKey: 'prop_boga_stool',
        displayWidth: 42,
        relX: 392,
        relY: 498,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Dapur',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -18,
        footprint: { w: 30, h: 20, offsetY: -10 },
      },
      {
        uid: 'boga_table_1',
        type: 'tasting_table',
        spriteKey: 'prop_boga_table',
        displayWidth: 106,
        relX: 188,
        relY: 594,
        depthOffset: -16,
        layer: 'floor',
        footprint: { w: 82, h: 42, offsetY: -18 },
      },
    ],
    staticObstaclesRel: [],
    npcAnchorsRel: {
      endang: { relX: 292, relY: 508, dir: 'down_left' },
    },
  },

  campus_seni: {
    id: 'campus_seni',
    name: 'Studio Seni & Desain',
    subtitle: 'Nawasena University • Melukis, Sketsa & Patung',
    bgTextureKey: 'bg_art_campus_seni',
    bgAssetPath: 'assets/bg/campus_seni.jpg',
    worldWidth: 580,
    worldHeight: 773,
    floorOffset: { x: 0, y: 0 },
    cameraZoom: 0.92,
    characterScale: 0.94,
    boundsPadding: { top: 96, bottom: 132, left: 24, right: 24 },
    spawnRel: { x: 364, y: 562 },
    walkPolygonsRel: [
      [
        { x: 340, y: 412 },
        { x: 530, y: 524 },
        { x: 290, y: 668 },
        { x: 52, y: 526 },
        { x: 262, y: 404 },
        { x: 296, y: 438 },
        { x: 340, y: 414 },
      ],
    ],
    doorsRel: [
      {
        id: 'exit_campus_seni',
        relX: 396,
        relY: 582,
        radius: 50,
        label: 'Keluar ke Lorong Kelas',
        signLabel: 'KE LORONG KELAS',
        orientation: 'bottom',
        recommendedPx: { w: 120, h: 52 },
        target: 'campus_hallway',
        spawnX: 462,
        spawnY: 540,
      },
    ],
    propsRel: [
      {
        id: 'seni_gallery_wall',
        label: 'Lihat Galeri Lukisan & Sketsa',
        action: 'campus_seni_gallery',
        relX: 168,
        relY: 456,
        recommendedPx: { w: 140, h: 90 },
      },
      {
        id: 'seni_wash_sink',
        label: 'Cuci Kuas di Wastafel Studio',
        action: 'campus_seni_sink',
        relX: 300,
        relY: 432,
        recommendedPx: { w: 80, h: 80 },
      },
    ],
    furnitureRel: [
      {
        uid: 'seni_easel_1',
        type: 'art_easel',
        spriteKey: 'prop_seni_easel',
        displayWidth: 76,
        relX: 176,
        relY: 514,
        depthOffset: -18,
        layer: 'floor',
        label: 'Melukis di Kanvas Easel',
        action: 'campus_seni_paint',
        footprint: { w: 50, h: 30, offsetY: -14 },
      },
      {
        uid: 'seni_easel_2',
        type: 'art_easel',
        spriteKey: 'prop_seni_easel',
        displayWidth: 76,
        relX: 376,
        relY: 468,
        depthOffset: -18,
        layer: 'floor',
        label: 'Melukis di Kanvas Easel',
        action: 'campus_seni_paint',
        footprint: { w: 50, h: 30, offsetY: -14 },
      },
      {
        uid: 'seni_table_1',
        type: 'art_table',
        spriteKey: 'prop_seni_table',
        displayWidth: 108,
        relX: 280,
        relY: 538,
        depthOffset: -16,
        layer: 'floor',
        label: 'Meja Sketsa & Cat Air',
        action: 'campus_seni_paint',
        footprint: { w: 82, h: 42, offsetY: -18 },
      },
      {
        uid: 'seni_stool_1',
        type: 'seni_stool',
        spriteKey: 'prop_seni_stool',
        displayWidth: 42,
        relX: 326,
        relY: 562,
        layer: 'chair_back_away',
        label: 'Duduk di Kursi Studio',
        action: 'sit',
        seatDir: 'up_left',
        seatOffsetX: -2,
        seatOffsetY: -18,
        footprint: { w: 30, h: 20, offsetY: -10 },
      },
      {
        uid: 'seni_sculpt_1',
        type: 'art_sculpt',
        spriteKey: 'prop_seni_sculpt',
        displayWidth: 64,
        relX: 194,
        relY: 594,
        depthOffset: -18,
        layer: 'floor',
        label: 'Patung & Keramik Tanah Liat',
        action: 'campus_seni_gallery',
        footprint: { w: 46, h: 28, offsetY: -14 },
      },
    ],
    staticObstaclesRel: [],
    npcAnchorsRel: {
      gunawan: { relX: 300, relY: 516, dir: 'down_left' },
      rendi: { relX: 446, relY: 520, dir: 'down_left' },
      lia: { relX: 118, relY: 540, dir: 'down_right' },
      dinda: { relX: 288, relY: 622, dir: 'up_left' },
    },
  },
};

export function isCampusDioramaLocation(locId: string): locId is CampusRoomId {
  return (
    locId === 'campus_hallway' ||
    locId === 'campus_classroom' ||
    locId === 'campus_lab' ||
    locId === 'campus_tata_boga' ||
    locId === 'campus_seni'
  );
}
