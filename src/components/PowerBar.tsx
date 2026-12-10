interface PowerBarProps {
  charge: number; // 0 to 7
}

export function PowerBar({ charge }: PowerBarProps) {
  const isFull = charge >= 7;
  // Render top-to-bottom: index 6 (top) down to index 0 (bottom) so bar fills upwards
  const slots = [6, 5, 4, 3, 2, 1, 0];

  return (
    <div
      className="flex flex-col items-center justify-between py-2 px-1 stone-panel select-none shrink-0"
      style={{ width: '40px' }}
      aria-label={`Power bar: ${charge} of 7 segments`}
    >
      <span className="font-pixel-display text-[9px] leading-none tracking-tight text-[#fde047]">
        PWR
      </span>

      <div className="flex-1 w-full flex flex-col justify-center gap-1 py-1.5 px-0.5">
        {slots.map((slotIndex) => {
          const filled = charge > slotIndex;
          return (
            <div
              key={slotIndex}
              className={`w-full flex-1 stone-inset relative overflow-hidden transition-colors duration-100 ${
                filled
                  ? isFull
                    ? 'bg-[#f59e0b] border-[#fef08a]'
                    : 'bg-[#16a34a] border-[#4ade80]'
                  : 'bg-[#12151e]'
              }`}
            >
              {filled && (
                <>
                  {/* 16-bit Diamond Rush jewel facet highlights */}
                  <div
                    className={`absolute inset-x-1 top-0.5 h-1 ${
                      isFull ? 'bg-[#fef9c3]' : 'bg-[#86efac]'
                    }`}
                  />
                  <div
                    className={`absolute inset-x-1 bottom-0.5 h-0.5 ${
                      isFull ? 'bg-[#b45309]' : 'bg-[#14532d]'
                    }`}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      <span
        className={`font-pixel-display text-[9px] leading-none tabular-nums ${
          isFull ? 'text-[#fde047]' : 'text-[#94a3b8]'
        }`}
      >
        {isFull ? 'FULL' : `${charge}/7`}
      </span>
    </div>
  );
}
