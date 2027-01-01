import { useState } from 'react';
import { DEFAULT_THEME } from '../constants';
import { formatCurrency, formatDisplayDate } from '../math';
import type {
  AppState,
  Category,
  OpeningSavings,
  PrimaryGoal,
  PrimaryGoalMetrics,
  ProfileSettings,
  ThemeColors,
  TransactionType,
} from '../types';
import { ChevronLeftIcon, EditIcon } from './Icons';
import { MonthlySummaryCard } from './MonthlySummaryCard';

export type SettingsSubView =
  | 'menu'
  | 'opening'
  | 'goals'
  | 'categories'
  | 'appearance'
  | 'profile';

interface SettingsScreenProps {
  state: AppState;
  metrics: PrimaryGoalMetrics;
  todayISO: string;
  initialView?: SettingsSubView;
  onRequestSaveOpening: (next: OpeningSavings, onDone: () => void) => void;
  onRequestSavePrimaryGoal: (next: PrimaryGoal, onDone: () => void) => void;
  onGoToGoalsTab: () => void;
  onAddCategory: (name: string, type: TransactionType) => void;
  onRenameCategory: (cat: Category, nextName: string) => void;
  onDeleteCategory: (cat: Category) => void;
  onUpdateTheme: (next: ThemeColors) => void;
  onResetTheme: () => void;
  onUpdateProfile: (next: ProfileSettings) => void;
  onOpenInstallGuide: () => void;
}

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'incomeBtn', label: 'Add Income button' },
  { key: 'expenseBtn', label: 'Add Expense button' },
  { key: 'saveBtn', label: 'Save button' },
  { key: 'cancelBtn', label: 'Cancel / Delete button' },
  { key: 'accent', label: 'Accent / pink' },
  { key: 'background', label: 'Background' },
];

