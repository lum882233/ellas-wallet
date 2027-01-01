import {
  calculateCustomGoalMetrics,
  formatCurrency,
  getMostRelevantCustomGoal,
} from '../math';
import type { AppState, PrimaryGoalMetrics } from '../types';

interface MonthlySummaryCardProps {
  state: AppState;
  metrics: PrimaryGoalMetrics;
  todayISO: string;
}

export function MonthlySummaryCard({ state, metrics, todayISO }: MonthlySummaryCardProps) {
  const cur = state.profile.currencySymbol;
  const topGoal = getMostRelevantCustomGoal(state.customGoals, todayISO);
  const topGoalMetrics = topGoal
    ? calculateCustomGoalMetrics(topGoal, state.transactions, todayISO)
    : null;

  return (
    <div className="card card--compact form-stack" style={{ gap: 8 }}>
      <div className="card-header">
        <span className="card-title">Monthly Summary Card</span>
        <span className="status-badge status-badge--neutral">In-app preview</span>
      </div>

      <div className="stats-three" style={{ marginTop: 0 }}>
        <div className="stat-cell">
          <div className="stat-label">Income</div>
          <div className="stat-value text-income">
            {formatCurrency(metrics.thisMonthIncome, cur)}
          </div>
        </div>
        <div className="stat-cell">
          <div className="stat-label">Expenses</div>
          <div className="stat-value text-expense">
            {formatCurrency(metrics.thisMonthExpense, cur)}
          </div>
        </div>
        <div className="stat-cell">
          <div className="stat-label">Save / Mo</div>
          <div className="stat-value">{formatCurrency(Math.round(metrics.savePerMonth), cur)}</div>
        </div>
      </div>

      <div className="field-row" style={{ gap: 6 }}>
        <div className="stat-cell">
          <div className="stat-label">Primary Progress</div>
          <div className="stat-value">{formatCurrency(metrics.progress, cur)}</div>
        </div>
        <div className="stat-cell">
          <div className="stat-label">Remaining</div>
          <div className="stat-value">{formatCurrency(metrics.remaining, cur)}</div>
        </div>
      </div>

      {topGoal && topGoalMetrics && (
        <div className="stat-cell">
          <div className="card-header">
            <span className="stat-label">{topGoal.name}</span>
            <span className="stat-label">{topGoalMetrics.percentage.toFixed(0)}%</span>
          </div>
          <div className="progress-track progress-track--thin">
            <div className="progress-fill" style={{ width: `${topGoalMetrics.percentage}%` }} />
          </div>
        </div>
      )}

      <p className="field-helper" style={{ margin: 0 }}>
        Standard PWAs cannot pin live native widgets to the iOS or Android home screen, so this
        compact summary card acts as the built-in fallback.
      </p>
    </div>
  );
}
