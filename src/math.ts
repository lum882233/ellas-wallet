import type {
  AppState,
  Category,
  CategoryBreakdownItem,
  CustomGoal,
  CustomGoalMetrics,
  GoalStatus,
  PeriodMode,
  PrimaryGoalMetrics,
  Transaction,
  TransactionType,
} from './types';

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function parseDate(dateStr: string): DateParts {
  const [y, m, d] = dateStr.split('-').map(Number);
  return {
    year: Number.isFinite(y) ? y : 2027,
    month: Number.isFinite(m) ? m : 1,
    day: Number.isFinite(d) ? d : 1,
  };
}

export function formatDateISO(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(
    day
  ).padStart(2, '0')}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return formatDateISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function clampDateToStart(dateStr: string, startDate: string): string {
  return dateStr < startDate ? startDate : dateStr;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = (total % 12 + 12) % 12 + 1;
  return getMonthKey(nextYear, nextMonth);
}

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_NAMES_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatMonthLabel(monthKey: string, style: 'short' | 'full' = 'short'): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = (style === 'short' ? MONTH_NAMES_SHORT : MONTH_NAMES_FULL)[m - 1] ?? '';
  return `${name} ${y}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const { year, month, day } = parseDate(dateStr);
  return `${day} ${MONTH_NAMES_SHORT[month - 1]} ${year}`;
}

export function formatCurrency(amount: number, currencySymbol: string): string {
  const abs = Math.abs(amount);
  const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(abs);
  return `${amount < 0 ? '-' : ''}${currencySymbol}${formatted}`;
}

export function formatCompactNumber(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const val = amount / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (abs >= 10_000) {
    const val = Math.round(amount / 1000);
    return `${val}k`;
  }
  if (abs >= 1_000) {
    const val = amount / 1000;
    return `${Math.abs(val - Math.round(val)) < 0.05 ? Math.round(val) : val.toFixed(1)}k`;
  }
  return String(Math.round(amount));
}

export function formatPlainNumber(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount);
}

/**
 * Calendar months from current month to target month, min 1 when not overdue.
 * Matches specification example:
 * target 2027-12-31 as of 2026-12 -> (2027-2026)*12 + (12-12) = 12 months.
 */
export function getCalendarMonthsRemaining(fromDateISO: string, targetDateISO: string): number {
  const from = parseDate(fromDateISO);
  const target = parseDate(targetDateISO);
  const diff = (target.year - from.year) * 12 + (target.month - from.month);
  return Math.max(1, diff);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getCategoryInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CT';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Largest-remainder rounding to 1 decimal place so non-zero percentages sum to 100.0%.
 */
export function allocatePercentages(values: number[]): number[] {
  const total = values.reduce((acc, v) => acc + v, 0);
  if (total <= 0) return values.map(() => 0);

  const scaled = values.map((v, index) => {
    const exact = (v / total) * 1000; // tenths of a percent
    const floor = Math.floor(exact);
    return { index, floor, remainder: exact - floor };
  });

  const floorSum = scaled.reduce((acc, s) => acc + s.floor, 0);
  let remaining = 1000 - floorSum;

  const sortedByRem = [...scaled].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return a.index - b.index;
  });

  for (let i = 0; i < sortedByRem.length && remaining > 0; i++) {
    if (values[sortedByRem[i].index] > 0) {
      sortedByRem[i].floor += 1;
      remaining -= 1;
    }
  }

  const out = new Array<number>(values.length).fill(0);
  for (const item of scaled) {
    out[item.index] = item.floor / 10;
  }
  return out;
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  mode: PeriodMode,
  selectedMonth: string,
  selectedYear: number,
  recordingStartDate: string
): Transaction[] {
  return transactions.filter((t) => {
    if (t.date < recordingStartDate) return false;
    if (mode === 'monthly') return t.date.startsWith(selectedMonth);
    if (mode === 'yearly') return t.date.startsWith(`${selectedYear}-`);
    return true;
  });
}

export function buildCategoryBreakdown(
  categories: Category[],
  transactions: Transaction[],
  type: TransactionType,
  includeEmpty = false
): { items: CategoryBreakdownItem[]; total: number } {
  const typeCats = categories.filter((c) => c.type === type);
  const filteredTx = transactions.filter((t) => t.type === type);

  const grouped = new Map<string, Transaction[]>();
  for (const tx of filteredTx) {
    const list = grouped.get(tx.categoryId) ?? [];
    list.push(tx);
    grouped.set(tx.categoryId, list);
  }

  const rawRows: { category: Category; total: number; transactions: Transaction[] }[] = [];
  for (const cat of typeCats) {
    const txs = (grouped.get(cat.id) ?? []).sort((a, b) => b.date.localeCompare(a.date));
    const catTotal = txs.reduce((sum, tx) => sum + tx.amount, 0);
    if (includeEmpty || catTotal > 0) {
      rawRows.push({ category: cat, total: catTotal, transactions: txs });
    }
    grouped.delete(cat.id);
  }

  // Fallback for any orphaned transaction category IDs
  for (const [orphanId, txs] of grouped.entries()) {
    const catTotal = txs.reduce((sum, tx) => sum + tx.amount, 0);
    if (catTotal > 0) {
      rawRows.push({
        category: { id: orphanId, name: 'Other', type },
        total: catTotal,
        transactions: txs.sort((a, b) => b.date.localeCompare(a.date)),
      });
    }
  }

  // Top categories first, preserving original order on ties
  rawRows.sort((a, b) => b.total - a.total);

  const total = rawRows.reduce((sum, r) => sum + r.total, 0);
  const percentages = allocatePercentages(rawRows.map((r) => r.total));

  return {
    total,
    items: rawRows.map((r, i) => ({
      category: r.category,
      total: r.total,
      percentage: percentages[i],
      transactions: r.transactions,
    })),
  };
}

export function calculatePrimaryGoalMetrics(
  state: AppState,
  selectedMonth: string,
  todayISO: string = getTodayISO()
): PrimaryGoalMetrics {
  const start = state.profile.recordingStartDate;
  const validTx = state.transactions.filter((t) => t.date >= start);

  let cumulativeIncome = 0;
  let cumulativeExpense = 0;
  let thisMonthIncome = 0;
  let thisMonthExpense = 0;
  let spentOnGoalsTotal = 0;

  for (const tx of validTx) {
    if (tx.type === 'income') {
      cumulativeIncome += tx.amount;
      if (tx.date.startsWith(selectedMonth)) thisMonthIncome += tx.amount;
    } else {
      cumulativeExpense += tx.amount;
      if (tx.date.startsWith(selectedMonth)) thisMonthExpense += tx.amount;
      if (tx.isGoalSpend) spentOnGoalsTotal += tx.amount;
    }
  }

  const cumulativeNet = cumulativeIncome - cumulativeExpense;
  const totalSavings = state.openingSavings.amount + cumulativeNet;

  let reservedForCustomGoals = 0;
  let countedCustomGoalsTotal = 0;
  const nonCountingActiveGoalNames: string[] = [];

  for (const g of state.customGoals) {
    if (g.countsTowardPrimary) {
      countedCustomGoalsTotal += g.savedAmount;
    } else {
      reservedForCustomGoals += g.savedAmount;
      if (!g.archived && g.savedAmount >= 0) {
        nonCountingActiveGoalNames.push(g.name);
      }
    }
  }

  const rawProgress = totalSavings - reservedForCustomGoals;
  const isNegativeFlag = rawProgress < 0;
  const progress = Math.max(0, rawProgress);

  const target = state.primaryGoal.targetAmount;
  const remaining = Math.max(0, target - progress);
  const percentage = target > 0 ? Math.min(100, (progress / target) * 100) : 0;

  const isTargetPassed = todayISO > state.primaryGoal.targetDate;
  const monthsLeft = isTargetPassed
    ? 0
    : getCalendarMonthsRemaining(todayISO, state.primaryGoal.targetDate);
  const savePerMonth =
    progress >= target || isTargetPassed ? 0 : remaining / Math.max(1, monthsLeft);

  const thisMonthNet = thisMonthIncome - thisMonthExpense;

  let status: GoalStatus;
  if (progress >= target) {
    status = 'Goal Reached';
  } else if (isTargetPassed) {
    status = 'Overdue';
  } else if (todayISO < start) {
    status = 'On Track';
  } else {
    // Compare current month's net savings (using today's month for global status) to Save / Month
    const currentMonthKey = getMonthKeyFromDate(todayISO);
    const curMonthNet = validTx
      .filter((t) => t.date.startsWith(currentMonthKey))
      .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
    status = curMonthNet >= savePerMonth ? 'On Track' : 'Behind';
  }

  return {
    totalSavings,
    cumulativeIncome,
    cumulativeExpense,
    cumulativeNet,
    reservedForCustomGoals,
    countedCustomGoalsTotal,
    spentOnGoalsTotal,
    rawProgress,
    progress,
    isNegativeFlag,
    target,
    remaining,
    percentage,
    monthsLeft,
    savePerMonth,
    status,
    thisMonthIncome,
    thisMonthExpense,
    thisMonthNet,
    nonCountingActiveGoalNames,
  };
}

export function calculateCustomGoalMetrics(
  goal: CustomGoal,
  transactions: Transaction[],
  todayISO: string = getTodayISO()
): CustomGoalMetrics {
  const saved = Math.max(0, goal.savedAmount);
  const target = Math.max(0, goal.targetAmount);
  const remaining = Math.max(0, target - saved);
  const percentage = target > 0 ? Math.min(100, (saved / target) * 100) : 0;

  const currentMonthKey = getMonthKeyFromDate(todayISO);
  const thisMonthNetToGoal = transactions
    .filter((t) => t.goalId === goal.id && t.date.startsWith(currentMonthKey))
    .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

  if (saved >= target && target > 0) {
    return {
      saved,
      target,
      remaining: 0,
      percentage: 100,
      monthsRemaining: goal.targetDate
        ? todayISO > goal.targetDate
          ? 0
          : getCalendarMonthsRemaining(todayISO, goal.targetDate)
        : null,
      requiredMonthly: goal.targetDate ? 0 : null,
      status: 'Goal Reached',
      thisMonthNetToGoal,
      thisMonthShortfall: 0,
    };
  }

  if (!goal.targetDate) {
    return {
      saved,
      target,
      remaining,
      percentage,
      monthsRemaining: null,
      requiredMonthly: null,
      status: 'On Track',
      thisMonthNetToGoal,
      thisMonthShortfall: null,
    };
  }

  if (todayISO > goal.targetDate) {
    return {
      saved,
      target,
      remaining,
      percentage,
      monthsRemaining: 0,
      requiredMonthly: 0,
      status: 'Overdue',
      thisMonthNetToGoal,
      thisMonthShortfall: null,
    };
  }

  const monthsRemaining = getCalendarMonthsRemaining(todayISO, goal.targetDate);
  const requiredMonthly = Math.round(remaining / monthsRemaining);
  const thisMonthShortfall = Math.max(0, requiredMonthly - thisMonthNetToGoal);
  const status: GoalStatus = thisMonthNetToGoal >= requiredMonthly ? 'On Track' : 'Behind';

  return {
    saved,
    target,
    remaining,
    percentage,
    monthsRemaining,
    requiredMonthly,
    status,
    thisMonthNetToGoal,
    thisMonthShortfall,
  };
}

export function getMostRelevantCustomGoal(
  goals: CustomGoal[],
  todayISO: string = getTodayISO()
): CustomGoal | null {
  const active = goals.filter((g) => !g.archived && g.savedAmount < g.targetAmount);
  if (active.length === 0) return null;

  const withDate = active
    .filter((g) => Boolean(g.targetDate))
    .sort((a, b) => {
      const aOverdue = a.targetDate < todayISO ? 1 : 0;
      const bOverdue = b.targetDate < todayISO ? 1 : 0;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;
      return a.targetDate.localeCompare(b.targetDate);
    });

  if (withDate.length > 0) return withDate[0];
  return active[0];
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
