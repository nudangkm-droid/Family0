import React, { useState } from 'react';
import { X, Calendar, Download, Sparkles, Check, AlertCircle } from 'lucide-react';
import { Transaction, PaymentMethod } from '../types';

interface MonthlyPlanLoaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMonth: string; // YYYY-MM
  onImportPlanTransactions: (newTransactions: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[]) => void;
}

interface PlanPresetItem {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  categoryName: string;
  paymentMethod: PaymentMethod;
  note: string;
  dayOfMonth: number; // 1 - 28
}

const DEFAULT_PLAN_ITEMS: PlanPresetItem[] = [
  {
    id: 'plan_1',
    name: 'ค่าอาหารประจำวัน (ประมาณการ)',
    amount: 150,
    categoryId: 'exp_food',
    categoryName: 'อาหารและเครื่องดื่ม',
    paymentMethod: 'เงินสด',
    note: 'ประมาณการค่าอาหารวันละ 150 บ.',
    dayOfMonth: 1,
  },
  {
    id: 'plan_2',
    name: 'ค่าเดินทาง/น้ำมันรถ',
    amount: 80,
    categoryId: 'exp_transport',
    categoryName: 'การเดินทาง/พาหนะ',
    paymentMethod: 'โอนเงิน/สแกน QR',
    note: 'ค่าเดินทางไปทำงานประจำวัน',
    dayOfMonth: 1,
  },
  {
    id: 'plan_3',
    name: 'ค่าเช่าบ้าน / ค่าหอพัก / ผ่อนบ้าน',
    amount: 5000,
    categoryId: 'exp_bills',
    categoryName: 'บิลและสาธารณูปโภค',
    paymentMethod: 'โอนเงิน/สแกน QR',
    note: 'จ่ายทุกวันที่ 1 ของเดือน',
    dayOfMonth: 1,
  },
  {
    id: 'plan_4',
    name: 'ค่าน้ำ - ค่าไฟ - ค่าอินเทอร์เน็ต',
    amount: 1500,
    categoryId: 'exp_bills',
    categoryName: 'บิลและสาธารณูปโภค',
    paymentMethod: 'โอนเงิน/สแกน QR',
    note: 'ประมาณการค่าสาธารณูปโภค',
    dayOfMonth: 5,
  },
  {
    id: 'plan_5',
    name: 'ค่าโทรศัพท์มือถือ / อินเทอร์เน็ต',
    amount: 590,
    categoryId: 'exp_bills',
    categoryName: 'บิลและสาธารณูปโภค',
    paymentMethod: 'บัตรเครดิต/เดบิต',
    note: 'แพ็กเกจเน็ตรายเดือน',
    dayOfMonth: 10,
  },
  {
    id: 'plan_6',
    name: 'เงินออม / ลงทุนประจำเดือน',
    amount: 2000,
    categoryId: 'exp_savings',
    categoryName: 'การออมและลงทุน',
    paymentMethod: 'โอนเงิน/สแกน QR',
    note: 'ตัดเข้าบัญชีออมทรัพย์อัตโนมัติ',
    dayOfMonth: 1,
  },
];

