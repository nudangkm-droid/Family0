import * as XLSX from 'xlsx';
import { Transaction, PaymentMethod } from '../types';

export function exportTransactionsToExcel(
  transactions: Transaction[],
  title: string = 'รายงานรายรับรายจ่าย',
  periodText: string = ''
) {
  // Format rows for Excel sheet
  const rows = transactions.map((t, idx) => ({
    'ลำดับ (No.)': idx + 1,
    'วันที่ (Date)': t.date,
    'เวลา (Time)': t.time || '-',
    'ประเภท (Type)': t.type === 'income' ? 'รายรับ (Income)' : 'รายจ่าย (Expense)',
    'หมวดหมู่ (Category)': t.categoryName,
    'จำนวนเงิน (Amount)': t.amount,
    'วิธีชำระเงิน (Method)': t.paymentMethod || 'เงินสด',
    'หมายเหตุ (Note)': t.note || '',
    'สถานะซิงค์ (Sync)': t.isSynced ? 'Synced (Drive)' : 'Local Only',
  }));

  // Calculate totals
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  const summaryRows = [
    {},
    { 'ลำดับ (No.)': 'สรุปผลการเงิน (Summary)', 'วันที่ (Date)': periodText },
    { 'ลำดับ (No.)': 'รวมรายรับทั้งหมด (Total Income)', 'จำนวนเงิน (Amount)': totalIncome },
    { 'ลำดับ (No.)': 'รวมรายจ่ายทั้งหมด (Total Expense)', 'จำนวนเงิน (Amount)': totalExpense },
    { 'ลำดับ (No.)': 'ยอดคงเหลือสุทธิ (Net Balance)', 'จำนวนเงิน (Amount)': netBalance },
  ];

  // Combine rows
  const worksheetData = [...rows, ...summaryRows];

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);

  // Set column widths
  worksheet['!cols'] = [
    { wch: 12 }, // ลำดับ
    { wch: 15 }, // วันที่
    { wch: 10 }, // เวลา
    { wch: 18 }, // ประเภท
    { wch: 22 }, // หมวดหมู่
    { wch: 18 }, // จำนวนเงิน
    { wch: 20 }, // วิธีชำระ
    { wch: 30 }, // หมายเหตุ
    { wch: 15 }, // สถานะ
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'รายรับ-รายจ่าย');

  // Generate filename
  const filename = `${title}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  // Write file
  XLSX.writeFile(workbook, filename);
}

export function exportTransactionsToCSV(transactions: Transaction[], filename: string = 'income_expense_report.csv') {
  const headers = ['ID', 'Date', 'Time', 'Type', 'Category', 'Amount', 'PaymentMethod', 'Note'];
  
  const csvRows = [
    headers.join(','),
    ...transactions.map(t => [
      `"${t.id}"`,
      `"${t.date}"`,
      `"${t.time || ''}"`,
      `"${t.type}"`,
      `"${t.categoryName.replace(/"/g, '""')}"`,
      t.amount,
      `"${t.paymentMethod}"`,
      `"${(t.note || '').replace(/"/g, '""')}"`
    ].join(','))
  ];

  const csvContent = '\uFEFF' + csvRows.join('\n'); // Add UTF-8 BOM for Excel Thai compatibility
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Parse uploaded Excel (.xlsx, .xls) or CSV file and return array of Transaction objects
 */
export async function parseExcelOrCSVFile(file: File): Promise<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });

  const parsedTransactions: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[] = [];
  const todayStr = new Date().toISOString().slice(0, 10);

  for (const row of jsonRows) {
    // Find keys matching columns dynamically
    const keys = Object.keys(row);
    const findValue = (...patterns: string[]) => {
      for (const pattern of patterns) {
        const foundKey = keys.find(k => k.trim().toLowerCase().includes(pattern.toLowerCase()));
        if (foundKey && row[foundKey] !== undefined && row[foundKey] !== '') {
          return row[foundKey];
        }
      }
      return '';
    };

    // Date parsing
    let rawDate = findValue('วันที่', 'date', 'วัน/เดือน/ปี');
    let dateStr = todayStr;
    if (rawDate instanceof Date) {
      dateStr = rawDate.toISOString().slice(0, 10);
    } else if (typeof rawDate === 'string' && rawDate.trim()) {
      // Clean date string
      const trimmed = rawDate.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        dateStr = trimmed;
      } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
        const parts = trimmed.split('/');
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        let year = parseInt(parts[2]);
        if (year > 2500) year -= 543; // Buddhist year to AD
        dateStr = `${year}-${month}-${day}`;
      }
    }

    // Time parsing
    let rawTime = findValue('เวลา', 'time');
    let timeStr = '12:00';
    if (typeof rawTime === 'string' && rawTime.includes(':')) {
      timeStr = rawTime.trim();
    }

    // Type & Amount parsing
    let rawType = findValue('ประเภท', 'type', 'ชนิด');
    let rawAmount = findValue('จำนวนเงิน', 'amount', 'ยอดเงิน', 'จำนวน');
    let incomeAmount = findValue('รายรับ', 'income');
    let expenseAmount = findValue('รายจ่าย', 'expense');

    let type: 'income' | 'expense' = 'expense';
    let amount = 0;

    if (incomeAmount && Number(incomeAmount) > 0) {
      type = 'income';
      amount = Number(incomeAmount);
    } else if (expenseAmount && Number(expenseAmount) > 0) {
      type = 'expense';
      amount = Number(expenseAmount);
    } else {
      amount = Math.abs(Number(rawAmount) || 0);
      if (typeof rawType === 'string' && (rawType.includes('รับ') || rawType.toLowerCase().includes('income'))) {
        type = 'income';
      } else if (typeof rawType === 'string' && (rawType.includes('จ่าย') || rawType.toLowerCase().includes('expense'))) {
        type = 'expense';
      } else if (Number(rawAmount) > 0 && String(rawType).includes('รับ')) {
        type = 'income';
      }
    }

    if (amount <= 0) continue; // Skip invalid or zero rows

    // Category parsing
    let rawCategory = findValue('หมวดหมู่', 'category', 'รายการ', 'หัวข้อ');
    let categoryName = String(rawCategory || (type === 'income' ? 'รายรับอื่นๆ' : 'ค่าใช้จ่ายอื่นๆ')).trim();
    let categoryId = type === 'income' ? 'inc_other' : 'exp_other';

    // Payment Method parsing
    let rawMethod = findValue('วิธีชำระ', 'method', 'ช่องทาง', ' payment');
    let paymentMethod: PaymentMethod = 'เงินสด';
    const methodStr = String(rawMethod).toLowerCase();
    if (methodStr.includes('โอน') || methodStr.includes('qr') || methodStr.includes('promptpay') || methodStr.includes('สแกน')) {
      paymentMethod = 'โอนเงิน/สแกน QR';
    } else if (methodStr.includes('บัตร') || methodStr.includes('card') || methodStr.includes('credit')) {
      paymentMethod = 'บัตรเครดิต/เดบิต';
    }

    // Note parsing
    let note = String(findValue('หมายเหตุ', 'note', 'รายละเอียด', 'บันทึก')).trim();

    parsedTransactions.push({
      date: dateStr,
      time: timeStr,
      type,
      amount,
      categoryId,
      categoryName,
      paymentMethod,
      note,
    });
  }

  return parsedTransactions;
}

