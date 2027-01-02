import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import {
  DURIAN_BRIEFING_LINES,
  DURIAN_PRE_BRIEFING_CHAT,
  getSeasonPhase,
  HUT_NAWASENA_QUIZ,
  isDurianEventDay,
  isHutNawasenaDiscountDay,
  isPesta17Day,
  SEASONAL_SHOP_ITEM_IDS,
  SEASONAL_SHOP_TITLE,
} from '../game/data/calendarEvents';
import { formatRupiah, gameStore, getNpcById, NPCS, PROGRESSION } from '../game/state/GameStore';
import { soundFX } from '../game/audio/SoundFX';
import type { GameState } from '../game/types';

export type SeasonalModalMode =
  | 'shop'
  | 'durian_confirm'
  | 'durian_npc_chat'
  | 'durian_briefing'
  | 'durian_leaderboard'
  | 'durian_cg'
  | 'hut_quiz'
  | 'pesta_17'
  | 'new_year';

interface Props {
  mode: SeasonalModalMode;
  state: GameState;
  eventNpcId?: string | null;
  onClose: () => void;
  onSwitchMode?: (mode: SeasonalModalMode) => void;
}

/** Full-screen HTML5 Canvas fireworks CG for Malam Tahun Baru (zero external image failure risk). */
function FireworksCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = canvas.clientWidth || 640;
      canvas.height = canvas.clientHeight || 360;
    };
    resize();
    window.addEventListener('resize', resize);

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
    };
    const colors = ['#FFD166', '#FF6B6B', '#4ECDC4', '#FFF3B0', '#C77DFF', '#70D6FF'];
    const particles: Particle[] = [];

    const spawnBurst = () => {
      const cx = canvas.width * (0.18 + Math.random() * 0.64);
      const cy = canvas.height * (0.16 + Math.random() * 0.42);
      const color = colors[Math.floor(Math.random() * colors.length)];
      const count = 36 + Math.floor(Math.random() * 20);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const speed = 1.4 + Math.random() * 3.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 48 + Math.random() * 32,
          color,
          size: 1.8 + Math.random() * 2.2,
        });
      }
    };

    let tick = 0;
    spawnBurst();
    spawnBurst();

    const loop = () => {
      tick++;
      ctx.fillStyle = 'rgba(13, 19, 43, 0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (tick % 38 === 0) spawnBurst();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.985;
        p.life++;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      // Subtle skyline silhouette
      const h = canvas.height;
      const w = canvas.width;
      ctx.fillStyle = '#090D1F';
      ctx.fillRect(0, h - 38, w, 38);
      for (let bx = 0; bx < w; bx += 48) {
        const bh = 22 + ((bx * 37) % 38);
        ctx.fillRect(bx, h - 38 - bh, 38, bh);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}

export function SeasonalEventModal({ mode, state, eventNpcId, onClose, onSwitchMode }: Props) {
  const cal = gameStore.getCalendarToday(state);
  const season = getSeasonPhase(cal.calendarMonth);
  const isDurianDay = isDurianEventDay(state.totalDaysPlayed || 1);
  const isHutDay = isHutNawasenaDiscountDay(state.totalDaysPlayed || 1);
  const is17Day = isPesta17Day(state.totalDaysPlayed || 1);

  // Durian shop & leaderboard state
  const [durianResult, setDurianResult] = useState<ReturnType<
    typeof gameStore.claimDurianHuntReward
  > | null>(null);
  const [shopMsg, setShopMsg] = useState<string | null>(null);
  const [briefIdx, setBriefIdx] = useState(0);

  useEffect(() => {
    if (mode === 'durian_briefing') {
      gameStore.setEventTimeFrozen(true);
      gameStore.setDurianBriefingActive(true);
      setBriefIdx(0);
    } else if (mode === 'durian_leaderboard') {
      gameStore.setEventTimeFrozen(true);
      gameStore.setDurianBriefingActive(false);
      setDurianResult(gameStore.claimDurianHuntReward());
    } else if (mode === 'durian_cg') {
      gameStore.setEventTimeFrozen(true);
      gameStore.setDurianBriefingActive(false);
    }
  }, [mode]);

  // HUT Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizDone, setQuizDone] = useState<{ reward: number; passed: boolean } | null>(null);

  // 17-an Mini-game state
  const [game17, setGame17] = useState<'kerupuk' | 'tambang'>('kerupuk');
  const [kerupukPos, setKerupukPos] = useState(0);
  const [kerupukHits, setKerupukHits] = useState(0);
  const [kerupukFeedback, setKerupukFeedback] = useState<string>('');
  const [tambangMeter, setTambangMeter] = useState(48);
  const [won17, setWon17] = useState<string | null>(null);

  // New Year Eve state
  const [selectedCompanion, setSelectedCompanion] = useState<string>(
    state.partnerNpcId || 'bu_retno'
  );
  const [nyeStage, setNyeStage] = useState<'pick' | 'cg'>('pick');

  const seasonalItems = useMemo(() => {
    const ids = SEASONAL_SHOP_ITEM_IDS[cal.calendarMonth] || [];
    return ids
      .map((id) => PROGRESSION.shopItems.find((i) => i.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cal.calendarMonth]);

  // Kerupuk oscillating bar loop
  useEffect(() => {
    if (mode !== 'pesta_17' || game17 !== 'kerupuk' || won17) return;
    let dir = 1;
    let pos = 0;
    const id = window.setInterval(() => {
      pos += dir * 4.2;
      if (pos >= 100) {
        pos = 100;
        dir = -1;
      } else if (pos <= 0) {
        pos = 0;
        dir = 1;
      }
      setKerupukPos(pos);
    }, 30);
    return () => window.clearInterval(id);
  }, [mode, game17, won17]);

  // Tarik Tambang tug loop (NPC pulls back gently)
  useEffect(() => {
    if (mode !== 'pesta_17' || game17 !== 'tambang' || won17) return;
    const id = window.setInterval(() => {
      setTambangMeter((prev) => Math.max(8, prev - 2.1));
    }, 110);
    return () => window.clearInterval(id);
  }, [mode, game17, won17]);

  const collectedCount = (state.durianHuntCollectedIds || []).length;
  const durianAlreadyClaimed = state.durianHuntClaimedYear === cal.calendarYear;

  const companionOptions = useMemo(() => {
    const opts: Array<{ id: string; label: string; sub: string }> = [
      { id: 'bu_retno', label: 'Bu Retno & Anak Kos', sub: 'Ramean hangat di Gang Kos' },
    ];
    if (state.partnerNpcId) {
      const p = getNpcById(state.partnerNpcId);
      if (p) opts.push({ id: p.id, label: `${p.name} (Pacar)`, sub: 'Berdua lihat kembang api' });
    }
    const topNpc = NPCS.filter((n) => n.id !== 'bu_retno' && n.id !== state.partnerNpcId).sort(
      (a, b) => (state.affinity[b.id] || 0) - (state.affinity[a.id] || 0)
    )[0];
    if (topNpc) {
      opts.push({
        id: topNpc.id,
        label: `${topNpc.name}`,
        sub: `Afinitas tertinggi (${state.affinity[topNpc.id] || 0})`,
      });
    }
    return opts;
  }, [state.partnerNpcId, state.affinity]);

  if (mode === 'new_year' && nyeStage === 'cg') {
    const compName = getNpcById(selectedCompanion)?.name || 'Bu Retno & Anak Kos';
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 z-[95] bg-[#090D1F] flex flex-col overflow-hidden text-white"
      >
        <div className="relative flex-1 min-h-0">
          <FireworksCanvas />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <div className="px-3 py-1 rounded-full bg-black/45 border border-amber-300/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5" />
              Malam Tahun Baru • Tahun {cal.calendarYear} → {cal.calendarYear + 1}
            </div>
          </div>
          <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-[#0D132B]/88 border border-amber-200/30 p-3.5 backdrop-blur-sm space-y-2.5">
            <p className="text-xs sm:text-sm leading-relaxed text-[#FFF8EC]">
              Langit Kota Nawasena menyala warna-warni di atas kepala kalian. Bersama{' '}
              <strong className="text-amber-300">{compName}</strong>, kamu mensyukuri semua suka duka sepanjang tahun ini dan menyambut awal baru dengan hati lega.
            </p>
            <button
              type="button"
              onClick={() => {
                gameStore.celebrateNewYearEve(selectedCompanion);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#2A1B12] font-display font-extrabold text-sm shadow-md transition-all"
            >
              🎆 Selamat Tahun Baru! Masuk Tahun {cal.calendarYear + 1}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'durian_cg') {
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 z-[95] bg-[#141118] flex flex-col items-center justify-between overflow-hidden text-white p-2.5 sm:p-4"
      >
        <div className="shrink-0 w-full max-w-[420px] flex items-center justify-between gap-2 pb-1.5">
          <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-300/45 text-amber-200 text-[11px] font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Momen Hari Duren Sedunia • Tahun {cal.calendarYear}
          </div>
        </div>

        <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
          <img
            src="/assets/cg/hari_duren_cg.png"
            alt="Momen Hari Duren Sedunia"
            className="max-h-full max-w-full object-contain rounded-2xl border border-amber-200/30 shadow-2xl"
          />
        </div>

        <div className="shrink-0 w-full max-w-[420px] pt-2 space-y-2">
          <div className="rounded-2xl bg-[#1E1722]/90 border border-amber-200/25 px-3 py-2 text-center">
            <p className="text-[11.5px] sm:text-xs text-[#FFF8EC] leading-snug">
              Malam yang hangat di depan Toko Duren Pasar Nawasena—tawa Pak Joko, Bu Retno, Rendi, Lia, dan Kang Epat menutup lomba dengan sempurna!
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              gameStore.finishDurianEventAndJumpTo21();
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#2A1B12] font-display font-extrabold text-sm shadow-md transition-all"
          >
            🍈 Selesai &amp; Lanjut (21:00)
          </button>
        </div>
      </div>
    );
  }

  const renderVnDialog = (opts: {
    npcId: string;
    speakerName: string;
    subtitle?: string;
    badgeText?: string;
    mood?: 'happy' | 'neutral' | 'tired';
    text: string;
    note?: string;
    actions: React.ReactNode;
  }) => {
    const expr = opts.mood || 'neutral';
    const initials = opts.speakerName
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-vn-overlay fixed inset-0 z-[92] bg-[#1B120D]/50 backdrop-blur-[2px] flex flex-col justify-end p-3 select-none"
      >
        <div className="sak-vn-card w-full max-w-[440px] mx-auto space-y-2 max-h-[96%] flex flex-col justify-end">
          <div className="sak-vn-sheet relative rounded-3xl bg-[#FAF5EE] border-[2.5px] border-[#4A2E1B] shadow-[0_16px_40px_rgba(20,12,7,0.45)] overflow-visible text-[#3E2414]">
            {/* Floating Portrait Top-Left (identical to VisualNovelDialogModal) */}
            <div
              key={`ev_portrait_${opts.npcId}_${expr}`}
              className="sak-vn-portrait absolute -top-16 left-3.5 w-[86px] sm:w-[96px] aspect-[3/4] z-10 animate-vn-portrait-enter"
            >
              <div className="w-full h-full rounded-2xl bg-[#F4E6CE] border-[2.5px] border-[#4A2E1B] shadow-lg overflow-hidden animate-vn-idle-breathe">
                <img
                  src={`/assets/characters/portraits/${opts.npcId}_${expr}.png`}
                  alt={opts.speakerName}
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = '1';
                      img.src = `/assets/characters/portraits/${opts.npcId}_neutral.png`;
                    } else {
                      img.style.display = 'none';
                      const next = img.nextElementSibling as HTMLElement | null;
                      if (next) next.style.display = 'flex';
                    }
                  }}
                  className="w-full h-full object-cover object-top"
                />
                <div
                  style={{ display: 'none' }}
                  className="w-full h-full items-center justify-center bg-[#E9D4B5] text-[#4A2E1B] font-display font-bold text-2xl"
                >
                  {initials}
                </div>
              </div>
            </div>

            <div className="sak-vn-main">
              {/* Header Bar */}
              <div className="sak-vn-header sak-vn-header-portrait pt-3 pb-2 px-3.5 pl-[112px] sm:pl-[124px] flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-bold text-base leading-tight text-[#3B2314] truncate">
                      {opts.speakerName}
                    </span>
                    {opts.badgeText && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-400/50 text-emerald-800 text-[9.5px] font-extrabold uppercase tracking-wide shrink-0">
                        {opts.badgeText}
                      </span>
                    )}
                  </div>
                  {opts.subtitle && (
                    <p className="text-[11px] font-semibold text-[#8B654E] leading-tight truncate mt-0.5">
                      {opts.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Dialogue Body */}
              <div className="px-4 pb-3.5 pt-1 space-y-2.5">
                <p className="text-[13px] sm:text-sm font-semibold leading-relaxed text-[#3E2414]">
                  {opts.text}
                </p>
                {opts.note && (
                  <div className="rounded-xl bg-[#F4E6CE]/75 border border-[#C96B36]/35 px-2.5 py-1.5 text-[11px] font-semibold text-[#6D4832] leading-snug">
                    {opts.note}
                  </div>
                )}
                <div className="flex items-center justify-end gap-2 pt-0.5">
                  {opts.actions}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (mode === 'durian_npc_chat' && eventNpcId) {
    const npcCfg = getNpcById(eventNpcId);
    const line =
      DURIAN_PRE_BRIEFING_CHAT[eventNpcId] ||
      `"Ramai banget ya Pasar malam ini! Seru nih acara Hari Duren Sedunia!"`;
    const isHater = eventNpcId === 'karin' || eventNpcId === 'jessyln' || eventNpcId === 'dimas';
    return renderVnDialog({
      npcId: eventNpcId,
      speakerName: npcCfg?.name || eventNpcId,
      subtitle: npcCfg?.roleLabel || npcCfg?.role || 'Warga Nawasena',
      badgeText: '🍈 Hari Duren',
      mood: isHater ? 'tired' : 'happy',
      text: line,
      actions: (
        <button
          type="button"
          onClick={() => {
            soundFX.tap();
            onClose();
          }}
          className="px-4 py-2 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] text-white text-xs font-extrabold shadow-xs active:scale-95 transition-transform"
        >
          Oke, sampai nanti!
        </button>
      ),
    });
  }

  if (mode === 'durian_confirm') {
    return renderVnDialog({
      npcId: 'pak_joko',
      speakerName: 'Pak Joko',
      subtitle: 'Penjaga Warteg & Ketua Panitia',
      badgeText: '🍈 Hari Duren',
      mood: 'happy',
      text: `"Eh ${state.playerName}! Sudah siap mau mulai Lomba Cari Duren Kota Nawasena?"`,
      note: '💡 Catatan: Sebelum mulai, kamu bisa keliling dulu untuk dekati & ngobrol sama para warga yang lagi kumpul di Pasar!',
      actions: (
        <>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="px-3 py-2 rounded-xl bg-[#EFE0C7] hover:bg-[#E5D0AE] border border-[#4A2E1B]/20 text-[#5D3F2D] text-[11px] font-bold"
          >
            Nanti dulu, mau ngobrol
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.fanfare();
              if (onSwitchMode) {
                onSwitchMode('durian_briefing');
              }
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm active:scale-95 transition-transform"
          >
            Ya, Mulai Briefing!
          </button>
        </>
      ),
    });
  }

  if (mode === 'durian_briefing') {
    const line = DURIAN_BRIEFING_LINES[briefIdx] || DURIAN_BRIEFING_LINES[0];
    const isLast = briefIdx >= DURIAN_BRIEFING_LINES.length - 1;
    const spNpc = line.npcId ? getNpcById(line.npcId) : null;
    return renderVnDialog({
      npcId: line.npcId || 'pak_joko',
      speakerName: line.speaker,
      subtitle: spNpc?.roleLabel || spNpc?.role || 'Peserta Lomba',
      badgeText: `Briefing ${briefIdx + 1}/${DURIAN_BRIEFING_LINES.length}`,
      mood: 'happy',
      text: `"${line.text}"`,
      actions: (
        <>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              gameStore.setDurianBriefingActive(false);
              gameStore.setEventTimeFrozen(false);
              onClose();
            }}
            className="px-3 py-2 rounded-xl bg-[#EFE0C7] border border-[#4A2E1B]/20 text-[#5D3F2D] text-[11px] font-bold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                gameStore.startDurianHunt();
                onClose();
              } else {
                soundFX.tap();
                setBriefIdx((prev) => prev + 1);
              }
            }}
            className={`px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-sm active:scale-95 transition-transform ${
              isLast ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-[#C96B36] hover:bg-[#B45C2B]'
            }`}
          >
            {isLast ? '🍈 MULAI! (01:30)' : 'Lanjut →'}
          </button>
        </>
      ),
    });
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#2A1B12]/65 backdrop-blur-[2px] p-2.5"
    >
      <div className="w-full max-w-[440px] max-h-[94dvh] rounded-3xl bg-[#FFF8EC] border-2 border-[#6D4832] shadow-2xl overflow-hidden flex flex-col text-[#4A3123]">
        {/* Header */}
        <div className="px-3.5 py-2.5 bg-[#6D4832] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
              {mode === 'shop'
                ? `${season.emoji} ${SEASONAL_SHOP_TITLE[cal.calendarMonth]}`
                : mode === 'durian_leaderboard'
                  ? '🏆 Klasemen Lomba Cari Duren'
                  : mode === 'hut_quiz'
                    ? '🎊 Kuis Hari Jadi Kota Nawasena'
                    : mode === 'pesta_17'
                      ? '🇮🇩 Pesta Rakyat / 17-an Gang Kos'
                      : '🎆 Malam Tahun Baru'}
            </h2>
            <p className="text-[10.5px] text-[#EED9BD] leading-tight truncate">
              Bln {cal.calendarMonth}, Tgl {cal.calendarDay} • Tahun {cal.calendarYear} • {season.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-7 h-7 rounded-full bg-black/25 hover:bg-black/40 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 space-y-2.5 flex-1 min-h-0 overflow-hidden flex flex-col">
          {mode === 'shop' && (
            <>
              <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-[#EFE0C7] border border-[#4A3123]/15 shrink-0">
                <img
                  src="/assets/sprites/toko_duren.png"
                  alt="Toko Duren Musiman"
                  className="w-16 h-16 object-contain shrink-0 drop-shadow-sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-extrabold text-[#3E271A] leading-tight">
                    {isDurianDay
                      ? '🎉 Banner Event: Lomba Cari Duren Kota Nawasena!'
                      : isHutDay
                        ? '🎊 Promo HUT Nawasena: Diskon 20% Semua Barang!'
                        : cal.calendarMonth === 1
                          ? 'Musim Duren Tiba! Duren segar tiap hari.'
                          : 'Rotasi buah & jajanan musiman sesuai musim.'}
                  </div>
                  {isDurianDay && (
                    <div className="flex flex-wrap gap-1.5">
                      {state.hour < 19 && !state.durianHuntActive && !durianAlreadyClaimed && (
                        <div className="text-[10.5px] font-bold text-[#7A543E] bg-[#FFF8EC] border border-[#C96B36]/30 rounded-lg px-2 py-1">
                          🕖 Lomba Cari Duren dimulai pukul 19:00 bersama Pak Joko!
                        </div>
                      )}
                      {state.hour >= 19 && !state.durianHuntActive && !durianAlreadyClaimed && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            if (onSwitchMode) {
                              onSwitchMode('durian_confirm');
                            } else {
                              gameStore.startDurianHunt();
                              onClose();
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                        >
                          Mulai Lomba Cari Duren!
                        </button>
                      )}
                      {(state.durianHuntActive || durianAlreadyClaimed) && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            if (onSwitchMode) {
                              onSwitchMode('durian_leaderboard');
                            } else {
                              setDurianResult(gameStore.claimDurianHuntReward());
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          Klasemen ({collectedCount})
                        </button>
                      )}
                    </div>
                  )}
                  {isHutDay && onSwitchMode && (
                    <button
                      type="button"
                      onClick={() => onSwitchMode('hut_quiz')}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                    >
                      Ikut Kuis HUT Nawasena
                    </button>
                  )}
                  {is17Day && onSwitchMode && (
                    <button
                      type="button"
                      onClick={() => onSwitchMode('pesta_17')}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
                    >
                      Main Lomba 17-an
                    </button>
                  )}
                </div>
              </div>

              {durianResult ? (
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 p-2.5 space-y-2 flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#3E271A]">
                      {durianResult.title}
                    </span>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      +{durianResult.durianPrize} Durian • +{formatRupiah(durianResult.cashPrize)}
                    </span>
                  </div>
                  <div className="space-y-1 flex-1 min-h-0 overflow-y-auto cozy-scroll">
                    {durianResult.leaderboard.map((row, idx) => (
                      <div
                        key={row.name}
                        className={`flex items-center justify-between px-2.5 py-1 rounded-xl text-xs font-bold ${
                          row.isPlayer
                            ? 'bg-amber-100 border border-amber-400 text-[#3E271A]'
                            : 'bg-[#FBF4E7] text-[#5D3F2D]'
                        }`}
                      >
                        <span>
                          #{idx + 1} {row.name}
                        </span>
                        <span className="tabular-nums">🍈 {row.score}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.fanfare();
                      if (onSwitchMode) {
                        onSwitchMode('durian_cg');
                      } else {
                        gameStore.finishDurianEventAndJumpTo21();
                        onClose();
                      }
                    }}
                    className="py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#2A1B12] text-xs font-extrabold shadow-xs"
                  >
                    📸 Lihat Momen Hari Duren
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 flex-1 min-h-0 overflow-y-auto cozy-scroll">
                  {shopMsg && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-semibold">
                      {shopMsg}
                    </div>
                  )}
                  {seasonalItems.map((item) => {
                    const price = gameStore.getItemPrice(item);
                    const hasDiscount = price < item.price;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#3E271A] leading-tight">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#6B4A35] leading-snug">
                            {item.description}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = gameStore.buyShopItem(item.id, {
                              locationName: SEASONAL_SHOP_TITLE[cal.calendarMonth],
                            });
                            setShopMsg(res.message);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] text-white text-[11px] font-bold shrink-0 text-right leading-tight"
                        >
                          {hasDiscount && (
                            <span className="line-through text-[9px] opacity-80 block">
                              {formatRupiah(item.price)}
                            </span>
                          )}
                          {formatRupiah(price)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {mode === 'durian_leaderboard' && durianResult && (
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 p-2.5 space-y-2 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display font-bold text-sm text-[#3E271A]">
                  {durianResult.title}
                </span>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  +{durianResult.durianPrize} Durian • +{formatRupiah(durianResult.cashPrize)}
                </span>
              </div>
              <div className="space-y-1 flex-1 min-h-0 overflow-y-auto cozy-scroll">
                {durianResult.leaderboard.map((row, idx) => (
                  <div
                    key={row.name}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                      row.isPlayer
                        ? 'bg-amber-100 border border-amber-400 text-[#3E271A]'
                        : 'bg-[#FBF4E7] text-[#5D3F2D]'
                    }`}
                  >
                    <span>
                      #{idx + 1} {row.name}
                    </span>
                    <span className="tabular-nums">🍈 {row.score}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.fanfare();
                  if (onSwitchMode) {
                    onSwitchMode('durian_cg');
                  } else {
                    gameStore.finishDurianEventAndJumpTo21();
                    onClose();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-[#2A1B12] text-xs font-extrabold shadow-sm transition-all"
              >
                📸 Lihat Momen Hari Duren
              </button>
            </div>
          )}

          {mode === 'hut_quiz' && (
            <div className="space-y-3">
              {quizDone ? (
                <div className="text-center py-4 space-y-2.5">
                  <Award className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="font-display font-bold text-base text-[#3E271A]">
                    {quizDone.passed ? 'Hebat! Kamu Lulus Kuis HUT!' : 'Hampir Berhasil!'}
                  </h3>
                  <p className="text-xs text-[#6B4A35]">
                    Skor benar: <strong>{quizCorrect}/3</strong> • Hadiah:{' '}
                    <strong>{formatRupiah(quizDone.reward)}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-[#C96B36] text-white text-xs font-bold"
                  >
                    Selesai
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-[11px] font-bold text-[#7A543E]">
                    Pertanyaan {quizIdx + 1} / {HUT_NAWASENA_QUIZ.length}
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 font-bold text-xs sm:text-sm text-[#3E271A]">
                    {HUT_NAWASENA_QUIZ[quizIdx].question}
                  </div>
                  <div className="space-y-1.5">
                    {HUT_NAWASENA_QUIZ[quizIdx].options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          const nextCorrect =
                            quizCorrect +
                            (idx === HUT_NAWASENA_QUIZ[quizIdx].correctIndex ? 1 : 0);
                          if (quizIdx + 1 >= HUT_NAWASENA_QUIZ.length) {
                            const res = gameStore.claimHutQuizReward(nextCorrect);
                            setQuizCorrect(nextCorrect);
                            setQuizDone({ reward: res.reward, passed: res.passed });
                          } else {
                            setQuizCorrect(nextCorrect);
                            setQuizIdx(quizIdx + 1);
                          }
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#FBF4E7] hover:bg-[#EFE0C7] border border-[#4A3123]/20 text-left text-xs font-bold text-[#4A2E1B] transition-colors"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {mode === 'pesta_17' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE0C7]">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setGame17('kerupuk');
                    setWon17(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold ${
                    game17 === 'kerupuk' ? 'bg-rose-600 text-white' : 'text-[#5D3F2D]'
                  }`}
                >
                  🍪 Makan Kerupuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setGame17('tambang');
                    setWon17(null);
                    setTambangMeter(48);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold ${
                    game17 === 'tambang' ? 'bg-rose-600 text-white' : 'text-[#5D3F2D]'
                  }`}
                >
                  🪢 Tarik Tambang
                </button>
              </div>

              {won17 ? (
                <div className="text-center py-4 space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-display font-bold text-base text-[#3E271A]">
                    Menang {won17}! 🎉
                  </h3>
                  <p className="text-xs text-[#6B4A35]">
                    Hadiah Rp 120.000, jajanan gratis &amp; +5 afinitas warga Gang Kos!
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-[#C96B36] text-white text-xs font-bold"
                  >
                    Tutup
                  </button>
                </div>
              ) : game17 === 'kerupuk' ? (
                <div className="space-y-2.5 text-center">
                  <p className="text-xs text-[#6B4A35]">
                    Tap tombol <strong>GIGIT!</strong> saat jarum berada di <strong>zona hijau</strong> ({kerupukHits}/5)
                  </p>
                  <div className="relative h-7 rounded-full bg-[#E6D5BC] border border-[#4A3123]/25 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-emerald-400/80"
                      style={{ left: '38%', width: '24%' }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-2 bg-rose-700 rounded-full"
                      style={{ left: `calc(${kerupukPos}% - 4px)` }}
                    />
                  </div>
                  {kerupukFeedback && (
                    <div className="text-[11px] font-bold text-[#6D4832]">{kerupukFeedback}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (kerupukPos >= 36 && kerupukPos <= 64) {
                        soundFX.coin();
                        const nextHits = kerupukHits + 1;
                        setKerupukHits(nextHits);
                        setKerupukFeedback('KRAK! Tepat sasaran!');
                        if (nextHits >= 5) {
                          gameStore.claimPesta17Reward('Makan Kerupuk');
                          setWon17('Makan Kerupuk');
                        }
                      } else {
                        soundFX.tap();
                        setKerupukFeedback('Melenceng, coba lagi!');
                      }
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-display font-extrabold text-sm"
                  >
                    GIGIT KERUPUK!
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 text-center">
                  <p className="text-xs text-[#6B4A35]">
                    Tap cepat untuk menarik tambang ke kanan sampai penuh (100%)!
                  </p>
                  <div className="relative h-7 rounded-full bg-[#E6D5BC] border border-[#4A3123]/25 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-500 to-rose-600 transition-[width] duration-75"
                      style={{ width: `${tambangMeter}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow">
                      {Math.round(tambangMeter)}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setTambangMeter((prev) => {
                        const next = Math.min(100, prev + 8);
                        if (next >= 100) {
                          gameStore.claimPesta17Reward('Tarik Tambang');
                          setWon17('Tarik Tambang');
                        }
                        return next;
                      });
                    }}
                    className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-display font-extrabold text-sm"
                  >
                    TARIK!! 💪
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === 'new_year' && nyeStage === 'pick' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#6B4A35]">
                Pilih teman nonton pesta kembang api Malam Tahun Baru di Kota Nawasena:
              </p>
              <div className="space-y-1.5">
                {companionOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setSelectedCompanion(opt.id);
                    }}
                    className={`w-full p-2.5 rounded-xl border-2 text-left transition-colors ${
                      selectedCompanion === opt.id
                        ? 'bg-[#F8E2C2] border-[#C96B36] text-[#3E271A]'
                        : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#5D3F2D]'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{opt.label}</div>
                    <div className="text-[10.5px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.fanfare();
                  setNyeStage('cg');
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-display font-bold text-sm"
              >
                🎆 Mulai Perayaan Tahun Baru!
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
