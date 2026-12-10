interface InstructionsModalProps {
  onClose: () => void;
}

export function InstructionsModal({ onClose }: InstructionsModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 bg-[#090b10]/85">
      <div className="w-full max-w-[336px] max-h-[92%] stone-panel p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b-2 border-[#161922] pb-2">
          <h2 className="font-pixel-display text-sm text-[#fde047]">HOW TO PLAY</h2>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 stone-btn font-pixel-display text-[10px] cursor-pointer whitespace-nowrap"
          >
            CLOSE
          </button>
        </div>

        <div className="overflow-y-auto pr-1 flex flex-col gap-2.5 text-[13px] leading-snug text-[#e2e8f0] font-pixel-body">
          <div className="stone-inset p-2.5">
            <div className="font-pixel-display text-[11px] text-[#fde047] mb-1">
              1. AIMING & HOLD-TO-SHOOT
            </div>
            <p>
              Slide your finger across the playfield to rotate the machine gun barrel smoothly. Press and hold the SHOOT button (or Spacebar) to fire — release it anytime to stop!
            </p>
          </div>

          <div className="stone-inset p-2.5">
            <div className="font-pixel-display text-[11px] text-[#fde047] mb-1">
              2. INFINITE CENTIPEDE & SCALING
            </div>
            <p>
              An endless centipede crawls out of the temple tunnel. Initial segments start at 7-15 durability, and both segment numbers and your bullet speed climb as you survive longer!
            </p>
          </div>

          <div className="stone-inset p-2.5">
            <div className="font-pixel-display text-[11px] text-[#4ade80] mb-1">
              3. BACKWARD-SHIFTING MECHANIC
            </div>
            <p>
              When you destroy a body segment, the head and every segment IN FRONT of the destroyed segment shift backwards smoothly into the gap. Segments BEHIND it stay exactly where they are!
            </p>
          </div>

          <div className="stone-inset p-2.5">
            <div className="font-pixel-display text-[11px] text-[#38bdf8] mb-1">
              4. POWER BAR & 3 POWER-UPS
            </div>
            <p className="mb-1.5">
              Every 7 completely destroyed segments fill the left vertical Power Bar. Tap one circular button when full (empties bar):
            </p>
            <ul className="space-y-1 text-[12px] text-[#cbd5e1]">
              <li>
                <span className="text-[#fb923c] font-bold">FIREBALL:</span> Pierces the entire path, destroying every segment it hits.
              </li>
              <li>
                <span className="text-[#fde047] font-bold">RAPID 3X:</span> Ultra-speed overdrive (14+ bullets/sec & hyper rounds) for 5 seconds.
              </li>
              <li>
                <span className="text-[#38bdf8] font-bold">2X GUNS:</span> Adds a second left gun for 5 seconds. Aim left & right halves independently!
              </li>
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 gold-btn font-pixel-display text-xs cursor-pointer whitespace-nowrap"
        >
          GOT IT
        </button>
      </div>
    </div>
  );
}
