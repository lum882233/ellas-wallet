export type TabId = 'home' | 'breakdown' | 'goals' | 'settings';

export type TransactionType = 'income' | 'expense';

export type PeriodMode = 'monthly' | 'yearly' | 'all';

export type GoalStatus = 'On Track' | 'Behind' | 'Goal Reached' | 'Overdue';

export type GoalIconKey =
  | 'monogram'
  | 'plane'
  | 'home'
  | 'bag'
  | 'heart'
  | 'book'
  | 'star'
  | 'gift'
  | 'shield';

export interface ThemeColors {
  incomeBtn: string;
  expenseBtn: string;
  saveBtn: string;
  cancelBtn: string;
  accent: string;
  background: string;
}

export interface ProfileSettings {
  currencySymbol: string;
  recordingStartDate: string; // YYYY-MM-DD, default 2027-01-01
  birthdate: string; // YYYY-MM-DD, default 2005-08-23
}

export interface OpeningSavings {
  amount: number;
  asOfDate: string; // YYYY-MM-DD, default 2027-01-01
  note: string;
}

export interface PrimaryGoal {
  targetAmount: number;
  targetDate: string; // YYYY-MM-DD, default 2031-08-23
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  isDefault?: boolean; // Protects the 3 default income categories from deletion
  iconKey?: GoalIconKey;
}

export interface CustomGoal {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string; // YYYY-MM-DD or '' if no target date
  note: string;
  iconKey: GoalIconKey;
  savedAmount: number;
  archived: boolean;
  countsTowardPrimary: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD, always >= recordingStartDate
  note: string;
  goalId?: string;
  isGoalSpend?: boolean;
  createdAt: string;
}

export interface AppState {
  version: 1;
  onboardingCompleted: boolean;
  installHintDismissed: boolean;
  profile: ProfileSettings;
  theme: ThemeColors;
  openingSavings: OpeningSavings;
  primaryGoal: PrimaryGoal;
  categories: Category[];
  customGoals: CustomGoal[];
  transactions: Transaction[];
  lastUpdated: string | null;
}

export interface FormulaModalInfo {
  title: string;
  explanation: string;
  formulaLines: string[];
  resultLabel?: string;
  resultValue?: string;
}

export interface CategoryBreakdownItem {
  category: Category;
  total: number;
  percentage: number; // Rounded via largest remainder so active items sum to 100.0
  transactions: Transaction[];
}

export interface PrimaryGoalMetrics {
  totalSavings: number;
  cumulativeIncome: number;
  cumulativeExpense: number;
  cumulativeNet: number;
  reservedForCustomGoals: number;
  countedCustomGoalsTotal: number;
  spentOnGoalsTotal: number;
  rawProgress: number; // totalSavings - reservedForCustomGoals
  progress: number; // max(0, rawProgress)
  isNegativeFlag: boolean;
  target: number;
  remaining: number;
  percentage: number;
  monthsLeft: number;
  savePerMonth: number;
  status: GoalStatus;
  thisMonthIncome: number;
  thisMonthExpense: number;
  thisMonthNet: number;
  nonCountingActiveGoalNames: string[];
}

export interface CustomGoalMetrics {
  saved: number;
  target: number;
  remaining: number;
  percentage: number;
  monthsRemaining: number | null; // null when no target date
  requiredMonthly: number | null; // null when no target date
  status: GoalStatus;
  thisMonthNetToGoal: number;
  thisMonthShortfall: number | null;
}
