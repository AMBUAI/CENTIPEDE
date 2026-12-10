import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { InstructionsModal } from './components/InstructionsModal';
import { PowerBar } from './components/PowerBar';
import { PowerUpDock } from './components/PowerUpDock';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { CANVAS_HEIGHT, CANVAS_WIDTH, CentipideGameEngine } from './game/engine';
import { soundEngine } from './game/sound';
import type { GameSettings, GameSnapshot, PowerUpType } from './game/types';

const SETTINGS_STORAGE_KEY = 'centipide_settings_v1';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        soundEnabled: parsed.soundEnabled ?? true,
        aimSensitivity: parsed.aimSensitivity ?? 1.0,
        showAimGuide: parsed.showAimGuide ?? true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    soundEnabled: true,
    aimSensitivity: 1.0,
    showAimGuide: true,
  };
}

function PixelFullscreenIcon({ active }: { active: boolean }) {
  if (active) {
    // Crisp 16-bit inward-arrows exit-fullscreen icon
    return (
      <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 pixelated" shapeRendering="crispEdges">
        <rect x="3" y="1" width="2" height="4" fill="currentColor" />
        <rect x="1" y="3" width="4" height="2" fill="currentColor" />
        <rect x="7" y="1" width="2" height="4" fill="currentColor" />
        <rect x="7" y="3" width="4" height="2" fill="currentColor" />
        <rect x="3" y="7" width="2" height="4" fill="currentColor" />
        <rect x="1" y="7" width="4" height="2" fill="currentColor" />
        <rect x="7" y="7" width="2" height="4" fill="currentColor" />
        <rect x="7" y="7" width="4" height="2" fill="currentColor" />
      </svg>
    );
  }
  // Crisp 16-bit outward-corners enter-fullscreen icon
  return (
    <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 pixelated" shapeRendering="crispEdges">
      <rect x="1" y="1" width="4" height="2" fill="currentColor" />
      <rect x="1" y="1" width="2" height="4" fill="currentColor" />
      <rect x="7" y="1" width="4" height="2" fill="currentColor" />
      <rect x="9" y="1" width="2" height="4" fill="currentColor" />
      <rect x="1" y="9" width="4" height="2" fill="currentColor" />
      <rect x="1" y="7" width="2" height="4" fill="currentColor" />
      <rect x="7" y="9" width="4" height="2" fill="currentColor" />
      <rect x="9" y="7" width="2" height="4" fill="currentColor" />
    </svg>
  );
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [showInstructions, setShowInstructions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playfieldWrapRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CentipideGameEngine | null>(null);
  const activePointersRef = useRef<Map<number, 'left' | 'right'>>(new Map());
  const [canvasStyleSize, setCanvasStyleSize] = useState<{ width: number; height: number } | null>(
    null
  );

  if (!engineRef.current) {
    engineRef.current = new CentipideGameEngine(settings);
    soundEngine.setEnabled(settings.soundEnabled);
  }

  const [snapshot, setSnapshot] = useState<GameSnapshot>(() =>
    engineRef.current!.getSnapshot()
  );

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    soundEngine.setEnabled(next.soundEnabled);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    const nextSound = !settings.soundEnabled;
    const next = { ...settings, soundEnabled: nextSound };
    handleUpdateSettings(next);
    if (nextSound) {
      soundEngine.playUiClick();
    }
  }, [settings, handleUpdateSettings]);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    activePointersRef.current.clear();
    const engine = engineRef.current!;
    engine.startNewGame();
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleReturnToMenu = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    activePointersRef.current.clear();
    const engine = engineRef.current!;
    engine.initDemoScene();
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleActivatePowerUp = useCallback((type: PowerUpType) => {
    soundEngine.unlock();
    const engine = engineRef.current!;
    const activated = engine.activatePowerUp(type);
    if (activated) {
      setSnapshot(engine.getSnapshot());
    }
  }, []);

  const handleResetBestScore = useCallback(() => {
    soundEngine.playUiClick();
    const engine = engineRef.current!;
    engine.resetBestScore();
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleShootStart = useCallback(() => {
    soundEngine.unlock();
    const engine = engineRef.current!;
    if (engine.screen !== 'PLAYING') return;
    engine.setFiring(true);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleShootEnd = useCallback(() => {
    const engine = engineRef.current!;
    if (!engine.isFiring) return;
    engine.setFiring(false);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      const currentFs = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      if (currentFs) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen();
      } else if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser or iframe policy
    }
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Optional Spacebar hold support on desktop keyboards + blur safety release
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const engine = engineRef.current;
        if (engine && engine.screen === 'PLAYING') {
          e.preventDefault();
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          handleShootStart();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const engine = engineRef.current;
        if (engine && engine.screen === 'PLAYING') {
          e.preventDefault();
        }
        handleShootEnd();
      }
    };
    const onBlur = () => handleShootEnd();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleShootStart, handleShootEnd]);

  // Fit canvas strictly inside the available playfield container so the entire game
  // fits in any mobile phone viewport with zero scrolling
  useEffect(() => {
    const wrap = playfieldWrapRef.current;
    if (!wrap) return;

    const updateSize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const availW = Math.max(100, rect.width - 4);
      const availH = Math.max(100, rect.height - 4);
      const scale = Math.min(availW / CANVAS_WIDTH, availH / CANVAS_HEIGHT);
      setCanvasStyleSize({
        width: Math.floor(CANVAS_WIDTH * scale),
        height: Math.floor(CANVAS_HEIGHT * scale),
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(wrap);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Main 60fps requestAnimationFrame game loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const engine = engineRef.current!;
      const prevScreen = engine.screen;
      const prevCharge = engine.powerCharge;
      const prevSegments = engine.segments.length;

      engine.update(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }

      // Sync React HUD immediately on key transitions or at ~15Hz for smooth timers/score
      uiSyncAccum += dt;
      if (
        prevScreen !== engine.screen ||
        prevCharge !== engine.powerCharge ||
        prevSegments !== engine.segments.length ||
        uiSyncAccum >= 0.065
      ) {
        uiSyncAccum = 0;
        setSnapshot(engine.getSnapshot());
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(CANVAS_WIDTH, ((clientX - rect.left) / rect.width) * CANVAS_WIDTH));
    const y = Math.max(0, Math.min(CANVAS_HEIGHT, ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current!;
    if (engine.screen !== 'PLAYING') return;

    soundEngine.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }

    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    const assignedGun: 'left' | 'right' =
      engine.doubleGunsTimer > 0 && x < CANVAS_WIDTH / 2 ? 'left' : 'right';

    activePointersRef.current.set(e.pointerId, assignedGun);
    engine.aimGunToward(assignedGun, x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current!;
    if (engine.screen !== 'PLAYING') return;

    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    const trackedGun = activePointersRef.current.get(e.pointerId);

    if (trackedGun) {
      // If Double Guns expired while finger was on left gun, reassign smoothly to right gun
      const targetGun = trackedGun === 'left' && !engine.leftGun ? 'right' : trackedGun;
      engine.aimGunToward(targetGun, x, y);
      return;
    }

    // Desktop mouse hover aiming without requiring button hold
    if (e.pointerType === 'mouse') {
      const gunId: 'left' | 'right' =
        engine.doubleGunsTimer > 0 && x < CANVAS_WIDTH / 2 ? 'left' : 'right';
      engine.aimGunToward(gunId, x, y);
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  return (
    <main className="h-dvh w-full bg-[#090b10] flex items-center justify-center p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:p-2 overflow-hidden">
      {/* Portrait Nokia Diamond Rush Handheld Frame */}
      <div
        className={`w-full max-w-[430px] h-full max-h-full ${
          isFullscreen ? 'sm:max-h-full' : 'sm:max-h-[840px]'
        } stone-panel p-1.5 flex flex-col gap-1 relative overflow-hidden`}
      >
        {/* Top Riveted Steel Arcade HUD Bar (Diamond Rush Style) */}
        <header className="w-full steel-hud-bar px-2 py-1 flex items-center justify-between gap-2 shrink-0 relative">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#94a3b8] border border-[#090b10] inline-block shrink-0" />
              <div className="flex flex-col">
                <span className="font-pixel-display text-[9px] leading-none text-[#cbd5e1]">
                  SCORE
                </span>
                <span className="font-pixel-display text-sm leading-tight text-[#4ade80] tabular-nums">
                  {snapshot.score}
                </span>
              </div>
            </div>

            <div className="h-5 w-[2px] bg-[#1e293b]" />

            <div className="flex flex-col">
              <span className="font-pixel-display text-[9px] leading-none text-[#cbd5e1]">
                KILLS
              </span>
              <span className="font-pixel-display text-sm leading-tight text-[#fde047] tabular-nums">
                {snapshot.segmentsDestroyed}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
              className={`px-2 py-1 font-pixel-display text-[10px] cursor-pointer whitespace-nowrap ${
                settings.soundEnabled ? 'emerald-gem-btn' : 'stone-btn text-[#94a3b8]'
              }`}
            >
              {settings.soundEnabled ? 'SFX ON' : 'MUTED'}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                setShowSettings(true);
              }}
              aria-label="Open settings"
              className="px-2 py-1 stone-btn font-pixel-display text-[10px] cursor-pointer whitespace-nowrap"
            >
              SET
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              className={`p-1.5 flex items-center justify-center cursor-pointer ${
                isFullscreen ? 'gold-btn' : 'stone-btn text-[#f4efe0]'
              }`}
            >
              <PixelFullscreenIcon active={isFullscreen} />
            </button>
          </div>
        </header>

        {/* Center Playfield Row: Left Vertical Power Bar + Main Canvas */}
        <div className="flex-1 min-h-0 flex items-stretch gap-1 relative">
          <PowerBar charge={snapshot.powerCharge} />

          <div
            ref={playfieldWrapRef}
            className="flex-1 min-w-0 min-h-0 stone-inset flex items-center justify-center relative overflow-hidden bg-[#072719]"
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              style={
                canvasStyleSize
                  ? { width: `${canvasStyleSize.width}px`, height: `${canvasStyleSize.height}px` }
                  : { maxWidth: '100%', maxHeight: '100%' }
              }
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              className="pixelated touch-none cursor-crosshair block shrink-0"
            />

            {/* Subtle Double Guns split-aim zone indicator when active */}
            {snapshot.screen === 'PLAYING' && snapshot.doubleGunsTimer > 0 && (
              <div className="pointer-events-none absolute top-1.5 inset-x-2 flex items-center justify-between text-[9px] font-pixel-display text-[#bae6fd]/85">
                <span className="px-1.5 py-0.5 bg-[#082f49]/80 border border-[#38bdf8]">
                  AIM LEFT
                </span>
                <span className="px-1.5 py-0.5 bg-[#082f49]/80 border border-[#38bdf8]">
                  AIM RIGHT
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Area: Hold-to-Shoot Button + Three Circular Power-Up Buttons */}
        <PowerUpDock
          powerCharge={snapshot.powerCharge}
          rapidFireTimer={snapshot.rapidFireTimer}
          doubleGunsTimer={snapshot.doubleGunsTimer}
          isFiring={snapshot.isFiring}
          canShoot={snapshot.screen === 'PLAYING'}
          onShootStart={handleShootStart}
          onShootEnd={handleShootEnd}
          onActivate={handleActivatePowerUp}
        />

        {/* Subtle Studio Credit Footer */}
        <footer className="w-full text-center leading-none shrink-0">
          <span className="font-pixel-display text-[8px] tracking-widest text-[#94a3b8]/75">
            DEVELOPED BY PRAKALP STUDIOS
          </span>
        </footer>

        {/* Opening Screen Overlay */}
        {snapshot.screen === 'TITLE_MENU' && (
          <TitleScreen
            bestScore={snapshot.bestScore}
            soundEnabled={settings.soundEnabled}
            onPlay={handleStartGame}
            onOpenInstructions={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              setShowInstructions(true);
            }}
            onOpenSettings={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              setShowSettings(true);
            }}
            onToggleSound={handleToggleSound}
          />
        )}

        {/* Game Over / Victory Overlay */}
        {(snapshot.screen === 'GAME_OVER' || snapshot.screen === 'VICTORY') && (
          <GameOverModal
            isVictory={snapshot.screen === 'VICTORY'}
            score={snapshot.score}
            bestScore={snapshot.bestScore}
            segmentsDestroyed={snapshot.segmentsDestroyed}
            onPlayAgain={handleStartGame}
            onMainMenu={handleReturnToMenu}
          />
        )}

        {/* Instructions Modal */}
        {showInstructions && (
          <InstructionsModal
            onClose={() => {
              soundEngine.playUiClick();
              setShowInstructions(false);
            }}
          />
        )}

        {/* Settings Modal */}
        {showSettings && (
          <SettingsModal
            settings={settings}
            bestScore={snapshot.bestScore}
            onUpdateSettings={handleUpdateSettings}
            onResetBestScore={handleResetBestScore}
            onClose={() => {
              soundEngine.playUiClick();
              setShowSettings(false);
            }}
          />
        )}
      </div>
    </main>
  );
}
