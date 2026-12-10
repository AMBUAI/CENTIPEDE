export type GameScreenState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER' | 'VICTORY';

export type PowerUpType = 'FIREBALL' | 'RAPID_FIRE' | 'DOUBLE_GUNS';

export interface CentipedeSegment {
  id: number;
  isHead: boolean;
  /** Position along the continuous grid snake path (in grid blocks). */
  s: number;
  /** Remaining backward shift distance (in grid blocks) during a backward-shift animation. */
  shiftRemaining: number;
  /** Remaining bullet hits required to destroy this segment (7-15 initial). */
  durability: number;
  maxDurability: number;
  /** Visual hit flash timer (seconds). */
  hitFlash: number;
  /** Cached world pixel coordinates for fast rendering and collision. */
  x: number;
  y: number;
  angle: number;
}

export interface GunState {
  id: 'right' | 'left';
  x: number;
  y: number;
  /** Current barrel angle in radians (-PI/2 is straight up). */
  angle: number;
  /** Target barrel angle in radians for smooth tracking. */
  targetAngle: number;
  /** Barrel recoil offset in logical pixels. */
  recoil: number;
  /** Muzzle flash frame timer in seconds. */
  muzzleFlash: number;
  /** Fire cooldown timer in seconds. */
  fireTimer: number;
  /** Spawn activation animation timer (0..1) for Double Guns left turret. */
  spawnAnim: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  isRapid: boolean;
}

export interface Fireball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  age: number;
  /** Segment IDs already destroyed by this fireball to guarantee no double counting. */
  hitSegmentIds: Set<number>;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface ExplosionEffect {
  x: number;
  y: number;
  age: number;
  duration: number;
  scale: number;
  isFireball?: boolean;
}

export interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface GameSnapshot {
  screen: GameScreenState;
  score: number;
  bestScore: number;
  segmentsRemaining: number;
  totalSegments: number;
  segmentsDestroyed: number;
  powerCharge: number; // 0 to 7
  rapidFireTimer: number; // 0 to 5 seconds
  doubleGunsTimer: number; // 0 to 5 seconds
  isShifting: boolean;
  isFiring: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  aimSensitivity: number; // 0.7 to 1.5
  showAimGuide: boolean;
}
