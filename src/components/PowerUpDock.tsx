import { useRef, type ReactNode } from 'react';
import type { PowerUpType } from '../game/types';

interface PowerUpDockProps {
  powerCharge: number;
  rapidFireTimer: number;
  doubleGunsTimer: number;
  isFiring: boolean;
  canShoot: boolean;
  onShootStart: () => void;
  onShootEnd: () => void;
  onActivate: (type: PowerUpType) => void;
}

function PixelFireballIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="w-6 h-6 pixelated" shapeRendering="crispEdges">
      <rect x="6" y="1" width="4" height="2" fill={active ? '#dc2626' : '#57534e'} />
      <rect x="4" y="3" width="8" height="2" fill={active ? '#ef4444' : '#78716c'} />
      <rect x="3" y="5" width="10" height="6" fill={active ? '#f97316' : '#78716c'} />
      <rect x="5" y="5" width="6" height="6" fill={active ? '#facc15' : '#a8a29e'} />
      <rect x="6" y="7" width="4" height="4" fill={active ? '#fef9c3' : '#d6d3d1'} />
      <rect x="4" y="11" width="8" height="2" fill={active ? '#dc2626' : '#57534e'} />
      <rect x="6" y="13" width="4" height="2" fill={active ? '#991b1b' : '#44403c'} />
    </svg>
  );
}

function PixelRapidFireIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="w-6 h-6 pixelated" shapeRendering="crispEdges">
      {/* Three parallel rising pixel rounds */}
      <rect x="2" y="5" width="3" height="3" fill={active ? '#fef08a' : '#a8a29e'} />
      <rect x="2" y="8" width="3" height="5" fill={active ? '#f59e0b' : '#78716c'} />
      <rect x="6" y="2" width="4" height="4" fill={active ? '#ffffff' : '#d6d3d1'} />
      <rect x="6" y="6" width="4" height="7" fill={active ? '#facc15' : '#a8a29e'} />
      <rect x="11" y="5" width="3" height="3" fill={active ? '#fef08a' : '#a8a29e'} />
      <rect x="11" y="8" width="3" height="5" fill={active ? '#f59e0b' : '#78716c'} />
    </svg>
  );
}

function PixelDoubleGunsIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="w-6 h-6 pixelated" shapeRendering="crispEdges">
      {/* Left gun barrel + base */}
      <rect x="3" y="2" width="2" height="7" fill={active ? '#bae6fd' : '#a8a29e'} />
      <rect x="2" y="8" width="4" height="4" fill={active ? '#38bdf8' : '#78716c'} />
      <rect x="1" y="11" width="6" height="3" fill={active ? '#0284c7' : '#57534e'} />
      {/* Right gun barrel + base */}
      <rect x="11" y="2" width="2" height="7" fill={active ? '#bae6fd' : '#a8a29e'} />
      <rect x="10" y="8" width="4" height="4" fill={active ? '#38bdf8' : '#78716c'} />
      <rect x="9" y="11" width="6" height="3" fill={active ? '#0284c7' : '#57534e'} />
    </svg>
  );
}

function PixelShootIcon({ firing }: { firing: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated shrink-0" shapeRendering="crispEdges">
      <rect x="7" y="1" width="2" height="4" fill={firing ? '#ffffff' : '#fef08a'} />
      <rect x="7" y="11" width="2" height="4" fill={firing ? '#ffffff' : '#fef08a'} />
      <rect x="1" y="7" width="4" height="2" fill={firing ? '#ffffff' : '#fef08a'} />
      <rect x="11" y="7" width="4" height="2" fill={firing ? '#ffffff' : '#fef08a'} />
      <rect x="6" y="6" width="4" height="4" fill={firing ? '#facc15' : '#f97316'} />
    </svg>
  );
}

