export const TILE_SIZE = 24;
export const GRID_COLS = 10;
export const GRID_ROWS = 12; // Rows 0..10 active, Row 11 = breach / game over

export const WALL_WIDTH = 16;
export const TOP_HEADER_HEIGHT = 26;
export const PLAYFIELD_WIDTH = GRID_COLS * TILE_SIZE; // 240
export const PLAYFIELD_HEIGHT = GRID_ROWS * TILE_SIZE; // 288
export const GUN_DECK_HEIGHT = 74;

export const CANVAS_WIDTH = WALL_WIDTH * 2 + PLAYFIELD_WIDTH; // 272
export const CANVAS_HEIGHT = TOP_HEADER_HEIGHT + PLAYFIELD_HEIGHT + GUN_DECK_HEIGHT; // 388

export const PLAYFIELD_LEFT = WALL_WIDTH;
export const PLAYFIELD_RIGHT = WALL_WIDTH + PLAYFIELD_WIDTH;
export const PLAYFIELD_TOP = TOP_HEADER_HEIGHT;
export const PLAYFIELD_BOTTOM = TOP_HEADER_HEIGHT + PLAYFIELD_HEIGHT;

export const RIGHT_GUN_X = PLAYFIELD_LEFT + Math.round(PLAYFIELD_WIDTH * 0.74);
export const LEFT_GUN_X = PLAYFIELD_LEFT + Math.round(PLAYFIELD_WIDTH * 0.26);
export const GUN_Y = PLAYFIELD_BOTTOM + 40;

/**
 * Exact centipede speed mandated by spec:
 * 1.5 blocks every 2 seconds = 0.75 blocks per second (constant).
 */
export const CENTIPEDE_SPEED_BLOCKS_PER_SEC = 0.75;

/**
 * One row traverse has (GRID_COLS - 1) horizontal blocks + 1 vertical drop block = GRID_COLS blocks.
 * Row 0 goes left->right (col 0..9) from s = 0 to s = 9.
 * Drop to Row 1 is s = 9 to s = 10.
 * Row 1 goes right->left (col 9..0) from s = 10 to s = 19.
 * Drop to Row 2 is s = 19 to s = 20.
 */
export const BLOCKS_PER_ROW = GRID_COLS;

/**
 * When the centipede head enters the final row (Row GRID_ROWS - 1, right at the bottom boundary),
 * it has reached the bottom of the playfield -> GAME OVER.
 */
export const DANGER_S = (GRID_ROWS - 1) * BLOCKS_PER_ROW;

export interface PathPoint {
  x: number;
  y: number;
  angle: number;
  row: number;
  col: number;
}

/**
 * Maps a scalar path distance `s` (in grid blocks) to exact grid-aligned pixel coordinates
 * and facing direction angle (radians). Negative `s` smoothly extends left of (col 0, row 0)
 * inside the top-left stone tunnel entrance.
 */
export function getPathPoint(s: number): PathPoint {
  const half = TILE_SIZE / 2;

  if (s < 0) {
    return {
      x: PLAYFIELD_LEFT + half + s * TILE_SIZE,
      y: PLAYFIELD_TOP + half,
      angle: 0,
      row: 0,
      col: s,
    };
  }

  const rowIndex = Math.floor(s / BLOCKS_PER_ROW);
  const local = s - rowIndex * BLOCKS_PER_ROW;
  const goingRight = rowIndex % 2 === 0;
  const horizontalSpan = GRID_COLS - 1;

  if (local <= horizontalSpan) {
    const col = goingRight ? local : horizontalSpan - local;
    const x = PLAYFIELD_LEFT + half + col * TILE_SIZE;
    const y = PLAYFIELD_TOP + half + rowIndex * TILE_SIZE;
    return {
      x,
      y,
      angle: goingRight ? 0 : Math.PI,
      row: rowIndex,
      col,
    };
  }

  // Vertical transition down 1 row at the edge
  const dropProgress = local - horizontalSpan; // 0..1
  const edgeCol = goingRight ? horizontalSpan : 0;
  const x = PLAYFIELD_LEFT + half + edgeCol * TILE_SIZE;
  const y = PLAYFIELD_TOP + half + (rowIndex + dropProgress) * TILE_SIZE;

  return {
    x,
    y,
    angle: Math.PI / 2,
    row: rowIndex + dropProgress,
    col: edgeCol,
  };
}
