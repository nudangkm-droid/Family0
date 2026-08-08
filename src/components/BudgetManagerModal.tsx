import React, { useState } from 'react';
import { X, Target, Save, Sliders, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UserSettings, Category } from '../types';

interface BudgetManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (settings: UserSettings) => void;
  categories: Category[];
  currentMonth: string;
}

export const BudgetManagerModal: React.FC<BudgetManagerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [monthlyTotalBudget, setMonthlyTotalBudget] = useState<number>(settings.monthlyTotalBudget || 20000);
  const [alertThreshold, setAlertThreshold] = useState<number>(settings.alertThresholdPercent || 80);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      monthlyTotalBudget: Number(monthlyTotalBudget),
      alertThresholdPercent: Number(alertThreshold),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-slate-100">
              ตั้งค่าเป้าหมายงบประมาณและการแจ้งเตือน
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          {/* Overall Monthly Budget */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-200 flex items-center gap-1.5">
              <span>เป้าหมายงบประมาณรายจ่ายรวมประจำเดือน (บาท)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">฿</span>
              <input
                type="number"
                min="0"
                step="500"
                value={monthlyTotalBudget}
                onChange={(e) => setMonthlyTotalBudget(Number(e.target.value))}
                className="w-full pl-8 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl font-bold text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <p className="text-[11px] text-slate-400">
              ระบบจะคอยติดตามและแจ้งเตือนเมื่อคุณลงบันทึกรายจ่ายที่ใกล้ถึงหรือเกินงบที่ตั้งไว้
            </p>
          </div>

          {/* Alert Threshold Selector */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>เกณฑ์การเริ่มแจ้งเตือนเตือนภัย (% ของงบประมาณ)</span>
            </label>

            <div className="grid grid-cols-3 gap-2">
              {[70, 80, 90].map((percent) => (
                <button
                  key={percent}
                  type="button"
                  onClick={() => setAlertThreshold(percent)}
                  className={`py-2 rounded-xl border font-bold transition-all ${
                    alertThreshold === percent
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  เตือนเมื่อถึง {percent}%
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">
              เช่น หากเลือก 80% ระบบจะเริ่มแสดงป้ายเตือนสีส้มทันทีที่ใช้เงินไปแล้ว 80% ของงบประมาณประจำเดือน
            </p>
          </div>

          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <span className="font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> ระบบคำนวณและแจ้งเตือนอัตโนมัติ
            </span>
            <p>เมื่อมีการเพิ่มรายจ่ายใหม่ หน้าจอจะแสดงป้ายเตือนทันทีหากยอดใช้จ่ายสะสมเกินเกณฑ์ที่กำหนด</p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>บันทึกการตั้งค่างบประมาณ</span>
          </button>
        </form>
      </div>
    </div>
  );
};
