import { useState } from 'react';
import {
  calculateCustomGoalMetrics,
  clampDateToStart,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCategoryInitials,
  getMonthKeyFromDate,
} from '../math';
import type {
  AppState,
  CustomGoal,
  FormulaModalInfo,
  GoalStatus,
  PrimaryGoalMetrics,
} from '../types';
import { CloseIcon, GoalSvgIcon } from './Icons';
import { LongPressHeading } from './LongPressHeading';

function statusClass(status: GoalStatus): string {
  if (status === 'Goal Reached') return 'status-badge--reached';
  if (status === 'On Track') return 'status-badge--on-track';
  if (status === 'Overdue') return 'status-badge--overdue';
  return 'status-badge--behind';
}

interface PrimaryGoalDetailModalProps {
  state: AppState;
  metrics: PrimaryGoalMetrics;
  todayISO: string;
  onEditPrimary: () => void;
  onShowFormula: (info: FormulaModalInfo) => void;
  onClose: () => void;
}

export function PrimaryGoalDetailModal({
  state,
  metrics,
  todayISO,
  onEditPrimary,
  onShowFormula,
  onClose,
}: PrimaryGoalDetailModalProps) {
  const cur = state.profile.currencySymbol;
  const title = `${state.primaryGoal.targetAmount.toLocaleString('en-US')} by ${formatDisplayDate(
    state.primaryGoal.targetDate
  )}`;

  const totalFormula: FormulaModalInfo = {
    title: 'Total Savings',
    explanation: 'Opening Savings plus all net savings (income minus expenses) from the recording start date onward.',
    formulaLines: [
      `Opening Savings: ${formatCurrency(state.openingSavings.amount, cur)}`,
      `Cumulative Income: ${formatCurrency(metrics.cumulativeIncome, cur)}`,
      `Cumulative Expenses: ${formatCurrency(metrics.cumulativeExpense, cur)}`,
      `Cumulative Net: ${formatCurrency(metrics.cumulativeNet, cur)}`,
    ],
    resultLabel: 'Total Savings',
    resultValue: formatCurrency(metrics.totalSavings, cur),
  };

  const reservedFormula: FormulaModalInfo = {
    title: 'Reserved',
    explanation: 'Money set aside in custom goals where "Counts toward primary goal" is turned off.',
    formulaLines: [
      metrics.nonCountingActiveGoalNames.length > 0
        ? `Goals: ${metrics.nonCountingActiveGoalNames.join(', ')}`
        : 'No separate goals active.',
    ],
    resultLabel: 'Reserved',
    resultValue: formatCurrency(metrics.reservedForCustomGoals, cur),
  };

  const progressFormula: FormulaModalInfo = {
    title: 'Primary Goal Progress',
    explanation: 'Total Savings minus Reserved money for separate custom goals, floored at 0.',
    formulaLines: [
      `Total Savings: ${formatCurrency(metrics.totalSavings, cur)}`,
      `Reserved: ${formatCurrency(metrics.reservedForCustomGoals, cur)}`,
      `Formula: max(0, Total - Reserved)`,
    ],
    resultLabel: 'Primary Progress',
    resultValue: formatCurrency(metrics.progress, cur),
  };

  const saveMonthFormula: FormulaModalInfo = {
    title: 'Save / Month',
    explanation: 'Remaining primary goal target divided by calendar months left.',
    formulaLines: [
      `Remaining: ${formatCurrency(metrics.remaining, cur)}`,
      `Months Left: ${metrics.monthsLeft}`,
    ],
    resultLabel: 'Save / Month',
    resultValue: formatCurrency(Math.round(metrics.savePerMonth), cur),
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="primary-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet form-stack">
        <div className="modal-header">
          <div>
            <h2 id="primary-detail-title" className="modal-title">
              {title}
            </h2>
            <div className="field-helper">
              Born {formatDisplayDate(state.profile.birthdate)}
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="card card--compact card--primary">
          <div className="card-header">
            <span className="primary-amount">{formatCurrency(metrics.progress, cur)}</span>
            <span className={`status-badge ${statusClass(metrics.status)}`}>{metrics.status}</span>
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
              <LongPressHeading info={saveMonthFormula} onShowFormula={onShowFormula}>
                <div className="stat-label">Save / Month</div>
              </LongPressHeading>
              <div className="stat-value">{formatCurrency(Math.round(metrics.savePerMonth), cur)}</div>
            </div>
            <div className="stat-cell">
              <div className="stat-label">Months Left</div>
              <div className="stat-value">{metrics.monthsLeft}</div>
            </div>
          </div>
        </div>

        <div className="money-strip">
          <div className="money-strip-item">
            <LongPressHeading info={totalFormula} onShowFormula={onShowFormula}>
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
          <div className={`money-strip-item ${metrics.isNegativeFlag ? 'money-strip-item--warn' : ''}`}>
            <LongPressHeading info={progressFormula} onShowFormula={onShowFormula}>
              <div className="money-strip-label">Primary Progress</div>
            </LongPressHeading>
            <div className="money-strip-val">{formatCurrency(metrics.progress, cur)}</div>
          </div>
        </div>

        {metrics.isNegativeFlag && (
          <div className="flag-note">
            Reserved money exceeds Total Savings. Primary Goal Progress is floored at {formatCurrency(0, cur)}.
          </div>
        )}

        <div className="notice-line">
          {metrics.nonCountingActiveGoalNames.length > 0
            ? `Money set aside for ${metrics.nonCountingActiveGoalNames.join(', ')} is not counted toward your ${state.primaryGoal.targetAmount.toLocaleString('en-US')} goal.`
            : `All saved funds currently count toward your ${state.primaryGoal.targetAmount.toLocaleString('en-US')} goal.`}
        </div>

        <div className="card card--compact form-stack" style={{ gap: 6, background: 'var(--surface-subtle)' }}>
          <div className="card-header">
            <span className="field-label">Opening Savings ({formatDisplayDate(state.openingSavings.asOfDate)})</span>
            <strong style={{ fontSize: 12.5 }}>{formatCurrency(state.openingSavings.amount, cur)}</strong>
          </div>
          <div className="card-header">
            <span className="field-label">Cumulative Net from {formatDisplayDate(state.profile.recordingStartDate)}</span>
            <strong style={{ fontSize: 12.5 }}>{formatCurrency(metrics.cumulativeNet, cur)}</strong>
          </div>
          <div className="card-header">
            <span className="field-label">Custom goals counted toward primary</span>
            <strong style={{ fontSize: 12.5 }}>{formatCurrency(metrics.countedCustomGoalsTotal, cur)}</strong>
          </div>
          <div className="card-header">
            <span className="field-label">Spent on goals total</span>
            <strong style={{ fontSize: 12.5 }}>{formatCurrency(metrics.spentOnGoalsTotal, cur)}</strong>
          </div>
          <div className="card-header">
            <span className="field-label">Calculated as of</span>
            <span className="field-helper">{formatMonthLabel(getMonthKeyFromDate(todayISO), 'full')}</span>
          </div>
        </div>

        <div className="btn-row">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
          <button type="button" className="primary-btn" onClick={onEditPrimary}>
            Edit Target
          </button>
        </div>
      </div>
    </div>
  );
}

