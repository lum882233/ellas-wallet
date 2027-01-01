import { useState } from 'react';
import {
  buildCategoryBreakdown,
  calculateCustomGoalMetrics,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCategoryInitials,
  getMonthKeyFromDate,
  getMostRelevantCustomGoal,
} from '../math';
import type {
  AppState,
  FormulaModalInfo,
  GoalStatus,
  PrimaryGoalMetrics,
  TransactionType,
} from '../types';
import { GoalSvgIcon } from './Icons';
import { InstallHintBanner } from './InstallHint';
import { LongPressHeading } from './LongPressHeading';

interface HomeScreenProps {
  state: AppState;
  selectedMonth: string;
  metrics: PrimaryGoalMetrics;
  todayISO: string;
  onShowFormula: (info: FormulaModalInfo) => void;
  onOpenInstallGuide: () => void;
  onDismissInstallHint: () => void;
  onOpenGoal: (goalId?: string) => void;
}

function statusClass(status: GoalStatus): string {
  if (status === 'Goal Reached') return 'status-badge--reached';
  if (status === 'On Track') return 'status-badge--on-track';
  if (status === 'Overdue') return 'status-badge--overdue';
  return 'status-badge--behind';
}

export function HomeScreen({
  state,
  selectedMonth,
  metrics,
  todayISO,
  onShowFormula,
  onOpenInstallGuide,
  onDismissInstallHint,
  onOpenGoal,
}: HomeScreenProps) {
  const [breakdownType, setBreakdownType] = useState<TransactionType>('expense');
  const [showAllCats, setShowAllCats] = useState(false);

  const cur = state.profile.currencySymbol;
  const startMonth = getMonthKeyFromDate(state.profile.recordingStartDate);
  const isBeforeRecording = selectedMonth < startMonth;

  const monthTx = state.transactions.filter(
    (t) => t.date >= state.profile.recordingStartDate && t.date.startsWith(selectedMonth)
  );

  const incomeBreakdown = buildCategoryBreakdown(state.categories, monthTx, 'income', true);
  const expenseBreakdown = buildCategoryBreakdown(state.categories, monthTx, 'expense', true);

  const activeBreakdown = breakdownType === 'income' ? incomeBreakdown : expenseBreakdown;
  const MAX_DEFAULT_ROWS = 4;
  const visibleItems = showAllCats
    ? activeBreakdown.items
    : activeBreakdown.items.slice(0, MAX_DEFAULT_ROWS);
  const hasOverflowCats = activeBreakdown.items.length > MAX_DEFAULT_ROWS;

  const relevantGoal = getMostRelevantCustomGoal(state.customGoals, todayISO);
  const relevantMetrics = relevantGoal
    ? calculateCustomGoalMetrics(relevantGoal, state.transactions, todayISO)
    : null;

  const primaryTitle = `${state.primaryGoal.targetAmount.toLocaleString('en-US')} by ${formatDisplayDate(
    state.primaryGoal.targetDate
  )}`;

  const primaryFormula: FormulaModalInfo = {
    title: primaryTitle,
    explanation:
      'Your primary goal tracks money saved toward your target, excluding custom goals that are marked as separate.',
    formulaLines: [
      `Opening Savings (${formatDisplayDate(state.openingSavings.asOfDate)}): ${formatCurrency(
        state.openingSavings.amount,
        cur
      )}`,
      `This month net (${formatMonthLabel(selectedMonth)}): ${formatCurrency(
        metrics.thisMonthNet,
        cur
      )}`,
      `Cumulative net from ${formatDisplayDate(
        state.profile.recordingStartDate
      )}: ${formatCurrency(metrics.cumulativeNet, cur)}`,
      `Total Savings: ${formatCurrency(metrics.totalSavings, cur)}`,
      `Reserved (separate custom goals): ${formatCurrency(metrics.reservedForCustomGoals, cur)}`,
      `Primary Progress = max(0, Total - Reserved) = ${formatCurrency(metrics.progress, cur)}`,
      ...(metrics.spentOnGoalsTotal > 0
        ? [`Spent on goals total: ${formatCurrency(metrics.spentOnGoalsTotal, cur)}`]
        : []),
      `Last updated: ${state.lastUpdated ? new Date(state.lastUpdated).toLocaleString() : 'Not yet'}`,
    ],
    resultLabel: 'Status',
    resultValue: metrics.status,
  };

  const remainingFormula: FormulaModalInfo = {
    title: 'Remaining',
    explanation: 'How much more you need to add to reach your primary goal target.',
    formulaLines: [
      `Target: ${formatCurrency(metrics.target, cur)}`,
      `Primary Goal Progress: ${formatCurrency(metrics.progress, cur)}`,
      `Remaining = max(0, ${formatCurrency(metrics.target, cur)} - ${formatCurrency(
        metrics.progress,
        cur
      )})`,
    ],
    resultLabel: 'Remaining',
    resultValue: formatCurrency(metrics.remaining, cur),
  };

  const savePerMonthFormula: FormulaModalInfo = {
    title: 'Save / Month',
    explanation:
      'Even monthly pace needed from now until your target date to reach the remaining amount.',
    formulaLines: [
      `Remaining: ${formatCurrency(metrics.remaining, cur)}`,
      `Months Left: ${metrics.monthsLeft}`,
      `Save / Month = ${formatCurrency(metrics.remaining, cur)} / ${Math.max(
        1,
        metrics.monthsLeft
      )}`,
    ],
    resultLabel: 'Save / Month',
    resultValue: formatCurrency(Math.round(metrics.savePerMonth), cur),
  };

  const monthsLeftFormula: FormulaModalInfo = {
    title: 'Months Left',
    explanation: 'Calendar months from the current month to your target month (minimum 1).',
    formulaLines: [
      `Current month: ${formatMonthLabel(getMonthKeyFromDate(todayISO), 'full')}`,
      `Target date: ${formatDisplayDate(state.primaryGoal.targetDate)}`,
    ],
    resultLabel: 'Months Left',
    resultValue: String(metrics.monthsLeft),
  };

  const totalSavingsFormula: FormulaModalInfo = {
    title: 'Total Savings',
    explanation:
      'All money accumulated: your Opening Savings plus cumulative net savings (income minus expenses) from the recording start date onward.',
    formulaLines: [
      `Opening Savings: ${formatCurrency(state.openingSavings.amount, cur)}`,
      `Cumulative Income: ${formatCurrency(metrics.cumulativeIncome, cur)}`,
      `Cumulative Expenses: ${formatCurrency(metrics.cumulativeExpense, cur)}`,
      `Cumulative Net: ${formatCurrency(metrics.cumulativeNet, cur)}`,
      `Total Savings = ${formatCurrency(state.openingSavings.amount, cur)} + ${formatCurrency(
        metrics.cumulativeNet,
        cur
      )}`,
    ],
    resultLabel: 'Total Savings',
    resultValue: formatCurrency(metrics.totalSavings, cur),
  };

  const reservedFormula: FormulaModalInfo = {
    title: 'Reserved',
    explanation:
      'Total saved in active or archived custom goals where "Counts toward primary goal" is turned off.',
    formulaLines:
      metrics.nonCountingActiveGoalNames.length > 0
        ? [
            `Separate goals: ${metrics.nonCountingActiveGoalNames.join(', ')}`,
            `Reserved total: ${formatCurrency(metrics.reservedForCustomGoals, cur)}`,
          ]
        : ['No separate custom goals reserved right now.'],
    resultLabel: 'Reserved',
    resultValue: formatCurrency(metrics.reservedForCustomGoals, cur),
  };

  const primaryProgressFormula: FormulaModalInfo = {
    title: 'Primary Goal Progress',
    explanation:
      'Your net savings that actually count toward the primary goal, floored at zero so it never displays below 0.',
    formulaLines: [
      `Total Savings: ${formatCurrency(metrics.totalSavings, cur)}`,
      `Reserved: ${formatCurrency(metrics.reservedForCustomGoals, cur)}`,
      `Primary Progress = max(0, ${formatCurrency(metrics.totalSavings, cur)} - ${formatCurrency(
        metrics.reservedForCustomGoals,
        cur
      )})`,
      ...(metrics.isNegativeFlag
        ? ['Flag: Reserved exceeds Total Savings; displayed as 0.']
        : []),
    ],
    resultLabel: 'Primary Progress',
    resultValue: formatCurrency(metrics.progress, cur),
  };

  const breakdownPctFormula: FormulaModalInfo = {
    title: 'Breakdown Percentages',
    explanation:
      'Each category percentage shows its share of this month’s selected total (Income or Expenses). Percentages are rounded to sum to 100.0%.',
    formulaLines: [
      `Type: ${breakdownType === 'income' ? 'Income' : 'Expenses'}`,
      `Month: ${formatMonthLabel(selectedMonth, 'full')}`,
      `Total: ${formatCurrency(activeBreakdown.total, cur)}`,
      `Formula: (Category Total / Period Total) × 100%`,
    ],
    resultLabel: 'Categories',
    resultValue: String(activeBreakdown.items.length),
  };

  return (
    <div className="app-main app-main--home">
      {!state.installHintDismissed && (
        <InstallHintBanner
          onOpenGuide={onOpenInstallGuide}
          onDismiss={onDismissInstallHint}
        />
      )}

      {/* Primary Goal Card (compact: title, badge, progress, bar, 3 stats only) */}
      <section className="card card--compact card--primary" aria-label="Primary goal">
        <div className="card-header">
          <LongPressHeading info={primaryFormula} onShowFormula={onShowFormula}>
            <h2 className="card-title">{primaryTitle}</h2>
          </LongPressHeading>
          <span className={`status-badge ${statusClass(metrics.status)}`}>{metrics.status}</span>
        </div>

        <div className="primary-progress-row">
          <LongPressHeading info={primaryProgressFormula} onShowFormula={onShowFormula}>
            <span className="primary-amount">{formatCurrency(metrics.progress, cur)}</span>
          </LongPressHeading>
          <span className="primary-percent">{metrics.percentage.toFixed(1)}%</span>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={Math.round(metrics.percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${metrics.percentage}%` }} />
        </div>

        <div className="stats-three">
          <div className="stat-cell">
            <LongPressHeading info={remainingFormula} onShowFormula={onShowFormula}>
              <div className="stat-label">Remaining</div>
            </LongPressHeading>
            <div className="stat-value">{formatCurrency(metrics.remaining, cur)}</div>
          </div>

          <div className="stat-cell">
            <LongPressHeading info={savePerMonthFormula} onShowFormula={onShowFormula}>
              <div className="stat-label">Save / Month</div>
            </LongPressHeading>
            <div className="stat-value">{formatCurrency(Math.round(metrics.savePerMonth), cur)}</div>
          </div>

          <div className="stat-cell">
            <LongPressHeading info={monthsLeftFormula} onShowFormula={onShowFormula}>
              <div className="stat-label">Months Left</div>
            </LongPressHeading>
            <div className="stat-value">{metrics.monthsLeft}</div>
          </div>
        </div>
      </section>

      {/* Money separation strip: Total Savings / Reserved / Primary Goal Progress */}
      <div className="money-strip" aria-label="Savings separation">
        <div className="money-strip-item">
          <LongPressHeading info={totalSavingsFormula} onShowFormula={onShowFormula}>
            <div className="money-strip-label">Total Savings</div>
          </LongPressHeading>
          <div className="money-strip-val">{formatCurrency(metrics.totalSavings, cur)}</div>
        </div>

        <div className="money-strip-item">
          <LongPressHeading info={reservedFormula} onShowFormula={onShowFormula}>
            <div className="money-strip-label">Reserved</div>
          </LongPressHeading>
          <div className="money-strip-val">{formatCurrency(metrics.reservedForCustomGoals, cur)}</div>
        </div>

        <div
          className={`money-strip-item ${metrics.isNegativeFlag ? 'money-strip-item--warn' : ''}`}
        >
          <LongPressHeading info={primaryProgressFormula} onShowFormula={onShowFormula}>
            <div className="money-strip-label">Primary Progress</div>
          </LongPressHeading>
          <div className="money-strip-val">{formatCurrency(metrics.progress, cur)}</div>
        </div>
      </div>

      {metrics.isNegativeFlag && (
        <div className="flag-note" role="alert">
          Reserved goals exceed Total Savings. Primary Progress is floored at {formatCurrency(0, cur)}.
        </div>
      )}

      {/* 3 Summary Tiles: Income, Expenses, Net */}
      <section className="summary-tiles" aria-label="Monthly summary">
        <div className="summary-tile">
          <div className="summary-tile-label">Income</div>
          <div className="summary-tile-value text-income">
            {formatCurrency(metrics.thisMonthIncome, cur)}
          </div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">Expenses</div>
          <div className="summary-tile-value text-expense">
            {formatCurrency(metrics.thisMonthExpense, cur)}
          </div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">Net</div>
          <div
            className={`summary-tile-value ${
              metrics.thisMonthNet > 0
                ? 'text-income'
                : metrics.thisMonthNet < 0
                  ? 'text-expense'
                  : ''
            }`}
          >
            {formatCurrency(metrics.thisMonthNet, cur)}
          </div>
        </div>
      </section>

      {isBeforeRecording && (
        <div className="notice-line notice-line--compact">
          Recording starts {formatDisplayDate(state.profile.recordingStartDate)}. Earlier months have no entries.
        </div>
      )}

      {!isBeforeRecording && metrics.nonCountingActiveGoalNames.length > 0 && (
        <div className="notice-line notice-line--compact">
          Money set aside for {metrics.nonCountingActiveGoalNames.join(', ')} is not counted toward your{' '}
          {state.primaryGoal.targetAmount.toLocaleString('en-US')} goal.
        </div>
      )}

      {/* Most relevant custom goal (shown when active custom goal exists) */}
      {relevantGoal && relevantMetrics && (
        <button
          type="button"
          className="home-goal-strip"
          onClick={() => onOpenGoal(relevantGoal.id)}
        >
          <span className="cat-badge">
            {relevantGoal.iconKey === 'monogram'
              ? getCategoryInitials(relevantGoal.name)
              : <GoalSvgIcon iconKey={relevantGoal.iconKey} size={13} />}
          </span>
          <div className="home-goal-strip-mid">
            <div className="home-goal-strip-top">
              <span className="home-goal-strip-name">{relevantGoal.name}</span>
              <span className="home-goal-strip-meta">
                {formatCurrency(relevantMetrics.saved, cur)} /{' '}
                {formatCurrency(relevantMetrics.target, cur)}
              </span>
            </div>
            <div className="progress-track progress-track--thin">
              <div
                className="progress-fill"
                style={{ width: `${relevantMetrics.percentage}%` }}
              />
            </div>
          </div>
        </button>
      )}

      {/* Category Breakdown Card */}
      <section className="card card--compact category-card-home" aria-label="Category breakdown">
        <div className="card-header">
          <LongPressHeading info={breakdownPctFormula} onShowFormula={onShowFormula}>
            <h2 className="card-title">Categories</h2>
          </LongPressHeading>
          {hasOverflowCats && (
            <button
              type="button"
              className="show-all-btn"
              onClick={() => setShowAllCats((prev) => !prev)}
            >
              {showAllCats ? 'Show less' : `Show all (${activeBreakdown.items.length})`}
            </button>
          )}
        </div>

        <div className="toggle-pill" role="tablist" aria-label="Category type">
          <button
            id="home-toggle-income"
            type="button"
            role="tab"
            aria-selected={breakdownType === 'income'}
            className={`toggle-pill-btn ${
              breakdownType === 'income' ? 'toggle-pill-btn--active-income' : ''
            }`}
            onClick={() => {
              setBreakdownType('income');
              setShowAllCats(false);
            }}
          >
            Income · {formatCurrency(incomeBreakdown.total, cur)}
          </button>
          <button
            id="home-toggle-expense"
            type="button"
            role="tab"
            aria-selected={breakdownType === 'expense'}
            className={`toggle-pill-btn ${
              breakdownType === 'expense' ? 'toggle-pill-btn--active-expense' : ''
            }`}
            onClick={() => {
              setBreakdownType('expense');
              setShowAllCats(false);
            }}
          >
            Expenses · {formatCurrency(expenseBreakdown.total, cur)}
          </button>
        </div>

        <div className={`category-list ${showAllCats ? 'category-list--scroll' : ''}`}>
          {visibleItems.map((item) => (
            <div key={item.category.id} className="category-row">
              <div className="category-row-top">
                <span
                  className={`cat-badge ${
                    breakdownType === 'income' ? 'cat-badge--income' : 'cat-badge--expense'
                  }`}
                >
                  {getCategoryInitials(item.category.name)}
                </span>
                <span className="cat-name">{item.category.name}</span>
                <span className="cat-amount">{formatCurrency(item.total, cur)}</span>
                <span className="cat-percent">{item.percentage.toFixed(1)}%</span>
              </div>
              <div className="progress-track progress-track--thin">
                <div
                  className={`progress-fill ${
                    breakdownType === 'income' ? 'progress-fill--income' : 'progress-fill--expense'
                  }`}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
