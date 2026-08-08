import React, { useState } from 'react';
import { 
  PieChart as RechartsPie, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';
import { Transaction } from '../types';
import { PieChart, BarChart3, TrendingUp, Filter } from 'lucide-react';

interface AnalyticsChartsProps {
  transactions: Transaction[];
  currentMonth: string; // YYYY-MM
  currency?: string;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  transactions,
  currentMonth,
  currency = '฿',
}) => {
  const [chartType, setChartType] = useState<'categories' | 'dailyBar' | 'trend'>('categories');

  // Filter transactions for current selected month
  const monthTxs = transactions.filter(t => t.date.startsWith(currentMonth));

  // 1. Prepare Category Expense Pie Data
  const categoryMap: { [catName: string]: { amount: number; color: string } } = {};
  const defaultColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1', '#D97706', '#6B7280'];

  let colorIdx = 0;
  monthTxs
    .filter(t => t.type === 'expense')
    .forEach(t => {
      if (!categoryMap[t.categoryName]) {
        categoryMap[t.categoryName] = {
          amount: 0,
          color: defaultColors[colorIdx % defaultColors.length],
        };
        colorIdx++;
      }
      categoryMap[t.categoryName].amount += t.amount;
    });

  const pieData = Object.keys(categoryMap).map(catName => ({
    name: catName,
    value: categoryMap[catName].amount,
    color: categoryMap[catName].color,
  })).sort((a, b) => b.value - a.value);

  const totalExpenseInPie = pieData.reduce((sum, item) => sum + item.value, 0);

  // 2. Prepare Daily Income vs Expense Bar Data
  const dailyMap: { [day: string]: { date: string; income: number; expense: number } } = {};
  
  // Get all days of the month or days with data
  monthTxs.forEach(t => {
    const dayStr = t.date.slice(8, 10); // DD
    if (!dailyMap[dayStr]) {
      dailyMap[dayStr] = { date: `วันที่ ${parseInt(dayStr)}`, income: 0, expense: 0 };
    }
    if (t.type === 'income') dailyMap[dayStr].income += t.amount;
    if (t.type === 'expense') dailyMap[dayStr].expense += t.amount;
  });

  const dailyBarData = Object.keys(dailyMap)
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map(key => dailyMap[key]);

  // 3. Prepare Cumulative Spending Trend
  let runningCumulative = 0;
  const trendData = dailyBarData.map(d => {
    runningCumulative += d.expense;
    return {
      date: d.date,
      cumulativeExpense: runningCumulative,
      dailyExpense: d.expense,
    };
  });

  return (
    <div className="space-y-4">
      {/* Chart View Switcher */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-2 sm:p-3 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-200 pl-1">
          <PieChart className="w-5 h-5 text-emerald-400" />
          <span>วิเคราะห์กราฟสรุปผล</span>
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setChartType('categories')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all ${
              chartType === 'categories'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">หมวดหมู่รายจ่าย</span>
          </button>

          <button
            onClick={() => setChartType('dailyBar')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all ${
              chartType === 'dailyBar'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">เปรียบเทียบรายวัน</span>
          </button>

          <button
            onClick={() => setChartType('trend')}
            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all ${
              chartType === 'trend'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">แนวโน้มรายจ่าย</span>
          </button>
        </div>
      </div>

      {/* Chart Canvas Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm">
        {chartType === 'categories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-200">
                สัดส่วนการใช้จ่ายแยกตามหมวดหมู่ (Expense Distribution)
              </h3>
              <span className="text-xs font-semibold text-rose-400">
                รวม {totalExpenseInPie.toLocaleString()} {currency}
              </span>
            </div>

            {pieData.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-64 sm:h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPie>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: number) => [`${val.toLocaleString()} ${currency}`, 'จำนวนเงิน']}
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc' }}
                      />
                    </RechartsPie>
                  </ResponsiveContainer>
                </div>

                {/* Legend & Percentage List */}
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {pieData.map((item, idx) => {
                    const percentage = totalExpenseInPie > 0 ? ((item.value / totalExpenseInPie) * 100).toFixed(1) : '0';
                    return (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="font-semibold text-slate-200">{item.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-100">{item.value.toLocaleString()} {currency}</span>
                          <span className="text-[11px] text-slate-400 ml-2">({percentage}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                ยังไม่มีข้อมูลรายจ่ายในเดือนนี้
              </div>
            )}
          </div>
        )}

        {chartType === 'dailyBar' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-200">
                เปรียบเทียบ รายรับ VS รายจ่าย ประจำวัน
              </h3>
            </div>

            {dailyBarData.length > 0 ? (
              <div className="h-72 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      formatter={(val: number) => [`${val.toLocaleString()} ${currency}`, '']}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar dataKey="income" name="รายรับ (Income)" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name="รายจ่าย (Expense)" fill="#EF4444" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                ยังไม่มีข้อมูลสำหรับการสร้างกราฟรายวัน
              </div>
            )}
          </div>
        )}

        {chartType === 'trend' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-200">
                แนวโน้มรายจ่ายสะสมตลอดทั้งเดือน (Cumulative Expense Trend)
              </h3>
            </div>

            {trendData.length > 0 ? (
              <div className="h-72 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      formatter={(val: number) => [`${val.toLocaleString()} ${currency}`, 'รายจ่ายสะสม']}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc' }}
                    />
                    <Area type="monotone" dataKey="cumulativeExpense" name="รายจ่ายสะสม" stroke="#EF4444" fillOpacity={1} fill="url(#colorExpense)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                ยังไม่มีข้อมูลสำหรับการสร้างแนวโน้มรายจ่าย
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
