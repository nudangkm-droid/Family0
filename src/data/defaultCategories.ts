import { Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  // Expenses (รายจ่าย)
  { id: 'exp_food', name: 'อาหารและเครื่องดื่ม', type: 'expense', icon: 'Utensils', color: '#EF4444', isDefault: true },
  { id: 'exp_coffee', name: 'กาแฟ & คาเฟ่', type: 'expense', icon: 'Coffee', color: '#D97706', isDefault: true },
  { id: 'exp_transport', name: 'การเดินทาง/น้ำมัน', type: 'expense', icon: 'Car', color: '#3B82F6', isDefault: true },
  { id: 'exp_shopping', name: 'ช้อปปิ้ง & ของใช้', type: 'expense', icon: 'ShoppingBag', color: '#EC4899', isDefault: true },
  { id: 'exp_bills', name: 'ค่าบ้าน/ค่าน้ำค่าไฟ', type: 'expense', icon: 'Home', color: '#8B5CF6', isDefault: true },
  { id: 'exp_phone', name: 'ค่าเน็ต/โทรศัพท์', type: 'expense', icon: 'Smartphone', color: '#06B6D4', isDefault: true },
  { id: 'exp_entertainment', name: 'บันเทิง & พักผ่อน', type: 'expense', icon: 'Film', color: '#F59E0B', isDefault: true },
  { id: 'exp_health', name: 'สุขภาพ & ยา', type: 'expense', icon: 'HeartPulse', color: '#10B981', isDefault: true },
  { id: 'exp_education', name: 'การศึกษา/เรียนรู้', type: 'expense', icon: 'GraduationCap', color: '#6366F1', isDefault: true },
  { id: 'exp_other', name: 'รายจ่ายอื่นๆ', type: 'expense', icon: 'MoreHorizontal', color: '#6B7280', isDefault: true },

  // Income (รายรับ)
  { id: 'inc_salary', name: 'เงินเดือน/ค่าจ้าง', type: 'income', icon: 'Wallet', color: '#10B981', isDefault: true },
  { id: 'inc_freelance', name: 'งานฟรีแลนซ์/รับจ้าง', type: 'income', icon: 'Briefcase', color: '#059669', isDefault: true },
  { id: 'inc_business', name: 'ขายของ/ธุรกิจส่วนตัว', type: 'income', icon: 'Store', color: '#3B82F6', isDefault: true },
  { id: 'inc_investment', name: 'ดอกเบี้ย/การลงทุน', type: 'income', icon: 'TrendingUp', color: '#8B5CF6', isDefault: true },
  { id: 'inc_gift', name: 'เงินขวัญถุง/โบนัส', type: 'income', icon: 'Gift', color: '#EC4899', isDefault: true },
  { id: 'inc_other', name: 'รายรับอื่นๆ', type: 'income', icon: 'PlusCircle', color: '#6B7280', isDefault: true },
];

export const PAYMENT_METHODS: Array<{ id: string; label: string; icon: string }> = [
  { id: 'เงินสด', label: 'เงินสด', icon: 'Banknote' },
  { id: 'โอนเงิน/สแกน QR', label: 'โอนเงิน/สแกน QR', icon: 'QrCode' },
  { id: 'บัตรเครดิต/เดบิต', label: 'บัตรเครดิต', icon: 'CreditCard' },
  { id: 'พร้อมเพย์', label: 'พร้อมเพย์', icon: 'Send' },
  { id: 'อื่นๆ', label: 'อื่นๆ', icon: 'Coins' },
];

export const QUICK_PRESETS = [
  { label: '☕ กาแฟสด', amount: 60, categoryId: 'exp_coffee', note: 'กาแฟประจำวัน', type: 'expense' as const },
  { label: '🍱 อาหารเที่ยง', amount: 80, categoryId: 'exp_food', note: 'ข้าวเที่ยง', type: 'expense' as const },
  { label: '🚌 ค่าเดินทาง', amount: 50, categoryId: 'exp_transport', note: 'เดินทาง', type: 'expense' as const },
  { label: '⛽ ค่าน้ำมัน', amount: 500, categoryId: 'exp_transport', note: 'เติมน้ำมัน', type: 'expense' as const },
  { label: '🛒 ซื้อของใช้', amount: 200, categoryId: 'exp_shopping', note: 'ของใช้ในบ้าน', type: 'expense' as const },
];
