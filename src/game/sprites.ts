import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GUN_Y,
  LEFT_GUN_X,
  PLAYFIELD_BOTTOM,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  PLAYFIELD_TOP,
  PLAYFIELD_WIDTH,
  RIGHT_GUN_X,
  TILE_SIZE,
  GRID_COLS,
  GRID_ROWS,
} from './path';
import type {
  Bullet,
  CentipedeSegment,
  ExplosionEffect,
  Fireball,
  FloatingScore,
  GunState,
  Particle,
} from './types';

// Crisp 5x7 pixel bitmap font for digits 0-9 (guaranteed uniform pixel grid)
const DIGIT_PATTERNS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
};

function drawOutlinedPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  fillColor = '#fef9c3',
  outlineColor = '#090b10'
): void {
  const charW = 5;
  const charH = 7;
  const spacing = 1;
  const totalW = text.length * charW + (text.length - 1) * spacing;
  const startX = Math.round(centerX - totalW / 2);
  const startY = Math.round(centerY - charH / 2);

  // Pass 1: 1px pixel outline
  ctx.fillStyle = outlineColor;
  for (let c = 0; c < text.length; c++) {
    const pattern = DIGIT_PATTERNS[text[c]];
    if (!pattern) continue;
    const ox = startX + c * (charW + spacing);
    for (let r = 0; r < charH; r++) {
      for (let col = 0; col < charW; col++) {
        if (pattern[r][col] === '1') {
          ctx.fillRect(ox + col - 1, startY + r, 3, 1);
          ctx.fillRect(ox + col, startY + r - 1, 1, 3);
        }
      }
    }
  }

  // Pass 2: Crisp foreground pixels
  ctx.fillStyle = fillColor;
  for (let c = 0; c < text.length; c++) {
    const pattern = DIGIT_PATTERNS[text[c]];
    if (!pattern) continue;
    const ox = startX + c * (charW + spacing);
    for (let r = 0; r < charH; r++) {
      for (let col = 0; col < charW; col++) {
        if (pattern[r][col] === '1') {
          ctx.fillRect(ox + col, startY + r, 1, 1);
        }
      }
    }
  }
}

function drawPixelDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  light: string,
  mid: string,
  dark: string
): void {
  ctx.fillStyle = '#090b10';
  ctx.fillRect(x, y - 1, 5, 7);
  ctx.fillRect(x - 1, y + 1, 7, 3);
  ctx.fillStyle = mid;
  ctx.fillRect(x + 1, y, 3, 5);
  ctx.fillRect(x, y + 1, 5, 3);
  ctx.fillStyle = light;
  ctx.fillRect(x + 1, y + 1, 2, 2);
  ctx.fillStyle = dark;
  ctx.fillRect(x + 2, y + 3, 2, 2);
}

function drawSandstoneBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mossyTop = false
): void {
  // Deep mortar outline
  ctx.fillStyle = '#261f12';
  ctx.fillRect(x, y, w, h);
  // Warm weathered Angkor sandstone body
  ctx.fillStyle = '#a89668';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  // Sunlit top-left sandstone bevel (pale tan from Diamond Rush screenshot)
  ctx.fillStyle = '#d4c598';
  ctx.fillRect(x + 1, y + 1, w - 3, 2);
  ctx.fillRect(x + 1, y + 1, 2, h - 3);
  // Shaded bottom-right edge
  ctx.fillStyle = '#6e5e3c';
  ctx.fillRect(x + 2, y + h - 2, w - 3, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 3);
  // Subtle stone pitting
  ctx.fillStyle = '#85744b';
  ctx.fillRect(x + Math.floor(w * 0.45), y + Math.floor(h * 0.5), 2, 1);

  if (mossyTop) {
    ctx.fillStyle = '#4d7c2b';
    ctx.fillRect(x + 2, y + 1, w - 5, 2);
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(x + 3, y + 1, 3, 1);
  }
}

let cachedBackground: HTMLCanvasElement | null = null;