export function SettingsScreen({
  state,
  metrics,
  todayISO,
  initialView = 'menu',
  onRequestSaveOpening,
  onRequestSavePrimaryGoal,
  onGoToGoalsTab,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onUpdateTheme,
  onResetTheme,
  onUpdateProfile,
  onOpenInstallGuide,
}: SettingsScreenProps) {
  const [view, setView] = useState<SettingsSubView>(initialView);
  const cur = state.profile.currencySymbol;
  const activeGoalsCount = state.customGoals.filter((g) => !g.archived).length;

  // Opening Savings sub-view state
  const [openAmount, setOpenAmount] = useState(String(state.openingSavings.amount));
  const [openDate, setOpenDate] = useState(state.openingSavings.asOfDate);
  const [openNote, setOpenNote] = useState(state.openingSavings.note);
  const [openError, setOpenError] = useState('');

  // Primary Goal sub-view state
  const [targetAmount, setTargetAmount] = useState(String(state.primaryGoal.targetAmount));
  const [targetDate, setTargetDate] = useState(state.primaryGoal.targetDate);
  const [goalError, setGoalError] = useState('');

  // Categories sub-view state
  const [catTab, setCatTab] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Profile sub-view state
  const [currencyInput, setCurrencyInput] = useState(state.profile.currencySymbol);
  const [startDateInput, setStartDateInput] = useState(state.profile.recordingStartDate);
  const [birthdateInput, setBirthdateInput] = useState(state.profile.birthdate);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  const openSubView = (next: SettingsSubView) => {
    if (next === 'opening') {
      setOpenAmount(String(state.openingSavings.amount));
      setOpenDate(state.openingSavings.asOfDate);
      setOpenNote(state.openingSavings.note);
      setOpenError('');
    }
    if (next === 'goals') {
      setTargetAmount(String(state.primaryGoal.targetAmount));
      setTargetDate(state.primaryGoal.targetDate);
      setGoalError('');
    }
    if (next === 'profile') {
      setCurrencyInput(state.profile.currencySymbol);
      setStartDateInput(state.profile.recordingStartDate);
      setBirthdateInput(state.profile.birthdate);
      setProfileSavedMsg('');
    }
    setView(next);
  };

  if (view === 'opening') {
    return (
      <div className="app-main">
        <button type="button" className="mini-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setView('menu')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronLeftIcon size={13} /> Back to Settings
          </span>
        </button>
        <form
          className="card form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const amt = openAmount.trim() === '' ? 0 : Number(openAmount);
            if (!Number.isFinite(amt) || amt < 0) {
              setOpenError('Enter 0 or a positive amount.');
              return;
            }
            if (!openDate) {
              setOpenError('Select an as-of date.');
              return;
            }
            onRequestSaveOpening(
              { amount: Math.round(amt * 100) / 100, asOfDate: openDate, note: openNote.trim() },
              () => setView('menu')
            );
          }}
        >
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Edit Opening Savings
          </h2>
          <p className="field-helper" style={{ margin: 0 }}>
            Counts toward your primary goal, never as monthly income or a transaction.
          </p>
          <label className="field">
            <span className="field-label">Amount ({cur})</span>
            <input
              id="settings-opening-amount"
              className="field-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={openAmount}
              onChange={(e) => {
                setOpenAmount(e.target.value);
                setOpenError('');
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">As of date</span>
            <input
              id="settings-opening-date"
              className="field-input"
              type="date"
              value={openDate}
              onChange={(e) => setOpenDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Note (optional)</span>
            <input
              className="field-input"
              type="text"
              value={openNote}
              onChange={(e) => setOpenNote(e.target.value)}
            />
          </label>
          {openError && <div className="field-error">{openError}</div>}
          <div className="btn-row">
            <button type="button" className="secondary-btn" onClick={() => setView('menu')}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Save
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (view === 'goals') {
    return (
      <div className="app-main">
        <button type="button" className="mini-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setView('menu')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronLeftIcon size={13} /> Back to Settings
          </span>
        </button>
        <form
          className="card form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(targetAmount);
            if (!Number.isFinite(amt) || amt <= 0) {
              setGoalError('Target amount must be greater than 0.');
              return;
            }
            if (!targetDate) {
              setGoalError('Select a target date.');
              return;
            }
            onRequestSavePrimaryGoal(
              { targetAmount: Math.round(amt * 100) / 100, targetDate },
              () => setView('menu')
            );
          }}
        >
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Edit Primary Goal
          </h2>
          <label className="field">
            <span className="field-label">Target amount ({cur})</span>
            <input
              className="field-input"
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              value={targetAmount}
              onChange={(e) => {
                setTargetAmount(e.target.value);
                setGoalError('');
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Target date</span>
            <input
              className="field-input"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </label>
          {goalError && <div className="field-error">{goalError}</div>}
          <div className="btn-row">
            <button type="button" className="secondary-btn" onClick={() => setView('menu')}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Save
            </button>
          </div>
        </form>

        <div className="settings-row">
          <div className="settings-row-info">
            <div className="settings-row-title">Custom Goals</div>
            <div className="settings-row-sub">
              {activeGoalsCount} active · {state.customGoals.length - activeGoalsCount} archived
            </div>
          </div>
          <button type="button" className="mini-btn" onClick={onGoToGoalsTab}>
            Open Goals
          </button>
        </div>
      </div>
    );
  }

  if (view === 'categories') {
    const visibleCats = state.categories.filter((c) => c.type === catTab);
    return (
      <div className="app-main">
        <button type="button" className="mini-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setView('menu')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronLeftIcon size={13} /> Back to Settings
          </span>
        </button>

        <div className="card form-stack">
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Manage Categories
          </h2>

          <div className="toggle-pill" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={catTab === 'income'}
              className={`toggle-pill-btn ${catTab === 'income' ? 'toggle-pill-btn--active-income' : ''}`}
              onClick={() => {
                setCatTab('income');
                setEditingCatId(null);
              }}
            >
              Income
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catTab === 'expense'}
              className={`toggle-pill-btn ${catTab === 'expense' ? 'toggle-pill-btn--active-expense' : ''}`}
              onClick={() => {
                setCatTab('expense');
                setEditingCatId(null);
              }}
            >
              Expenses
            </button>
          </div>

          <div className="category-list">
            {visibleCats.map((cat) => (
              <div key={cat.id} className="tx-item">
                {editingCatId === cat.id ? (
                  <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                    <input
                      className="field-input"
                      style={{ minHeight: 34, padding: '4px 8px' }}
                      type="text"
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="mini-btn mini-btn--save"
                      onClick={() => {
                        if (editingCatName.trim()) {
                          onRenameCategory(cat, editingCatName.trim());
                        }
                        setEditingCatId(null);
                      }}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => setEditingCatId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="tx-item-main">
                      <div className="tx-item-title">{cat.name}</div>
                      {cat.isDefault && (
                        <div className="tx-item-sub">Default income category (kept)</div>
                      )}
                    </div>
                    <div className="tx-item-right">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                        }}
                      >
                        Edit
                      </button>
                      {!cat.isDefault && (
                        <button
                          type="button"
                          className="mini-btn mini-btn--danger"
                          onClick={() => onDeleteCategory(cat)}
                        >
                          Del
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {catTab === 'expense' ? (
            <form
              style={{ display: 'flex', gap: 6 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (newCatName.trim()) {
                  onAddCategory(newCatName.trim(), 'expense');
                  setNewCatName('');
                }
              }}
            >
              <input
                className="field-input"
                type="text"
                placeholder="New expense category"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <button type="submit" className="primary-btn">
                Add
              </button>
            </form>
          ) : (
            <p className="field-helper" style={{ margin: 0 }}>
              The three income defaults (Main Income, Tutoring, Bonuses) can be renamed but are
              kept as the core income categories.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (view === 'appearance') {
    return (
      <div className="app-main">
        <button type="button" className="mini-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setView('menu')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronLeftIcon size={13} /> Back to Settings
          </span>
        </button>

        <div className="card form-stack">
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Appearance
          </h2>
          <p className="field-helper" style={{ margin: 0 }}>
            Customise colours below. Text contrast automatically adapts for readability.
          </p>

          <div className="category-list">
            {COLOR_FIELDS.map(({ key, label }) => (
              <label key={key} className="color-row">
                <span className="color-row-label">{label}</span>
                <span className="color-row-control">
                  <span className="color-hex">{state.theme[key].toUpperCase()}</span>
                  <input
                    id={`theme-color-${key}`}
                    type="color"
                    className="color-input"
                    value={state.theme[key]}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...state.theme,
                        [key]: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </span>
              </label>
            ))}
          </div>

          <div className="btn-row">
            <button type="button" className="action-btn action-btn--income" disabled>
              + Income
            </button>
            <button type="button" className="action-btn action-btn--expense" disabled>
              + Expense
            </button>
          </div>
          <div className="btn-row">
            <button type="button" className="primary-btn" disabled>
              Save
            </button>
            <button type="button" className="danger-btn" disabled>
              Cancel / Delete
            </button>
          </div>

          <button
            id="reset-theme-btn"
            type="button"
            className="secondary-btn"
            onClick={() => onResetTheme()}
            disabled={JSON.stringify(state.theme) === JSON.stringify(DEFAULT_THEME)}
          >
            Reset to default pink theme
          </button>
        </div>
      </div>
    );
  }

  if (view === 'profile') {
    return (
      <div className="app-main">
        <button type="button" className="mini-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setView('menu')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronLeftIcon size={13} /> Back to Settings
          </span>
        </button>

        <form
          className="card form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateProfile({
              currencySymbol: currencyInput.trim() || 'HK$',
              recordingStartDate: startDateInput || '2027-01-01',
              birthdate: birthdateInput || '2005-08-23',
            });
            setProfileSavedMsg('Profile saved.');
          }}
        >
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Profile
          </h2>
          <label className="field">
            <span className="field-label">Currency symbol</span>
            <input
              className="field-input"
              type="text"
              maxLength={6}
              value={currencyInput}
              onChange={(e) => {
                setCurrencyInput(e.target.value);
                setProfileSavedMsg('');
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Recording start date</span>
            <input
              className="field-input"
              type="date"
              value={startDateInput}
              onChange={(e) => {
                setStartDateInput(e.target.value);
                setProfileSavedMsg('');
              }}
            />
            <span className="field-helper">
              Transactions dated earlier than this date are blocked.
            </span>
          </label>
          <label className="field">
            <span className="field-label">Birthdate</span>
            <input
              className="field-input"
              type="date"
              value={birthdateInput}
              onChange={(e) => {
                setBirthdateInput(e.target.value);
                setProfileSavedMsg('');
              }}
            />
          </label>
          {profileSavedMsg && (
            <div className="field-helper text-income" style={{ fontWeight: 600 }}>
              {profileSavedMsg}
            </div>
          )}
          <div className="btn-row">
            <button type="button" className="secondary-btn" onClick={() => setView('menu')}>
              Back
            </button>
            <button type="submit" className="primary-btn">
              Save
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Main Settings menu — strictly summary rows with Edit buttons (no inline forms)
  return (
    <div className="app-main">
      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Opening Savings</div>
          <div className="settings-row-sub">
            {formatCurrency(state.openingSavings.amount, cur)} · as of{' '}
            {formatDisplayDate(state.openingSavings.asOfDate)}
          </div>
        </div>
        <button
          id="settings-edit-opening"
          type="button"
          className="mini-btn"
          onClick={() => openSubView('opening')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <EditIcon size={12} /> Edit
          </span>
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Goals</div>
          <div className="settings-row-sub">
            {formatCurrency(state.primaryGoal.targetAmount, cur)} by{' '}
            {formatDisplayDate(state.primaryGoal.targetDate)} · {activeGoalsCount} active custom{' '}
            {activeGoalsCount === 1 ? 'goal' : 'goals'}
          </div>
        </div>
        <button
          id="settings-edit-goals"
          type="button"
          className="mini-btn"
          onClick={() => openSubView('goals')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <EditIcon size={12} /> Edit
          </span>
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Categories</div>
          <div className="settings-row-sub">
            {state.categories.filter((c) => c.type === 'income').length} income ·{' '}
            {state.categories.filter((c) => c.type === 'expense').length} expense
          </div>
        </div>
        <button
          id="settings-manage-categories"
          type="button"
          className="mini-btn"
          onClick={() => openSubView('categories')}
        >
          Manage
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Appearance</div>
          <div className="settings-row-sub">
            Button colours, accent pink, background, reset
          </div>
        </div>
        <button
          id="settings-open-appearance"
          type="button"
          className="mini-btn"
          onClick={() => openSubView('appearance')}
        >
          Edit
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Profile</div>
          <div className="settings-row-sub">
            Currency {cur} · Start {formatDisplayDate(state.profile.recordingStartDate)} · Born{' '}
            {formatDisplayDate(state.profile.birthdate)}
          </div>
        </div>
        <button
          id="settings-open-profile"
          type="button"
          className="mini-btn"
          onClick={() => openSubView('profile')}
        >
          Edit
        </button>
      </div>

      <div className="settings-row">
        <div className="settings-row-info">
          <div className="settings-row-title">Add to Home Screen</div>
          <div className="settings-row-sub">Install steps for iPhone Safari and Android Chrome</div>
        </div>
        <button type="button" className="mini-btn" onClick={onOpenInstallGuide}>
          How
        </button>
      </div>

      <MonthlySummaryCard state={state} metrics={metrics} todayISO={todayISO} />

      <div className="notice-line">
        <strong>Offline storage notice:</strong> Ella’s Wallet runs strictly offline with no account
        or cloud sync. Data is saved on this device using localStorage with an automatic IndexedDB
        backup mirror. Clearing browser storage or uninstalling the app may permanently remove your
        data.
      </div>
    </div>
  );
}
