import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';

export type SuitChoice = 'gajah' | 'orang' | 'semut';
export type SuitOutcome = 'win' | 'draw' | 'lose';

export interface SuitResult {
  playerWins: number;
  npcWins: number;
  outcome: SuitOutcome;
}

interface SuitMiniGameProps {
  npc: { id: string; name: string; portraitUrl?: string };
  onFinish: (result: SuitResult) => void;
  onCancel: () => void;
}

const CHOICES: { id: SuitChoice; label: string; emoji: string; beats: SuitChoice }[] = [
  { id: 'gajah', label: 'Gajah', emoji: '🐘', beats: 'orang' },
  { id: 'orang', label: 'Orang', emoji: '🧑', beats: 'semut' },
  { id: 'semut', label: 'Semut', emoji: '🐜', beats: 'gajah' },
];

const NPC_REACTIONS: Record<string, Record<SuitOutcome, string>> = {
  rendi: {
    win: 'Waduh, jago juga lu! Lain kali gue bales!',
    draw: 'Kompak banget sih kita, seri!',
    lose: 'Hahaha! Kalah suit, traktir es teh nanti ya!',
  },
  ferry: {
    win: 'Anjay, baca gerakan gue ya bro?',
    draw: 'Wih samaan! Chemistry kita kuat nih.',
    lose: 'EZ bro! Masih harus banyak latihan!',
  },
  gustavo: {
    win: 'Lumayan juga instingmu, aku akui.',
    draw: 'Seimbang. Menarik!',
    lose: 'Tebakanku tepat sasaran kali ini.',
  },
  bang_den: {
    win: 'Wah, kalah nih suhu warkop! Hebat kamu!',
    draw: 'Seri! Cocok banget jadi partner warkop!',
    lose: 'Haha, jam terbang warkop masih menang tipis!',
  },
  default: {
    win: 'Wah, kamu menang! Seru banget mainnya!',
    draw: 'Seri nih, pilihan kita kompak!',
    lose: 'Yeay, aku menang! Kapan-kapan main lagi ya!',
  },
};

function resolveRound(player: SuitChoice, npc: SuitChoice): SuitOutcome {
  if (player === npc) return 'draw';
  const def = CHOICES.find((c) => c.id === player)!;
  return def.beats === npc ? 'win' : 'lose';
}