function createPixelBackground(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Deep jungle temple shadow base
  ctx.fillStyle = '#072719';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. PLAYFIELD FLOOR: Iconic Nokia Diamond Rush emerald leafy vine-carpet tiles
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const tx = PLAYFIELD_LEFT + col * TILE_SIZE;
      const ty = PLAYFIELD_TOP + row * TILE_SIZE;
      const isDangerRow = row === GRID_ROWS - 1;

      if (isDangerRow) {
        // Breach threshold warning stone slabs
        const checker = (row + col) % 2 === 0;
        ctx.fillStyle = checker ? '#2d1414' : '#240f0f';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#4a1d1d';
        ctx.fillRect(tx, ty, TILE_SIZE - 1, 1);
        ctx.fillRect(tx, ty, 1, TILE_SIZE - 1);
        ctx.fillStyle = '#140707';
        ctx.fillRect(tx, ty + TILE_SIZE - 1, TILE_SIZE, 1);
        ctx.fillRect(tx + TILE_SIZE - 1, ty, 1, TILE_SIZE);

        ctx.fillStyle = '#991b1b';
        ctx.fillRect(tx + 4, ty + 4, 5, 2);
        ctx.fillRect(tx + 15, ty + 4, 5, 2);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(tx + 5, ty + 4, 3, 1);
        ctx.fillRect(tx + 16, ty + 4, 3, 1);
        ctx.fillStyle = '#451212';
        ctx.fillRect(tx + 9, ty + 10, 6, 6);
        continue;
      }

      // Deep emerald jungle-vine ground (kept deep enough so bright green centipede pops clearly!)
      ctx.fillStyle = '#073624';
      ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

      // Horizontal swirling leafy vine motif matching Diamond Rush floor tiles
      ctx.fillStyle = '#0c4d33';
      ctx.fillRect(tx + 1, ty + 4, TILE_SIZE - 2, 2);
      ctx.fillRect(tx + 1, ty + 12, TILE_SIZE - 2, 2);
      ctx.fillRect(tx + 1, ty + 20, TILE_SIZE - 2, 2);

      // Curved vine loops & leaves
      const offset = (row + col) % 2 === 0 ? 0 : 4;
      ctx.fillStyle = '#116945';
      // Top vine curl
      ctx.fillRect(tx + 3 + offset, ty + 2, 6, 2);
      ctx.fillRect(tx + 13 - offset, ty + 6, 6, 2);
      // Mid vine curl
      ctx.fillRect(tx + 11 - offset, ty + 10, 7, 2);
      ctx.fillRect(tx + 2 + offset, ty + 14, 7, 2);
      // Bottom vine curl
      ctx.fillRect(tx + 4 + offset, ty + 18, 6, 2);
      ctx.fillRect(tx + 14 - offset, ty + 21, 5, 2);

      // Crisp leaf tip highlights
      ctx.fillStyle = '#198759';
      ctx.fillRect(tx + 5 + offset, ty + 2, 2, 1);
      ctx.fillRect(tx + 13 - offset, ty + 10, 2, 1);
      ctx.fillRect(tx + 4 + offset, ty + 18, 2, 1);

      // Subtle dark tile grid crease
      ctx.fillStyle = '#042619';
      ctx.fillRect(tx, ty + TILE_SIZE - 1, TILE_SIZE, 1);
      ctx.fillRect(tx + TILE_SIZE - 1, ty, 1, TILE_SIZE);
    }
  }

  // Danger threshold line separating Row 10 and Row 11
  const dangerY = PLAYFIELD_BOTTOM - TILE_SIZE;
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(PLAYFIELD_LEFT, dangerY - 1, PLAYFIELD_WIDTH, 2);
  for (let x = PLAYFIELD_LEFT; x < PLAYFIELD_RIGHT; x += 8) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x, dangerY - 1, 4, 1);
  }

  // 2. TOP ANGKOR COLONNADE & TWISTED BANYAN TREE ROOTS
  // Deep recessed background temple pillars along top frieze
  ctx.fillStyle = '#1d180f';
  ctx.fillRect(0, 0, CANVAS_WIDTH, PLAYFIELD_TOP);
  for (let x = 6; x < CANVAS_WIDTH; x += 14) {
    ctx.fillStyle = '#4f432b';
    ctx.fillRect(x, 0, 6, PLAYFIELD_TOP - 8);
    ctx.fillStyle = '#736241';
    ctx.fillRect(x + 1, 0, 2, PLAYFIELD_TOP - 8);
  }

  // Warm sandstone brick ledge across the top of the playfield
  for (let x = 0; x < CANVAS_WIDTH; x += 16) {
    drawSandstoneBrick(ctx, x, PLAYFIELD_TOP - 10, 16, 10, x % 32 === 0);
  }

  // Twisted pale-ochre banyan tree roots draping down from top-left and top-right (signature screenshot detail!)
  const drawRootBranch = (rx: number, ry: number, w: number, h: number) => {
    ctx.fillStyle = '#3b2e19';
    ctx.fillRect(rx - 1, ry, w + 2, h);
    ctx.fillStyle = '#8f794d';
    ctx.fillRect(rx, ry, w, h);
    ctx.fillStyle = '#bfa673';
    ctx.fillRect(rx, ry, Math.max(1, w - 1), h);
  };
  // Top-left banyan root cluster
  drawRootBranch(24, 0, 6, 16);
  drawRootBranch(18, 12, 4, 14);
  drawRootBranch(29, 10, 3, 18);
  drawRootBranch(35, 0, 4, 21);
  drawRootBranch(44, 0, 3, 12);
  // Top-right banyan root cluster
  drawRootBranch(CANVAS_WIDTH - 48, 0, 4, 15);
  drawRootBranch(CANVAS_WIDTH - 40, 0, 5, 22);
  drawRootBranch(CANVAS_WIDTH - 32, 8, 3, 16);

  // 3. LEFT & RIGHT WEATHERED SANDSTONE BRICK WALLS
  for (let y = PLAYFIELD_TOP; y < PLAYFIELD_BOTTOM; y += 12) {
    const stagger = (y / 12) % 2 === 0;
    drawSandstoneBrick(ctx, 0, y, PLAYFIELD_LEFT, 12, stagger);
    drawSandstoneBrick(ctx, PLAYFIELD_RIGHT, y, CANVAS_WIDTH - PLAYFIELD_RIGHT, 12, !stagger);
  }

  // Sparkling embedded Diamond Rush gems in top corners
  drawPixelDiamond(ctx, 5, 4, '#bae6fd', '#38bdf8', '#0284c7');
  drawPixelDiamond(ctx, CANVAS_WIDTH - 10, 4, '#fecaca', '#ef4444', '#991b1b');

  // Top-left carved cave tunnel archway where the infinite centipede emerges
  ctx.fillStyle = '#060c08';
  ctx.fillRect(0, PLAYFIELD_TOP + 2, PLAYFIELD_LEFT + 3, TILE_SIZE - 4);
  ctx.fillStyle = '#bfa673';
  ctx.fillRect(PLAYFIELD_LEFT - 4, PLAYFIELD_TOP, 5, 3);
  ctx.fillRect(PLAYFIELD_LEFT - 4, PLAYFIELD_TOP + TILE_SIZE - 3, 5, 3);

  // 4. BOTTOM ANGKOR SANCTUARY & GUN BASTION
  ctx.fillStyle = '#1b160e';
  ctx.fillRect(0, PLAYFIELD_BOTTOM, CANVAS_WIDTH, CANVAS_HEIGHT - PLAYFIELD_BOTTOM);

  // Sandstone parapet wall blocks across top of bastion
  for (let x = 0; x < CANVAS_WIDTH; x += 18) {
    drawSandstoneBrick(ctx, x, PLAYFIELD_BOTTOM, 18, 12, x % 36 === 0);
  }

  // Recessed temple colonnade backdrop on bottom gun deck
  for (let x = 8; x < CANVAS_WIDTH; x += 16) {
    ctx.fillStyle = '#3b311f';
    ctx.fillRect(x, PLAYFIELD_BOTTOM + 12, 6, CANVAS_HEIGHT - PLAYFIELD_BOTTOM - 12);
    ctx.fillStyle = '#57482f';
    ctx.fillRect(x + 1, PLAYFIELD_BOTTOM + 12, 2, CANVAS_HEIGHT - PLAYFIELD_BOTTOM - 12);
  }

  // Sandstone floor slabs under guns
  for (let x = 0; x < CANVAS_WIDTH; x += 24) {
    drawSandstoneBrick(ctx, x, PLAYFIELD_BOTTOM + 12, 24, 30, false);
    drawSandstoneBrick(ctx, x, PLAYFIELD_BOTTOM + 42, 24, 32, false);
  }

  // Right Gun permanent bolted steel mount pad & Left Gun dormant sandstone socket
  drawTurretMountPad(ctx, RIGHT_GUN_X, GUN_Y, true);
  drawTurretMountPad(ctx, LEFT_GUN_X, GUN_Y, false);

  return canvas;
}

