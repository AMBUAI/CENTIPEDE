import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CENTIPEDE_SPEED_BLOCKS_PER_SEC,
  DANGER_S,
  GUN_Y,
  LEFT_GUN_X,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  PLAYFIELD_TOP,
  RIGHT_GUN_X,
  getPathPoint,
} from './path';
import { soundEngine } from './sound';
import {
  drawAimGuide,
  drawBackground,
  drawBullets,
  drawCentipede,
  drawExplosionsAndParticles,
  drawFireballs,
  drawMachineGun,
} from './sprites';
import type {
  Bullet,
  CentipedeSegment,
  ExplosionEffect,
  Fireball,
  FloatingScore,
  GameScreenState,
  GameSettings,
  GameSnapshot,
  GunState,
  Particle,
  PowerUpType,
} from './types';

const INITIAL_SEGMENTS = 28; // Initial visible + tunnel queue; continues infinitely
const INITIAL_HEAD_S = 7.0;
const SHIFT_BLOCKS_PER_SEC = 4.6;

// Original firing speed matches previous Rapid Fire (6/sec, 430 px/s);
// Rapid Fire is now ultra-fast overdrive (14/sec, 650+ px/s).
const BASE_FIRE_RATE = 6.0;
const RAPID_FIRE_MULTIPLIER = 2.35; // ~14.1+ bullets/sec
const RAPID_FIRE_DURATION = 5.0; // 5 seconds
const DOUBLE_GUNS_DURATION = 5.0; // 5 seconds

const BASE_BULLET_SPEED = 430;
const RAPID_BULLET_SPEED_BONUS = 220;
const FIREBALL_SPEED = 240;
const POWER_CHARGE_MAX = 7;

const MIN_AIM_ANGLE = -Math.PI + 0.24;
const MAX_AIM_ANGLE = -0.24;

const BEST_SCORE_STORAGE_KEY = 'centipide_best_score_v1';

function clampAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  // If user points slightly downward, reflect/clamp cleanly to nearest horizontal edge
  if (a > 0 && a < Math.PI / 2) return MAX_AIM_ANGLE;
  if (a >= Math.PI / 2) return MIN_AIM_ANGLE;
  if (a < MIN_AIM_ANGLE) return MIN_AIM_ANGLE;
  if (a > MAX_AIM_ANGLE) return MAX_AIM_ANGLE;
  return a;
}

/** Shortest segment-to-point distance squared for reliable bullet collision detection. */
function distToSegmentSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = px - x1;
    const ey = py - y1;
    return ex * ex + ey * ey;
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

export class CentipideGameEngine {
  public screen: GameScreenState = 'TITLE_MENU';
  public score = 0;
  public bestScore = 0;
  public segmentsDestroyed = 0;
  public powerCharge = 0; // 0..7
  public rapidFireTimer = 0;
  public doubleGunsTimer = 0;
  public isFiring = false;

  public segments: CentipedeSegment[] = [];
  public rightGun: GunState;
  public leftGun: GunState | null = null;
  public bullets: Bullet[] = [];
  public fireballs: Fireball[] = [];
  public particles: Particle[] = [];
  public explosions: ExplosionEffect[] = [];
  public floatingScores: FloatingScore[] = [];

  private nextId = 1;
  private totalSpawned = 0;
  private elapsedTime = 0;
  private settings: GameSettings;

  constructor(settings: GameSettings) {
    this.settings = settings;
    try {
      const saved = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
      if (saved) this.bestScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      this.bestScore = 0;
    }

    this.rightGun = this.createGun('right', RIGHT_GUN_X, -Math.PI / 2 - 0.14);
    this.initDemoScene();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    soundEngine.setEnabled(settings.soundEnabled);
  }

