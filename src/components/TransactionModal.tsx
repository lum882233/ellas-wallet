import { useState } from 'react';
import { clampDateToStart, formatDisplayDate, getTodayISO } from '../math';
import type { Category, CustomGoal, Transaction, TransactionType } from '../types';
import { CloseIcon } from './Icons';

interface TransactionModalProps {
  initialType: TransactionType;
  existing?: Transaction | null;
  categories: Category[];
  customGoals: CustomGoal[];
  recordingStartDate: string;
  currencySymbol: string;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    goalId?: string;
    isGoalSpend?: boolean;
  }) => void;
  onDelete?: (tx: Transaction) => void;
  onClose: () => void;
}

export function TransactionModal({
  initialType,
  existing,
  categories,
  customGoals,
  recordingStartDate,
  currencySymbol,
  onSave,
  onDelete,
  onClose,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(existing?.type ?? initialType);
  const typeCategories = categories.filter((c) => c.type === type);
  const activeGoals = customGoals.filter((g) => !g.archived || g.id === existing?.goalId);

  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [categoryId, setCategoryId] = useState(
    existing && typeCategories.some((c) => c.id === existing.categoryId)
      ? existing.categoryId
      : typeCategories[0]?.id ?? ''
  );
  const [date, setDate] = useState(
    existing?.date ?? clampDateToStart(getTodayISO(), recordingStartDate)
  );
  const [note, setNote] = useState(existing?.note ?? '');
  const [goalId, setGoalId] = useState(existing?.goalId ?? '');
  const [error, setError] = useState('');

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = categories.filter((c) => c.type === nextType);
    setCategoryId(nextCats[0]?.id ?? '');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    if (!date || date < recordingStartDate) {
      setError(`Date cannot be earlier than ${formatDisplayDate(recordingStartDate)}.`);
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    onSave({
      id: existing?.id,
      type,
      amount: Math.round(numeric * 100) / 100,
      categoryId,
      date,
      note: note.trim(),
      goalId: goalId || undefined,
      isGoalSpend: existing?.isGoalSpend,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-sheet form-stack" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="tx-modal-title" className="modal-title">
            {existing ? 'Edit Transaction' : type === 'income' ? 'Add Income' : 'Add Expense'}
          </h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="toggle-pill" role="tablist" aria-label="Transaction type">
          <button
            type="button"
            role="tab"
            aria-selected={type === 'income'}
            className={`toggle-pill-btn ${type === 'income' ? 'toggle-pill-btn--active-income' : ''}`}
            onClick={() => handleTypeChange('income')}
          >
            Income
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === 'expense'}
            className={`toggle-pill-btn ${type === 'expense' ? 'toggle-pill-btn--active-expense' : ''}`}
            onClick={() => handleTypeChange('expense')}
          >
            Expense
          </button>
        </div>

        <label className="field">
          <span className="field-label">Amount ({currencySymbol})</span>
          <input
            id="tx-amount"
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

        <div className="field-row">
          <label className="field">
            <span className="field-label">Category</span>
            <select
              id="tx-category"
              className="field-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {typeCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Date</span>
            <input
              id="tx-date"
              className="field-input"
              type="date"
              min={recordingStartDate}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError('');
              }}
            />
          </label>
        </div>

        {activeGoals.length > 0 && (
          <label className="field">
            <span className="field-label">Tag to custom goal (optional)</span>
            <select
              id="tx-goal"
              className="field-select"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
            >
              <option value="">None</option>
              {activeGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </select>
            <span className="field-helper">
              {type === 'income'
                ? 'Adds this amount to the tagged goal’s saved amount.'
                : 'Subtracts this amount from the tagged goal’s saved amount (floor 0).'}
            </span>
          </label>
        )}

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <input
            id="tx-note"
            className="field-input"
            type="text"
            placeholder="Optional description"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {error && (
          <div className="field-error" role="alert">
            {error}
          </div>
        )}

        <div className="btn-row">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Cancel
          </button>
          <button id="tx-save-btn" type="submit" className="primary-btn">
            {existing ? 'Save Changes' : 'Save'}
          </button>
        </div>

        {existing && onDelete && (
          <button
            type="button"
            className="danger-btn"
            onClick={() => onDelete(existing)}
          >
            Delete Transaction
          </button>
        )}
      </form>
    </div>
  );
}