export function SuitMiniGame({ npc, onFinish, onCancel }: SuitMiniGameProps) {
  const [round, setRound] = useState(1); // 1..3
  const [playerWins, setPlayerWins] = useState(0);
  const [npcWins, setNpcWins] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [playerPick, setPlayerPick] = useState<SuitChoice | null>(null);
  const [npcPick, setNpcPick] = useState<SuitChoice | null>(null);
  const [roundOutcome, setRoundOutcome] = useState<SuitOutcome | null>(null);
  const [finalResult, setFinalResult] = useState<SuitResult | null>(null);

  const timersRef = useRef<number[]>([]);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handlePick = (choice: SuitChoice) => {
    if (shaking || roundOutcome !== null || finalResult !== null) return;
    soundFX.playSuitPick();
    setPlayerPick(choice);
    setNpcPick(null);
    setShaking(true);

    schedule(() => {
      const npcChoice = CHOICES[Math.floor(Math.random() * CHOICES.length)].id;
      const outcome = resolveRound(choice, npcChoice);
      setShaking(false);
      setNpcPick(npcChoice);
      setRoundOutcome(outcome);
      soundFX.playSuitRound(outcome);

      const nextPW = playerWins + (outcome === 'win' ? 1 : 0);
      const nextNW = npcWins + (outcome === 'lose' ? 1 : 0);
      setPlayerWins(nextPW);
      setNpcWins(nextNW);

      if (round >= 3) {
        const overall: SuitOutcome = nextPW > nextNW ? 'win' : nextPW < nextNW ? 'lose' : 'draw';
        const res: SuitResult = { playerWins: nextPW, npcWins: nextNW, outcome: overall };
        schedule(() => {
          setFinalResult(res);
          schedule(() => onFinishRef.current(res), 1500);
        }, 700);
      } else {
        schedule(() => {
          setRound((r) => r + 1);
          setPlayerPick(null);
          setNpcPick(null);
          setRoundOutcome(null);
        }, 900);
      }
    }, 450);
  };

  const npcLines = NPC_REACTIONS[npc.id] || NPC_REACTIONS.default;
  const activeReaction = finalResult
    ? npcLines[finalResult.outcome]
    : roundOutcome
      ? npcLines[roundOutcome]
      : 'Ayo pilih gajah, orang, atau semut!';

  const playerEmoji = playerPick ? CHOICES.find((c) => c.id === playerPick)?.emoji : '❓';
  const npcEmoji = shaking
    ? '✊'
    : npcPick
      ? CHOICES.find((c) => c.id === npcPick)?.emoji
      : '❓';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="sak-mg-overlay absolute inset-0 z-[65] bg-[#1A120D]/85 backdrop-blur-xs flex items-center justify-center p-3 select-none touch-none"
    >
      <div className="sak-minigame-card w-full max-w-[368px] rounded-3xl border-[3px] border-[#6D4832] bg-[#FBF4E7] text-[#4A2E1B] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sak-mg-header px-4 py-3 bg-[#C96B36] text-[#FFF8EC] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE2C8]">
              Adu Suit Jawa · 3 Ronde
            </p>
            <h2 className="font-display font-bold text-base leading-tight truncate">
              Lawan {npc.name}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-black/25 text-xs font-extrabold tabular-nums">
              Ronde {Math.min(3, round)}/3
            </span>
            {!finalResult && (
              <button
                type="button"
                onClick={onCancel}
                className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center"
                aria-label="Batal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="px-3 py-1.5 bg-[#EFE0C7] border-b border-[#6D4832]/15 text-center text-[10.5px] font-bold text-[#6D4832]">
          🐘 Gajah &gt; 🧑 Orang &nbsp;|&nbsp; 🧑 Orang &gt; 🐜 Semut &nbsp;|&nbsp; 🐜 Semut &gt; 🐘 Gajah
        </div>

        {/* Arena */}
        <div className="sak-mg-suit-split p-4 space-y-4">
          <div className="sak-mg-result-col space-y-3">
            {/* Scoreboard */}
            <div className="grid grid-cols-3 items-center text-center gap-2">
              <div className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-[#4A2E1B]/15">
                <div className="text-[10px] font-bold text-[#7A543E]">Kamu</div>
                <div
                  className={`sak-mg-suit-emoji text-4xl my-1 transition-transform ${
                    shaking ? 'animate-barista-shake' : ''
                  }`}
                >
                  {playerEmoji}
                </div>
                <div className="text-xs font-extrabold text-[#2F6842] tabular-nums">
                  Skor: {playerWins}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <span className="font-display font-extrabold text-lg text-[#C96B36]">VS</span>
                {roundOutcome && !finalResult && (
                  <span
                    className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white ${
                      roundOutcome === 'win'
                        ? 'bg-[#2E7D47]'
                        : roundOutcome === 'draw'
                          ? 'bg-[#B8862B]'
                          : 'bg-[#B84A39]'
                    }`}
                  >
                    {roundOutcome === 'win' ? 'Menang!' : roundOutcome === 'draw' ? 'Seri!' : 'Kalah!'}
                  </span>
                )}
              </div>

              <div className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-[#4A2E1B]/15">
                <div className="text-[10px] font-bold text-[#7A543E] truncate">{npc.name}</div>
                <div
                  className={`sak-mg-suit-emoji text-4xl my-1 transition-transform ${
                    shaking ? 'animate-barista-shake' : ''
                  }`}
                >
                  {npcEmoji}
                </div>
                <div className="text-xs font-extrabold text-[#B84A39] tabular-nums">
                  Skor: {npcWins}
                </div>
              </div>
            </div>

            {/* NPC reaction */}
            <div className="px-3 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D4BEA0] text-center text-xs font-semibold text-[#4A2E1B]">
              &ldquo;{activeReaction}&rdquo;
            </div>
          </div>

          {/* Final Result Banner OR Choice Buttons */}
          {finalResult ? (
            <button
              type="button"
              onClick={() => onFinishRef.current(finalResult)}
              className={`w-full py-3 px-4 rounded-2xl border-2 text-white text-center shadow-md ${
                finalResult.outcome === 'win'
                  ? 'bg-[#2E7D47] border-[#A7E6BA]'
                  : finalResult.outcome === 'draw'
                    ? 'bg-[#C97B1A] border-[#FDE2A8]'
                    : 'bg-[#B84A39] border-[#F2B1A8]'
              }`}
            >
              <div className="font-display font-extrabold text-base">
                {finalResult.outcome === 'win'
                  ? 'Kamu Menang Suit! 🎉'
                  : finalResult.outcome === 'draw'
                    ? 'Hasil Akhir: Seri! 🤝'
                    : 'Tipis, Kalah Kali Ini! 😄'}
              </div>
              <div className="text-[11px] font-semibold opacity-95 mt-0.5">
                {finalResult.outcome === 'win'
                  ? '+12 Mood & +4 Afinitas'
                  : finalResult.outcome === 'draw'
                    ? '+7 Mood & +3 Afinitas'
                    : '+4 Mood & +2 Afinitas'}
              </div>
            </button>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {CHOICES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={shaking || roundOutcome !== null}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handlePick(c.id);
                  }}
                  className="sak-mg-suit-choice py-3 px-2 rounded-2xl bg-[#FFFDF8] hover:bg-[#FCEFD9] active:scale-95 disabled:opacity-60 border-2 border-[#6D4832]/40 flex flex-col items-center gap-1 shadow-xs transition-all"
                >
                  <span className="text-3xl leading-none">{c.emoji}</span>
                  <span className="text-xs font-extrabold text-[#4A2E1B]">{c.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