  public resetBestScore(): void {
    this.bestScore = 0;
    try {
      localStorage.removeItem(BEST_SCORE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  private createGun(id: 'right' | 'left', x: number, initialAngle: number): GunState {
    return {
      id,
      x,
      y: GUN_Y,
      angle: initialAngle,
      targetAngle: initialAngle,
      recoil: 0,
      muzzleFlash: 0,
      fireTimer: 0.08,
      spawnAnim: id === 'left' ? 0.01 : 1,
    };
  }

  private createSegment(s: number, isHead: boolean): CentipedeSegment {
    const spawnIndex = this.totalSpawned++;
    // Start at random 7-15 and steadily increase durability numbers as the game progresses
    const minDurability = 7 + Math.floor(spawnIndex / 8);
    const maxDurability = 15 + Math.floor(spawnIndex / 5);
    const durability =
      minDurability + Math.floor(Math.random() * (maxDurability - minDurability + 1));
    const pt = getPathPoint(s);
    return {
      id: this.nextId++,
      isHead,
      s,
      shiftRemaining: 0,
      durability,
      maxDurability: durability,
      hitFlash: 0,
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
    };
  }

  private initCentipede(): void {
    this.segments = [];
    this.totalSpawned = 0;
    for (let i = 0; i < INITIAL_SEGMENTS; i++) {
      const s = INITIAL_HEAD_S - i;
      this.segments.push(this.createSegment(s, i === 0));
    }
  }

  /** Populates an idle animated centipede for the title backdrop. */
  public initDemoScene(): void {
    this.screen = 'TITLE_MENU';
    this.initCentipede();
    this.bullets = [];
    this.fireballs = [];
    this.particles = [];
    this.explosions = [];
    this.floatingScores = [];
    this.rightGun = this.createGun('right', RIGHT_GUN_X, -Math.PI / 2 - 0.15);
    this.leftGun = null;
    this.powerCharge = 0;
    this.rapidFireTimer = 0;
    this.doubleGunsTimer = 0;
    this.isFiring = false;
  }

  public startNewGame(): void {
    this.screen = 'PLAYING';
    this.score = 0;
    this.segmentsDestroyed = 0;
    this.powerCharge = 0;
    this.rapidFireTimer = 0;
    this.doubleGunsTimer = 0;
    this.isFiring = false;

    this.bullets = [];
    this.fireballs = [];
    this.particles = [];
    this.explosions = [];
    this.floatingScores = [];

    this.rightGun = this.createGun('right', RIGHT_GUN_X, -Math.PI / 2 - 0.12);
    this.leftGun = null;

    this.initCentipede();
  }

  public setFiring(firing: boolean): void {
    this.isFiring = this.screen === 'PLAYING' ? firing : false;
  }

  public aimGunToward(gunId: 'right' | 'left', canvasX: number, canvasY: number): void {
    const gun = gunId === 'right' ? this.rightGun : this.leftGun;
    if (!gun) return;

    const dx = canvasX - gun.x;
    // If finger is near or below gun level, treat y as slightly above gun so lateral dragging aims smoothly
    const effectiveY = Math.min(canvasY, gun.y - 24);
    const dy = effectiveY - gun.y;
    const desired = clampAngle(Math.atan2(dy, dx));
    gun.targetAngle = desired;
  }

  public activatePowerUp(type: PowerUpType): boolean {
    if (this.screen !== 'PLAYING') return false;
    if (this.powerCharge < POWER_CHARGE_MAX) return false;

    // Immediately consume charge and empty power bar
    this.powerCharge = 0;
    soundEngine.playPowerUpActivate();

    if (type === 'FIREBALL') {
      const gun = this.rightGun;
      const muzzleDist = 28;
      const fx = gun.x + Math.cos(gun.angle) * muzzleDist;
      const fy = gun.y + Math.sin(gun.angle) * muzzleDist;
      this.fireballs.push({
        id: this.nextId++,
        x: fx,
        y: fy,
        vx: Math.cos(gun.angle) * FIREBALL_SPEED,
        vy: Math.sin(gun.angle) * FIREBALL_SPEED,
        angle: gun.angle,
        radius: 14,
        age: 0,
        hitSegmentIds: new Set<number>(),
      });
      gun.recoil = 5;
      gun.muzzleFlash = 0.12;
      soundEngine.playFireballLaunch();
      this.spawnBurst(fx, fy, '#f97316', 10, 90);
      return true;
    }

    if (type === 'RAPID_FIRE') {
      this.rapidFireTimer = RAPID_FIRE_DURATION;
      this.spawnBurst(this.rightGun.x, this.rightGun.y, '#facc15', 10, 80);
      if (this.leftGun) {
        this.spawnBurst(this.leftGun.x, this.leftGun.y, '#facc15', 10, 80);
      }
      return true;
    }

    if (type === 'DOUBLE_GUNS') {
      this.doubleGunsTimer = DOUBLE_GUNS_DURATION;
      if (!this.leftGun) {
        this.leftGun = this.createGun('left', LEFT_GUN_X, -Math.PI / 2 + 0.18);
      } else {
        this.leftGun.spawnAnim = 0.01;
      }
      this.spawnBurst(LEFT_GUN_X, GUN_Y, '#38bdf8', 14, 100);
      return true;
    }

    return false;
  }

  public getSnapshot(): GameSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      segmentsRemaining: this.segments.length,
      totalSegments: this.totalSpawned,
      segmentsDestroyed: this.segmentsDestroyed,
      powerCharge: this.powerCharge,
      rapidFireTimer: this.rapidFireTimer,
      doubleGunsTimer: this.doubleGunsTimer,
      isShifting: this.segments.some((s) => s.shiftRemaining > 0),
      isFiring: this.isFiring,
    };
  }

  public update(rawDt: number): void {
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    this.elapsedTime += dt;

    if (this.screen === 'TITLE_MENU') {
      // Gentle idle animation on title screen
      this.rightGun.angle = -Math.PI / 2 + Math.sin(this.elapsedTime * 1.1) * 0.35;
      for (const seg of this.segments) {
        seg.s += CENTIPEDE_SPEED_BLOCKS_PER_SEC * 0.55 * dt;
        if (seg.s > 35) seg.s -= 45;
        const pt = getPathPoint(seg.s);
        seg.x = pt.x;
        seg.y = pt.y;
        seg.angle = pt.angle;
      }
      return;
    }

    // Update particles, explosions, floating text even after game over/victory
    this.updateEffects(dt);

    if (this.screen !== 'PLAYING') {
      return;
    }

    // 1. Update power-up durations
    if (this.rapidFireTimer > 0) {
      this.rapidFireTimer = Math.max(0, this.rapidFireTimer - dt);
    }
    if (this.doubleGunsTimer > 0) {
      this.doubleGunsTimer = Math.max(0, this.doubleGunsTimer - dt);
      if (this.doubleGunsTimer <= 0) {
        if (this.leftGun) {
          this.spawnBurst(this.leftGun.x, this.leftGun.y, '#38bdf8', 10, 75);
        }
        this.leftGun = null;
      }
    }

    // 2. Update guns (smooth rotation + automatic continuous firing)
    this.updateGun(this.rightGun, dt);
    if (this.leftGun) {
      if (this.leftGun.spawnAnim < 1) {
        this.leftGun.spawnAnim = Math.min(1, this.leftGun.spawnAnim + dt * 4);
      }
      this.updateGun(this.leftGun, dt);
    }

    // 3. Update centipede (either executing backward-shift OR normal 0.75 blocks/sec advance)
    this.updateCentipede(dt);

    // 4. Update bullets & check collisions with centipede segments
    this.updateBullets(dt);

    // 5. Update giant fireballs & destroy every segment in path
    this.updateFireballs(dt);

    // 6. Check game-over condition (infinite centipede keeps advancing until breach)
    const head = this.segments[0];
    if (head && head.s >= DANGER_S && head.shiftRemaining <= 0) {
      this.triggerGameOver();
    }
  }

  private getCurrentFireRate(isRapid: boolean): number {
    // Base rate starts at 6/sec and ramps gently with progression
    const progressiveRate = Math.min(11.0, BASE_FIRE_RATE + this.segmentsDestroyed * 0.045);
    return isRapid ? progressiveRate * RAPID_FIRE_MULTIPLIER : progressiveRate;
  }

  private getCurrentBulletSpeed(isRapid: boolean): number {
    // Bullet speed starts at 430 px/s and increases steadily as the game progresses
    const progressiveSpeed = Math.min(720, BASE_BULLET_SPEED + this.segmentsDestroyed * 2.8);
    return isRapid ? progressiveSpeed + RAPID_BULLET_SPEED_BONUS : progressiveSpeed;
  }

  private updateGun(gun: GunState, dt: number): void {
    // Smooth barrel aiming
    const turnSpeed = 14 * this.settings.aimSensitivity;
    const diff = gun.targetAngle - gun.angle;
    if (Math.abs(diff) <= turnSpeed * dt) {
      gun.angle = gun.targetAngle;
    } else {
      gun.angle += Math.sign(diff) * turnSpeed * dt;
    }

    // Decay recoil & muzzle flash
    if (gun.recoil > 0) {
      gun.recoil = Math.max(0, gun.recoil - dt * 28);
    }
    if (gun.muzzleFlash > 0) {
      gun.muzzleFlash = Math.max(0, gun.muzzleFlash - dt);
    }

    // Manual hold-to-shoot control (only shoots while Shoot button / Spacebar is held)
    const isRapid = this.rapidFireTimer > 0;
    const fireRate = this.getCurrentFireRate(isRapid);
    const fireInterval = 1 / fireRate;

    if (this.isFiring) {
      gun.fireTimer -= dt;
      while (gun.fireTimer <= 0) {
        gun.fireTimer += fireInterval;
        this.fireBulletFromGun(gun, isRapid);
      }
    } else {
      // Allow instant first shot as soon as the player presses and holds Shoot
      gun.fireTimer = Math.max(0, gun.fireTimer - dt);
    }
  }

  private fireBulletFromGun(gun: GunState, isRapid: boolean): void {
    const speed = this.getCurrentBulletSpeed(isRapid);
    const muzzleDist = 30;
    const bx = gun.x + Math.cos(gun.angle) * muzzleDist;
    const by = gun.y + Math.sin(gun.angle) * muzzleDist;

    this.bullets.push({
      id: this.nextId++,
      x: bx,
      y: by,
      vx: Math.cos(gun.angle) * speed,
      vy: Math.sin(gun.angle) * speed,
      angle: gun.angle,
      isRapid,
    });

    gun.recoil = isRapid ? 2.5 : 3.0;
    gun.muzzleFlash = 0.045;
    soundEngine.playShoot(isRapid);
  }

  private updateCentipede(dt: number): void {
    // Ensure infinite centipede never runs out of segments emerging from the top-left tunnel
    if (this.segments.length === 0) {
      this.segments.push(this.createSegment(-0.5, true));
    }
    while (this.segments[this.segments.length - 1].s > -4.0) {
      const tail = this.segments[this.segments.length - 1];
      this.segments.push(this.createSegment(tail.s - 1.0, false));
    }

    let anyShifting = false;
    for (const seg of this.segments) {
      if (seg.hitFlash > 0) {
        seg.hitFlash = Math.max(0, seg.hitFlash - dt);
      }
      if (seg.shiftRemaining > 0) {
        anyShifting = true;
      }
    }

    if (anyShifting) {
      // Only the head and segments BEFORE the destroyed segment shift backwards;
      // segments AFTER have shiftRemaining === 0 and stay 100% stationary!
      for (const seg of this.segments) {
        if (seg.shiftRemaining > 0) {
          const step = Math.min(seg.shiftRemaining, SHIFT_BLOCKS_PER_SEC * dt);
          seg.s -= step;
          seg.shiftRemaining -= step;
        }
      }
    } else {
      // Normal continuous movement: exact 0.75 blocks/sec
      const advance = CENTIPEDE_SPEED_BLOCKS_PER_SEC * dt;
      for (const seg of this.segments) {
        seg.s += advance;
      }
    }

    // Update cached pixel coordinates & facing angle
    for (const seg of this.segments) {
      const pt = getPathPoint(seg.s);
      seg.x = pt.x;
      seg.y = pt.y;
      seg.angle = pt.angle;
    }
  }

  private updateBullets(dt: number): void {
    const hitRadius = 11.5;
    const hitRadiusSq = hitRadius * hitRadius;
    const remainingBullets: Bullet[] = [];

    for (const b of this.bullets) {
      const prevX = b.x;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Discard bullets exiting playfield
      if (
        b.x < PLAYFIELD_LEFT - 8 ||
        b.x > PLAYFIELD_RIGHT + 8 ||
        b.y < PLAYFIELD_TOP - 8 ||
        b.y > CANVAS_HEIGHT
      ) {
        continue;
      }

      // Find closest colliding segment along swept path
      let hitIndex = -1;
      let bestDistSq = hitRadiusSq;

      for (let i = 0; i < this.segments.length; i++) {
        const seg = this.segments[i];
        // Ignore segments still inside off-screen tunnel
        if (seg.x < PLAYFIELD_LEFT + 3) continue;

        const dSq = distToSegmentSq(seg.x, seg.y, prevX, prevY, b.x, b.y);
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          hitIndex = i;
        }
      }

      if (hitIndex !== -1) {
        this.damageSegment(hitIndex, b.x, b.y);
      } else {
        remainingBullets.push(b);
      }
    }

    this.bullets = remainingBullets;
  }

