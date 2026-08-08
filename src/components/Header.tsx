import React from 'react';
import { 
  Wallet, 
  Cloud, 
  CloudOff, 
  RefreshCw, 
  Lock, 
  Download, 
  PlusCircle, 
  PieChart, 
  ListFilter, 
  Sliders,
  ExternalLink,
  FileSpreadsheet
} from 'lucide-react';
import { UserSettings } from '../types';

interface HeaderProps {
  isOnline: boolean;
  isDriveConnected: boolean;
  userEmail?: string;
  isSyncing: boolean;
  settings: UserSettings;
  onOpenQuickAdd: () => void;
  onOpenDriveModal: () => void;
  onOpenSecurityModal: () => void;
  onOpenExportModal: () => void;
  onOpenBudgetModal: () => void;
  onSyncDrive: () => void;
  activeTab: 'summary' | 'transactions' | 'analytics';
  setActiveTab: (tab: 'summary' | 'transactions' | 'analytics') => void;
}

export const Header: React.FC<HeaderProps> = ({
  isOnline,
  isDriveConnected,
  userEmail,
  isSyncing,
  settings,
  onOpenQuickAdd,
  onOpenDriveModal,
  onOpenSecurityModal,
  onOpenExportModal,
  onOpenBudgetModal,
  onSyncDrive,
  activeTab,
  setActiveTab,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-slate-100 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          {/* Brand & App Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-inner">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg tracking-tight leading-none text-slate-100">
                รายรับ-รายจ่ายประจำวัน
              </h1>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span>บันทึกง่าย • สรุปอัตโนมัติ</span>
                <span className="hidden sm:inline">• Google Drive Sync</span>
              </p>
            </div>
          </div>

          {/* Right Action Badges & Control Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Online / Offline status indicator */}
            <div 
              className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 border transition-all ${
                isOnline 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
              title={isOnline ? 'ออนไลน์ - พร้อมซิงค์ข้อมูล' : 'ออฟไลน์ - บันทึกในเครื่องอัตโนมัติ'}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className="hidden xs:inline">{isOnline ? 'ออนไลน์' : 'ออฟไลน์'}</span>
            </div>

            {/* Google Drive Status Button */}
            <button
              onClick={onOpenDriveModal}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all ${
                isDriveConnected
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              ) : isDriveConnected ? (
                <Cloud className="w-3.5 h-3.5 text-blue-400" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span className="hidden sm:inline">
                {isDriveConnected ? (userEmail ? userEmail.split('@')[0] : 'Google Drive') : 'ซิงค์ Google Drive'}
              </span>
            </button>

            {/* Quick Manual Sync Button */}
            {isDriveConnected && isOnline && (
              <button
                onClick={onSyncDrive}
                disabled={isSyncing}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 disabled:opacity-50 transition-colors"
                title="ซิงค์ข้อมูลทันที"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
            )}

            {/* PIN Security Button */}
            <button
              onClick={onOpenSecurityModal}
              className={`p-1.5 rounded-lg border transition-colors ${
                settings.isPinEnabled
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
              title={settings.isPinEnabled ? 'ล็อครหัสผ่าน PIN' : 'ตั้งรหัส PIN ป้องกันข้อมูล'}
            >
              <Lock className="w-4 h-4" />
            </button>

            {/* Budget Settings */}
            <button
              onClick={onOpenBudgetModal}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors"
              title="ตั้งค่าเป้าหมายงบประมาณ"
            >
              <Sliders className="w-4 h-4" />
            </button>

            {/* Excel Import/Export File Button */}
            <button
              onClick={onOpenExportModal}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-800 text-emerald-400 border border-slate-700 hover:bg-slate-700 text-xs font-medium flex items-center gap-1 transition-colors"
              title="นำเข้าหรือส่งออกไฟล์ Excel / CSV"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden md:inline">นำเข้า/ส่งออก Excel</span>
            </button>

            {/* Quick Add Button */}
            <button
              onClick={onOpenQuickAdd}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-500 transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>บันทึกรายการ</span>
            </button>
          </div>
        </div>

        {/* Bottom Navigation Tabs */}
        <nav className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-800/80 text-xs font-medium overflow-x-auto">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all ${
              activeTab === 'summary'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>ภาพรวมประจำเดือน</span>
          </button>

          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all ${
              activeTab === 'transactions'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>ประวัติรายการ</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all ${
              activeTab === 'analytics'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span>กราฟวิเคราะห์</span>
          </button>

          {settings.googleSheetUrl && (
            <a
              href={settings.googleSheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto text-xs text-blue-400 hover:underline flex items-center gap-1 py-1 px-2 rounded hover:bg-blue-500/10"
            >
              <span>เปิด Google Sheet</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </nav>
      </div>
    </header>
  );
};
