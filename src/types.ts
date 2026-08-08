export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'เงินสด' | 'โอนเงิน/สแกน QR' | 'บัตรเครดิต/เดบิต' | 'พร้อมเพย์' | 'อื่นๆ';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  type: TransactionType;
  amount: number;
  categoryId: string;
  categoryName: string;
  note?: string;
  paymentMethod: PaymentMethod;
  isSynced?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault?: boolean;
}

export interface Budget {
  month: string; // YYYY-MM
  categoryId: string; // 'TOTAL' for overall monthly budget or specific category ID
  amount: number;
}

export interface UserSettings {
  pinCode?: string;
  isPinEnabled: boolean;
  monthlyTotalBudget: number;
  alertThresholdPercent: number; // e.g. 80, 90, 100
  googleSheetId?: string;
  googleSheetUrl?: string;
  autoSync: boolean;
  currency?: string;
  lastSyncedAt?: string;
}

export type SyncStatusState = 'offline' | 'online' | 'syncing' | 'synced' | 'error';

export interface MonthlyStats {
  month: string; // YYYY-MM
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  categoryExpenses: Array<{
    categoryId: string;
    categoryName: string;
    amount: number;
    color: string;
    percentage: number;
  }>;
  budgetStatus: {
    totalBudget: number;
    totalSpent: number;
    remaining: number;
    percentageUsed: number;
    isOverBudget: boolean;
  };
}
