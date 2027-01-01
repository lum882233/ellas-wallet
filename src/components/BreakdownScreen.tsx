import { useState } from 'react';
import {
  buildCategoryBreakdown,
  filterTransactionsByPeriod,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCategoryInitials,
  shiftMonth,
} from '../math';
import type {
  AppState,
  FormulaModalInfo,
  PeriodMode,
  Transaction,
  TransactionType,
} from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { LongPressHeading } from './LongPressHeading';

interface BreakdownScreenProps {
  state: AppState;
  selectedMonth: string;
  onChangeMonth: (next: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onShowFormula: (info: FormulaModalInfo) => void;
}

export function BreakdownScreen({
  state,
  selectedMonth,
  onChangeMonth,
  onEditTransaction,
  onDeleteTransaction,
  onShowFormula,
}: BreakdownScreenProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [selectedYear, setSelectedYear] = useState(() => Number(selectedMonth.slice(0, 4)));
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  const cur = state.profile.currencySymbol;
  const periodTx = filterTransactionsByPeriod(
    state.transactions,
    mode,
    selectedMonth,
    selectedYear,
    state.profile.recordingStartDate
  );

  const breakdown = buildCategoryBreakdown(state.categories, periodTx, type, false);
  const sumPct = breakdown.items.reduce((s, item) => s + item.percentage, 0);

  const periodLabel =
    mode === 'monthly'
      ? formatMonthLabel(selectedMonth, 'full')
      : mode === 'yearly'
        ? String(selectedYear)
        : `All time from ${formatDisplayDate(state.profile.recordingStartDate)}`;

  const pctFormula: FormulaModalInfo = {
    title: 'Breakdown Percentages',
    explanation:
      'Each category percentage represents its share of the selected period and type. Opening Savings is excluded from income; spending from custom goals is included as an expense.',
    formulaLines: [
      `Period: ${periodLabel}`,
      `Type: ${type === 'income' ? 'Income' : 'Expenses'}`,
      `Total: ${formatCurrency(breakdown.total, cur)}`,
      `Sum of percentages: ${breakdown.total > 0 ? sumPct.toFixed(1) : '0.0'}%`,
    ],
    resultLabel: 'Total',
    resultValue: formatCurrency(breakdown.total, cur),
  };

  return (
    <div className="app-main">
      <div className="card form-stack">
        <div className="toggle-pill" role="tablist" aria-label="Breakdown type">
          <button
            id="breakdown-toggle-income"
            type="button"
            role="tab"
            aria-selected={type === 'income'}
            className={`toggle-pill-btn ${type === 'income' ? 'toggle-pill-btn--active-income' : ''}`}
            onClick={() => {
              setType('income');
              setExpandedCatId(null);
            }}
          >
            Income
          </button>
          <button
            id="breakdown-toggle-expense"
            type="button"
            role="tab"
            aria-selected={type === 'expense'}
            className={`toggle-pill-btn ${type === 'expense' ? 'toggle-pill-btn--active-expense' : ''}`}
            onClick={() => {
              setType('expense');
              setExpandedCatId(null);
            }}
          >
            Expenses
          </button>
        </div>

        <div className="period-controls">
          <div className="toggle-pill toggle-pill--three" role="tablist" aria-label="Period mode">
            {(['monthly', 'yearly', 'all'] as PeriodMode[]).map((p) => (
              <button
                key={p}
                id={`breakdown-period-${p}`}
                type="button"
                role="tab"
                aria-selected={mode === p}
                className={`toggle-pill-btn ${mode === p ? 'toggle-pill-btn--active-accent' : ''}`}
                onClick={() => {
                  setMode(p);
                  setExpandedCatId(null);
                }}
              >
                {p === 'monthly' ? 'Monthly' : p === 'yearly' ? 'Yearly' : 'All time'}
              </button>
            ))}
          </div>

          {mode === 'monthly' && (
            <div className="period-picker-row">
              <button
                type="button"
                className="icon-btn"
                aria-label="Previous month"
                onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
              >
                <ChevronLeftIcon />
              </button>
              <strong style={{ fontSize: 13 }}>{formatMonthLabel(selectedMonth, 'full')}</strong>
              <button
                type="button"
                className="icon-btn"
                aria-label="Next month"
                onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
              >
                <ChevronRightIcon />
              </button>
            </div>
          )}

          {mode === 'yearly' && (
            <div className="period-picker-row">
              <button
                type="button"
                className="icon-btn"
                aria-label="Previous year"
                onClick={() => setSelectedYear((y) => y - 1)}
              >
                <ChevronLeftIcon />
              </button>
              <strong style={{ fontSize: 13 }}>{selectedYear}</strong>
              <button
                type="button"
                className="icon-btn"
                aria-label="Next year"
                onClick={() => setSelectedYear((y) => y + 1)}
              >
                <ChevronRightIcon />
              </button>
            </div>
          )}
        </div>

        <div className="divider" />

        <div className="period-total-card">
          <div>
            <div className="stat-label">{periodLabel}</div>
            <LongPressHeading info={pctFormula} onShowFormula={onShowFormula}>
              <div className="card-title" style={{ marginTop: 2 }}>
                Total {type === 'income' ? 'Income' : 'Expenses'}
              </div>
            </LongPressHeading>
          </div>
          <div
            className={`period-total-val ${type === 'income' ? 'text-income' : 'text-expense'}`}
          >
            {formatCurrency(breakdown.total, cur)}
          </div>
        </div>
      </div>

      {breakdown.items.length === 0 ? (
        <div className="empty-state">
          No {type} transactions recorded for {periodLabel}.
        </div>
      ) : (
        <div className="category-list">
          {breakdown.items.map((item) => {
            const isOpen = expandedCatId === item.category.id;
            return (
              <div key={item.category.id} className="category-row">
                <button
                  type="button"
                  className="category-row-btn"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedCatId(isOpen ? null : item.category.id)}
                >
                  <div className="category-row-top">
                    <span
                      className={`cat-badge ${
                        type === 'income' ? 'cat-badge--income' : 'cat-badge--expense'
                      }`}
                    >
                      {getCategoryInitials(item.category.name)}
                    </span>
                    <span className="cat-name">{item.category.name}</span>
                    <span className="cat-amount">{formatCurrency(item.total, cur)}</span>
                    <LongPressHeading info={pctFormula} onShowFormula={onShowFormula}>
                      <span className="cat-percent">{item.percentage.toFixed(1)}%</span>
                    </LongPressHeading>
                  </div>
                  <div className="progress-track progress-track--thin">
                    <div
                      className={`progress-fill ${
                        type === 'income' ? 'progress-fill--income' : 'progress-fill--expense'
                      }`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="tx-list">
                    {item.transactions.map((tx) => {
                      const goalName = tx.goalId
                        ? state.customGoals.find((g) => g.id === tx.goalId)?.name
                        : undefined;
                      return (
                        <div key={tx.id} className="tx-item">
                          <div className="tx-item-main">
                            <div className="tx-item-title">
                              {tx.note || item.category.name}
                            </div>
                            <div className="tx-item-sub">
                              {formatDisplayDate(tx.date)}
                              {goalName
                                ? tx.isGoalSpend
                                  ? ` · Spent from ${goalName}`
                                  : ` · Goal: ${goalName}`
                                : ''}
                            </div>
                          </div>
                          <div className="tx-item-right">
                            <span
                              className={`tx-item-amount ${
                                tx.type === 'income' ? 'text-income' : 'text-expense'
                              }`}
                            >
                              {formatCurrency(tx.amount, cur)}
                            </span>
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => onEditTransaction(tx)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="mini-btn mini-btn--danger"
                              onClick={() => onDeleteTransaction(tx)}
                            >
                              Del
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {breakdown.total > 0 && (
        <div className="notice-line" style={{ textAlign: 'center' }}>
          <LongPressHeading info={pctFormula} onShowFormula={onShowFormula}>
            <span>Percentages total: {sumPct.toFixed(1)}%</span>
          </LongPressHeading>
        </div>
      )}
    </div>
  );
}
