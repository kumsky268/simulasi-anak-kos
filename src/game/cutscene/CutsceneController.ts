import cgManifestRaw from '../data/cg_cutscenes.json';
import type { CgCutsceneGroup } from '../types';

export interface CgCutsceneManifest {
  groups: Record<string, CgCutsceneGroup>;
}

export const CG_CUTSCENES: Record<string, CgCutsceneGroup> =
  (cgManifestRaw as CgCutsceneManifest).groups;

export type CutsceneTriggerHandler = (groupId: string, onComplete?: () => void) => boolean;

let activeHandler: CutsceneTriggerHandler | null = null;

export function registerCutsceneHandler(handler: CutsceneTriggerHandler | null) {
  activeHandler = handler;
}

export function getCutsceneGroup(groupId: string): CgCutsceneGroup | null {
  return CG_CUTSCENES[groupId] ?? null;
}

/**
 * Simple helper API to play any CG cutscene group by ID (e.g. 'cg1', 'cg2', 'cg3', 'cg4a', 'cg4b', 'cg5').
 * Safe no-op (invokes onComplete) if groupId is unknown or viewer is not mounted.
 */
export function playCutscene(groupId: string, onComplete?: () => void): boolean {
  if (!CG_CUTSCENES[groupId]) {
    console.warn(`[Cutscene] Group "${groupId}" tidak ditemukan di cg_cutscenes.json.`);
    onComplete?.();
    return false;
  }
  if (!activeHandler) {
    console.warn('[Cutscene] Viewer belum terpasang.');
    onComplete?.();
    return false;
  }
  return activeHandler(groupId, onComplete);
}