function drawTurretMountPad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  active: boolean
): void {
  const x = Math.round(cx - 18);
  const y = Math.round(cy - 18);
  ctx.fillStyle = '#140e09';
  ctx.fillRect(x, y, 36, 36);
  ctx.fillStyle = active ? '#383d47' : '#635336';
  ctx.fillRect(x + 2, y + 2, 32, 32);
  ctx.fillStyle = active ? '#586173' : '#8a754f';
  ctx.fillRect(x + 2, y + 2, 32, 2);
  ctx.fillRect(x + 2, y + 2, 2, 32);

  // Corner bronze bolts
  const boltColor = active ? '#f59e0b' : '#4a3d27';
  ctx.fillStyle = boltColor;
  ctx.fillRect(x + 4, y + 4, 2, 2);
  ctx.fillRect(x + 30, y + 4, 2, 2);
  ctx.fillRect(x + 4, y + 30, 2, 2);
  ctx.fillRect(x + 30, y + 30, 2, 2);
}

export function drawBackground(ctx: CanvasRenderingContext2D, _time: number): void {
  if (!cachedBackground) {
    cachedBackground = createPixelBackground();
  }
  ctx.drawImage(cachedBackground, 0, 0);
}

/**
 * Draws the realistic 16/32-bit pixelated top-down heavy machine gun.
 * Stationary heavy tripod/ammo deck + independently rotating detailed barrel assembly.
 */