export const MonthlyPlanLoaderModal: React.FC<MonthlyPlanLoaderModalProps> = ({
  isOpen,
  onClose,
  currentMonth,
  onImportPlanTransactions,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [items, setItems] = useState<PlanPresetItem[]>(DEFAULT_PLAN_ITEMS);
  const [generateDailyFood, setGenerateDailyFood] = useState<boolean>(true);
  const [dailyFoodAmount, setDailyFoodAmount] = useState<number>(150);

  if (!isOpen) return null;

  const [yearStr, monthStr] = selectedMonth.split('-');
  const daysInMonth = new Date(parseInt(yearStr), parseInt(monthStr), 0).getDate();

  const handleToggleItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const handleUpdateAmount = (id: string, newAmount: number) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, amount: newAmount } : item));
  };

  const handleImport = () => {
    const newTxs: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[] = [];

    // 1. Fixed monthly preset items
    items.forEach(item => {
      const day = Math.min(item.dayOfMonth, daysInMonth);
      const formattedDate = `${selectedMonth}-${String(day).padStart(2, '0')}`;
      newTxs.push({
        date: formattedDate,
        time: '09:00',
        type: 'expense',
        amount: Number(item.amount),
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        paymentMethod: item.paymentMethod,
        note: `[แผนประมาณการ] ${item.note}`,
      });
    });

    // 2. Generate daily food expense estimates for each day of the month if enabled
    if (generateDailyFood && dailyFoodAmount > 0) {
      for (let day = 1; day <= daysInMonth; day++) {
        const formattedDate = `${selectedMonth}-${String(day).padStart(2, '0')}`;
        newTxs.push({
          date: formattedDate,
          time: '12:00',
          type: 'expense',
          amount: Number(dailyFoodAmount),
          categoryId: 'exp_food',
          categoryName: 'อาหารและเครื่องดื่ม',
          paymentMethod: 'เงินสด',
          note: `[แผนประจำวัน] ค่าอาหารประมาณการ วันที่ ${day}`,
        });
      }
    }

    onImportPlanTransactions(newTxs);
    onClose();
  };

  // Thai month label
  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const displayThaiMonth = `${thaiMonths[parseInt(monthStr) - 1]} ${parseInt(yearStr) + 543}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                โหลดแผนรายจ่ายประมาณการประจำเดือน
              </h2>
              <p className="text-[11px] text-slate-400">
                นำเข้าแผนตั้งต้น แล้วทยอยปรับเปลี่ยนแก้ไขยอดจริงรายวันได้ตลอดเวลา
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Month selector */}
          <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="font-semibold text-slate-300 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>เลือกเดือนที่ต้องการโหลดแผน:</span>
            </span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Daily food generate option */}
          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <label className="flex items-center justify-between font-bold text-slate-200 cursor-pointer">
              <span className="flex items-center gap-2">
                <Check className={`w-4 h-4 ${generateDailyFood ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>สร้างรายการค่าอาหารประจำวันล่วงหน้าทุกวัน ({daysInMonth} วัน)</span>
              </span>
              <input
                type="checkbox"
                checked={generateDailyFood}
                onChange={(e) => setGenerateDailyFood(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
            </label>
            {generateDailyFood && (
              <div className="flex items-center gap-2 pt-1 pl-6">
                <span className="text-slate-400">ยอดประมาณการอาหาร/วัน:</span>
                <div className="relative w-32">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">฿</span>
                  <input
                    type="number"
                    value={dailyFoodAmount}
                    onChange={(e) => setDailyFoodAmount(Number(e.target.value))}
                    className="w-full pl-6 pr-2 py-1 bg-slate-900 border border-slate-700 rounded-lg font-bold text-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Fixed Monthly Plan Items */}
          <div className="space-y-2">
            <h3 className="font-bold text-slate-300">รายจ่ายประจำเดือนหลัก (บิล/ค่าใช้จ่ายประจำ)</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-200 truncate">{item.name}</p>
                    <p className="text-[10px] text-slate-500">{item.categoryName} • ทุกวันที่ {item.dayOfMonth}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative w-28">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[11px]">฿</span>
                      <input
                        type="number"
                        value={item.amount}
                        onChange={(e) => handleUpdateAmount(item.id, Number(e.target.value))}
                        className="w-full pl-5 pr-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs font-bold text-slate-100 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleItem(item.id)}
                      className="text-slate-500 hover:text-rose-400 text-xs px-2 py-1 bg-slate-900 rounded border border-slate-800"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Usage tip */}
          <div className="p-3 bg-emerald-950/30 border border-emerald-500/20 rounded-xl text-[11px] text-emerald-300 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> คำแนะนำการปรับแก้รายวัน
            </p>
            <p>
              เมื่อกดนำเข้าแผนแล้ว รายการจะถูกบันทึกเข้าสู่เดือน <strong>{displayThaiMonth}</strong> โดยคุณสามารถเปิด "ประวัติรายการ" แล้วกดไอคอนถังขยะเพื่อลบ หรือแก้ไขยอดที่เกิดขึ้นจริงในแต่ละวันได้ทันที!
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleImport}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            <span>นำเข้าแผนเข้าสู่ประวัติรายการ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
