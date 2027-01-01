import { useEffect, useMemo, useState } from 'react';
import { BreakdownScreen } from './components/BreakdownScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FormulaModal } from './components/FormulaModal';
import { GoalDetailModal, PrimaryGoalDetailModal } from './components/GoalDetailModal';
import { GoalFormModal } from './components/GoalFormModal';
import { GoalsScreen } from './components/GoalsScreen';
import { HistoryModal } from './components/HistoryModal';
import { HomeScreen } from './components/HomeScreen';
import {
  BreakdownIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GoalsIcon,
  HomeIcon,
  PlusIcon,
  SettingsIcon,
} from './components/Icons';
import { InstallGuideModal } from './components/InstallHint';
import { Onboarding } from './components/Onboarding';
import { SettingsScreen, type SettingsSubView } from './components/SettingsScreen';
import { TransactionModal } from './components/TransactionModal';
import { APP_NAME, DEFAULT_THEME } from './constants';
import {
  calculatePrimaryGoalMetrics,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  generateId,
  getMonthKeyFromDate,
  getTodayISO,
  shiftMonth,
} from './math';
import {
  isStandalonePwa,
  loadState,
  requestPersistentStorage,
  restoreFromIndexedDbIfNewer,
  saveState,
} from './storage';
import { applyTheme } from './theme';
import type {
  AppState,
  Category,
  CustomGoal,
  FormulaModalInfo,
  GoalIconKey,
  OpeningSavings,
  PrimaryGoal,
  ProfileSettings,
  TabId,
  ThemeColors,
  Transaction,
  TransactionType,
} from './types';

interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'save' | 'danger';
  onConfirm: () => void;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const todayISO = getTodayISO();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getMonthKeyFromDate(todayISO));
  const [settingsInitialView, setSettingsInitialView] = useState<SettingsSubView>('menu');
  const [settingsKey, setSettingsKey] = useState(0);

  // Modals
  const [showHistory, setShowHistory] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [formulaInfo, setFormulaInfo] = useState<FormulaModalInfo | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const [txModal, setTxModal] = useState<{
    open: boolean;
    initialType: TransactionType;
    existing: Transaction | null;
  }>({ open: false, initialType: 'expense', existing: null });

  const [showPrimaryDetail, setShowPrimaryDetail] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [goalForm, setGoalForm] = useState<{
    open: boolean;
    existing: CustomGoal | null;
  }>({ open: false, existing: null });

  const [isStorageHydrated, setIsStorageHydrated] = useState(false);

  useEffect(() => {
    requestPersistentStorage();
    let cancelled = false;
    restoreFromIndexedDbIfNewer(state)
      .then((restored) => {
        if (!cancelled && restored) {
          setState(restored);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsStorageHydrated(true);
        }
      });
    return () => {
      cancelled = true;
    };
    // Only check IndexedDB backup once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveState(state);
  }, [state, isStorageHydrated]);

  useEffect(() => {
    applyTheme(state.theme);
  }, [state.theme]);

  const effectiveInstallHintDismissed = state.installHintDismissed || isStandalonePwa();

  const metrics = useMemo(
    () => calculatePrimaryGoalMetrics(state, selectedMonth, todayISO),
    [state, selectedMonth, todayISO]
  );

  const selectedGoal = useMemo(
    () => (selectedGoalId ? state.customGoals.find((g) => g.id === selectedGoalId) ?? null : null),
    [selectedGoalId, state.customGoals]
  );

  const commitState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => ({
      ...updater(prev),
      lastUpdated: new Date().toISOString(),
    }));
  };

  // --- Onboarding ---
  const handleCompleteOnboarding = (opening: OpeningSavings, currencySymbol: string) => {
    commitState((prev) => ({
      ...prev,
      onboardingCompleted: true,
      openingSavings: opening,
      profile: {
        ...prev.profile,
        currencySymbol,
      },
    }));
  };

  const handleSkipOnboarding = () => {
    commitState((prev) => ({
      ...prev,
      onboardingCompleted: true,
    }));
  };

  // --- Transactions ---
  const applyGoalDelta = (goals: CustomGoal[], goalId: string | undefined, delta: number): CustomGoal[] => {
    if (!goalId || delta === 0) return goals;
    return goals.map((g) =>
      g.id === goalId ? { ...g, savedAmount: Math.max(0, Math.round((g.savedAmount + delta) * 100) / 100) } : g
    );
  };

  const handleSaveTransaction = (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    goalId?: string;
    isGoalSpend?: boolean;
  }) => {
    if (data.date < state.profile.recordingStartDate || data.amount <= 0) {
      return;
    }

    const doSave = () => {
      commitState((prev) => {
        let nextGoals = prev.customGoals;
        let nextTx: Transaction[];

        if (data.id) {
          const old = prev.transactions.find((t) => t.id === data.id);
          if (old?.goalId) {
            const reverseDelta = old.type === 'income' ? -old.amount : old.amount;
            nextGoals = applyGoalDelta(nextGoals, old.goalId, reverseDelta);
          }
          if (data.goalId) {
            const newDelta = data.type === 'income' ? data.amount : -data.amount;
            nextGoals = applyGoalDelta(nextGoals, data.goalId, newDelta);
          }
          nextTx = prev.transactions.map((t) =>
            t.id === data.id
              ? {
                  ...t,
                  type: data.type,
                  amount: data.amount,
                  categoryId: data.categoryId,
                  date: data.date,
                  note: data.note,
                  goalId: data.goalId,
                  isGoalSpend: data.isGoalSpend,
                }
              : t
          );
        } else {
          if (data.goalId) {
            const delta = data.type === 'income' ? data.amount : -data.amount;
            nextGoals = applyGoalDelta(nextGoals, data.goalId, delta);
          }
          const created: Transaction = {
            id: generateId('tx'),
            type: data.type,
            amount: data.amount,
            categoryId: data.categoryId,
            date: data.date,
            note: data.note,
            goalId: data.goalId,
            isGoalSpend: data.isGoalSpend,
            createdAt: new Date().toISOString(),
          };
          nextTx = [created, ...prev.transactions];
        }

        return {
          ...prev,
          customGoals: nextGoals,
          transactions: nextTx,
        };
      });

      const txMonth = getMonthKeyFromDate(data.date);
      if (selectedMonth < getMonthKeyFromDate(state.profile.recordingStartDate)) {
        setSelectedMonth(txMonth);
      }
      setTxModal({ open: false, initialType: 'expense', existing: null });
    };

    if (data.id) {
      setConfirmReq({
        title: 'Save transaction changes?',
        message: 'Confirm updating this transaction. All totals and goals will recalculate immediately.',
        confirmLabel: 'Save Changes',
        variant: 'save',
        onConfirm: () => {
          setConfirmReq(null);
          doSave();
        },
      });
    } else {
      doSave();
    }
  };

  const handleRequestDeleteTransaction = (tx: Transaction) => {
    const cur = state.profile.currencySymbol;
    setConfirmReq({
      title: 'Delete transaction?',
      message: `Remove this ${tx.type} of ${formatCurrency(tx.amount, cur)} on ${formatDisplayDate(
        tx.date
      )}?${tx.goalId ? ' Its effect on the linked goal will be reversed.' : ''}`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: () => {
        setConfirmReq(null);
        commitState((prev) => {
          let nextGoals = prev.customGoals;
          if (tx.goalId) {
            const reverseDelta = tx.type === 'income' ? -tx.amount : tx.amount;
            nextGoals = applyGoalDelta(nextGoals, tx.goalId, reverseDelta);
          }
          return {
            ...prev,
            customGoals: nextGoals,
            transactions: prev.transactions.filter((t) => t.id !== tx.id),
          };
        });
        setTxModal({ open: false, initialType: 'expense', existing: null });
      },
    });
  };

  // --- Custom Goals ---
  const handleSaveGoal = (data: {
    id?: string;
    name: string;
    targetAmount: number;
    targetDate: string;
    note: string;
    iconKey: GoalIconKey;
    savedAmount: number;
    archived: boolean;
    countsTowardPrimary: boolean;
  }) => {
    const doSave = () => {
      commitState((prev) => {
        if (data.id) {
          return {
            ...prev,
            customGoals: prev.customGoals.map((g) =>
              g.id === data.id
                ? {
                    ...g,
                    name: data.name,
                    targetAmount: data.targetAmount,
                    targetDate: data.targetDate,
                    note: data.note,
                    iconKey: data.iconKey,
                    savedAmount: data.savedAmount,
                    archived: data.archived,
                    countsTowardPrimary: data.countsTowardPrimary,
                  }
                : g
            ),
          };
        }
        const newGoal: CustomGoal = {
          id: generateId('goal'),
          name: data.name,
          targetAmount: data.targetAmount,
          targetDate: data.targetDate,
          note: data.note,
          iconKey: data.iconKey,
          savedAmount: data.savedAmount,
          archived: false,
          countsTowardPrimary: data.countsTowardPrimary,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          customGoals: [...prev.customGoals, newGoal],
        };
      });
      setGoalForm({ open: false, existing: null });
    };

    if (data.id) {
      setConfirmReq({
        title: 'Save goal changes?',
        message: `Confirm updating "${data.name}". Primary goal progress and monthly targets will recalculate immediately.`,
        confirmLabel: 'Save Changes',
        variant: 'save',
        onConfirm: () => {
          setConfirmReq(null);
          doSave();
        },
      });
    } else {
      doSave();
    }
  };

  const handleAdjustGoalSaved = (goalId: string, delta: number) => {
    commitState((prev) => ({
      ...prev,
      customGoals: applyGoalDelta(prev.customGoals, goalId, delta),
    }));
  };

  const handleSpendFromGoal = (data: {
    goalId: string;
    amount: number;
    categoryId: string;
    date: string;
    note: string;
  }) => {
    if (data.date < state.profile.recordingStartDate || data.amount <= 0) return;

    commitState((prev) => {
      const nextGoals = applyGoalDelta(prev.customGoals, data.goalId, -data.amount);
      const expenseTx: Transaction = {
        id: generateId('tx'),
        type: 'expense',
        amount: data.amount,
        categoryId: data.categoryId,
        date: data.date,
        note: data.note,
        goalId: data.goalId,
        isGoalSpend: true,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        customGoals: nextGoals,
        transactions: [expenseTx, ...prev.transactions],
      };
    });

    const txMonth = getMonthKeyFromDate(data.date);
    if (selectedMonth < getMonthKeyFromDate(state.profile.recordingStartDate)) {
      setSelectedMonth(txMonth);
    }
  };

  const handleToggleArchiveGoal = (goal: CustomGoal) => {
    commitState((prev) => ({
      ...prev,
      customGoals: prev.customGoals.map((g) =>
        g.id === goal.id ? { ...g, archived: !g.archived } : g
      ),
    }));
  };

  const handleRequestDeleteGoal = (goal: CustomGoal) => {
    setConfirmReq({
      title: `Delete "${goal.name}"?`,
      message: 'This removes the custom goal. Existing transactions linked to it will stay in your history.',
      confirmLabel: 'Delete Goal',
      variant: 'danger',
      onConfirm: () => {
        setConfirmReq(null);
        commitState((prev) => ({
          ...prev,
          customGoals: prev.customGoals.filter((g) => g.id !== goal.id),
          transactions: prev.transactions.map((t) =>
            t.goalId === goal.id ? { ...t, goalId: undefined } : t
          ),
        }));
        setSelectedGoalId(null);
      },
    });
  };

  // --- Settings ---
  const handleRequestSaveOpening = (next: OpeningSavings, onDone: () => void) => {
    setConfirmReq({
      title: 'Update Opening Savings?',
      message: `Set Opening Savings to ${formatCurrency(
        next.amount,
        state.profile.currencySymbol
      )} as of ${formatDisplayDate(next.asOfDate)}?`,
      confirmLabel: 'Save',
      variant: 'save',
      onConfirm: () => {
        setConfirmReq(null);
        commitState((prev) => ({
          ...prev,
          openingSavings: next,
        }));
        onDone();
      },
    });
  };

  const handleRequestSavePrimaryGoal = (next: PrimaryGoal, onDone: () => void) => {
    setConfirmReq({
      title: 'Update Primary Goal?',
      message: `Set target to ${formatCurrency(
        next.targetAmount,
        state.profile.currencySymbol
      )} by ${formatDisplayDate(next.targetDate)}?`,
      confirmLabel: 'Save',
      variant: 'save',
      onConfirm: () => {
        setConfirmReq(null);
        commitState((prev) => ({
          ...prev,
          primaryGoal: next,
        }));
        onDone();
      },
    });
  };

  const handleAddCategory = (name: string, type: TransactionType) => {
    commitState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { id: generateId(type === 'income' ? 'inc' : 'exp'), name, type },
      ],
    }));
  };

  const handleRenameCategory = (cat: Category, nextName: string) => {
    commitState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === cat.id ? { ...c, name: nextName } : c)),
    }));
  };

  const handleDeleteCategory = (cat: Category) => {
    if (cat.isDefault) return;
    const usedCount = state.transactions.filter((t) => t.categoryId === cat.id).length;
    const fallback = state.categories.find((c) => c.type === cat.type && c.id !== cat.id);
    setConfirmReq({
      title: `Delete "${cat.name}"?`,
      message:
        usedCount > 0 && fallback
          ? `${usedCount} transaction(s) use this category and will be reassigned to "${fallback.name}".`
          : 'This category will be removed permanently.',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: () => {
        setConfirmReq(null);
        commitState((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== cat.id),
          transactions:
            usedCount > 0 && fallback
              ? prev.transactions.map((t) =>
                  t.categoryId === cat.id ? { ...t, categoryId: fallback.id } : t
                )
              : prev.transactions,
        }));
      },
    });
  };

  const handleUpdateTheme = (next: ThemeColors) => {
    commitState((prev) => ({ ...prev, theme: next }));
  };

  const handleResetTheme = () => {
    commitState((prev) => ({ ...prev, theme: { ...DEFAULT_THEME } }));
  };

  const handleUpdateProfile = (next: ProfileSettings) => {
    commitState((prev) => ({ ...prev, profile: next }));
  };

  const handleDismissInstallHint = () => {
    commitState((prev) => ({ ...prev, installHintDismissed: true }));
  };

  if (!state.onboardingCompleted) {
    return (
      <Onboarding
        openingSavings={state.openingSavings}
        profile={state.profile}
        primaryGoal={state.primaryGoal}
        installHintDismissed={effectiveInstallHintDismissed}
        onDismissInstallHint={handleDismissInstallHint}
        onComplete={handleCompleteOnboarding}
        onSkip={handleSkipOnboarding}
      />
    );
  }

  const showCalendarIcon = activeTab === 'home' || activeTab === 'breakdown';

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">{APP_NAME}</h1>
        <div className="header-right">
          {activeTab === 'home' && (
            <div className="month-stepper" aria-label="Select month">
              <button
                type="button"
                className="month-stepper-btn"
                aria-label="Previous month"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
              >
                <ChevronLeftIcon size={14} />
              </button>
              <span className="month-stepper-label">{formatMonthLabel(selectedMonth, 'short')}</span>
              <button
                type="button"
                className="month-stepper-btn"
                aria-label="Next month"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
              >
                <ChevronRightIcon size={14} />
              </button>
            </div>
          )}

          {showCalendarIcon && (
            <button
              id="header-calendar-btn"
              type="button"
              className="icon-btn"
              aria-label="Open History calendar"
              onClick={() => setShowHistory(true)}
            >
              <CalendarIcon size={17} />
            </button>
          )}
        </div>
      </header>

      {activeTab === 'home' && (
        <HomeScreen
          state={
            effectiveInstallHintDismissed && !state.installHintDismissed
              ? { ...state, installHintDismissed: true }
              : state
          }
          selectedMonth={selectedMonth}
          metrics={metrics}
          todayISO={todayISO}
          onShowFormula={setFormulaInfo}
          onOpenInstallGuide={() => setShowInstallGuide(true)}
          onDismissInstallHint={handleDismissInstallHint}
          onOpenGoal={(goalId) => {
            setActiveTab('goals');
            if (goalId) setSelectedGoalId(goalId);
          }}
        />
      )}

      {activeTab === 'breakdown' && (
        <BreakdownScreen
          state={state}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          onEditTransaction={(tx) => setTxModal({ open: true, initialType: tx.type, existing: tx })}
          onDeleteTransaction={handleRequestDeleteTransaction}
          onShowFormula={setFormulaInfo}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsScreen
          state={state}
          metrics={metrics}
          todayISO={todayISO}
          onOpenPrimaryDetail={() => setShowPrimaryDetail(true)}
          onOpenGoalDetail={(goal) => setSelectedGoalId(goal.id)}
          onCreateGoal={() => setGoalForm({ open: true, existing: null })}
          onShowFormula={setFormulaInfo}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsScreen
          key={settingsKey}
          state={state}
          metrics={metrics}
          todayISO={todayISO}
          initialView={settingsInitialView}
          onRequestSaveOpening={handleRequestSaveOpening}
          onRequestSavePrimaryGoal={handleRequestSavePrimaryGoal}
          onGoToGoalsTab={() => setActiveTab('goals')}
          onAddCategory={handleAddCategory}
          onRenameCategory={handleRenameCategory}
          onDeleteCategory={handleDeleteCategory}
          onUpdateTheme={handleUpdateTheme}
          onResetTheme={handleResetTheme}
          onUpdateProfile={handleUpdateProfile}
          onOpenInstallGuide={() => setShowInstallGuide(true)}
        />
      )}

      {/* Bottom Action Bar — hidden on Settings */}
      {activeTab !== 'settings' && (
        <div className="action-bar">
          <button
            id="btn-add-income"
            type="button"
            className="action-btn action-btn--income"
            onClick={() => setTxModal({ open: true, initialType: 'income', existing: null })}
          >
            <PlusIcon size={16} />
            Income
          </button>
          <button
            id="btn-add-expense"
            type="button"
            className="action-btn action-btn--expense"
            onClick={() => setTxModal({ open: true, initialType: 'expense', existing: null })}
          >
            <PlusIcon size={16} />
            Expense
          </button>
        </div>
      )}

      {/* Bottom Navigation — exactly 4 items: Home, Breakdown, Goals, Settings */}
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          id="nav-home"
          type="button"
          className={`nav-item ${activeTab === 'home' ? 'nav-item--active' : ''}`}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          onClick={() => setActiveTab('home')}
        >
          <HomeIcon />
          <span>Home</span>
        </button>
        <button
          id="nav-breakdown"
          type="button"
          className={`nav-item ${activeTab === 'breakdown' ? 'nav-item--active' : ''}`}
          aria-current={activeTab === 'breakdown' ? 'page' : undefined}
          onClick={() => setActiveTab('breakdown')}
        >
          <BreakdownIcon />
          <span>Breakdown</span>
        </button>
        <button
          id="nav-goals"
          type="button"
          className={`nav-item ${activeTab === 'goals' ? 'nav-item--active' : ''}`}
          aria-current={activeTab === 'goals' ? 'page' : undefined}
          onClick={() => setActiveTab('goals')}
        >
          <GoalsIcon />
          <span>Goals</span>
        </button>
        <button
          id="nav-settings"
          type="button"
          className={`nav-item ${activeTab === 'settings' ? 'nav-item--active' : ''}`}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          onClick={() => {
            setSettingsInitialView('menu');
            setSettingsKey((k) => k + 1);
            setActiveTab('settings');
          }}
        >
          <SettingsIcon />
          <span>Settings</span>
        </button>
      </nav>

      {/* Modals */}
      {showHistory && (
        <HistoryModal
          state={state}
          initialMonth={selectedMonth}
          onEditTransaction={(tx) => {
            setShowHistory(false);
            setTxModal({ open: true, initialType: tx.type, existing: tx });
          }}
          onDeleteTransaction={handleRequestDeleteTransaction}
          onClose={() => setShowHistory(false)}
        />
      )}

      {txModal.open && (
        <TransactionModal
          initialType={txModal.initialType}
          existing={txModal.existing}
          categories={state.categories}
          customGoals={state.customGoals}
          recordingStartDate={state.profile.recordingStartDate}
          currencySymbol={state.profile.currencySymbol}
          onSave={handleSaveTransaction}
          onDelete={handleRequestDeleteTransaction}
          onClose={() => setTxModal({ open: false, initialType: 'expense', existing: null })}
        />
      )}

      {showPrimaryDetail && (
        <PrimaryGoalDetailModal
          state={state}
          metrics={metrics}
          todayISO={todayISO}
          onEditPrimary={() => {
            setShowPrimaryDetail(false);
            setSettingsInitialView('goals');
            setSettingsKey((k) => k + 1);
            setActiveTab('settings');
          }}
          onShowFormula={setFormulaInfo}
          onClose={() => setShowPrimaryDetail(false)}
        />
      )}

      {selectedGoal && (
        <GoalDetailModal
          goal={selectedGoal}
          state={state}
          todayISO={todayISO}
          onAdjustSaved={handleAdjustGoalSaved}
          onSpendFromGoal={handleSpendFromGoal}
          onEdit={(g) => setGoalForm({ open: true, existing: g })}
          onToggleArchive={handleToggleArchiveGoal}
          onDelete={handleRequestDeleteGoal}
          onShowFormula={setFormulaInfo}
          onClose={() => setSelectedGoalId(null)}
        />
      )}

      {goalForm.open && (
        <GoalFormModal
          existing={goalForm.existing}
          currencySymbol={state.profile.currencySymbol}
          onSave={handleSaveGoal}
          onClose={() => setGoalForm({ open: false, existing: null })}
        />
      )}

      {showInstallGuide && <InstallGuideModal onClose={() => setShowInstallGuide(false)} />}

      {formulaInfo && <FormulaModal info={formulaInfo} onClose={() => setFormulaInfo(null)} />}

      {confirmReq && (
        <ConfirmDialog
          title={confirmReq.title}
          message={confirmReq.message}
          confirmLabel={confirmReq.confirmLabel}
          variant={confirmReq.variant}
          onConfirm={confirmReq.onConfirm}
          onCancel={() => setConfirmReq(null)}
        />
      )}
    </div>
  );
}

export default App;