export function drawMachineGun(
  ctx: CanvasRenderingContext2D,
  gun: GunState,
  isRapidFire: boolean,
  time: number
): void {
  const gx = Math.round(gun.x);
  const gy = Math.round(gun.y);

  // Double-gun spawn animation ring
  if (gun.spawnAnim > 0 && gun.spawnAnim < 1) {
    const r = Math.round((1 - gun.spawnAnim) * 24 + 6);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx - r, gy - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(gx - 14, gy - 14, 28, 28);
  }

  // 1. FIXED GUN BODY: Heavy tripod legs & olive steel ammo crate with brass belt
  // Tripod legs anchored into mount pad
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(gx - 15, gy + 7, 6, 7);
  ctx.fillRect(gx + 9, gy + 7, 6, 7);
  ctx.fillRect(gx - 3, gy + 9, 6, 8);

  ctx.fillStyle = '#475569';
  ctx.fillRect(gx - 14, gy + 8, 4, 5);
  ctx.fillRect(gx + 10, gy + 8, 4, 5);
  ctx.fillRect(gx - 2, gy + 10, 4, 6);

  // Olive-drab steel ammo box on the side with brass cartridge belt
  const boxX = gun.id === 'right' ? gx + 9 : gx - 18;
  const boxY = gy - 4;
  ctx.fillStyle = '#090b10';
  ctx.fillRect(boxX, boxY, 10, 12);
  ctx.fillStyle = '#3f6212';
  ctx.fillRect(boxX + 1, boxY + 1, 8, 10);
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(boxX + 1, boxY + 1, 8, 2);
  // Brass belt links feeding toward receiver
  const beltStartX = gun.id === 'right' ? gx + 4 : gx - 9;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#fde047';
    ctx.fillRect(beltStartX + i * 2, gy - 1, 1, 4);
  }

  // Heavy circular armored turret ring (fixed)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(gx - 11, gy - 11, 22, 22);
  ctx.fillStyle = '#334155';
  ctx.fillRect(gx - 10, gy - 10, 20, 20);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(gx - 9, gy - 9, 18, 2);
  ctx.fillRect(gx - 9, gy - 9, 2, 18);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(gx - 6, gy - 6, 12, 12);

  // Rapid fire golden heat aura around turret
  if (isRapidFire) {
    const pulse = Math.floor(time * 12) % 2 === 0;
    ctx.strokeStyle = pulse ? '#f59e0b' : '#fef08a';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx - 13, gy - 13, 26, 26);
  }

  // 2. ROTATING BARREL ASSEMBLY (pointing right along +X in local coords, rotated by gun.angle)
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(gun.angle);

  const recoilShift = -Math.round(gun.recoil);
  ctx.translate(recoilShift, 0);

  // Rear spade grips & stock plate (x: -11..-6)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-12, -5, 6, 10);
  ctx.fillStyle = '#451a03'; // Walnut/bakelite grip panels
  ctx.fillRect(-11, -4, 4, 3);
  ctx.fillRect(-11, 1, 4, 3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-7, -3, 2, 6);

  // Heavy machine gun receiver housing (x: -6..7, y: -5..5)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-6, -6, 14, 12);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-5, -5, 12, 10);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-5, -4, 11, 3); // Top feed cover highlight
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-3, -3, 7, 1); // Metallic specular ridge
  // Feed latch & ejection port
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(1, -2, 2, 4);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-1, 4, 3, 2); // Charging handle

  // Perforated cooling barrel shroud (x: 7..19, y: -4..4)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(7, -4, 13, 8);
  ctx.fillStyle = isRapidFire ? '#78350f' : '#334155';
  ctx.fillRect(8, -3, 11, 6);
  // Specular top rail & cooling vents
  ctx.fillStyle = isRapidFire ? '#f59e0b' : '#64748b';
  ctx.fillRect(8, -3, 11, 2);
  for (let vx = 9; vx <= 17; vx += 3) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(vx, -1, 2, 2);
  }

  // Heavy protruding rifled barrel & front sight (x: 19..28, y: -2..2)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(19, -3, 10, 6);
  ctx.fillStyle = '#475569';
  ctx.fillRect(20, -2, 8, 4);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(20, -2, 8, 1); // Steel shine

  // Slotted muzzle brake (x: 27..31, y: -3..3)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(27, -3, 5, 6);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, -2, 3, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(28, -2, 1, 4);
  ctx.fillRect(30, -2, 1, 4);

  // Muzzle flash sprite on shot
  if (gun.muzzleFlash > 0) {
    const mx = 32;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(mx, -4, 6, 8);
    ctx.fillRect(mx + 4, -2, 5, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(mx, -3, 5, 6);
    ctx.fillRect(mx + 3, -1, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx, -1, 3, 2);
  }

  ctx.restore();
}

