import { Transaction, Category, Budget, UserSettings } from '../types';
import { DEFAULT_CATEGORIES } from '../data/defaultCategories';

const TRANSACTIONS_KEY = 'income_expense_transactions_v1';
const CATEGORIES_KEY = 'income_expense_categories_v1';
const BUDGETS_KEY = 'income_expense_budgets_v1';
const SETTINGS_KEY = 'income_expense_settings_v1';
const SYNC_QUEUE_KEY = 'income_expense_sync_queue_v1';

function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const StorageService = {
  getTransactions(): Transaction[] {
    try {
      const data = localStorage.getItem(TRANSACTIONS_KEY);
      if (!data) {
        const initial = this.generateDemoData();
        this.saveTransactions(initial);
        return initial;
      }
      const parsed: Transaction[] = JSON.parse(data);
      let modified = false;
      const updated = parsed.map(tx => {
        if (tx.type === 'income' && (tx.id === 'demo_1' || tx.amount === 35000)) {
          modified = true;
          return { ...tx, amount: 15000 };
        }
        return tx;
      });
      if (modified) {
        this.saveTransactions(updated);
        return updated;
      }
      return parsed;
    } catch {
      return [];
    }
  },

  saveTransactions(transactions: Transaction[]): void {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  },

  addTransaction(tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Transaction {
    const transactions = this.getTransactions();
    const now = new Date().toISOString();
    const newTx: Transaction = {
      ...tx,
      id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      createdAt: now,
      updatedAt: now,
      isSynced: false,
    };

    const updated = [newTx, ...transactions];
    this.saveTransactions(updated);
    this.addToSyncQueue(newTx.id);
    return newTx;
  },

  updateTransaction(id: string, updates: Partial<Transaction>): Transaction | null {
    const transactions = this.getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return null;

    const updatedTx: Transaction = {
      ...transactions[index],
      ...updates,
      updatedAt: new Date().toISOString(),
      isSynced: false,
    };

    transactions[index] = updatedTx;
    this.saveTransactions(transactions);
    this.addToSyncQueue(id);
    return updatedTx;
  },

  deleteTransaction(id: string): void {
    const transactions = this.getTransactions().filter(t => t.id !== id);
    this.saveTransactions(transactions);
    this.addToSyncQueue(id);
  },

  getCategories(): Category[] {
    try {
      const data = localStorage.getItem(CATEGORIES_KEY);
      if (!data) {
        localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
        return DEFAULT_CATEGORIES;
      }
      return JSON.parse(data);
    } catch {
      return DEFAULT_CATEGORIES;
    }
  },

  addCategory(category: Omit<Category, 'id'>): Category {
    const categories = this.getCategories();
    const newCat: Category = {
      ...category,
      id: 'cat_' + Date.now(),
    };
    const updated = [...categories, newCat];
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(updated));
    return newCat;
  },

  getBudgets(): Budget[] {
    try {
      const data = localStorage.getItem(BUDGETS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  setBudget(month: string, categoryId: string, amount: number): void {
    const budgets = this.getBudgets();
    const existingIndex = budgets.findIndex(b => b.month === month && b.categoryId === categoryId);
    if (existingIndex >= 0) {
      budgets[existingIndex].amount = amount;
    } else {
      budgets.push({ month, categoryId, amount });
    }
    localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
  },

  getMonthlyBudget(month: string, categoryId: string = 'TOTAL'): number {
    const budgets = this.getBudgets();
    const match = budgets.find(b => b.month === month && b.categoryId === categoryId);
    if (match) return match.amount;
    
    // Default overall monthly budget from settings if TOTAL
    if (categoryId === 'TOTAL') {
      const settings = this.getSettings();
      return settings.monthlyTotalBudget || 20000;
    }
    return 0;
  },

  getSettings(): UserSettings {
    try {
      const data = localStorage.getItem(SETTINGS_KEY);
      if (!data) {
        const defaultSettings: UserSettings = {
          isPinEnabled: false,
          monthlyTotalBudget: 25000,
          alertThresholdPercent: 80,
          autoSync: true,
          currency: '฿',
        };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaultSettings));
        return defaultSettings;
      }
      return JSON.parse(data);
    } catch {
      return {
        isPinEnabled: false,
        monthlyTotalBudget: 25000,
        alertThresholdPercent: 80,
        autoSync: true,
        currency: '฿',
      };
    }
  },

  saveSettings(settings: UserSettings): void {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  },

  addToSyncQueue(id: string): void {
    try {
      const queue: string[] = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
      if (!queue.includes(id)) {
        queue.push(id);
        localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
      }
    } catch {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([id]));
    }
  },

  markAllSynced(sheetId?: string): void {
    const txs = this.getTransactions().map(t => ({ ...t, isSynced: true }));
    this.saveTransactions(txs);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([]));
    
    if (sheetId) {
      const settings = this.getSettings();
      settings.googleSheetId = sheetId;
      settings.lastSyncedAt = new Date().toISOString();
      this.saveSettings(settings);
    }
  },

  generateDemoData(): Transaction[] {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    
    return [
      {
        id: 'demo_1',
        date: `${year}-${month}-01`,
        time: '08:30',
        type: 'income',
        amount: 15000,
        categoryId: 'inc_salary',
        categoryName: 'เงินเดือน/ค่าจ้าง',
        note: 'เงินเดือนประจำเดือน',
        paymentMethod: 'โอนเงิน/สแกน QR',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'demo_2',
        date: `${year}-${month}-02`,
        time: '12:15',
        type: 'expense',
        amount: 120,
        categoryId: 'exp_food',
        categoryName: 'อาหารและเครื่องดื่ม',
        note: 'ก๋วยเตี๋ยวต้มยำพิเศษ',
        paymentMethod: 'โอนเงิน/สแกน QR',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'demo_3',
        date: `${year}-${month}-02`,
        time: '13:00',
        type: 'expense',
        amount: 65,
        categoryId: 'exp_coffee',
        categoryName: 'กาแฟ & คาเฟ่',
        note: 'เอสเพรสโซเย็นหวานน้อย',
        paymentMethod: 'เงินสด',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'demo_4',
        date: `${year}-${month}-03`,
        time: '18:30',
        type: 'expense',
        amount: 850,
        categoryId: 'exp_transport',
        categoryName: 'การเดินทาง/น้ำมัน',
        note: 'เติมน้ำมันแก๊สโซฮอล์ 95',
        paymentMethod: 'บัตรเครดิต/เดบิต',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'demo_5',
        date: `${year}-${month}-04`,
        time: '19:00',
        type: 'expense',
        amount: 1450,
        categoryId: 'exp_shopping',
        categoryName: 'ช้อปปิ้ง & ของใช้',
        note: 'ซื้อของใช้เข้าบ้านซูเปอร์มาร์เก็ต',
        paymentMethod: 'บัตรเครดิต/เดบิต',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'demo_6',
        date: getTodayString(),
        time: '09:00',
        type: 'expense',
        amount: 80,
        categoryId: 'exp_food',
        categoryName: 'อาหารและเครื่องดื่ม',
        note: 'ข้าวราดแกงเช้า',
        paymentMethod: 'พร้อมเพย์',
        isSynced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  },
};