export function PowerUpDock({
  powerCharge,
  rapidFireTimer,
  doubleGunsTimer,
  isFiring,
  canShoot,
  onShootStart,
  onShootEnd,
  onActivate,
}: PowerUpDockProps) {
  const ready = powerCharge >= 7;
  const activePointerIdRef = useRef<number | null>(null);

  const buttons: {
    type: PowerUpType;
    label: string;
    activeTimer: number;
    ringReady: string;
    bgReady: string;
    icon: (isLit: boolean) => ReactNode;
  }[] = [
    {
      type: 'FIREBALL',
      label: 'FIREBALL',
      activeTimer: 0,
      ringReady: 'border-[#f59e0b] shadow-[0_0_0_2px_#140b02,inset_0_2px_0_#fde047]',
      bgReady: 'bg-[#9a3412] hover:bg-[#c2410c]',
      icon: (lit) => <PixelFireballIcon active={lit} />,
    },
    {
      type: 'RAPID_FIRE',
      label: 'RAPID 3X',
      activeTimer: rapidFireTimer,
      ringReady: 'border-[#facc15] shadow-[0_0_0_2px_#140b02,inset_0_2px_0_#fef9c3]',
      bgReady: 'bg-[#a16207] hover:bg-[#ca8a04]',
      icon: (lit) => <PixelRapidFireIcon active={lit} />,
    },
    {
      type: 'DOUBLE_GUNS',
      label: '2X GUNS',
      activeTimer: doubleGunsTimer,
      ringReady: 'border-[#38bdf8] shadow-[0_0_0_2px_#082f49,inset_0_2px_0_#bae6fd]',
      bgReady: 'bg-[#0369a1] hover:bg-[#0284c7]',
      icon: (lit) => <PixelDoubleGunsIcon active={lit} />,
    },
  ];

  const handleShootPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!canShoot) return;
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture unsupported
    }
    onShootStart();
  };

  const handleShootPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }
    activePointerIdRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    onShootEnd();
  };

  return (
    <div className="w-full steel-hud-bar px-2 py-1.5 flex items-center justify-between gap-1.5 shrink-0">
      {/* Hold-to-Shoot tactile arcade button */}
      <button
        type="button"
        disabled={!canShoot}
        onPointerDown={handleShootPointerDown}
        onPointerUp={handleShootPointerEnd}
        onPointerCancel={handleShootPointerEnd}
        onLostPointerCapture={() => {
          activePointerIdRef.current = null;
          onShootEnd();
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hold to shoot"
        aria-pressed={isFiring}
        className={`flex-1 min-w-0 h-12 px-2 border-[3px] flex items-center justify-center gap-1.5 touch-none select-none cursor-pointer transition-transform duration-75 ${
          isFiring
            ? 'bg-[#dc2626] border-[#450a0a] text-[#ffffff] translate-y-0.5 shadow-[inset_2px_2px_0px_#fca5a5,inset_-2px_-2px_0px_#7f1d1d,0_1px_0_#140b02]'
            : 'bg-[#b91c1c] hover:bg-[#dc2626] border-[#280707] text-[#fef2f2] shadow-[inset_3px_3px_0px_#f87171,inset_-3px_-3px_0px_#7f1d1d,0_4px_0_#140b02]'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <PixelShootIcon firing={isFiring} />
        <div className="flex flex-col items-start leading-none">
          <span className="font-pixel-display text-[11px] tracking-wide whitespace-nowrap">
            {isFiring ? 'FIRING!' : 'SHOOT'}
          </span>
          <span className="font-pixel-body text-[9px] text-[#fecaca] whitespace-nowrap">
            HOLD TO FIRE
          </span>
        </div>
      </button>

      {/* Three circular power-up buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {buttons.map((btn) => {
          const isTimerActive = btn.activeTimer > 0;
          const isLit = ready || isTimerActive;

          return (
            <div key={btn.type} className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                disabled={!ready}
                onClick={() => onActivate(btn.type)}
                aria-label={`${btn.label}${ready ? ' (Ready)' : ' (Consumed / Charging)'}`}
                className={`relative w-11 h-11 rounded-full border-[3px] flex items-center justify-center transition-transform duration-75 focus-visible:outline-2 focus-visible:outline-[#fde047] ${
                  ready
                    ? `${btn.bgReady} ${btn.ringReady} cursor-pointer active:translate-y-0.5`
                    : isTimerActive
                    ? 'bg-[#1e293b] border-[#4ade80] cursor-not-allowed'
                    : 'bg-[#161922] border-[#2e3547] opacity-65 cursor-not-allowed'
                }`}
              >
                {btn.icon(isLit)}

                {isTimerActive && (
                  <span className="absolute -top-1.5 -right-1.5 px-1 py-0.5 bg-[#052e16] border border-[#4ade80] font-pixel-display text-[8px] leading-none text-[#86efac] tabular-nums">
                    {btn.activeTimer.toFixed(1)}s
                  </span>
                )}
              </button>
              <span
                className={`font-pixel-display text-[7.5px] leading-none whitespace-nowrap ${
                  ready ? 'text-[#fef08a]' : isTimerActive ? 'text-[#4ade80]' : 'text-[#64748b]'
                }`}
              >
                {btn.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
