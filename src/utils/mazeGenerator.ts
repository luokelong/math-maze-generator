export type MathOperation = 'add' | 'subtract' | 'multiply';
export type MazeDifficulty = 'easy' | 'medium' | 'hard';
export type HintCount = 0 | 2 | 3;
export type MazePackCount = 1 | 2 | 3 | 4 | 5;

export interface GridCoord {
  row: number;
  col: number;
}

export interface MazeCell {
  row: number;
  col: number;
  type: 'cutout' | 'start' | 'end' | 'node';
  value: number | null;
  /** 0-based index along the winning solution path, or null for non-path cells */
  pathIndex: number | null;
}

export interface GeneratedMaze {
  mazeNumber: number;
  cols: number;
  rows: number;
  cutoutCols: number;
  cutoutRows: number;
  startArrow: GridCoord;
  endArrow: GridCoord;
  cells: MazeCell[][];
  pathCoords: GridCoord[];
  effectiveStart: number;
  endValue: number;
  ruleBadge: string;
  ruleSummary: string;
  sampleSequence: number[];
}

export interface MazeConfig {
  operation: MathOperation;
  stepValue: number;
  startNumber: number;
  difficulty: MazeDifficulty;
  seed: number;
}

export interface DifficultySpec {
  id: MazeDifficulty;
  label: string;
  gradeHint: string;
  cols: number;
  rows: number;
  cutoutCols: number;
  cutoutRows: number;
  minPathLen: number;
  targetPathLen: number;
  maxPathLen: number;
}

export const DIFFICULTY_SPECS: Record<MazeDifficulty, DifficultySpec> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    gradeHint: '7×8 grid',
    cols: 7,
    rows: 8,
    cutoutCols: 2,
    cutoutRows: 2,
    minPathLen: 14,
    targetPathLen: 18,
    maxPathLen: 22,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    gradeHint: '8×10 grid',
    cols: 8,
    rows: 10,
    cutoutCols: 2,
    cutoutRows: 2,
    minPathLen: 21,
    targetPathLen: 26,
    maxPathLen: 32,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    gradeHint: '9×11 grid',
    cols: 9,
    rows: 11,
    cutoutCols: 2,
    cutoutRows: 2,
    minPathLen: 28,
    targetPathLen: 34,
    maxPathLen: 42,
  },
};

const ORTHO_DIRS: ReadonlyArray<GridCoord> = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

/** Deterministic fast PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

function isCutout(row: number, col: number, cutoutRows: number, cutoutCols: number): boolean {
  return row < cutoutRows && col < cutoutCols;
}

function coordKey(row: number, col: number): number {
  return row * 32 + col;
}

/**
 * Checks whether `target` is reachable from `from` via cells that do not violate
 * the non-adjacent self-avoiding constraint.
 */
function canReachTarget(
  from: GridCoord,
  target: GridCoord,
  rows: number,
  cols: number,
  cutoutRows: number,
  cutoutCols: number,
  startArrow: GridCoord,
  endArrow: GridCoord,
  visited: Set<number>,
  blockedNearEndpoints: Set<number>
): boolean {
  const queue: GridCoord[] = [from];
  const seen = new Set<number>([coordKey(from.row, from.col)]);
  const targetKey = coordKey(target.row, target.col);

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head += 1;
    if (coordKey(cur.row, cur.col) === targetKey) {
      return true;
    }

    for (const d of ORTHO_DIRS) {
      const nr = cur.row + d.row;
      const nc = cur.col + d.col;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (isCutout(nr, nc, cutoutRows, cutoutCols)) continue;
      if (nr === startArrow.row && nc === startArrow.col) continue;
      if (nr === endArrow.row && nc === endArrow.col) continue;

      const nKey = coordKey(nr, nc);
      if (seen.has(nKey) || visited.has(nKey)) continue;
      if (nKey !== targetKey && blockedNearEndpoints.has(nKey)) continue;

      // Must not be orthogonally adjacent to any already-visited node other than `from`
      let touchesOldPath = false;
      for (const adj of ORTHO_DIRS) {
        const ar = nr + adj.row;
        const ac = nc + adj.col;
        const aKey = coordKey(ar, ac);
        if (visited.has(aKey) && !(ar === from.row && ac === from.col)) {
          touchesOldPath = true;
          break;
        }
      }
      if (touchesOldPath) continue;

      seen.add(nKey);
      queue.push({ row: nr, col: nc });
    }
  }
  return false;
}

