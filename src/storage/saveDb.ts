import { openDB, IDBPDatabase } from 'idb';
import { GameState } from '../engine/types';

export const SAVE_VERSION = 1;
const DB_NAME = 'after_graduation_db';
const STORE_NAME = 'saves';
const AUTO_SAVE_KEY = 'autosave_v1';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export interface SaveEnvelope {
  version: number;
  savedAt: string;
  state: GameState;
}

export async function saveGameAuto(state: GameState): Promise<void> {
  const envelope: SaveEnvelope = {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    state: { ...state, version: SAVE_VERSION },
  };
  try {
    const db = await getDb();
    await db.put(STORE_NAME, envelope, AUTO_SAVE_KEY);
  } catch {
    // Fallback to localStorage in restricted environments
    try {
      localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(envelope));
    } catch {
      // Ignore storage quota failure
    }
  }
}

export async function loadGameAuto(): Promise<SaveEnvelope | null> {
  try {
    const db = await getDb();
    const env = (await db.get(STORE_NAME, AUTO_SAVE_KEY)) as SaveEnvelope | undefined;
    if (env && env.state) {
      return migrateSaveEnvelope(env);
    }
  } catch {
    // Try localStorage fallback
  }
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SaveEnvelope;
      if (parsed && parsed.state) return migrateSaveEnvelope(parsed);
    }
  } catch {
    // Ignore corrupt JSON
  }
  return null;
}

export async function clearGameAuto(): Promise<void> {
  try {
    const db = await getDb();
    await db.delete(STORE_NAME, AUTO_SAVE_KEY);
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(AUTO_SAVE_KEY);
  } catch {
    // ignore
  }
}

export function migrateSaveEnvelope(env: SaveEnvelope): SaveEnvelope {
  const defaultWorkTpl = {
    morning: 'work_focus' as const,
    afternoon: 'work_focus' as const,
    evening: 'cook_meal' as const,
    lateNight: 'sleep_early' as const,
  };
  const defaultRestTpl = {
    morning: 'clean_room' as const,
    afternoon: 'exercise' as const,
    evening: 'cook_meal' as const,
    lateNight: 'sleep_early' as const,
  };
  return {
    ...env,
    version: SAVE_VERSION,
    state: {
      ...env.state,
      version: SAVE_VERSION,
      lastDayPlan: env.state.lastDayPlan ?? null,
      workdayTemplate: env.state.workdayTemplate ?? defaultWorkTpl,
      restdayTemplate: env.state.restdayTemplate ?? defaultRestTpl,
      autoApplyTemplate: env.state.autoApplyTemplate ?? true,
      ownedProperty: env.state.ownedProperty ?? null,
      ownedVehicle: env.state.ownedVehicle ?? null,
      investments: env.state.investments ?? {},
      marketIndex: env.state.marketIndex ?? 1000,
      purchasedLifestyleIds: env.state.purchasedLifestyleIds ?? [],
      travelCount: env.state.travelCount ?? 0,
      claimedQuestIds: env.state.claimedQuestIds ?? [],
      partnerNpcId: env.state.partnerNpcId ?? null,
      collectedCapsules: env.state.collectedCapsules ?? [],
      capsulePlaysToday: env.state.capsulePlaysToday ?? 0,
      capsuleLastDay: env.state.capsuleLastDay ?? 1,
      soloStudioActive: env.state.soloStudioActive ?? false,
      petContestLastDay: env.state.petContestLastDay ?? 0,
    },
  };
}
