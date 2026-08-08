import React, { useState, useRef } from 'react';
import { X, Download, Upload, FileSpreadsheet, FileText, Calendar, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { Transaction } from '../types';
import { exportTransactionsToExcel, exportTransactionsToCSV, parseExcelOrCSVFile } from '../services/excelExport';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  currentMonth: string;
  onImportTransactions?: (imported: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[]) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  transactions,
  currentMonth,
  onImportTransactions,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('import'); // Default to import or export
  const [rangeType, setRangeType] = useState<'currentMonth' | 'all' | 'custom'>('currentMonth');
  const [startDate, setStartDate] = useState(() => `${currentMonth}-01`);
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });

  // Import state
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [previewItems, setPreviewItems] = useState<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Filter transactions based on selection for Export
  let exportData = transactions;
  let periodTitle = 'ทั้งหมด';

  if (rangeType === 'currentMonth') {
    exportData = transactions.filter(t => t.date.startsWith(currentMonth));
    periodTitle = `ประจำเดือน ${currentMonth}`;
  } else if (rangeType === 'custom') {
    exportData = transactions.filter(t => t.date >= startDate && t.date <= endDate);
    periodTitle = `ระหว่างวันที่ ${startDate} ถึง ${endDate}`;
  }

  const handleExportExcel = () => {
    exportTransactionsToExcel(exportData, 'รายงานรายรับรายจ่าย', periodTitle);
    onClose();
  };

  const handleExportCSV = () => {
    exportTransactionsToCSV(exportData, `income_expense_${rangeType}_${new Date().toISOString().slice(0, 10)}.csv`);
    onClose();
  };

  // Handle File Selection for Import
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseError(null);
    setPreviewItems(null);

    try {
      const parsed = await parseExcelOrCSVFile(file);
      if (parsed.length === 0) {
        setParseError('ไม่พบข้อมูลรายการในไฟล์ หรือรูปแบบคอลัมน์ไม่ตรงตามกำหนด');
      } else {
        setPreviewItems(parsed);
      }
    } catch (err) {
      console.error(err);
      setParseError('เกิดข้อผิดพลาดในการอ่านไฟล์ กรุณาตรวจสอบว่าเป็นไฟล์ Excel (.xlsx, .xls) หรือ CSV ที่ถูกต้อง');
    } finally {
      setIsParsing(false);
    }
  };

  // Confirm Import
  const handleConfirmImport = () => {
    if (previewItems && previewItems.length > 0 && onImportTransactions) {
      onImportTransactions(previewItems);
      setPreviewItems(null);
      onClose();
    }
  };

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    const sampleData: Transaction[] = [
      {
        id: 'sample_1',
        date: `${currentMonth}-01`,
        time: '08:30',
        type: 'income',
        amount: 35000,
        categoryId: 'inc_salary',
        categoryName: 'เงินเดือน/ค่าจ้าง',
        paymentMethod: 'โอนเงิน/สแกน QR',
        note: 'เงินเดือนประจำเดือน',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample_2',
        date: `${currentMonth}-01`,
        time: '12:30',
        type: 'expense',
        amount: 120,
        categoryId: 'exp_food',
        categoryName: 'อาหารและเครื่องดื่ม',
        paymentMethod: 'เงินสด',
        note: 'ทานข้าวมันไก่',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample_3',
        date: `${currentMonth}-02`,
        time: '18:00',
        type: 'expense',
        amount: 500,
        categoryId: 'exp_transport',
        categoryName: 'การเดินทาง/พาหนะ',
        paymentMethod: 'โอนเงิน/สแกน QR',
        note: 'เติมน้ำมันรถยนต์',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    exportTransactionsToExcel(sampleData, 'ตัวอย่างแบบฟอร์มนำเข้าข้อมูล', `แม่แบบไฟล์สำหรับนำเข้าข้อมูล`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                จัดการไฟล์ Excel / CSV
              </h2>
              <p className="text-[11px] text-slate-400">นำเข้าไฟล์รายรับ-รายจ่าย หรือส่งออกรายงานสรุป</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 bg-slate-950 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === 'import'
                ? 'border-emerald-500 text-emerald-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>นำเข้าไฟล์ Excel / CSV</span>
          </button>
          <button
            onClick={() => setActiveTab('export')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === 'export'
                ? 'border-emerald-500 text-emerald-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>ส่งออกรายงาน (Export)</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {activeTab === 'import' ? (
            <div className="space-y-4">
              {/* File Upload Box */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-emerald-500/50 bg-slate-950 hover:bg-slate-950/80 rounded-2xl p-6 text-center cursor-pointer transition-all space-y-2 group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-200 text-sm">
                    คลิกเพื่อเลือกไฟล์ Excel (.xlsx, .xls) หรือ CSV
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    รองรับไฟล์ที่มีคอลัมน์ วันที่, หมวดหมู่/รายการ, จำนวนเงิน, รายรับ/รายจ่าย
                  </p>
                </div>
              </div>

              {/* Parsing status / Error */}
              {isParsing && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-center text-emerald-400 font-medium">
                  กำลังอ่านและประมวลผลไฟล์ Excel...
                </div>
              )}

              {parseError && (
                <div className="p-3 bg-rose-950/30 border border-rose-500/30 rounded-xl text-rose-300 flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Preview parsed transactions */}
              {previewItems && previewItems.length > 0 && (
                <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>พบรายการข้อมูลทั้งหมด {previewItems.length} รายการ</span>
                    </span>
                    <span className="text-[11px] text-emerald-400 font-bold">
                      พร้อมนำเข้า
                    </span>
                  </div>

                  {/* Sample rows preview */}
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                    {previewItems.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="p-2 bg-slate-900 rounded border border-slate-800/80 flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-slate-200">{item.categoryName} <span className="text-slate-500 font-normal">({item.date})</span></p>
                          {item.note && <p className="text-[10px] text-slate-400">{item.note}</p>}
                        </div>
                        <span className={`font-bold ${item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.type === 'income' ? '+' : '-'}฿{item.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                    {previewItems.length > 5 && (
                      <p className="text-center text-[10px] text-slate-500 pt-1">
                        ...และอีก {previewItems.length - 5} รายการ
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleConfirmImport}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>ยืนยันนำเข้า {previewItems.length} รายการเข้าสู่แอป</span>
                  </button>
                </div>
              )}

              {/* Download Sample Template Option */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-200 text-xs">ต้องการแบบฟอร์มตัวอย่าง?</p>
                  <p className="text-[11px] text-slate-400">ดาวน์โหลดไฟล์ Excel ตัวอย่างที่มีหัวคอลัมน์มาตรฐาน</p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-semibold text-xs border border-slate-700 shrink-0"
                >
                  ดาวน์โหลดไฟล์ตัวอย่าง
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Range Selection */}
              <div className="space-y-2">
                <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-400" />
                  <span>เลือกช่วงเวลาของข้อมูลที่ต้องการส่งออก</span>
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRangeType('currentMonth')}
                    className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                      rangeType === 'currentMonth'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    เดือนนี้ ({currentMonth})
                  </button>

                  <button
                    type="button"
                    onClick={() => setRangeType('all')}
                    className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                      rangeType === 'all'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    ข้อมูลทั้งหมด ({transactions.length} รายการ)
                  </button>

                  <button
                    type="button"
                    onClick={() => setRangeType('custom')}
                    className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                      rangeType === 'custom'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    กำหนดช่วงวันเอง
                  </button>
                </div>
              </div>

              {/* Custom Date Inputs if custom */}
              {rangeType === 'custom' && (
                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">ตั้งแต่วันที่:</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">ถึงวันที่:</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Report Summary Count Box */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">จำนวนรายการที่จะส่งออก:</span>
                <span className="font-bold text-emerald-400">{exportData.length} รายการ</span>
              </div>

              {/* Export Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleExportExcel}
                  disabled={exportData.length === 0}
                  className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>ส่งออกเป็น Excel (.xlsx)</span>
                </button>

                <button
                  onClick={handleExportCSV}
                  disabled={exportData.length === 0}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  <span>ส่งออกเป็น CSV</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

