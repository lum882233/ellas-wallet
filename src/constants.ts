import type { AppState, Category, ThemeColors } from './types';

export const APP_NAME = 'Ella’s Wallet';
export const STORAGE_KEY = 'ellas-wallet:state';
export const STATE_VERSION = 1 as const;

export const DEFAULT_THEME: ThemeColors = {
  incomeBtn: '#1F8A4C',
  expenseBtn: '#D6455D',
  saveBtn: '#D6336C',
  cancelBtn: '#B5384F',
  accent: '#D6336C',
  background: '#FCE7F0',
};

export const DEFAULT_CATEGORIES: Category[] = [
  // Exact three default income categories (protected from deletion)
  { id: 'inc-main', name: 'Main Income', type: 'income', isDefault: true },
  { id: 'inc-tutoring', name: 'Tutoring', type: 'income', isDefault: true },
  { id: 'inc-bonuses', name: 'Bonuses', type: 'income', isDefault: true },
  // Default expense categories (all editable & deletable)
  { id: 'exp-mpf', name: 'MPF', type: 'expense' },
  { id: 'exp-facials', name: 'Facials', type: 'expense' },
  { id: 'exp-other', name: 'Other', type: 'expense' },
];

export const DEFAULT_PROFILE = {
  currencySymbol: 'HK$',
  recordingStartDate: '2027-01-01',
  birthdate: '2005-08-23',
};

export const DEFAULT_PRIMARY_GOAL = {
  targetAmount: 1000000,
  targetDate: '2031-08-23',
};

export const DEFAULT_OPENING_SAVINGS = {
  amount: 0,
  asOfDate: '2027-01-01',
  note: '',
};

export function createDefaultState(): AppState {
  return {
    version: STATE_VERSION,
    onboardingCompleted: false,
    installHintDismissed: false,
    profile: { ...DEFAULT_PROFILE },
    theme: { ...DEFAULT_THEME },
    openingSavings: { ...DEFAULT_OPENING_SAVINGS },
    primaryGoal: { ...DEFAULT_PRIMARY_GOAL },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    customGoals: [],
    transactions: [],
    lastUpdated: null,
  };
}

export const GOAL_ICON_OPTIONS: { key: NonNullable<Category['iconKey']>; label: string }[] = [
  { key: 'monogram', label: 'Initials' },
  { key: 'plane', label: 'Travel' },
  { key: 'home', label: 'Home' },
  { key: 'bag', label: 'Shopping' },
  { key: 'heart', label: 'Health' },
  { key: 'book', label: 'Study' },
  { key: 'star', label: 'Target' },
  { key: 'gift', label: 'Gift' },
  { key: 'shield', label: 'Reserve' },
];