function countTurns(path: GridCoord[]): number {
  let turns = 0;
  for (let i = 2; i < path.length; i += 1) {
    const dr1 = path[i - 1].row - path[i - 2].row;
    const dc1 = path[i - 1].col - path[i - 2].col;
    const dr2 = path[i].row - path[i - 1].row;
    const dc2 = path[i].col - path[i - 1].col;
    if (dr1 !== dr2 || dc1 !== dc2) {
      turns += 1;
    }
  }
  return turns;
}

/**
 * Deterministic fallback non-touching serpentine path guaranteed to exist on all
 * supported grid sizes (7x8, 8x10, 9x11) with a 2x2 top-left cutout.
 */
function buildFallbackPath(spec: DifficultySpec): GridCoord[] {
  const { rows, cols, cutoutCols } = spec;
  const path: GridCoord[] = [];
  const targetRow = rows - 2;
  const targetCol = cols - 2;

  // Start at (1, cutoutCols + 1), walk right to cols - 2
  for (let c = cutoutCols + 1; c <= cols - 2; c += 1) {
    path.push({ row: 1, col: c });
  }
  // Drop down to row 3
  path.push({ row: 2, col: cols - 2 });
  path.push({ row: 3, col: cols - 2 });

  // Serpentine back and forth with 1-row spacing so segments never touch
  let curRow = 3;
  let goingLeft = true;
  while (curRow + 2 <= targetRow) {
    if (goingLeft) {
      for (let c = cols - 3; c >= 1; c -= 1) {
        path.push({ row: curRow, col: c });
      }
      path.push({ row: curRow + 1, col: 1 });
      path.push({ row: curRow + 2, col: 1 });
    } else {
      for (let c = 2; c <= cols - 2; c += 1) {
        path.push({ row: curRow, col: c });
      }
      path.push({ row: curRow + 1, col: cols - 2 });
      path.push({ row: curRow + 2, col: cols - 2 });
    }
    curRow += 2;
    goingLeft = !goingLeft;
  }

  // Finish cleanly onto (targetRow, targetCol)
  const last = path[path.length - 1];
  if (last.row < targetRow) {
    for (let r = last.row + 1; r <= targetRow; r += 1) {
      path.push({ row: r, col: last.col });
    }
  }
  const endRowPt = path[path.length - 1];
  if (endRowPt.col < targetCol) {
    for (let c = endRowPt.col + 1; c <= targetCol; c += 1) {
      path.push({ row: targetRow, col: c });
    }
  } else if (endRowPt.col > targetCol) {
    for (let c = endRowPt.col - 1; c >= targetCol; c -= 1) {
      path.push({ row: targetRow, col: c });
    }
  }

  return path;
}

/**
 * Generates a winding, non-touching orthogonal path from (1, cutoutCols + 1)
 * to (rows - 2, cols - 2) using budgeted randomized backtracking.
 */