interface GoalDetailModalProps {
  goal: CustomGoal;
  state: AppState;
  todayISO: string;
  onAdjustSaved: (goalId: string, delta: number) => void;
  onSpendFromGoal: (data: {
    goalId: string;
    amount: number;
    categoryId: string;
    date: string;
    note: string;
  }) => void;
  onEdit: (goal: CustomGoal) => void;
  onToggleArchive: (goal: CustomGoal) => void;
  onDelete: (goal: CustomGoal) => void;
  onShowFormula: (info: FormulaModalInfo) => void;
  onClose: () => void;
}

type GoalActionPanel = null | 'add' | 'withdraw' | 'spend';

export function GoalDetailModal({
  goal,
  state,
  todayISO,
  onAdjustSaved,
  onSpendFromGoal,
  onEdit,
  onToggleArchive,
  onDelete,
  onShowFormula,
  onClose,
}: GoalDetailModalProps) {
  const cur = state.profile.currencySymbol;
  const metrics = calculateCustomGoalMetrics(goal, state.transactions, todayISO);
  const expenseCategories = state.categories.filter((c) => c.type === 'expense');

  const [panel, setPanel] = useState<GoalActionPanel>(null);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(expenseCategories[0]?.id ?? '');
  const [date, setDate] = useState(clampDateToStart(todayISO, state.profile.recordingStartDate));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const monthlyFormula: FormulaModalInfo = {
    title: `${goal.name} — Required Monthly Saving`,
    explanation:
      'Remaining target divided by calendar months from the current month to the target month (minimum 1 month).',
    formulaLines:
      goal.targetDate && metrics.monthsRemaining !== null && metrics.requiredMonthly !== null
        ? [
            `Target: ${formatCurrency(metrics.target, cur)} by ${formatDisplayDate(goal.targetDate)}`,
            `Saved: ${formatCurrency(metrics.saved, cur)}`,
            `Remaining: ${formatCurrency(metrics.remaining, cur)}`,
            `Months remaining: ${metrics.monthsRemaining}`,
            `Formula: ${formatCurrency(metrics.remaining, cur)} / ${Math.max(
              1,
              metrics.monthsRemaining
            )}`,
          ]
        : ['No target date set for this goal.'],
    resultLabel: 'Required Monthly Saving',
    resultValue:
      metrics.requiredMonthly !== null
        ? formatCurrency(metrics.requiredMonthly, cur)
        : 'Not set',
  };

  const resetPanel = (next: GoalActionPanel) => {
    setPanel(panel === next ? null : next);
    setAmount('');
    setNote('');
    setError('');
  };

  const handlePanelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    if (panel === 'add') {
      onAdjustSaved(goal.id, Math.round(numeric * 100) / 100);
      setPanel(null);
      setAmount('');
      return;
    }

    if (panel === 'withdraw') {
      onAdjustSaved(goal.id, -Math.round(numeric * 100) / 100);
      setPanel(null);
      setAmount('');
      return;
    }

    if (panel === 'spend') {
      if (!date || date < state.profile.recordingStartDate) {
        setError(`Date cannot be earlier than ${formatDisplayDate(state.profile.recordingStartDate)}.`);
        return;
      }
      if (!categoryId) {
        setError('Select an expense category.');
        return;
      }
      onSpendFromGoal({
        goalId: goal.id,
        amount: Math.round(numeric * 100) / 100,
        categoryId,
        date,
        note: note.trim() || `Spent from ${goal.name}`,
      });
      setPanel(null);
      setAmount('');
      setNote('');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet form-stack">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <span className="cat-badge">
              {goal.iconKey === 'monogram'
                ? getCategoryInitials(goal.name)
                : <GoalSvgIcon iconKey={goal.iconKey} size={14} />}
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 id="goal-detail-title" className="modal-title">
                {goal.name}
              </h2>
              {goal.targetDate && (
                <div className="field-helper">Target: {formatDisplayDate(goal.targetDate)}</div>
              )}
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="card card--compact" style={{ background: 'var(--surface-subtle)' }}>
          <div className="card-header">
            <span className="primary-amount" style={{ fontSize: 20 }}>
              {formatCurrency(metrics.saved, cur)}{' '}
              <span className="text-muted" style={{ fontSize: 13, fontWeight: 600 }}>
                / {formatCurrency(metrics.target, cur)}
              </span>
            </span>
            <span className={`status-badge ${statusClass(metrics.status)}`}>{metrics.status}</span>
          </div>

          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${metrics.percentage}%` }} />
          </div>

          <div className="stats-three" style={{ marginTop: 10 }}>
            <div className="stat-cell">
              <div className="stat-label">Remaining</div>
              <div className="stat-value">{formatCurrency(metrics.remaining, cur)}</div>
            </div>
            <div className="stat-cell">
              <div className="stat-label">Progress</div>
              <div className="stat-value">{metrics.percentage.toFixed(1)}%</div>
            </div>
            <div className="stat-cell">
              <div className="stat-label">Months Left</div>
              <div className="stat-value">
                {metrics.monthsRemaining !== null ? metrics.monthsRemaining : 'None'}
              </div>
            </div>
          </div>

          {metrics.requiredMonthly !== null && (
            <div className="card-header" style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <LongPressHeading info={monthlyFormula} onShowFormula={onShowFormula}>
                <span className="field-label">Required Monthly Saving</span>
              </LongPressHeading>
              <strong style={{ fontSize: 14, color: 'var(--accent)' }}>
                {formatCurrency(metrics.requiredMonthly, cur)} / month
              </strong>
            </div>
          )}

          <div className="card-header" style={{ marginTop: 6 }}>
            <span className="field-helper">
              This month net to goal: {formatCurrency(metrics.thisMonthNetToGoal, cur)}
            </span>
            {metrics.thisMonthShortfall !== null && metrics.status !== 'Goal Reached' && metrics.status !== 'Overdue' && (
              <span className="field-helper">
                Shortfall: {formatCurrency(metrics.thisMonthShortfall, cur)}
              </span>
            )}
          </div>
        </div>

        <div className="notice-line">
          {goal.countsTowardPrimary
            ? `This goal counts toward your ${state.primaryGoal.targetAmount.toLocaleString('en-US')} primary goal.`
            : `Money set aside for ${goal.name} is not counted toward your ${state.primaryGoal.targetAmount.toLocaleString('en-US')} goal.`}
        </div>

        {goal.note && (
          <div className="field-helper" style={{ fontSize: 12 }}>
            Note: {goal.note}
          </div>
        )}

        {/* Action buttons: Add / Withdraw / Spend from goal */}
        <div className="btn-row--three" style={{ display: 'grid', gap: 6 }}>
          <button
            type="button"
            className="mini-btn"
            style={{
              height: 36,
              background: panel === 'add' ? 'var(--income-btn)' : 'var(--surface-elevated)',
              color: panel === 'add' ? 'var(--income-btn-text)' : 'var(--income)',
            }}
            onClick={() => resetPanel('add')}
          >
            Add Money
          </button>
          <button
            type="button"
            className="mini-btn"
            style={{
              height: 36,
              background: panel === 'withdraw' ? 'var(--accent)' : 'var(--surface-elevated)',
              color: panel === 'withdraw' ? 'var(--accent-text)' : 'var(--text)',
            }}
            onClick={() => resetPanel('withdraw')}
          >
            Withdraw
          </button>
          <button
            type="button"
            id="goal-spend-btn"
            className="mini-btn"
            style={{
              height: 36,
              background: panel === 'spend' ? 'var(--expense-btn)' : 'var(--surface-elevated)',
              color: panel === 'spend' ? 'var(--expense-btn-text)' : 'var(--expense)',
            }}
            onClick={() => resetPanel('spend')}
          >
            Spend
          </button>
        </div>

        {panel && (
          <form
            className="card card--compact form-stack"
            style={{ background: 'var(--surface-subtle)' }}
            onSubmit={handlePanelSubmit}
          >
            <div className="card-title">
              {panel === 'add'
                ? 'Add reserved money'
                : panel === 'withdraw'
                  ? 'Withdraw reserved money'
                  : 'Spend from goal'}
            </div>

            <label className="field">
              <span className="field-label">Amount ({currencySymbolLabel(cur)})</span>
              <input
                id="goal-action-amount"
                className="field-input"
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError('');
                }}
                autoFocus
              />
            </label>

            {panel === 'spend' && (
              <>
                <div className="field-row">
                  <label className="field">
                    <span className="field-label">Expense category</span>
                    <select
                      id="goal-spend-category"
                      className="field-select"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      {expenseCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Date</span>
                    <input
                      id="goal-spend-date"
                      className="field-input"
                      type="date"
                      min={state.profile.recordingStartDate}
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        setError('');
                      }}
                    />
                  </label>
                </div>
                <label className="field">
                  <span className="field-label">Note (optional)</span>
                  <input
                    className="field-input"
                    type="text"
                    placeholder={`Spent from ${goal.name}`}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                <span className="field-helper">
                  Reduces {goal.name}’s saved amount and records one expense transaction so Total
                  Savings and Reserved each decrease once with no double-counting.
                </span>
              </>
            )}

            {error && <div className="field-error">{error}</div>}

            <div className="btn-row">
              <button type="button" className="secondary-btn" onClick={() => setPanel(null)}>
                Cancel
              </button>
              <button id="goal-action-submit" type="submit" className="primary-btn">
                {panel === 'add' ? 'Add' : panel === 'withdraw' ? 'Withdraw' : 'Record Spend'}
              </button>
            </div>
          </form>
        )}

        <div className="btn-row--three" style={{ display: 'grid', gap: 6 }}>
          <button type="button" className="secondary-btn" onClick={() => onEdit(goal)}>
            Edit
          </button>
          <button type="button" className="secondary-btn" onClick={() => onToggleArchive(goal)}>
            {goal.archived ? 'Restore' : 'Archive'}
          </button>
          <button type="button" className="danger-btn" onClick={() => onDelete(goal)}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function currencySymbolLabel(cur: string): string {
  return cur;
}
