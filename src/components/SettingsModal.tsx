import { useState } from 'react';
import type { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  bestScore: number;
  onUpdateSettings: (next: GameSettings) => void;
  onResetBestScore: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  bestScore,
  onUpdateSettings,
  onResetBestScore,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const sensitivities: { label: string; value: number }[] = [
    { label: 'SLOW', value: 0.7 },
    { label: 'STD', value: 1.0 },
    { label: 'FAST', value: 1.4 },
  ];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 bg-[#090b10]/85">
      <div className="w-full max-w-[300px] max-h-[94%] overflow-y-auto stone-panel p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b-2 border-[#161922] pb-2">
          <h2 className="font-pixel-display text-sm text-[#fde047]">SETTINGS</h2>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 stone-btn font-pixel-display text-[10px] cursor-pointer whitespace-nowrap"
          >
            CLOSE
          </button>
        </div>

        {/* Sound Toggle */}
        <div className="stone-inset p-3 flex items-center justify-between gap-2">
          <div>
            <div className="font-pixel-display text-xs text-[#f4efe0]">RETRO SFX</div>
            <div className="font-pixel-body text-xs text-[#94a3b8]">16-bit arcade audio</div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            className={`px-3 py-1.5 font-pixel-display text-xs cursor-pointer whitespace-nowrap ${
              settings.soundEnabled ? 'emerald-gem-btn' : 'stone-btn text-[#94a3b8]'
            }`}
          >
            {settings.soundEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Aim Guide Toggle */}
        <div className="stone-inset p-3 flex items-center justify-between gap-2">
          <div>
            <div className="font-pixel-display text-xs text-[#f4efe0]">AIM SIGHTS</div>
            <div className="font-pixel-body text-xs text-[#94a3b8]">Dotted barrel line</div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, showAimGuide: !settings.showAimGuide })
            }
            className={`px-3 py-1.5 font-pixel-display text-xs cursor-pointer whitespace-nowrap ${
              settings.showAimGuide ? 'emerald-gem-btn' : 'stone-btn text-[#94a3b8]'
            }`}
          >
            {settings.showAimGuide ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Aim Sensitivity */}
        <div className="stone-inset p-3 flex flex-col gap-2">
          <div className="font-pixel-display text-xs text-[#f4efe0]">BARREL TURN SPEED</div>
          <div className="grid grid-cols-3 gap-1.5">
            {sensitivities.map((opt) => {
              const active = Math.abs(settings.aimSensitivity - opt.value) < 0.05;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, aimSensitivity: opt.value })
                  }
                  className={`py-1.5 font-pixel-display text-[11px] cursor-pointer whitespace-nowrap ${
                    active ? 'gold-btn' : 'stone-btn text-[#cbd5e1]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reset High Score */}
        <div className="stone-inset p-3 flex items-center justify-between gap-2">
          <div>
            <div className="font-pixel-display text-xs text-[#f4efe0]">HIGH SCORE</div>
            <div className="font-pixel-display text-xs text-[#fde047] tabular-nums">
              {bestScore}
            </div>
          </div>
          <button
            type="button"
            disabled={bestScore === 0}
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true);
              } else {
                onResetBestScore();
                setConfirmReset(false);
              }
            }}
            className={`px-3 py-1.5 font-pixel-display text-[10px] whitespace-nowrap ${
              bestScore === 0
                ? 'stone-btn opacity-40 cursor-not-allowed'
                : confirmReset
                ? 'gold-btn cursor-pointer'
                : 'stone-btn cursor-pointer'
            }`}
          >
            {confirmReset ? 'CONFIRM?' : 'RESET'}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 gold-btn font-pixel-display text-xs cursor-pointer whitespace-nowrap"
        >
          DONE
        </button>
      </div>
    </div>
  );
}