function generateWindingPath(spec: DifficultySpec, seed: number): GridCoord[] {
  const { rows, cols, cutoutRows, cutoutCols, minPathLen, targetPathLen, maxPathLen } = spec;
  const startArrow: GridCoord = { row: 1, col: cutoutCols };
  const firstNode: GridCoord = { row: 1, col: cutoutCols + 1 };
  const endArrow: GridCoord = { row: rows - 2, col: cols - 1 };
  const lastNode: GridCoord = { row: rows - 2, col: cols - 2 };
  const lastKey = coordKey(lastNode.row, lastNode.col);

  // Reserve immediate neighbors of Start Arrow (except firstNode) and Exit Arrow (except lastNode)
  // so no later/earlier path segment ever abuts the arrows and creates ambiguity.
  const blockedNearEndpoints = new Set<number>();
  for (const d of ORTHO_DIRS) {
    const sr = startArrow.row + d.row;
    const sc = startArrow.col + d.col;
    if (!(sr === firstNode.row && sc === firstNode.col)) {
      blockedNearEndpoints.add(coordKey(sr, sc));
    }
    const er = endArrow.row + d.row;
    const ec = endArrow.col + d.col;
    if (!(er === lastNode.row && ec === lastNode.col)) {
      blockedNearEndpoints.add(coordKey(er, ec));
    }
  }

  let bestPath: GridCoord[] | null = null;
  let bestScore = -Infinity;

  const attempts = 22;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const rng = createRng(seed + attempt * 7919 + 1337);
    const path: GridCoord[] = [firstNode];
    const visited = new Set<number>([coordKey(firstNode.row, firstNode.col)]);
    let stepBudget = 1600;
    let foundCandidate: GridCoord[] | null = null;

    const dfs = (cur: GridCoord): boolean => {
      if (stepBudget <= 0) return false;
      stepBudget -= 1;

      const curKey = coordKey(cur.row, cur.col);
      if (curKey === lastKey) {
        if (path.length >= minPathLen) {
          foundCandidate = path.slice();
          return true;
        }
        return false;
      }

      if (path.length >= maxPathLen) {
        return false;
      }

      // Collect legal next moves respecting non-touching self-avoidance
      const candidates: GridCoord[] = [];
      for (const d of ORTHO_DIRS) {
        const nr = cur.row + d.row;
        const nc = cur.col + d.col;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (isCutout(nr, nc, cutoutRows, cutoutCols)) continue;
        if (nr === startArrow.row && nc === startArrow.col) continue;
        if (nr === endArrow.row && nc === endArrow.col) continue;

        const nKey = coordKey(nr, nc);
        if (visited.has(nKey)) continue;
        if (nKey !== lastKey && blockedNearEndpoints.has(nKey)) continue;

        // Avoid reaching lastNode too early
        if (nKey === lastKey && path.length + 1 < minPathLen) continue;

        // Enforce non-touching: candidate must touch ONLY `cur` in `visited`
        let adjCount = 0;
        for (const a of ORTHO_DIRS) {
          if (visited.has(coordKey(nr + a.row, nc + a.col))) {
            adjCount += 1;
          }
        }
        if (adjCount !== 1) continue;

        candidates.push({ row: nr, col: nc });
      }

      if (candidates.length === 0) return false;

      // Shuffle with gentle bias: wander early, home in on lastNode once near target length
      shuffleInPlace(candidates, rng);
      if (path.length >= targetPathLen - 4) {
        candidates.sort((a, b) => {
          const da = Math.abs(a.row - lastNode.row) + Math.abs(a.col - lastNode.col);
          const db = Math.abs(b.row - lastNode.row) + Math.abs(b.col - lastNode.col);
          return da - db;
        });
      }

      for (const next of candidates) {
        const nextKey = coordKey(next.row, next.col);
        visited.add(nextKey);
        path.push(next);

        const stillReachable =
          nextKey === lastKey ||
          canReachTarget(
            next,
            lastNode,
            rows,
            cols,
            cutoutRows,
            cutoutCols,
            startArrow,
            endArrow,
            visited,
            blockedNearEndpoints
          );

        if (stillReachable && dfs(next)) {
          return true;
        }

        path.pop();
        visited.delete(nextKey);
      }
      return false;
    };

    dfs(firstNode);

    if (foundCandidate) {
      const candidatePath = foundCandidate as GridCoord[];
      const turns = countTurns(candidatePath);
      const lenPenalty = Math.abs(candidatePath.length - targetPathLen) * 1.4;
      // Reward coverage of left half and lower rows so the path uses the whole sheet
      const minColVisited = candidatePath.reduce((m, p) => Math.min(m, p.col), cols);
      const maxRowVisited = candidatePath.reduce((m, p) => Math.max(m, p.row), 0);
      const spreadBonus = (cols - minColVisited) * 1.8 + maxRowVisited * 1.1;
      const score = turns * 2.5 + spreadBonus - lenPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestPath = candidatePath;
      }
    }
  }

  return bestPath ?? buildFallbackPath(spec);
}

export function formatRuleBadge(operation: MathOperation, stepValue: number): string {
  if (operation === 'add') return `+${stepValue}`;
  if (operation === 'subtract') return `-${stepValue}`;
  return `\u00D7${stepValue}`;
}

