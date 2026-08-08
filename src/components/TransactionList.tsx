import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Trash2, 
  Edit3, 
  CloudCheck, 
  CloudOff, 
  Minus, 
  Plus, 
  Calendar, 
  CreditCard,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { Transaction, Category, TransactionType } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  onDeleteTransaction: (id: string) => void;
  onEditTransaction?: (tx: Transaction) => void;
  currency?: string;
  onOpenQuickAdd: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  categories,
  onDeleteTransaction,
  currency = '฿',
  onOpenQuickAdd,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Filter transactions
  const filtered = transactions.filter(t => {
    const matchesSearch = 
      t.note?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.amount.toString().includes(searchQuery);

    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesCategory = selectedCategory === 'all' || t.categoryId === selectedCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  // Group by Date e.g. "2026-08-07"
  const groupedByDate: { [date: string]: Transaction[] } = {};
  filtered.forEach(t => {
    if (!groupedByDate[t.date]) groupedByDate[t.date] = [];
    groupedByDate[t.date].push(t);
  });

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));

  // Format date to friendly Thai e.g. "07 ส.ค. 2569"
  const formatFriendlyDate = (dateStr: string) => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    if (dateStr === todayStr) return 'วันนี้ (Today)';

    const [y, m, d] = dateStr.split('-');
    const dateObj = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return `${dateObj.getDate()} ${thaiMonths[dateObj.getMonth()]} ${dateObj.getFullYear() + 543}`;
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหารายการ, หมวดหมู่, หมายเหตุ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'all' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ทั้งหมด
            </button>
            <button
              onClick={() => setTypeFilter('expense')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'expense' ? 'bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              รายจ่าย
            </button>
            <button
              onClick={() => setTypeFilter('income')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                typeFilter === 'income' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              รายรับ
            </button>
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === 'income' ? 'รายรับ' : 'รายจ่าย'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Grouped List */}
      <div className="space-y-4">
        {sortedDates.length > 0 ? (
          sortedDates.map((dateStr) => {
            const dateTxs = groupedByDate[dateStr];
            const dateIncome = dateTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
            const dateExpense = dateTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

            return (
              <div key={dateStr} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                {/* Date Group Header */}
                <div className="bg-slate-950/80 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-300">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <span>{formatFriendlyDate(dateStr)}</span>
                    <span className="text-[11px] text-slate-500 font-normal">({dateStr})</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {dateIncome > 0 && (
                      <span className="text-emerald-400 font-semibold">
                        +{dateIncome.toLocaleString()} {currency}
                      </span>
                    )}
                    {dateExpense > 0 && (
                      <span className="text-rose-400 font-semibold">
                        -{dateExpense.toLocaleString()} {currency}
                      </span>
                    )}
                  </div>
                </div>

                {/* List Items */}
                <div className="divide-y divide-slate-800/60">
                  {dateTxs.map((t) => {
                    const cat = categories.find(c => c.id === t.categoryId);
                    const isDeleting = deleteConfirmId === t.id;

                    return (
                      <div
                        key={t.id}
                        className="p-3.5 sm:px-4 hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Type Icon Badge */}
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                              t.type === 'expense'
                                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {t.type === 'expense' ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-200 truncate">{t.categoryName}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                                {t.paymentMethod}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {t.note || 'ไม่มีหมายเหตุ'} • {t.time || '12:00'}
                            </p>
                          </div>
                        </div>

                        {/* Amount & Sync Status */}
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div
                              className={`font-black text-sm sm:text-base ${
                                t.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {t.type === 'expense' ? '-' : '+'}{t.amount.toLocaleString()} {currency}
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center justify-end gap-1">
                              {t.isSynced ? (
                                <span className="text-blue-400 flex items-center gap-1">
                                  <CloudCheck className="w-3 h-3" /> Drive
                                </span>
                              ) : (
                                <span className="text-slate-500 flex items-center gap-1">
                                  <CloudOff className="w-3 h-3" /> Local
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          {isDeleting ? (
                            <div className="flex items-center gap-1 bg-rose-950 p-1 rounded-lg border border-rose-800">
                              <button
                                onClick={() => { onDeleteTransaction(t.id); setDeleteConfirmId(null); }}
                                className="px-2 py-1 bg-rose-600 text-white font-bold text-[10px] rounded hover:bg-rose-500"
                              >
                                ยืนยันลบ
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-2 py-1 bg-slate-800 text-slate-300 font-bold text-[10px] rounded hover:bg-slate-700"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirmId(t.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                              title="ลบรายการนี้"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 space-y-3">
            <AlertCircle className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-xs font-medium">ไม่พบรายการบันทึกย่อตามเงื่อนไขที่ค้นหา</p>
            <button
              onClick={onOpenQuickAdd}
              className="px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-500/30 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>กดที่นี่เพื่อเพิ่มรายการใหม่</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
