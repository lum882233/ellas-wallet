import { useState } from 'react';
import {
  formatCompactNumber,
  formatCurrency,
  formatDateISO,
  formatDisplayDate,
  formatMonthLabel,
  getDaysInMonth,
  shiftMonth,
} from '../math';
import type { AppState, Transaction, TransactionType } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons';

interface HistoryModalProps {
  state: AppState;
  initialMonth: string;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onClose: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function HistoryModal({
  state,
  initialMonth,
  onEditTransaction,
  onDeleteTransaction,
  onClose,
}: HistoryModalProps) {
  const [monthKey, setMonthKey] = useState(initialMonth);
  const [type, setType] = useState<TransactionType>('expense');
  const [selectedDate, setSelectedDate] = useState<string>(`${initialMonth}-01`);

  const cur = state.profile.currencySymbol;
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayJs = new Date(year, month - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingBlanks = (firstDayJs + 6) % 7; // Convert to Mon=0..Sun=6

  const monthTx = state.transactions.filter(
    (t) =>
      t.date >= state.profile.recordingStartDate &&
      t.date.startsWith(monthKey) &&
      t.type === type
  );

  const totalsByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();
  for (const tx of monthTx) {
    totalsByDay.set(tx.date, (totalsByDay.get(tx.date) ?? 0) + tx.amount);
    countByDay.set(tx.date, (countByDay.get(tx.date) ?? 0) + 1);
  }

  const dayTx = monthTx.filter((t) => t.date === selectedDate);
  const dayTotal = dayTx.reduce((s, t) => s + t.amount, 0);

  const changeMonth = (delta: number) => {
    const next = shiftMonth(monthKey, delta);
    setMonthKey(next);
    setSelectedDate(`${next}-01`);
  };

  const categoryName = (id: string) =>
    state.categories.find((c) => c.id === id)?.name ?? 'Other';

  return (
    <div
      className="modal-backdrop modal-backdrop--center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h2 id="history-title" className="modal-title">
            History
          </h2>
          <button type="button" className="icon-btn" aria-label="Close history" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="period-picker-row">
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeftIcon />
          </button>
          <strong style={{ fontSize: 13.5 }}>{formatMonthLabel(monthKey, 'full')}</strong>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            <ChevronRightIcon />
          </button>
        </div>

        <div className="toggle-pill" role="tablist" aria-label="History type">
          <button
            type="button"
            role="tab"
            aria-selected={type === 'income'}
            className={`toggle-pill-btn ${type === 'income' ? 'toggle-pill-btn--active-income' : ''}`}
            onClick={() => setType('income')}
          >
            Income
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === 'expense'}
            className={`toggle-pill-btn ${type === 'expense' ? 'toggle-pill-btn--active-expense' : ''}`}
            onClick={() => setType('expense')}
          >
            Expenses
          </button>
        </div>

        <div>
          <div className="calendar-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="cal-day cal-day--empty" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = formatDateISO(year, month, dayNum);
              const total = totalsByDay.get(iso) ?? 0;
              const count = countByDay.get(iso) ?? 0;
              const isSelected = selectedDate === iso;
              const isBeforeStart = iso < state.profile.recordingStartDate;

              return (
                <button
                  key={iso}
                  type="button"
                  className={`cal-day ${isSelected ? 'cal-day--selected' : ''} ${
                    isBeforeStart ? 'cal-day--disabled' : ''
                  }`}
                  onClick={() => setSelectedDate(iso)}
                  aria-label={`${formatDisplayDate(iso)}${
                    total > 0 ? `, ${formatCurrency(total, cur)}` : ''
                  }`}
                >
                  <span className="cal-day-num">{dayNum}</span>
                  {count > 0 && (
                    <>
                      <span
                        className={`cal-day-total ${
                          type === 'income' ? 'text-income' : 'text-expense'
                        }`}
                      >
                        {formatCompactNumber(total)}
                      </span>
                      <span
                        className={`cal-dot ${
                          type === 'income' ? 'cal-dot--income' : 'cal-dot--expense'
                        }`}
                      />
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card card--compact" style={{ background: 'var(--surface-subtle)' }}>
          <div className="card-header">
            <span className="card-title">{formatDisplayDate(selectedDate)}</span>
            <span
              className={`tx-item-amount ${
                type === 'income' ? 'text-income' : 'text-expense'
              }`}
            >
              {formatCurrency(dayTotal, cur)}
            </span>
          </div>

          {dayTx.length === 0 ? (
            <div className="field-helper" style={{ marginTop: 6 }}>
              No {type} transactions on this day.
            </div>
          ) : (
            <div className="tx-list">
              {dayTx.map((tx) => {
                const goalName = tx.goalId
                  ? state.customGoals.find((g) => g.id === tx.goalId)?.name
                  : undefined;
                return (
                  <div key={tx.id} className="tx-item">
                    <div className="tx-item-main">
                      <div className="tx-item-title">{tx.note || categoryName(tx.categoryId)}</div>
                      <div className="tx-item-sub">
                        {categoryName(tx.categoryId)}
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
                          type === 'income' ? 'text-income' : 'text-expense'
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
      </div>
    </div>
  );
}