export function formatRuleSummary(
  operation: MathOperation,
  stepValue: number,
  effectiveStart: number
): string {
  if (operation === 'add') {
    return `Add ${stepValue} each step starting at ${effectiveStart}`;
  }
  if (operation === 'subtract') {
    return `Subtract ${stepValue} each step starting at ${effectiveStart}`;
  }
  return `Follow multiples of ${stepValue} starting at ${effectiveStart}`;
}

export function computeEffectiveStart(
  operation: MathOperation,
  stepValue: number,
  startNumber: number,
  pathLength: number
): number {
  if (operation === 'add') {
    return Math.max(1, Math.round(startNumber));
  }
  if (operation === 'subtract') {
    const minNeeded = (pathLength - 1) * stepValue + 1;
    return Math.max(Math.round(startNumber), minNeeded);
  }
  // Multiples: startNumber is starting multiplier (1..20)
  const multiplier = Math.max(1, Math.min(20, Math.round(startNumber)));
  return multiplier * stepValue;
}

export function computeStepValueAt(
  operation: MathOperation,
  stepValue: number,
  effectiveStart: number,
  stepIndex: number
): number {
  if (operation === 'add') {
    return effectiveStart + stepIndex * stepValue;
  }
  if (operation === 'subtract') {
    return effectiveStart - stepIndex * stepValue;
  }
  return effectiveStart + stepIndex * stepValue;
}

export function getPreviewSequence(config: Omit<MazeConfig, 'seed'>): {
  effectiveStart: number;
  values: number[];
  wasAdjustedForSubtract: boolean;
} {
  const spec = DIFFICULTY_SPECS[config.difficulty];
  const effectiveStart = computeEffectiveStart(
    config.operation,
    config.stepValue,
    config.startNumber,
    spec.targetPathLen
  );
  const values = Array.from({ length: 5 }, (_, i) =>
    computeStepValueAt(config.operation, config.stepValue, effectiveStart, i)
  );
  return {
    effectiveStart,
    values,
    wasAdjustedForSubtract:
      config.operation === 'subtract' && effectiveStart > Math.round(config.startNumber),
  };
}

/**
 * Generates a single verified, unambiguous Math Maze worksheet data object.
 */
