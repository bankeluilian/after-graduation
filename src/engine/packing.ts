import { LeftoverDecision, PackedPlacement, PackingItemDef } from './types';

export const SUITCASE_COLS = 8;
export const SUITCASE_ROWS = 6;

export function getOrientedSize(item: PackingItemDef, rotated: boolean): { w: number; h: number } {
  return rotated ? { w: item.height, h: item.width } : { w: item.width, h: item.height };
}

export function buildOccupancyGrid(
  placements: PackedPlacement[],
  catalog: Record<string, PackingItemDef>,
  ignoreItemId?: string
): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: SUITCASE_ROWS }, () =>
    Array.from({ length: SUITCASE_COLS }, () => null)
  );
  for (const p of placements) {
    if (p.itemId === ignoreItemId) continue;
    const def = catalog[p.itemId];
    if (!def) continue;
    const { w, h } = getOrientedSize(def, p.rotated);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const gx = p.x + dx;
        const gy = p.y + dy;
        if (gy >= 0 && gy < SUITCASE_ROWS && gx >= 0 && gx < SUITCASE_COLS) {
          grid[gy][gx] = p.itemId;
        }
      }
    }
  }
  return grid;
}

export function canPlaceItem(
  placements: PackedPlacement[],
  catalog: Record<string, PackingItemDef>,
  itemId: string,
  x: number,
  y: number,
  rotated: boolean
): boolean {
  const def = catalog[itemId];
  if (!def) return false;
  const { w, h } = getOrientedSize(def, rotated);
  if (x < 0 || y < 0 || x + w > SUITCASE_COLS || y + h > SUITCASE_ROWS) {
    return false;
  }
  const grid = buildOccupancyGrid(placements, catalog, itemId);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (grid[y + dy][x + dx] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function placeOrMoveItem(
  placements: PackedPlacement[],
  catalog: Record<string, PackingItemDef>,
  itemId: string,
  x: number,
  y: number,
  rotated: boolean
): { placements: PackedPlacement[]; placed: boolean } {
  if (!canPlaceItem(placements, catalog, itemId, x, y, rotated)) {
    return { placements, placed: false };
  }
  const filtered = placements.filter((p) => p.itemId !== itemId);
  return {
    placements: [...filtered, { itemId, x, y, rotated }],
    placed: true,
  };
}

export function autoPackRemaining(
  current: PackedPlacement[],
  items: PackingItemDef[],
  catalog: Record<string, PackingItemDef>
): PackedPlacement[] {
  let result = [...current];
  const packedSet = new Set(result.map((p) => p.itemId));
  // Sort remaining by utilityValue descending so high-value items fit first
  const remaining = items
    .filter((it) => !packedSet.has(it.id))
    .sort((a, b) => b.utilityValue - a.utilityValue || b.width * b.height - a.width * a.height);

  for (const item of remaining) {
    let placed = false;
    for (const rotated of [false, true]) {
      if (placed) break;
      for (let y = 0; y < SUITCASE_ROWS && !placed; y++) {
        for (let x = 0; x < SUITCASE_COLS && !placed; x++) {
          if (canPlaceItem(result, catalog, item.id, x, y, rotated)) {
            result = [...result, { itemId: item.id, x, y, rotated }];
            placed = true;
          }
        }
      }
    }
  }
  return result;
}

export function calculatePackingSummary(
  placements: PackedPlacement[],
  leftoverDecisions: Record<string, LeftoverDecision>,
  items: PackingItemDef[],
  catalog: Record<string, PackingItemDef>
): {
  packedIds: string[];
  shippedIds: string[];
  soldIds: string[];
  homeIds: string[];
  leftIds: string[];
  shippingCost: number;
  resaleIncome: number;
  totalUtility: number;
  totalSentimental: number;
  cellsUsed: number;
} {
  const packedIds = placements.map((p) => p.itemId);
  const packedSet = new Set(packedIds);

  const shippedIds: string[] = [];
  const soldIds: string[] = [];
  const homeIds: string[] = [];
  const leftIds: string[] = [];

  let shippingCost = 0;
  let resaleIncome = 0;
  let totalUtility = 0;
  let totalSentimental = 0;
  let cellsUsed = 0;

  for (const id of packedIds) {
    const def = catalog[id];
    if (!def) continue;
    cellsUsed += def.width * def.height;
    totalUtility += def.utilityValue;
    totalSentimental += def.sentimentalValue;
  }

  for (const item of items) {
    if (packedSet.has(item.id)) continue;
    const dec = leftoverDecisions[item.id] ?? 'leave';
    if (dec === 'ship') {
      shippedIds.push(item.id);
      shippingCost += item.shippingCost;
      totalUtility += item.utilityValue;
      totalSentimental += item.sentimentalValue;
    } else if (dec === 'sell') {
      soldIds.push(item.id);
      resaleIncome += item.resaleValue;
    } else if (dec === 'home') {
      homeIds.push(item.id);
      totalSentimental += Math.round(item.sentimentalValue * 0.5);
    } else {
      leftIds.push(item.id);
    }
  }

  return {
    packedIds,
    shippedIds,
    soldIds,
    homeIds,
    leftIds,
    shippingCost,
    resaleIncome,
    totalUtility,
    totalSentimental,
    cellsUsed,
  };
}
