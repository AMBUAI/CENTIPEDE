interface GameOverModalProps {
  isVictory: boolean;
  score: number;
  bestScore: number;
  segmentsDestroyed: number;
  totalSegments: number;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({
  isVictory,
  score,
  bestScore,
  segmentsDestroyed,
  totalSegments,
  onPlayAgain,
  onMainMenu,
}: GameOverModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 bg-[#090b10]/85">
      <div className="w-full max-w-[296px] max-h-[94%] overflow-y-auto stone-panel p-4 flex flex-col items-center gap-3.5 text-center">
        <div className="flex flex-col items-center gap-1">
          <h2
            className={`font-pixel-display text-2xl tracking-wider ${
              isVictory ? 'text-[#4ade80]' : 'text-[#ef4444]'
            }`}
            style={{ textShadow: '3px 3px 0px #090b10' }}
          >
            {isVictory ? 'STAGE CLEAR' : 'GAME OVER'}
          </h2>
          <p className="font-pixel-body text-sm text-[#cbd5e1]">
            {isVictory
              ? 'You obliterated the temple centipede!'
              : 'The centipede breached the bottom gate.'}
          </p>
        </div>

        <div className="w-full stone-inset p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-pixel-display text-[11px] text-[#94a3b8]">FINAL SCORE</span>
            <span className="font-pixel-display text-base text-[#fde047] tabular-nums">
              {score}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-pixel-display text-[11px] text-[#94a3b8]">KILLS</span>
            <span className="font-pixel-display text-sm text-[#f4efe0] tabular-nums">
              {segmentsDestroyed}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#262b38] pt-1.5">
            <span className="font-pixel-display text-[11px] text-[#94a3b8]">BEST SCORE</span>
            <span className="font-pixel-display text-sm text-[#4ade80] tabular-nums">
              {bestScore}
            </span>
          </div>
        </div>

        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full py-3 px-4 gold-btn font-pixel-display text-sm tracking-wide cursor-pointer whitespace-nowrap"
          >
            PLAY AGAIN
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-2 px-4 stone-btn font-pixel-display text-xs cursor-pointer whitespace-nowrap"
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}