export function generateSingleMaze(
  config: MazeConfig,
  mazeNumber: number
): GeneratedMaze {
  const spec = DIFFICULTY_SPECS[config.difficulty];
  const { rows, cols, cutoutRows, cutoutCols } = spec;
  const startArrow: GridCoord = { row: 1, col: cutoutCols };
  const endArrow: GridCoord = { row: rows - 2, col: cols - 1 };

  const mazeSeed =
    (config.seed * 2654435761 +
      mazeNumber * 97531 +
      config.stepValue * 131 +
      config.startNumber * 31) >>>
    0;

  const pathCoords = generateWindingPath(spec, mazeSeed);
  const pathLength = pathCoords.length;

  const effectiveStart = computeEffectiveStart(
    config.operation,
    config.stepValue,
    config.startNumber,
    pathLength
  );

  const pathValues = pathCoords.map((_, idx) =>
    computeStepValueAt(config.operation, config.stepValue, effectiveStart, idx)
  );

  const pathMap = new Map<number, number>();
  pathCoords.forEach((pt, idx) => {
    pathMap.set(coordKey(pt.row, pt.col), idx);
  });

  const cells: MazeCell[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const rowCells: MazeCell[] = [];
    for (let c = 0; c < cols; c += 1) {
      if (isCutout(r, c, cutoutRows, cutoutCols)) {
        rowCells.push({ row: r, col: c, type: 'cutout', value: null, pathIndex: null });
      } else if (r === startArrow.row && c === startArrow.col) {
        rowCells.push({ row: r, col: c, type: 'start', value: null, pathIndex: null });
      } else if (r === endArrow.row && c === endArrow.col) {
        rowCells.push({ row: r, col: c, type: 'end', value: null, pathIndex: null });
      } else {
        const pIdx = pathMap.get(coordKey(r, c)) ?? null;
        rowCells.push({
          row: r,
          col: c,
          type: 'node',
          value: pIdx !== null ? pathValues[pIdx] : null,
          pathIndex: pIdx,
        });
      }
    }
    cells.push(rowCells);
  }

  // Fill every non-path node with a plausible, strictly unambiguous distractor
  const distractorRng = createRng(mazeSeed ^ 0xa5a5a5a5);
  const minVal = Math.min(pathValues[0], pathValues[pathLength - 1]);
  const maxVal = Math.max(pathValues[0], pathValues[pathLength - 1]);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cell = cells[r][c];
      if (cell.type !== 'node' || cell.pathIndex !== null) continue;

      const forbidden = new Set<number>();
      const neighborPathVals: number[] = [];

      for (const d of ORTHO_DIRS) {
        const nr = r + d.row;
        const nc = c + d.col;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

        if (nr === startArrow.row && nc === startArrow.col) {
          forbidden.add(pathValues[0]);
        }
        if (nr === endArrow.row && nc === endArrow.col) {
          forbidden.add(pathValues[pathLength - 1]);
        }

        const neighbor = cells[nr][nc];
        if (neighbor.pathIndex !== null) {
          const idx = neighbor.pathIndex;
          neighborPathVals.push(pathValues[idx]);
          forbidden.add(pathValues[idx]);
          if (idx + 1 < pathLength) {
            forbidden.add(pathValues[idx + 1]);
          }
          if (idx - 1 >= 0) {
            forbidden.add(pathValues[idx - 1]);
          }
        }
      }

      // Compute a realistic local baseline value so numbers naturally scale across the grid
      let baseVal: number;
      if (neighborPathVals.length > 0) {
        const sum = neighborPathVals.reduce((acc, v) => acc + v, 0);
        baseVal = Math.round(sum / neighborPathVals.length);
      } else {
        // Interpolate from nearest path node in Manhattan distance
        let nearestDist = Infinity;
        let nearestVal = pathValues[0];
        for (let i = 0; i < pathLength; i += 1) {
          const dist = Math.abs(pathCoords[i].row - r) + Math.abs(pathCoords[i].col - c);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestVal = pathValues[i];
          }
        }
        baseVal = nearestVal;
      }

      const spread = Math.max(4, config.stepValue * 2 + 2);
      const offsets: number[] = [];
      for (let delta = -spread; delta <= spread; delta += 1) {
        if (delta !== 0) offsets.push(delta);
      }
      shuffleInPlace(offsets, distractorRng);

      let chosen: number | null = null;
      const preferNonMultiple = config.operation === 'multiply' && config.stepValue >= 2;

      // Pass 1: plausible nearby number (and non-multiple in Multiples mode)
      for (const delta of offsets) {
        const candidate = baseVal + delta;
        if (candidate < 1 || candidate > Math.max(maxVal + spread, 20)) continue;
        if (forbidden.has(candidate)) continue;
        if (preferNonMultiple && candidate % config.stepValue === 0) continue;
        chosen = candidate;
        break;
      }

      // Pass 2: relaxed fallback (still strictly honoring `forbidden`)
      if (chosen === null) {
        for (let offset = 1; offset <= 60; offset += 1) {
          const up = Math.max(1, baseVal + offset);
          if (!forbidden.has(up)) {
            chosen = up;
            break;
          }
          const down = baseVal - offset;
          if (down >= 1 && !forbidden.has(down)) {
            chosen = down;
            break;
          }
        }
      }

      cell.value = chosen ?? Math.max(1, minVal + 1);
    }
  }

  return {
    mazeNumber,
    cols,
    rows,
    cutoutCols,
    cutoutRows,
    startArrow,
    endArrow,
    cells,
    pathCoords,
    effectiveStart,
    endValue: pathValues[pathLength - 1],
    ruleBadge: formatRuleBadge(config.operation, config.stepValue),
    ruleSummary: formatRuleSummary(config.operation, config.stepValue, effectiveStart),
    sampleSequence: pathValues.slice(0, 5),
  };
}

/**
 * Generates 1 to 5 unique deterministic Math Mazes from the current workspace configuration.
 */
export function generateMazePack(
  config: MazeConfig,
  mazeCount: MazePackCount
): GeneratedMaze[] {
  return Array.from({ length: mazeCount }, (_, index) =>
    generateSingleMaze(config, index + 1)
  );
}
