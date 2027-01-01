import {
  DEFAULT_CATEGORIES,
  DEFAULT_OPENING_SAVINGS,
  DEFAULT_PRIMARY_GOAL,
  DEFAULT_PROFILE,
  DEFAULT_THEME,
  STATE_VERSION,
  STORAGE_KEY,
  createDefaultState,
} from './constants';
import type { AppState, Category, CustomGoal, Transaction } from './types';

const IDB_NAME = 'ellas-wallet-db';
const IDB_VERSION = 1;
const IDB_STORE = 'state';
const IDB_KEY = 'current';

function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function sanitizeCategories(raw: unknown): Category[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  }

  const parsed: Category[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      (item.type === 'income' || item.type === 'expense')
    ) {
      parsed.push({
        id: item.id,
        name: item.name.trim() || 'Untitled',
        type: item.type,
        isDefault: Boolean(item.isDefault),
        iconKey: typeof item.iconKey === 'string' ? item.iconKey : undefined,
      });
    }
  }

  for (const def of DEFAULT_CATEGORIES.filter((c) => c.type === 'income')) {
    if (!parsed.some((c) => c.id === def.id)) {
      parsed.push({ ...def });
    }
  }

  return parsed.length > 0 ? parsed : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
}

function sanitizeGoals(raw: unknown): CustomGoal[] {
  if (!Array.isArray(raw)) return [];
  const parsed: CustomGoal[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      isFiniteNumber(item.targetAmount) &&
      isFiniteNumber(item.savedAmount)
    ) {
      parsed.push({
        id: item.id,
        name: item.name,
        targetAmount: Math.max(0, item.targetAmount),
        targetDate: isValidDateString(item.targetDate) ? item.targetDate : '',
        note: typeof item.note === 'string' ? item.note : '',
        iconKey: typeof item.iconKey === 'string' ? item.iconKey : 'monogram',
        savedAmount: Math.max(0, item.savedAmount),
        archived: Boolean(item.archived),
        countsTowardPrimary: Boolean(item.countsTowardPrimary),
        createdAt:
          typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      });
    }
  }
  return parsed;
}

function sanitizeTransactions(raw: unknown, startDate: string): Transaction[] {
  if (!Array.isArray(raw)) return [];
  const parsed: Transaction[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      (item.type === 'income' || item.type === 'expense') &&
      isFiniteNumber(item.amount) &&
      item.amount > 0 &&
      typeof item.categoryId === 'string' &&
      isValidDateString(item.date) &&
      item.date >= startDate
    ) {
      parsed.push({
        id: item.id,
        type: item.type,
        amount: item.amount,
        categoryId: item.categoryId,
        date: item.date,
        note: typeof item.note === 'string' ? item.note : '',
        goalId: typeof item.goalId === 'string' ? item.goalId : undefined,
        isGoalSpend: Boolean(item.isGoalSpend),
        createdAt:
          typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      });
    }
  }
  return parsed;
}

function sanitizeState(parsed: unknown): AppState {
  if (!parsed || typeof parsed !== 'object') {
    return createDefaultState();
  }
  const obj = parsed as Partial<AppState>;

  const startDate =
    obj.profile && isValidDateString(obj.profile.recordingStartDate)
      ? obj.profile.recordingStartDate
      : DEFAULT_PROFILE.recordingStartDate;

  const currencySymbol =
    obj.profile &&
    typeof obj.profile.currencySymbol === 'string' &&
    obj.profile.currencySymbol.trim()
      ? obj.profile.currencySymbol.trim()
      : DEFAULT_PROFILE.currencySymbol;

  const birthdate =
    obj.profile && isValidDateString(obj.profile.birthdate)
      ? obj.profile.birthdate
      : DEFAULT_PROFILE.birthdate;

  const themeRaw = obj.theme;
  const theme = {
    incomeBtn: themeRaw && isValidHex(themeRaw.incomeBtn) ? themeRaw.incomeBtn : DEFAULT_THEME.incomeBtn,
    expenseBtn: themeRaw && isValidHex(themeRaw.expenseBtn) ? themeRaw.expenseBtn : DEFAULT_THEME.expenseBtn,
    saveBtn: themeRaw && isValidHex(themeRaw.saveBtn) ? themeRaw.saveBtn : DEFAULT_THEME.saveBtn,
    cancelBtn: themeRaw && isValidHex(themeRaw.cancelBtn) ? themeRaw.cancelBtn : DEFAULT_THEME.cancelBtn,
    accent: themeRaw && isValidHex(themeRaw.accent) ? themeRaw.accent : DEFAULT_THEME.accent,
    background: themeRaw && isValidHex(themeRaw.background) ? themeRaw.background : DEFAULT_THEME.background,
  };

  const openingRaw = obj.openingSavings;
  const openingSavings = {
    amount:
      openingRaw && isFiniteNumber(openingRaw.amount)
        ? Math.max(0, openingRaw.amount)
        : DEFAULT_OPENING_SAVINGS.amount,
    asOfDate:
      openingRaw && isValidDateString(openingRaw.asOfDate)
        ? openingRaw.asOfDate
        : DEFAULT_OPENING_SAVINGS.asOfDate,
    note: openingRaw && typeof openingRaw.note === 'string' ? openingRaw.note : '',
  };

  const primaryRaw = obj.primaryGoal;
  const primaryGoal = {
    targetAmount:
      primaryRaw && isFiniteNumber(primaryRaw.targetAmount) && primaryRaw.targetAmount > 0
        ? primaryRaw.targetAmount
        : DEFAULT_PRIMARY_GOAL.targetAmount,
    targetDate:
      primaryRaw && isValidDateString(primaryRaw.targetDate)
        ? primaryRaw.targetDate
        : DEFAULT_PRIMARY_GOAL.targetDate,
  };

  return {
    version: STATE_VERSION,
    onboardingCompleted: Boolean(obj.onboardingCompleted),
    installHintDismissed: Boolean(obj.installHintDismissed),
    profile: {
      currencySymbol,
      recordingStartDate: startDate,
      birthdate,
    },
    theme,
    openingSavings,
    primaryGoal,
    categories: sanitizeCategories(obj.categories),
    customGoals: sanitizeGoals(obj.customGoals),
    transactions: sanitizeTransactions(obj.transactions, startDate),
    lastUpdated: typeof obj.lastUpdated === 'string' ? obj.lastUpdated : null,
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIndexedDbState(): Promise<AppState | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(req.result ? sanitizeState(req.result) : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeIndexedDbState(state: AppState): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): boolean {
  let ok = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    ok = true;
  } catch {
    ok = false;
  }
  void writeIndexedDbState(state);
  return ok;
}

/**
 * Checks IndexedDB backup on startup: if localStorage was empty/cleared or older
 * than IndexedDB's lastUpdated timestamp, restores the newer device copy.
 */
export async function restoreFromIndexedDbIfNewer(current: AppState): Promise<AppState | null> {
  const idbState = await readIndexedDbState();
  if (!idbState) return null;

  const currentTs = current.lastUpdated ? Date.parse(current.lastUpdated) : 0;
  const idbTs = idbState.lastUpdated ? Date.parse(idbState.lastUpdated) : 0;

  if (idbTs > currentTs) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(idbState));
    } catch {
      // IndexedDB remains authoritative if localStorage is full or restricted
    }
    return idbState;
  }
  return null;
}

/**
 * Asks iOS Safari / Chromium for persistent storage quota to reduce eviction risk.
 */
export function requestPersistentStorage(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}