  private updateFireballs(dt: number): void {
    const remaining: Fireball[] = [];

    for (const fb of this.fireballs) {
      const prevX = fb.x;
      const prevY = fb.y;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.age += dt;

      // Spawn trailing flame embers
      if (Math.random() < 0.75) {
        const colors = ['#fef08a', '#f97316', '#dc2626'];
        this.particles.push({
          x: fb.x + (Math.random() - 0.5) * 12,
          y: fb.y + (Math.random() - 0.5) * 12,
          vx: -fb.vx * 0.15 + (Math.random() - 0.5) * 30,
          vy: -fb.vy * 0.15 + (Math.random() - 0.5) * 30,
          size: Math.random() < 0.5 ? 3 : 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0.28,
          maxLife: 0.28,
        });
      }

      // Check collision with EVERY segment along path (destroy immediately, never stop!)
      const combinedR = fb.radius + 10;
      const combinedRSq = combinedR * combinedR;

      // Collect IDs of segments hit this frame first so destroying them doesn't skip indices
      const hitIds: number[] = [];
      for (const seg of this.segments) {
        if (seg.x < PLAYFIELD_LEFT + 2) continue;
        if (fb.hitSegmentIds.has(seg.id)) continue;
        const dSq = distToSegmentSq(seg.x, seg.y, prevX, prevY, fb.x, fb.y);
        if (dSq <= combinedRSq) {
          hitIds.push(seg.id);
          fb.hitSegmentIds.add(seg.id);
        }
      }

      for (const segId of hitIds) {
        const idx = this.segments.findIndex((s) => s.id === segId);
        if (idx !== -1) {
          this.destroySegmentAt(idx, true);
        }
      }

      // Continue travelling until exiting playable area
      const outOfBounds =
        fb.x < PLAYFIELD_LEFT - 20 ||
        fb.x > PLAYFIELD_RIGHT + 20 ||
        fb.y < PLAYFIELD_TOP - 24;

      if (!outOfBounds) {
        remaining.push(fb);
      }
    }

    this.fireballs = remaining;
  }

