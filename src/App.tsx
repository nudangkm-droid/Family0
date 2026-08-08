import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { StorageService } from './services/storage';
import { checkAuthStatus, syncToGoogleSheet } from './services/googleSheets';
import { Transaction, Category, UserSettings, MonthlyStats } from './types';
import { Header } from './components/Header';
import { MonthlySummaryCards } from './components/MonthlySummaryCards';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { TransactionList } from './components/TransactionList';
import { QuickEntryModal } from './components/QuickEntryModal';
import { BudgetManagerModal } from './components/BudgetManagerModal';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { SecurityLockModal } from './components/SecurityLockModal';
import { ExportModal } from './components/ExportModal';
import { MonthlyPlanLoaderModal } from './components/MonthlyPlanLoaderModal';
import { OfflineBanner } from './components/OfflineBanner';
import { PlusCircle } from 'lucide-react';

export default function App() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<UserSettings>(() => StorageService.getSettings());
  
  // Current month selected e.g. "2026-08"
  const [currentMonth, setCurrentMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [activeTab, setActiveTab] = useState<'summary' | 'transactions' | 'analytics'>('summary');

  // Drive auth state
  const [isDriveConnected, setIsDriveConnected] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Security lock state
  const [isLocked, setIsLocked] = useState<boolean>(() => Boolean(settings.isPinEnabled));

  // Modal controls
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState<boolean>(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState<boolean>(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isPlanLoaderModalOpen, setIsPlanLoaderModalOpen] = useState<boolean>(false);

  // Refresh data from localStorage
  const refreshLocalData = useCallback(() => {
    setTransactions(StorageService.getTransactions());
    setCategories(StorageService.getCategories());
    setSettings(StorageService.getSettings());
  }, []);

  // Check Drive Auth
  const refreshAuth = useCallback(async () => {
    if (!navigator.onLine) return;
    const res = await checkAuthStatus();
    if (res && res.isAuthenticated) {
      setIsDriveConnected(true);
      setUserEmail(res.user?.email);
    } else {
      setIsDriveConnected(false);
      setUserEmail(undefined);
    }
  }, []);

  // Initial load & Online/Offline event handlers
  useEffect(() => {
    refreshLocalData();
    refreshAuth();

    const handleOnline = () => {
      setIsOnline(true);
      refreshAuth();
      // Auto-sync when back online
      if (settings.googleSheetId) {
        handleManualSync();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshLocalData, refreshAuth, settings.googleSheetId]);

  // Sync to Google Drive
  const handleManualSync = async () => {
    if (!isDriveConnected || !isOnline || isSyncing) return;
    setIsSyncing(true);
    
    let sheetId = settings.googleSheetId;
    if (!sheetId) {
      const { initGoogleSheet } = await import('./services/googleSheets');
      const initRes = await initGoogleSheet();
      if (initRes.success) sheetId = initRes.sheetId;
    }

    if (sheetId) {
      await syncToGoogleSheet(sheetId);
      refreshLocalData();
    }
    setIsSyncing(false);
  };

  // Add Transaction Handler
  const handleAddTransaction = (newTxData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    const created = StorageService.addTransaction(newTxData);
    refreshLocalData();

    // If autoSync is enabled and online, push sync
    if (settings.autoSync && isDriveConnected && isOnline && settings.googleSheetId) {
      handleManualSync();
    }
  };

  // Delete Transaction Handler
  const handleDeleteTransaction = (id: string) => {
    StorageService.deleteTransaction(id);
    refreshLocalData();

    if (settings.autoSync && isDriveConnected && isOnline && settings.googleSheetId) {
      handleManualSync();
    }
  };

  // Import Plan Transactions Handler
  const handleImportPlanTransactions = (newTxs: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    newTxs.forEach(tx => StorageService.addTransaction(tx));
    refreshLocalData();

    if (settings.autoSync && isDriveConnected && isOnline && settings.googleSheetId) {
      handleManualSync();
    }
  };

  // Calculate Monthly Statistics
  const stats: MonthlyStats = useMemo(() => {
    const monthTxs = transactions.filter(t => t.date.startsWith(currentMonth));
    const totalIncome = monthTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = monthTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netBalance = totalIncome - totalExpense;

    const totalBudget = StorageService.getMonthlyBudget(currentMonth, 'TOTAL');
    const remaining = totalBudget - totalExpense;
    const percentageUsed = totalBudget > 0 ? (totalExpense / totalBudget) * 100 : 0;
    const isOverBudget = totalBudget > 0 && totalExpense > totalBudget;

    return {
      month: currentMonth,
      totalIncome,
      totalExpense,
      netBalance,
      categoryExpenses: [],
      budgetStatus: {
        totalBudget,
        totalSpent: totalExpense,
        remaining,
        percentageUsed,
        isOverBudget,
      },
    };
  }, [transactions, currentMonth]);

  const unSyncedCount = transactions.filter(t => !t.isSynced).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Header Navigation */}
      <Header
        isOnline={isOnline}
        isDriveConnected={isDriveConnected}
        userEmail={userEmail}
        isSyncing={isSyncing}
        settings={settings}
        onOpenQuickAdd={() => setIsQuickAddOpen(true)}
        onOpenDriveModal={() => setIsDriveModalOpen(true)}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onSyncDrive={handleManualSync}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Offline/Sync Banner */}
      <OfflineBanner
        isOnline={isOnline}
        unSyncedCount={unSyncedCount}
        onSyncDrive={handleManualSync}
        isSyncing={isSyncing}
        isDriveConnected={isDriveConnected}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 sm:py-6 space-y-6 pb-24">
        {/* Active Tab View Rendering */}
        {activeTab === 'summary' && (
          <div className="space-y-6 animate-fade-in">
            {/* Balance Summary Cards & Month Picker */}
            <MonthlySummaryCards
              currentMonth={currentMonth}
              onMonthChange={setCurrentMonth}
              stats={stats}
              currency={settings.currency}
              onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
              onOpenPlanLoaderModal={() => setIsPlanLoaderModalOpen(true)}
            />

            {/* Quick Chart Analytics Preview */}
            <AnalyticsCharts
              transactions={transactions}
              currentMonth={currentMonth}
              currency={settings.currency}
            />

            {/* Recent Transactions Snippet */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-200">
                  รายการล่าสุดประจำเดือน ({currentMonth})
                </h3>
                <button
                  onClick={() => setActiveTab('transactions')}
                  className="text-xs text-emerald-400 hover:underline font-semibold"
                >
                  ดูรายการทั้งหมด ({transactions.filter(t => t.date.startsWith(currentMonth)).length}) →
                </button>
              </div>

              <TransactionList
                transactions={transactions.filter(t => t.date.startsWith(currentMonth)).slice(0, 10)}
                categories={categories}
                onDeleteTransaction={handleDeleteTransaction}
                currency={settings.currency}
                onOpenQuickAdd={() => setIsQuickAddOpen(true)}
              />
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="animate-fade-in space-y-4">
            <TransactionList
              transactions={transactions}
              categories={categories}
              onDeleteTransaction={handleDeleteTransaction}
              currency={settings.currency}
              onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="animate-fade-in space-y-4">
            <AnalyticsCharts
              transactions={transactions}
              currentMonth={currentMonth}
              currency={settings.currency}
            />
          </div>
        )}
      </main>

      {/* Floating Action Button for Mobile Quick Entry */}
      <button
        onClick={() => setIsQuickAddOpen(true)}
        className="fixed bottom-6 right-6 z-40 p-4 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-2xl shadow-emerald-500/40 hover:from-emerald-400 hover:to-teal-400 active:scale-95 transition-all sm:hidden flex items-center justify-center border border-emerald-400/30"
        title="ลงบันทึกรายรับ-รายจ่าย"
      >
        <PlusCircle className="w-7 h-7" />
      </button>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 text-slate-500 text-xs py-6 text-center">
        <div className="max-w-6xl mx-auto px-4 space-y-1">
          <p>© 2026 Daily Income & Expense Tracker • ระบบบันทึกรายรับ-รายจ่ายส่วนบุคคล</p>
          <p className="text-[11px] text-slate-600">
            ฐานข้อมูลปลอดภัยผ่าน Google Drive / Sheets • รองรับโหมดออฟไลน์
          </p>
        </div>
      </footer>

      {/* Modals */}
      <QuickEntryModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        categories={categories}
        onSave={handleAddTransaction}
        currentMonthlyExpense={stats.totalExpense}
        monthlyBudget={stats.budgetStatus.totalBudget}
        alertThresholdPercent={settings.alertThresholdPercent || 80}
      />

      <BudgetManagerModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => {
          StorageService.saveSettings(newSettings);
          refreshLocalData();
        }}
        categories={categories}
        currentMonth={currentMonth}
      />

      <GoogleDriveModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        isDriveConnected={isDriveConnected}
        userEmail={userEmail}
        isSyncing={isSyncing}
        settings={settings}
        onRefreshAuth={refreshAuth}
      />

      <SecurityLockModal
        isOpen={isSecurityModalOpen || isLocked}
        onClose={() => setIsSecurityModalOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => {
          StorageService.saveSettings(newSettings);
          refreshLocalData();
        }}
        isLocked={isLocked}
        onUnlock={() => setIsLocked(false)}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        transactions={transactions}
        currentMonth={currentMonth}
        onImportTransactions={handleImportPlanTransactions}
      />

      <MonthlyPlanLoaderModal
        isOpen={isPlanLoaderModalOpen}
        onClose={() => setIsPlanLoaderModalOpen(false)}
        currentMonth={currentMonth}
        onImportPlanTransactions={handleImportPlanTransactions}
      />
    </div>
  );
}
