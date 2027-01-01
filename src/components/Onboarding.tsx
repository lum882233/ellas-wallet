import { useState } from 'react';
import { APP_NAME } from '../constants';
import { formatDisplayDate } from '../math';
import type { OpeningSavings, PrimaryGoal, ProfileSettings } from '../types';
import { InstallGuideModal, InstallHintBanner } from './InstallHint';

interface OnboardingProps {
  openingSavings: OpeningSavings;
  profile: ProfileSettings;
  primaryGoal: PrimaryGoal;
  installHintDismissed: boolean;
  onDismissInstallHint: () => void;
  onComplete: (opening: OpeningSavings, currencySymbol: string) => void;
  onSkip: () => void;
}

export function Onboarding({
  openingSavings,
  profile,
  primaryGoal,
  installHintDismissed,
  onDismissInstallHint,
  onComplete,
  onSkip,
}: OnboardingProps) {
  const [amountInput, setAmountInput] = useState(
    openingSavings.amount > 0 ? String(openingSavings.amount) : ''
  );
  const [asOfDate, setAsOfDate] = useState(openingSavings.asOfDate);
  const [currencySymbol, setCurrencySymbol] = useState(profile.currencySymbol);
  const [note, setNote] = useState(openingSavings.note);
  const [error, setError] = useState('');
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = amountInput.trim() === '' ? 0 : Number(amountInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Enter 0 or a positive opening amount.');
      return;
    }
    if (!asOfDate) {
      setError('Select an as-of date.');
      return;
    }
    onComplete(
      {
        amount: parsed,
        asOfDate,
        note: note.trim(),
      },
      currencySymbol.trim() || 'HK$'
    );
  };

  return (
    <div className="onboarding-wrap">
      <div className="onboarding-hero">
        <h1 className="onboarding-title">{APP_NAME}</h1>
        <p className="onboarding-sub">
          Save <strong>{primaryGoal.targetAmount.toLocaleString('en-US')}</strong> by{' '}
          {formatDisplayDate(primaryGoal.targetDate)}.
          <br />
          Recording starts {formatDisplayDate(profile.recordingStartDate)}. Offline only, no fake data.
        </p>
      </div>

      {!installHintDismissed && (
        <InstallHintBanner
          onOpenGuide={() => setShowInstallGuide(true)}
          onDismiss={onDismissInstallHint}
        />
      )}

      <form className="card form-stack" onSubmit={handleSubmit}>
        <div>
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Your Opening Savings
          </h2>
          <p className="field-helper" style={{ margin: '3px 0 0' }}>
            How much have you already saved? Counts toward your primary goal, never as income. You
            can edit this later in Settings.
          </p>
        </div>

        <label className="field">
          <span className="field-label">Amount already saved</span>
          <input
            id="onboarding-amount"
            className="field-input"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="0"
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              setError('');
            }}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">As of date</span>
            <input
              id="onboarding-date"
              className="field-input"
              type="date"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Currency</span>
            <select
              id="onboarding-currency"
              className="field-select"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
            >
              <option value="HK$">HK$</option>
              <option value="US$">US$</option>
              <option value="£">GBP (£)</option>
              <option value="€">EUR (€)</option>
              <option value="¥">JPY (¥)</option>
              <option value="S$">S$</option>
              <option value="A$">A$</option>
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <input
            id="onboarding-note"
            className="field-input"
            type="text"
            placeholder="e.g. savings before 2027"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {error && <div className="field-error">{error}</div>}

        <button id="onboarding-start-btn" type="submit" className="primary-btn primary-btn--full">
          Start {APP_NAME}
        </button>

        <button type="button" className="link-btn" onClick={onSkip}>
          Skip for now
        </button>
      </form>

      {showInstallGuide && <InstallGuideModal onClose={() => setShowInstallGuide(false)} />}
    </div>
  );
}
