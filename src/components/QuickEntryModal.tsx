import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Minus, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  CreditCard, 
  Tag, 
  Calculator,
  CornerDownLeft,
  Zap
} from 'lucide-react';
import { Category, TransactionType, PaymentMethod, Transaction } from '../types';
import { PAYMENT_METHODS, QUICK_PRESETS } from '../data/defaultCategories';

interface QuickEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSave: (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => void;
  currentMonthlyExpense: number;
  monthlyBudget: number;
  alertThresholdPercent: number;
}

export const QuickEntryModal: React.FC<QuickEntryModalProps> = ({
  isOpen,
  onClose,
  categories,
  onSave,
  currentMonthlyExpense,
  monthlyBudget,
  alertThresholdPercent,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('โอนเงิน/สแกน QR');
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [showNumpad, setShowNumpad] = useState<boolean>(false);

  if (!isOpen) return null;

  const filteredCategories = categories.filter(c => c.type === type);
  const currentCategory = categories.find(c => c.id === selectedCategoryId) || filteredCategories[0];

  // Calculate budget impact
  const numAmount = parseFloat(amountStr) || 0;
  const projectedTotalExpense = type === 'expense' ? currentMonthlyExpense + numAmount : currentMonthlyExpense;
  const projectedPercentage = monthlyBudget > 0 ? (projectedTotalExpense / monthlyBudget) * 100 : 0;
  const isThresholdBreached = monthlyBudget > 0 && projectedPercentage >= alertThresholdPercent && type === 'expense';
  const isOverBudget = monthlyBudget > 0 && projectedTotalExpense > monthlyBudget && type === 'expense';

  const handleNumpadKey = (val: string) => {
    if (val === 'DEL') {
      setAmountStr(prev => prev.slice(0, -1));
    } else if (val === 'C') {
      setAmountStr('');
    } else if (val === '.') {
      if (!amountStr.includes('.')) setAmountStr(prev => prev + '.');
    } else {
      if (amountStr === '0') setAmountStr(val);
      else setAmountStr(prev => prev + val);
    }
  };

  const handlePresetClick = (preset: typeof QUICK_PRESETS[0]) => {
    setType(preset.type);
    setAmountStr(preset.amount.toString());
    setSelectedCategoryId(preset.categoryId);
    setNote(preset.note);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!numAmount || numAmount <= 0) return;

    const cat = categories.find(c => c.id === selectedCategoryId) || filteredCategories[0];

    const d = new Date();
    const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    onSave({
      date,
      time: timeStr,
      type,
      amount: numAmount,
      categoryId: cat ? cat.id : 'other',
      categoryName: cat ? cat.name : 'อื่นๆ',
      note: note.trim(),
      paymentMethod,
    });

    // Reset form
    setAmountStr('');
    setNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${type === 'expense' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
              {type === 'expense' ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </div>
            <h2 className="text-base font-bold text-slate-100">
              {type === 'expense' ? 'บันทึกรายจ่าย' : 'บันทึกรายรับ'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNumpad(!showNumpad)}
              className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors ${
                showNumpad ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>ปุ่มกดตัวเลข</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Transaction Type Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setType('expense'); setSelectedCategoryId(''); }}
              className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Minus className="w-4 h-4" />
              <span>รายจ่าย (Expense)</span>
            </button>

            <button
              type="button"
              onClick={() => { setType('income'); setSelectedCategoryId(''); }}
              className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>รายรับ (Income)</span>
            </button>
          </div>

          {/* Quick Presets Row */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>ทางด่วนลงบันทึกเร็ว:</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {QUICK_PRESETS.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handlePresetClick(p)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs whitespace-nowrap flex items-center gap-1 active:scale-95 transition-all"
                >
                  <span>{p.label}</span>
                  <span className="text-emerald-400 font-bold">{p.amount}฿</span>
                </button>
              ))}
            </div>
          </div>

          {/* Amount Display Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
              <span>จำนวนเงิน (บาท)</span>
              {type === 'expense' && monthlyBudget > 0 && (
                <span className="text-[11px] text-slate-400">
                  งบเดือนนี้: {monthlyBudget.toLocaleString()}฿
                </span>
              )}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">
                ฿
              </span>
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                required
                autoFocus
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-3xl font-bold text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-right"
              />
            </div>
          </div>

          {/* Budget Warning Banner if Breached */}
          {isOverBudget ? (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2.5 animate-bounce-short">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">เตือน! การบันทึกนี้ทำให้เกินงบประมาณประจำเดือน</span>
                <span>ยอดรวมรายจ่ายจะกลายเป็น {projectedTotalExpense.toLocaleString()}฿ (เกินงบ { (projectedTotalExpense - monthlyBudget).toLocaleString() }฿)</span>
              </div>
            </div>
          ) : isThresholdBreached ? (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">แจ้งเตือนงบประมาณ!</span>
                <span>การลงบันทึกนี้จะทำให้ใช้เงินไปแล้ว {projectedPercentage.toFixed(1)}% ของงบประมาณที่ตั้งไว้</span>
              </div>
            </div>
          ) : null}

          {/* Optional Touch Numpad */}
          {showNumpad && (
            <div className="grid grid-cols-3 gap-2 p-3 bg-slate-950 rounded-xl border border-slate-800">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'DEL'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNumpadKey(key)}
                  className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-100 font-bold text-lg rounded-lg transition-colors flex items-center justify-center"
                >
                  {key === 'DEL' ? '⌫' : key}
                </button>
              ))}
            </div>
          )}

          {/* Category Selector Grid */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-emerald-400" />
              <span>เลือกหมวดหมู่</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1">
              {filteredCategories.map((cat) => {
                const isSelected = (selectedCategoryId || filteredCategories[0]?.id) === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs flex items-center gap-2 transition-all ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500 font-semibold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: cat.color }} 
                    />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-blue-400" />
              <span>วิธีชำระเงิน</span>
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-all ${
                    paymentMethod === pm.id
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500 font-bold'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date & Note Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>วันที่</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">
                หมายเหตุเพิ่มเติม
              </label>
              <input
                type="text"
                placeholder="เช่น ข้าวเที่ยง, ซื้อกาแฟสด"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>บันทึกรายการทันที</span>
          </button>
        </form>
      </div>
    </div>
  );
};
