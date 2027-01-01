import { useState } from 'react';
import {
  calculateCustomGoalMetrics,
  formatCurrency,
  formatDisplayDate,
  getCategoryInitials,
} from '../math';
import type {
  AppState,
  CustomGoal,
  FormulaModalInfo,
  GoalStatus,
  PrimaryGoalMetrics,
} from '../types';
import { GoalSvgIcon, PlusIcon } from './Icons';
import { LongPressHeading } from './LongPressHeading';

interface GoalsScreenProps {
  state: AppState;
  metrics: PrimaryGoalMetrics;
  todayISO: string;
  onOpenPrimaryDetail: () => void;
  onOpenGoalDetail: (goal: CustomGoal) => void;
  onCreateGoal: () => void;
  onShowFormula: (info: FormulaModalInfo) => void;
}

function statusClass(status: GoalStatus): string {
  if (status === 'Goal Reached') return 'status-badge--reached';
  if (status === 'On Track') return 'status-badge--on-track';
  if (status === 'Overdue') return 'status-badge--overdue';
  return 'status-badge--behind';
}

export function GoalsScreen({
  state,
  metrics,
  todayISO,
  onOpenPrimaryDetail,
  onOpenGoalDetail,
  onCreateGoal,
  onShowFormula,
}: GoalsScreenProps) {
  const [showArchived, setShowArchived] = useState(false);
  const cur = state.profile.currencySymbol;

  const activeGoals = state.customGoals.filter((g) => !g.archived);
  const archivedGoals = state.customGoals.filter((g) => g.archived);

  const primaryTitle = `${state.primaryGoal.targetAmount.toLocaleString('en-US')} by ${formatDisplayDate(
    state.primaryGoal.targetDate
  )}`;

  const primaryFormula: FormulaModalInfo = {
    title: primaryTitle,
    explanation: 'Primary goal progress excludes custom goals that are marked separate.',
    formulaLines: [
      `Total Savings: ${formatCurrency(metrics.totalSavings, cur)}`,
      `Reserved: ${formatCurrency(metrics.reservedForCustomGoals, cur)}`,
      `Primary Progress: ${formatCurrency(metrics.progress, cur)}`,
      `Remaining: ${formatCurrency(metrics.remaining, cur)}`,
      `Save / Month: ${formatCurrency(Math.round(metrics.savePerMonth), cur)}`,
    ],
    resultLabel: 'Status',
    resultValue: metrics.status,
  };

  return (
    <div className="app-main">
      {/* Pinned Primary Goal */}
      <button
        type="button"
        className="card card--primary"
        style={{ width: '100%', textAlign: 'left' }}
        onClick={onOpenPrimaryDetail}
      >
        <div className="card-header">
          <LongPressHeading info={primaryFormula} onShowFormula={onShowFormula}>
            <span className="card-title">{primaryTitle}</span>
          </LongPressHeading>
          <span className={`status-badge ${statusClass(metrics.status)}`}>{metrics.status}</span>
        </div>

        <div className="primary-progress-row">
          <span className="primary-amount">{formatCurrency(metrics.progress, cur)}</span>
          <span className="primary-percent">{metrics.percentage.toFixed(1)}%</span>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${metrics.percentage}%` }} />
        </div>

        <div className="stats-three">
          <div className="stat-cell">
            <div className="stat-label">Remaining</div>
            <div className="stat-value">{formatCurrency(metrics.remaining, cur)}</div>
          </div>
          <div className="stat-cell">
            <div className="stat-label">Save / Month</div>
            <div className="stat-value">{formatCurrency(Math.round(metrics.savePerMonth), cur)}</div>
          </div>
          <div className="stat-cell">
            <div className="stat-label">Months Left</div>
            <div className="stat-value">{metrics.monthsLeft}</div>
          </div>
        </div>
      </button>

      {metrics.nonCountingActiveGoalNames.length > 0 && (
        <div className="notice-line">
          Money set aside for {metrics.nonCountingActiveGoalNames.join(', ')} is not counted toward your{' '}
          {state.primaryGoal.targetAmount.toLocaleString('en-US')} goal.
        </div>
      )}

      <div className="card-header" style={{ marginTop: 2 }}>
        <h2 className="section-label" style={{ margin: 0 }}>
          Custom Goals ({activeGoals.length})
        </h2>
        <button id="new-goal-btn" type="button" className="mini-btn mini-btn--save" onClick={onCreateGoal}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <PlusIcon size={12} />
            New Goal
          </span>
        </button>
      </div>

      {activeGoals.length === 0 ? (
        <div className="empty-state">
          No custom goals yet. Tap New Goal to reserve money for something like a Japan Trip.
        </div>
      ) : (
        <div className="category-list">
          {activeGoals.map((goal) => {
            const gm = calculateCustomGoalMetrics(goal, state.transactions, todayISO);
            const monthlyFormula: FormulaModalInfo = {
              title: `${goal.name} — Required Monthly Saving`,
              explanation: 'Remaining target divided by calendar months to target month (min 1).',
              formulaLines: [
                `Target: ${formatCurrency(gm.target, cur)}${
                  goal.targetDate ? ` by ${formatDisplayDate(goal.targetDate)}` : ''
                }`,
                `Saved: ${formatCurrency(gm.saved, cur)}`,
                `Remaining: ${formatCurrency(gm.remaining, cur)}`,
                ...(gm.monthsRemaining !== null ? [`Months left: ${gm.monthsRemaining}`] : []),
              ],
              resultLabel: 'Required Monthly Saving',
              resultValue:
                gm.requiredMonthly !== null
                  ? formatCurrency(gm.requiredMonthly, cur)
                  : 'No target date',
            };

            return (
              <button
                key={goal.id}
                type="button"
                className="goal-row"
                onClick={() => onOpenGoalDetail(goal)}
              >
                <div className="goal-row-top">
                  <span className="cat-badge">
                    {goal.iconKey === 'monogram'
                      ? getCategoryInitials(goal.name)
                      : <GoalSvgIcon iconKey={goal.iconKey} size={13} />}
                  </span>
                  <span className="goal-row-name">{goal.name}</span>
                  <span className={`status-badge ${statusClass(gm.status)}`}>{gm.status}</span>
                </div>

                <div className="progress-track progress-track--thin">
                  <div className="progress-fill" style={{ width: `${gm.percentage}%` }} />
                </div>

                <div className="goal-row-meta">
                  <span>
                    {formatCurrency(gm.saved, cur)} / {formatCurrency(gm.target, cur)} (
                    {gm.percentage.toFixed(0)}%)
                  </span>
                  {gm.requiredMonthly !== null ? (
                    <LongPressHeading info={monthlyFormula} onShowFormula={onShowFormula}>
                      <span>{formatCurrency(gm.requiredMonthly, cur)}/month</span>
                    </LongPressHeading>
                  ) : (
                    <span>Remaining {formatCurrency(gm.remaining, cur)}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {archivedGoals.length > 0 && (
        <div style={{ marginTop: 4 }}>
          <button
            type="button"
            className="show-all-btn"
            onClick={() => setShowArchived((prev) => !prev)}
          >
            {showArchived
              ? 'Hide archived goals'
              : `Show archived goals (${archivedGoals.length})`}
          </button>
          {showArchived && (
            <div className="category-list" style={{ marginTop: 8 }}>
              {archivedGoals.map((goal) => {
                const gm = calculateCustomGoalMetrics(goal, state.transactions, todayISO);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    className="goal-row"
                    style={{ opacity: 0.78 }}
                    onClick={() => onOpenGoalDetail(goal)}
                  >
                    <div className="goal-row-top">
                      <span className="cat-badge">{getCategoryInitials(goal.name)}</span>
                      <span className="goal-row-name">{goal.name}</span>
                      <span className="status-badge status-badge--neutral">Archived</span>
                    </div>
                    <div className="goal-row-meta">
                      <span>
                        {formatCurrency(gm.saved, cur)} / {formatCurrency(gm.target, cur)}
                      </span>
                      <span>Remaining {formatCurrency(gm.remaining, cur)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
