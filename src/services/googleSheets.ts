import { StorageService } from './storage';

export async function checkAuthStatus() {
  try {
    const res = await fetch('/api/auth/status');
    return await res.json();
  } catch (err) {
    return { isAuthenticated: false, error: err };
  }
}

export async function getAuthUrl() {
  try {
    const res = await fetch('/api/auth/url');
    const data = await res.json();
    return data.url;
  } catch (err) {
    console.error("Failed to get auth URL", err);
    return null;
  }
}

export async function initGoogleSheet() {
  try {
    const res = await fetch('/api/sheets/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function syncToGoogleSheet(sheetId: string) {
  try {
    const transactions = StorageService.getTransactions();
    const categories = StorageService.getCategories();
    const budgets = StorageService.getBudgets();

    const res = await fetch('/api/sheets/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sheetId,
        transactions,
        categories,
        budgets,
      }),
    });

    const data = await res.json();
    if (data.success) {
      StorageService.markAllSynced(sheetId);
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err.message || 'Sync failed' };
  }
}

export async function logoutGoogle() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (e) {
    console.error(e);
  }
}