/**
 * Draws the realistic 16/32-bit pixelated centipede (legs, armored segments, head, durability numbers).
 * Drawn tail-to-head so the head cleanly overlaps behind segments when turning corners.
 */
export function drawCentipede(
  ctx: CanvasRenderingContext2D,
  segments: CentipedeSegment[],
  time: number
): void {
  // Draw from tail to head so leading segments sit naturally above trailing ones
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    drawCentipedeSegment(ctx, seg, i, time);
  }
}

function drawCentipedeSegment(
  ctx: CanvasRenderingContext2D,
  seg: CentipedeSegment,
  index: number,
  time: number
): void {
  const cx = Math.round(seg.x);
  const cy = Math.round(seg.y);
  const isFlashing = seg.hitFlash > 0;

  // Clip off segments still deep inside the top-left entrance tunnel
  if (cx < PLAYFIELD_LEFT - TILE_SIZE * 0.5) return;

  ctx.save();
  ctx.translate(cx, cy);

  // Animated orange jointed legs (matching reference creature's orange bent limbs)
  const legPhase = Math.sin(time * 13 + index * 1.15);
  const legSwing = Math.round(legPhase * 2);

  ctx.save();
  ctx.rotate(seg.angle);

  // Draw prominent jointed orange legs on left (-Y) and right (+Y)
  const legXs = seg.isHead ? [-2] : [-4, 4];
  for (let l = 0; l < legXs.length; l++) {
    const lx = legXs[l];
    const swing = l % 2 === 0 ? legSwing : -legSwing;

    // Left orange jointed leg (-Y)
    ctx.fillStyle = '#431407';
    ctx.fillRect(lx - 2, -13, 4, 6);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(lx - 1, -12, 3, 5);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(lx - 1, -12, 2, 4);
    // Bent claw segment
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(lx - 3 + swing, -14, 4, 2);
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(lx - 2 + swing, -14, 2, 1);

    // Right orange jointed leg (+Y)
    ctx.fillStyle = '#431407';
    ctx.fillRect(lx - 2, 7, 4, 6);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(lx - 1, 7, 3, 5);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(lx - 1, 8, 2, 4);
    // Bent claw segment
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(lx - 3 - swing, 12, 4, 2);
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(lx - 2 - swing, 13, 2, 1);
  }

  if (seg.isHead) {
    // HEAD: Blocky green voxel-pixel head with twin orange horns, big red compound eyes & white fangs
    const bite = Math.floor(time * 8) % 2;

    // Twin curved orange brow horns extending backwards/outwards
    ctx.fillStyle = '#431407';
    ctx.fillRect(-10, -11, 7, 4);
    ctx.fillRect(-10, 7, 7, 4);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-9, -10, 6, 3);
    ctx.fillRect(-9, 7, 6, 3);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(-11, -12, 4, 2);
    ctx.fillRect(-11, 10, 4, 2);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(-11, -12, 2, 1);
    ctx.fillRect(-11, 11, 2, 1);

    // Blocky green voxel head frame (20x20)
    ctx.fillStyle = '#052e16';
    ctx.fillRect(-10, -10, 21, 20);
    ctx.fillStyle = isFlashing ? '#fef08a' : '#15803d';
    ctx.fillRect(-9, -9, 19, 18);
    ctx.fillStyle = isFlashing ? '#ffffff' : '#22c55e';
    ctx.fillRect(-8, -8, 17, 16);

    // Voxel bump highlight pixels on crown
    ctx.fillStyle = isFlashing ? '#ffffff' : '#4ade80';
    ctx.fillRect(-7, -7, 12, 4);
    ctx.fillRect(-6, -1, 4, 2);
    ctx.fillStyle = isFlashing ? '#ffffff' : '#86efac';
    ctx.fillRect(-5, -6, 2, 2);
    ctx.fillRect(-2, -7, 2, 2);
    ctx.fillRect(-5, 4, 2, 2);

    // Big faceted crimson-red compound eyes
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(0, -9, 7, 6);
    ctx.fillRect(0, 3, 7, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(1, -8, 5, 4);
    ctx.fillRect(1, 4, 5, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, -7, 3, 3);
    ctx.fillRect(2, 4, 3, 3);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(2, -7, 1, 1);
    ctx.fillRect(2, 5, 1, 1);

    // Dark crimson mouth cavity & jagged white fangs at front (+X)
    ctx.fillStyle = '#090b10';
    ctx.fillRect(7, -6, 5, 12);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(7, -5, 1, 10);
    // White fangs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8 + bite, -5, 3, 2);
    ctx.fillRect(8 + (1 - bite), -1, 3, 2);
    ctx.fillRect(8 + bite, 3, 3, 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8 + bite, -4, 1, 1);
    ctx.fillRect(8 + bite, 4, 1, 1);
  } else {
    // BODY SEGMENT: Green voxel-textured spherical armor matching reference image
    // Outer forest outline
    ctx.fillStyle = '#052e16';
    ctx.fillRect(-8, -10, 16, 20);
    ctx.fillRect(-10, -8, 20, 16);

    // Deep emerald shadow base
    ctx.fillStyle = isFlashing ? '#fef08a' : '#14532d';
    ctx.fillRect(-7, -9, 14, 18);
    ctx.fillRect(-9, -7, 18, 14);

    // Vibrant green sphere body
    ctx.fillStyle = isFlashing ? '#ffffff' : '#16a34a';
    ctx.fillRect(-6, -8, 12, 16);
    ctx.fillRect(-8, -6, 16, 12);

    // Bright lime dome & voxel-brick texture studs
    ctx.fillStyle = isFlashing ? '#ffffff' : '#22c55e';
    ctx.fillRect(-5, -7, 10, 12);
    ctx.fillRect(-7, -5, 14, 8);

    ctx.fillStyle = isFlashing ? '#ffffff' : '#4ade80';
    ctx.fillRect(-5, -6, 8, 4);
    ctx.fillRect(-6, -4, 4, 4);

    // Signature voxel-stud highlights
    if (!isFlashing) {
      ctx.fillStyle = '#86efac';
      ctx.fillRect(-4, -6, 2, 2);
      ctx.fillRect(0, -6, 2, 2);
      ctx.fillRect(-6, -2, 2, 2);
      ctx.fillRect(-2, -3, 2, 2);
      ctx.fillStyle = '#bef264';
      ctx.fillRect(-3, -5, 1, 1);
      // Subtle dark voxel crevices on lower-back edge
      ctx.fillStyle = '#14532d';
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(5, 1, 2, 2);
    }
  }

  ctx.restore();

  // Draw crisp upright durability number (not rotated upside down!) centered on segment
  const numColor = isFlashing ? '#052e16' : seg.isHead ? '#fef08a' : '#ffffff';
  drawOutlinedPixelText(ctx, String(seg.durability), 0, 0, numColor, '#052e16');

  ctx.restore();
}

