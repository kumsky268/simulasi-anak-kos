import type { Direction, LocationId, PlacedFurniture, Point2D } from '../types';

export type CampusRoomId = 'campus_hallway' | 'campus_classroom' | 'campus_lab';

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
    subtitle: 'Nawasena University • Akses R. Teori, Lab Komputer & R. Dosen',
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
        { x: 454, y: 492 },
        { x: 428, y: 516 },
        { x: 496, y: 552 },
        { x: 290, y: 662 },
        { x: 64, y: 526 },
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
        relX: 112,
        relY: 504,
        radius: 56,
        label: 'Masuk Ruang Kelas Teori',
        signLabel: 'R. TEORI',
        orientation: 'left',
        recommendedPx: { w: 48, h: 112 },
        target: 'campus_classroom',
        spawnX: 356,
        spawnY: 562,
      },
      {
        id: 'door_campus_lab',
        relX: 336,
        relY: 424,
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
        id: 'door_campus_dosen',
        relX: 242,
        relY: 424,
        radius: 52,
        label: 'Ketuk R. Dosen / Bimbingan (Pak Bambang)',
        signLabel: 'R. DOSEN / BIMBINGAN',
        orientation: 'top',
        recommendedPx: { w: 98, h: 108 },
        target: 'campus_dosen_door',
      },
    ],
    propsRel: [
      {
        id: 'campus_mading',
        label: 'Baca Mading & Spanduk Kampus',
        action: 'campus_hallway_mading',
        relX: 176,
        relY: 464,
        recommendedPx: { w: 80, h: 96 },
      },
      {
        id: 'campus_fotokopi_corner',
        label: 'Cek Pojok Fotokopi Lorong',
        action: 'campus_hallway_fotokopi',
        relX: 462,
        relY: 514,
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
};

export function isCampusDioramaLocation(locId: string): locId is CampusRoomId {
  return locId === 'campus_hallway' || locId === 'campus_classroom' || locId === 'campus_lab';
}
