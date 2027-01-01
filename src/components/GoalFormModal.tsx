import { useState } from 'react';
import { GOAL_ICON_OPTIONS } from '../constants';
import { getCategoryInitials } from '../math';
import type { CustomGoal, GoalIconKey } from '../types';
import { CloseIcon, GoalSvgIcon } from './Icons';

interface GoalFormModalProps {
  existing?: CustomGoal | null;
  currencySymbol: string;
  onSave: (data: {
    id?: string;
    name: string;
    targetAmount: number;
    targetDate: string;
    note: string;
    iconKey: GoalIconKey;
    savedAmount: number;
    archived: boolean;
    countsTowardPrimary: boolean;
  }) => void;
  onClose: () => void;
}

export function GoalFormModal({
  existing,
  currencySymbol,
  onSave,
  onClose,
}: GoalFormModalProps) {
  const [name, setName] = useState(existing?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(
    existing ? String(existing.targetAmount) : ''
  );
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? '');
  const [savedAmount, setSavedAmount] = useState(existing ? String(existing.savedAmount) : '0');
  const [note, setNote] = useState(existing?.note ?? '');
  const [iconKey, setIconKey] = useState<GoalIconKey>(existing?.iconKey ?? 'monogram');
  const [archived, setArchived] = useState(existing?.archived ?? false);
  const [countsTowardPrimary, setCountsTowardPrimary] = useState(
    existing?.countsTowardPrimary ?? false
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const targetNum = Number(targetAmount);
    const savedNum = savedAmount.trim() === '' ? 0 : Number(savedAmount);

    if (!cleanName) {
      setError('Enter a goal name.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setError('Target amount must be greater than 0.');
      return;
    }
    if (!Number.isFinite(savedNum) || savedNum < 0) {
      setError('Current saved amount must be 0 or greater.');
      return;
    }

    onSave({
      id: existing?.id,
      name: cleanName,
      targetAmount: Math.round(targetNum * 100) / 100,
      targetDate,
      note: note.trim(),
      iconKey,
      savedAmount: Math.round(savedNum * 100) / 100,
      archived,
      countsTowardPrimary,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-sheet form-stack" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="goal-form-title" className="modal-title">
            {existing ? 'Edit Goal' : 'New Custom Goal'}
          </h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <label className="field">
          <span className="field-label">Goal name</span>
          <input
            id="goal-name"
            className="field-input"
            type="text"
            placeholder="e.g. Japan Trip"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            autoFocus
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Target ({currencySymbol})</span>
            <input
              id="goal-target"
              className="field-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="10000"
              value={targetAmount}
              onChange={(e) => {
                setTargetAmount(e.target.value);
                setError('');
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Saved so far ({currencySymbol})</span>
            <input
              id="goal-saved"
              className="field-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="0"
              value={savedAmount}
              onChange={(e) => {
                setSavedAmount(e.target.value);
                setError('');
              }}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Target date (optional)</span>
          <input
            id="goal-target-date"
            className="field-input"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
          <span className="field-helper">
            Leave blank if there is no deadline. Opening Savings is never auto-added to custom goals.
          </span>
        </label>

        <div className="field">
          <span className="field-label">Badge icon (no emoji)</span>
          <div className="icon-picker" role="radiogroup" aria-label="Goal badge icon">
            {GOAL_ICON_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={iconKey === opt.key}
                aria-label={opt.label}
                title={opt.label}
                className={`icon-picker-item ${
                  iconKey === opt.key ? 'icon-picker-item--active' : ''
                }`}
                onClick={() => setIconKey(opt.key)}
              >
                {opt.key === 'monogram' ? (
                  getCategoryInitials(name || 'GL')
                ) : (
                  <GoalSvgIcon iconKey={opt.key} size={15} />
                )}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <input
            id="goal-note"
            className="field-input"
            type="text"
            placeholder="Optional note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <label className="checkbox-row">
          <input
            id="goal-counts-primary"
            type="checkbox"
            checked={countsTowardPrimary}
            onChange={(e) => setCountsTowardPrimary(e.target.checked)}
          />
          <span className="checkbox-row-text">
            <strong>Counts toward primary goal</strong>
            <br />
            <span className="text-muted">
              Off by default so reserved money is kept separate from your primary goal progress.
            </span>
          </span>
        </label>

        {existing && (
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
            />
            <span className="checkbox-row-text">
              <strong>Archive this goal</strong>
              <br />
              <span className="text-muted">
                Moves it out of the active goals list without deleting it.
              </span>
            </span>
          </label>
        )}

        {error && (
          <div className="field-error" role="alert">
            {error}
          </div>
        )}

        <div className="btn-row">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Cancel
          </button>
          <button id="goal-save-btn" type="submit" className="primary-btn">
            {existing ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      </form>
    </div>
  );
}