export function drawBullets(ctx: CanvasRenderingContext2D, bullets: Bullet[]): void {
  for (const b of bullets) {
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    ctx.rotate(b.angle);

    if (b.isRapid) {
      // Rapid-fire superheated tracer round
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-7, -2, 12, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-6, -1, 10, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-1, -2, 5, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -1, 4, 2);
    } else {
      // Standard heavy brass tracer bullet
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-5, -2, 9, 4);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-4, -1, 4, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, -1, 4, 2);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(2, -1, 2, 2);
    }
    ctx.restore();
  }
}

export function drawFireballs(ctx: CanvasRenderingContext2D, fireballs: Fireball[]): void {
  for (const fb of fireballs) {
    const fx = Math.round(fb.x);
    const fy = Math.round(fb.y);
    const frame = Math.floor(fb.age * 16) % 2;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fb.angle);

    // Outer crimson/red pixelated flame aura & trailing flame tail
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-18 - frame * 2, -9, 14, 18);
    ctx.fillRect(-12, -14, 24, 28);
    ctx.fillRect(-14, -12, 28, 24);

    // Trailing flame tongues
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-22 + frame * 2, -6, 10, 12);
    ctx.fillRect(-26 - frame * 2, -3, 8, 6);

    // Middle fiery orange blaze
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-10, -11, 20, 22);
    ctx.fillRect(-12, -9, 24, 18);
    ctx.fillRect(-16, -5 + frame, 8, 10 - frame * 2);

    // Bright yellow inner core
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7, -8, 14, 16);
    ctx.fillRect(-9, -6, 18, 12);

    // White-hot pixel center
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-4, -5, 8, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -3, 5, 6);

    ctx.restore();
  }
}