  private damageSegment(index: number, impactX: number, impactY: number): void {
    const seg = this.segments[index];
    if (!seg) return;

    seg.durability -= 1;
    seg.hitFlash = 0.08;
    this.score += 10;

    if (seg.durability <= 0) {
      this.destroySegmentAt(index, false);
    } else {
      soundEngine.playBulletImpact();
      this.spawnBurst(impactX, impactY, '#fde047', 3, 55);
    }
  }

  /**
   * Completely destroys the segment at `index` and triggers the EXACT
   * backward-shifting mechanic:
   * - Head and all segments BEFORE `index` shift backwards by 1 slot.
   * - Segments AFTER `index` remain completely stationary.
   */
  private destroySegmentAt(index: number, byFireball: boolean): void {
    const destroyed = this.segments[index];
    if (!destroyed) return;

    // Remove the destroyed segment
    this.segments.splice(index, 1);

    // If the head itself was destroyed and segments remain, promote new leading segment to head
    if (destroyed.isHead && this.segments.length > 0) {
      this.segments[0].isHead = true;
    }

    // Apply backward shift ONLY to segments located BEFORE the destroyed segment
    for (let i = 0; i < index; i++) {
      this.segments[i].shiftRemaining += 1.0;
    }

    // Progression: +1 per completely destroyed segment
    this.segmentsDestroyed += 1;
    const pts = byFireball ? 120 : 100;
    this.score += pts;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }

