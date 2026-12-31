import {
  Award,
  BatteryCharging,
  CalendarClock,
  ChevronRight,
  GraduationCap,
  Lock,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  getHealthPracticumModuleTitle,
  HEALTH_PRACTICUM_DIFFICULTIES,
  HEALTH_PRACTICUM_MODULES,
  type HealthPracticumModuleMeta,
} from '../game/data/majors';
import { soundFX } from '../game/audio/SoundFX';
import { gameStore, getAcademicProgress } from '../game/state/GameStore';
import { openHealthPracticum } from '../game/systems/HealthPracticumHook';
import type {
  GameState,
  HealthPracticumDifficulty,
  HealthPracticumGrade,
  HealthPracticumMode,
} from '../game/types';
import { HealthPracticumIcon } from './HealthPracticumIcons';

interface Props {
  open: boolean;
  state: GameState;
  onClose: () => void;
  /** Optional override when parent intercepts launch. */
  onLaunchModule?: (mode: HealthPracticumMode, difficulty: HealthPracticumDifficulty) => void;
}

function formatShortGrade(grade: HealthPracticumGrade): string {
  return grade === 'perlu_latihan' ? 'Latihan' : `Grade ${grade}`;
}

const WEEKDAY_LABEL: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export function HealthPracticumModal({ open, state, onClose, onLaunchModule }: Props) {
  if (!open) return null;

  const session = gameStore.getHealthPracticumSessionInfo();
  const effectiveDifficulty = session.requiredDifficulty;
  const activeDiffMeta =
    HEALTH_PRACTICUM_DIFFICULTIES.find((d) => d.id === effectiveDifficulty) ||
    HEALTH_PRACTICUM_DIFFICULTIES[0];
  const energyCheck = gameStore.canStartHealthPracticum(
    effectiveDifficulty,
    session.todayScheduledMode ?? undefined
  );
  const acad = getAcademicProgress(state.classesAttended);
  const totalExp = state.healthPracticumExp || 0;
  const totalDone = state.healthPracticumTotalDone || 0;
  const todayDayLabel = WEEKDAY_LABEL[state.dayOfWeek] || 'Hari ini';

  const getModuleDayBadge = (mode: HealthPracticumMode): string => {
    if (session.isMandatoryClassWindow && session.todayScheduledMode === mode) {
      return `Jadwal ${todayDayLabel} · Aktif`;
    }
    if (session.weekSchedule.selasa === mode) return 'Jadwal Selasa';
    if (session.weekSchedule.rabu === mode) return 'Jadwal Rabu';
    if (session.weekSchedule.kamis === mode) return 'Jadwal Kamis';
    return 'Jadwal Pekan Depan';
  };

  const handleSelectModule = (mod: HealthPracticumModuleMeta) => {
    const check = gameStore.canStartHealthPracticum(effectiveDifficulty, mod.mode);
    if (!check.ok) {
      soundFX.tap();
      gameStore.notify(check.message, 'info');
      return;
    }
    soundFX.tap();
    if (onLaunchModule) {
      onLaunchModule(mod.mode, effectiveDifficulty);
    } else {
      openHealthPracticum(mod.mode, effectiveDifficulty);
    }
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
      className="sak-modal-backdrop fixed inset-0 z-50 bg-[#1B120D]/65 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 select-none"
    >
      <div className="w-full max-w-[600px] max-h-[88dvh] flex flex-col rounded-3xl bg-[#FBF4E7] border-[2.5px] border-[#4A2E1B] shadow-2xl overflow-hidden text-[#3E2414]">
        {/* Cozy Medical Sage / Teal Header */}
        <div className="px-4 py-3 bg-[#366B5B] text-[#FFF8EC] border-b-2 border-[#4A2E1B] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFF8EC]/15 border border-[#FFF8EC]/30 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5 text-[#E8F7F1]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
                Praktikum Kesehatan · Klinik 24 Jam
              </h2>
              <p className="text-[11px] text-[#D7EFE6] truncate">
                Pembimbing: dr. Karin · {state.graduated ? 'Alumni' : acad.shortLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="Tutup Panel Praktikum Kesehatan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body (portrait & landscape safe) */}
        <div className="p-3.5 sm:p-4 overflow-y-auto cozy-scroll space-y-3">
          {/* Active Scheduled Session Banner vs Closed Notice */}
          {session.isMandatoryClassWindow && session.todayScheduledMode ? (
            <div className="rounded-2xl bg-[#E3F5EC] border-2 border-[#2D7A5E] px-3.5 py-2.5 flex items-start gap-2.5 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-[#2D7A5E] text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#164A37]">
                    Jadwal {todayDayLabel}: {getHealthPracticumModuleTitle(session.todayScheduledMode)}
                    {acad.isUas ? ' (UAS!)' : ''}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#2D7A5E] text-[#FFF8EC] text-[10px] font-bold">
                    Masuk Absen &amp; IPK
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[#235644] mt-0.5">
                  Ketuk modul aktif <strong>{getHealthPracticumModuleTitle(session.todayScheduledMode)}</strong> tingkat{' '}
                  <strong>{activeDiffMeta.label}</strong> (Semester {session.semester}). Selesai langsung tercatat hadir &amp; waktu ke 13:00.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F5ECE0] border border-[#9E7555]/45 px-3.5 py-2.5 flex items-start gap-2.5">
              <CalendarClock className="w-5 h-5 text-[#7A5236] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#4A2E1B]">
                    Di Luar Jam Praktikum Klinik
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#255748] bg-[#E3F1EB] border border-[#3F7D6A]/35 px-2 py-0.5 rounded-md">
                    <Award className="w-3 h-3" />
                    {totalExp} EXP · {totalDone}×
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[#5C3D2B] mt-0.5">
                  {session.closedReason}
                </p>
              </div>
            </div>
          )}

          {/* Weekly Daily Rotation Strip */}
          <div className="rounded-2xl bg-[#FFFDF8] border border-[#4A2E1B]/18 px-3 py-2 text-[10.5px] text-[#4B3629] flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-bold text-[#366B5B]">Jadwal Pekan Ini:</span>
            <span>
              <strong>Sen:</strong> Teori (R. Kelas) ·{' '}
              <strong>Sel:</strong> {getHealthPracticumModuleTitle(session.weekSchedule.selasa)} ·{' '}
              <strong>Rab:</strong> {getHealthPracticumModuleTitle(session.weekSchedule.rabu)} ·{' '}
              <strong>Kam:</strong> {getHealthPracticumModuleTitle(session.weekSchedule.kamis)}
            </span>
          </div>

          {/* Semester-Locked Difficulty Indicator + Energy Cost */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
              <span className="font-bold text-[#5C3D2B]">
                Tingkatan Semester {session.semester} (Otomatis)
              </span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#3F7D6A] font-semibold truncate">
                  {activeDiffMeta.hint}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[10.5px] shrink-0 ${
                    energyCheck.ok
                      ? 'bg-[#EFE4D2] text-[#4A2E1B]'
                      : 'bg-[#FCE2DD] text-[#8F2A1E] border border-[#B84A39]/40'
                  }`}
                >
                  <BatteryCharging className="w-3 h-3" />-{session.mandatoryEnergyCost} Energi
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#EFE4D2] border border-[#4A2E1B]/20">
              {HEALTH_PRACTICUM_DIFFICULTIES.map((d) => {
                const active = d.id === effectiveDifficulty;
                return (
                  <div
                    key={d.id}
                    className={`min-h-[40px] px-1.5 py-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center leading-tight ${
                      active
                        ? 'bg-[#3F7D6A] text-[#FFF8EC] shadow-sm'
                        : 'text-[#8B715E] bg-[#E5D8C3]/55'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {!active && <Lock className="w-3 h-3" />}
                      {d.label}
                    </span>
                    <span
                      className={`text-[9.5px] font-semibold mt-0.5 ${
                        active ? 'text-[#D7EFE6]' : 'text-[#7C604C]'
                      }`}
                    >
                      {d.semesterLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Daily-Scheduled Practicum Module Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-2.5">
            {HEALTH_PRACTICUM_MODULES.map((mod) => {
              const best = state.healthPracticumBest?.[mod.mode];
              const isTodayActive =
                session.isMandatoryClassWindow && session.todayScheduledMode === mod.mode;
              const dayBadge = getModuleDayBadge(mod.mode);
              return (
                <button
                  key={mod.mode}
                  type="button"
                  onClick={() => handleSelectModule(mod)}
                  className={`group text-left rounded-2xl p-3 border-2 transition-all flex items-start gap-3 cursor-pointer ${
                    isTodayActive
                      ? `${mod.accentBg} ${mod.accentBorder} ring-2 ring-[#2D7A5E]/40 hover:brightness-[0.98] active:scale-[0.985] shadow-md`
                      : 'bg-[#F2EAE0] border-[#4A2E1B]/18 opacity-70 hover:opacity-80'
                  }`}
                >
                  <HealthPracticumIcon
                    mode={mod.mode}
                    className={`w-14 h-14 shrink-0 ${
                      isTodayActive
                        ? 'drop-shadow-[0_2px_0_rgba(74,46,27,0.16)]'
                        : 'grayscale-[35%]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <div
                        className={`font-display font-bold text-[13.5px] leading-tight ${
                          isTodayActive ? mod.accentText : 'text-[#5F4B3D]'
                        }`}
                      >
                        {mod.title}
                      </div>
                      {isTodayActive ? (
                        <ChevronRight className="w-4 h-4 shrink-0 text-[#2D7A5E] group-hover:translate-x-0.5 transition-transform" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 shrink-0 text-[#8A705E]" />
                      )}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#5E4230] mt-0.5">
                      {mod.focusTag} · {activeDiffMeta.label}
                    </div>
                    <p className="text-[11px] leading-snug text-[#4B3629] mt-1 line-clamp-2">
                      {mod.description}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          isTodayActive
                            ? 'bg-[#2D7A5E] text-[#FFF8EC]'
                            : 'bg-[#E5DACB] text-[#6B5140]'
                        }`}
                      >
                        {dayBadge}
                      </span>
                      {best && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#FFFDF8]/85 border border-[#4A2E1B]/20 text-[10px] font-bold text-[#255748]">
                          Rekor: {best.bestScore} ({formatShortGrade(best.bestGrade)})
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#F3E7D4] border-t border-[#4A2E1B]/15 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10px] text-[#6A4A35]">
            Simulasi edukatif fiksi · Bukan panduan medis nyata
          </span>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