export function drawExplosionsAndParticles(
  ctx: CanvasRenderingContext2D,
  explosions: ExplosionEffect[],
  particles: Particle[],
  floatingScores: FloatingScore[]
): void {
  for (const exp of explosions) {
    const t = exp.age / exp.duration;
    const ex = Math.round(exp.x);
    const ey = Math.round(exp.y);
    const r = Math.round((4 + t * 14) * exp.scale);

    // Pixel explosion starburst ring
    if (t < 0.45) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - Math.round(r * 0.45), ey - Math.round(r * 0.45), Math.round(r * 0.9), Math.round(r * 0.9));
    }
    if (t < 0.75) {
      ctx.fillStyle = exp.isFireball ? '#facc15' : '#fb923c';
      ctx.fillRect(ex - r, ey - 2, r * 2, 4);
      ctx.fillRect(ex - 2, ey - r, 4, r * 2);
    }
    ctx.fillStyle = exp.isFireball ? '#dc2626' : '#ef4444';
    const d = Math.round(r * 0.7);
    ctx.fillRect(ex - d, ey - d, 4, 4);
    ctx.fillRect(ex + d - 4, ey - d, 4, 4);
    ctx.fillRect(ex - d, ey + d - 4, 4, 4);
    ctx.fillRect(ex + d - 4, ey + d - 4, 4, 4);
  }

  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }

  for (const fs of floatingScores) {
    drawOutlinedPixelText(ctx, fs.text, fs.x, fs.y, fs.color, '#090b10');
  }
}

export function drawAimGuide(ctx: CanvasRenderingContext2D, gun: GunState): void {
  ctx.save();
  const cos = Math.cos(gun.angle);
  const sin = Math.sin(gun.angle);
  for (let d = 38; d <= 130; d += 14) {
    const px = Math.round(gun.x + cos * d);
    const py = Math.round(gun.y + sin * d);
    if (py < PLAYFIELD_TOP + 6) break;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.fillRect(px - 1, py - 1, 2, 2);
  }
  ctx.restore();
}