    if (this.powerCharge < POWER_CHARGE_MAX) {
      this.powerCharge += 1;
      if (this.powerCharge === POWER_CHARGE_MAX) {
        soundEngine.playBarReady();
      }
    }

    // Effects & SFX
    this.explosions.push({
      x: destroyed.x,
      y: destroyed.y,
      age: 0,
      duration: byFireball ? 0.36 : 0.28,
      scale: byFireball ? 1.35 : 1.0,
      isFireball: byFireball,
    });

    this.spawnBurst(
      destroyed.x,
      destroyed.y,
      byFireball ? '#f97316' : '#4ade80',
      byFireball ? 14 : 10,
      110
    );
    this.spawnBurst(destroyed.x, destroyed.y, byFireball ? '#fde047' : '#f97316', 5, 80);

    this.floatingScores.push({
      x: destroyed.x,
      y: destroyed.y - 6,
      text: `+${pts}`,
      color: byFireball ? '#fdba74' : '#fef08a',
      life: 0.65,
      maxLife: 0.65,
    });

    if (byFireball) {
      soundEngine.playExplosion();
    } else {
      soundEngine.playSegmentDestroy();
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: Math.random() < 0.45 ? 3 : 2,
        color,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.45,
      });
    }
  }

  private updateEffects(dt: number): void {
    this.explosions = this.explosions.filter((e) => {
      e.age += dt;
      return e.age < e.duration;
    });

    this.particles = this.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      return p.life > 0;
    });

    this.floatingScores = this.floatingScores.filter((fs) => {
      fs.y -= 18 * dt;
      fs.life -= dt;
      return fs.life > 0;
    });
  }

  private triggerGameOver(): void {
    this.screen = 'GAME_OVER';
    this.isFiring = false;
    soundEngine.playGameOver();
  }

  private triggerVictory(): void {
    this.screen = 'VICTORY';
    this.score += 500;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    soundEngine.playVictory();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;

    // 1. Nokia Diamond Rush carved temple background
    drawBackground(ctx, this.elapsedTime);

    // 2. Subtle aim sight dots if enabled in settings during active play
    if (this.screen === 'PLAYING' && this.settings.showAimGuide) {
      drawAimGuide(ctx, this.rightGun);
      if (this.leftGun) drawAimGuide(ctx, this.leftGun);
    }

    // 3. Centipede enemy
    drawCentipede(ctx, this.segments, this.elapsedTime);

    // 4. Projectiles
    drawBullets(ctx, this.bullets);
    drawFireballs(ctx, this.fireballs);

    // 5. Realistic pixelated machine gun(s)
    const isRapid = this.rapidFireTimer > 0;
    if (this.leftGun) {
      drawMachineGun(ctx, this.leftGun, isRapid, this.elapsedTime);
    }
    drawMachineGun(ctx, this.rightGun, isRapid, this.elapsedTime);

    // 6. Explosions, pixel debris, and floating score popups
    drawExplosionsAndParticles(ctx, this.explosions, this.particles, this.floatingScores);

    // 7. Subtle pixel flash border during Rapid Fire
    if (this.screen === 'PLAYING' && isRapid) {
      const blink = Math.floor(this.elapsedTime * 10) % 2 === 0;
      ctx.strokeStyle = blink ? 'rgba(250, 204, 21, 0.55)' : 'rgba(249, 115, 22, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(PLAYFIELD_LEFT + 1, PLAYFIELD_TOP + 1, PLAYFIELD_RIGHT - PLAYFIELD_LEFT - 2, CANVAS_HEIGHT - PLAYFIELD_TOP - 2);
    }
  }
}

export { CANVAS_WIDTH, CANVAS_HEIGHT };
