import type {
  HealthPracticumDifficulty,
  HealthPracticumLaunchRequest,
  HealthPracticumMode,
  MajorId,
} from '../types';
import { getMajorDef, type MajorFutureCareerHooks } from '../data/majors';

/**
 * Typed bridge for Prompt 2 (4 Health Practicum mini-games: OSCE, Triase IGD, Ritme CPR, Cek Dosis)
 * and the upcoming Nakes career track prompt (Asisten Klinik, Homecare, 25% Clinic vitamin discount).
 */

export const HEALTH_PRACTICUM_OPEN_EVENT = 'sak-open-health-practicum';

export type HealthPracticumLauncher = (
  mode: HealthPracticumMode,
  difficulty: HealthPracticumDifficulty
) => void;

let registeredPracticumLauncher: HealthPracticumLauncher | null = null;

/**
 * Registers the UI/scene handler that launches a Health Practicum module.
 * In Phase 1 (Foundation), App.tsx registers the safe preview/coming-soon handler.
 * In Phase 2 (Mini-games), Prompt 2 replaces the handler body without changing callers.
 */
export function registerHealthPracticumLauncher(launcher: HealthPracticumLauncher | null): () => void {
  registeredPracticumLauncher = launcher;
  return () => {
    if (registeredPracticumLauncher === launcher) {
      registeredPracticumLauncher = null;
    }
  };
}

/**
 * Single typed entry point for launching any Health Practicum module from dr. Karin's Clinic UI
 * or future quick-practice triggers.
 */
export function openHealthPracticum(
  mode: HealthPracticumMode,
  difficulty: HealthPracticumDifficulty = 'dasar'
): HealthPracticumLaunchRequest {
  const payload: HealthPracticumLaunchRequest = { mode, difficulty };
  if (registeredPracticumLauncher) {
    registeredPracticumLauncher(mode, difficulty);
  } else if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HEALTH_PRACTICUM_OPEN_EVENT, { detail: payload }));
  }
  return payload;
}

/**
 * Read-only accessor for the upcoming Nakes career track hooks stored on MAJOR_REGISTRY.
 * Does NOT expose unfinished job buttons in UI yet — ready for the Nakes Career Track update.
 */
export function getNakesCareerHookConfig(majorId: MajorId): MajorFutureCareerHooks | null {
  const def = getMajorDef(majorId);
  return def.futureCareerHooks ?? null;
}
