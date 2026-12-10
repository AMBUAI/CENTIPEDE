interface TitleScreenProps {
  bestScore: number;
  soundEnabled: boolean;
  onPlay: () => void;
  onOpenInstructions: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
}

export function TitleScreen({
  bestScore,
  soundEnabled,
  onPlay,
  onOpenInstructions,
  onOpenSettings,
  onToggleSound,
}: TitleScreenProps) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-3 bg-[#090b10]/78">
      <div className="w-full max-w-[300px] max-h-[94%] overflow-y-auto stone-panel p-4 flex flex-col items-center gap-3.5">
        {/* Diamond Rush inspired jewel header crest */}
        <div className="flex flex-col items-center gap-1.5 text-center w-full">
          <div className="flex items-center gap-2">
            {/* Pixel emerald diamond icon */}
            <svg viewBox="0 0 12 12" className="w-4 h-4 pixelated" shapeRendering="crispEdges">
              <rect x="4" y="1" width="4" height="2" fill="#4ade80" />
              <rect x="2" y="3" width="8" height="3" fill="#22c55e" />
              <rect x="4" y="3" width="3" height="2" fill="#bbf7d0" />
              <rect x="3" y="6" width="6" height="2" fill="#15803d" />
              <rect x="5" y="8" width="2" height="3" fill="#14532d" />
            </svg>
            <span className="font-pixel-display text-[10px] text-[#86efac] tracking-widest">
              TEMPLE DEFENSE
            </span>
            <svg viewBox="0 0 12 12" className="w-4 h-4 pixelated" shapeRendering="crispEdges">
              <rect x="4" y="1" width="4" height="2" fill="#4ade80" />
              <rect x="2" y="3" width="8" height="3" fill="#22c55e" />
              <rect x="4" y="3" width="3" height="2" fill="#bbf7d0" />
              <rect x="3" y="6" width="6" height="2" fill="#15803d" />
              <rect x="5" y="8" width="2" height="3" fill="#14532d" />
            </svg>
          </div>

          <h1
            className="font-pixel-display text-3xl tracking-wider text-[#fde047]"
            style={{ textShadow: '3px 3px 0px #7c2d12, -2px -2px 0px #140b02' }}
          >
            CENTIPIDE
          </h1>

          {bestScore > 0 && (
            <div className="font-pixel-display text-xs text-[#cbd5e1] tabular-nums">
              HIGH SCORE: <span className="text-[#fde047]">{bestScore}</span>
            </div>
          )}
        </div>

        {/* Mini pixel preview strip: Centipede + Machine Gun */}
        <div className="w-full stone-inset px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 bg-[#22c55e] border border-[#052e16] inline-flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-[#dc2626] inline-block" />
            </span>
            <span className="w-3 h-3 bg-[#16a34a] border border-[#052e16] inline-block" />
            <span className="w-3 h-3 bg-[#22c55e] border border-[#052e16] inline-block" />
            <span className="w-3 h-3 bg-[#16a34a] border border-[#052e16] inline-block" />
          </div>
          <span className="font-pixel-display text-[10px] text-[#f59e0b]">VS</span>
          <div className="flex items-center gap-1">
            <span className="w-2 h-1.5 bg-[#facc15] inline-block" />
            <span className="w-4 h-3 bg-[#475569] border border-[#090b10] inline-block" />
          </div>
        </div>

        {/* Primary menu actions */}
        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlay}
            className="w-full py-3 px-4 gold-btn font-pixel-display text-base tracking-wider cursor-pointer whitespace-nowrap"
          >
            PLAY
          </button>

          <button
            type="button"
            onClick={onOpenInstructions}
            className="w-full py-2.5 px-4 stone-btn font-pixel-display text-xs tracking-wide cursor-pointer whitespace-nowrap"
          >
            INSTRUCTIONS
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleSound}
              className={`py-2.5 px-2 font-pixel-display text-[11px] cursor-pointer whitespace-nowrap ${
                soundEnabled ? 'emerald-gem-btn' : 'stone-btn text-[#94a3b8]'
              }`}
            >
              SOUND: {soundEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="py-2.5 px-2 stone-btn font-pixel-display text-[11px] cursor-pointer whitespace-nowrap"
            >
              SETTINGS
            </button>
          </div>
        </div>

        <p className="font-pixel-display text-[8.5px] tracking-widest text-[#94a3b8]/80 text-center pt-0.5">
          DEVELOPED BY PRAKALP STUDIOS
        </p>
      </div>
    </div>
  );
}
