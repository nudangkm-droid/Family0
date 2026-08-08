import React, { useState } from 'react';
import { Lock, Unlock, KeyRound, ShieldCheck, X } from 'lucide-react';
import { UserSettings } from '../types';

interface SecurityLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (settings: UserSettings) => void;
  isLocked: boolean;
  onUnlock: () => void;
}

export const SecurityLockModal: React.FC<SecurityLockModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  isLocked,
  onUnlock,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [mode, setMode] = useState<'unlock' | 'setup' | 'settings'>(
    isLocked ? 'unlock' : 'settings'
  );
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen && !isLocked) return null;

  const handleNumpadPress = (num: string) => {
    setErrorMsg('');
    if (mode === 'unlock') {
      if (pinInput.length < 4) {
        const next = pinInput + num;
        setPinInput(next);
        if (next.length === 4) {
          if (next === settings.pinCode) {
            onUnlock();
            setPinInput('');
          } else {
            setErrorMsg('รหัส PIN ไม่ถูกต้อง โปรดลองอีกครั้ง');
            setPinInput('');
          }
        }
      }
    } else if (mode === 'setup') {
      if (newPin.length < 4) {
        setNewPin(prev => prev + num);
      } else if (confirmPin.length < 4) {
        const nextConfirm = confirmPin + num;
        setConfirmPin(nextConfirm);
        if (nextConfirm.length === 4) {
          if (nextConfirm === newPin) {
            onSaveSettings({
              ...settings,
              isPinEnabled: true,
              pinCode: newPin,
            });
            onClose();
            setNewPin('');
            setConfirmPin('');
          } else {
            setErrorMsg('รหัส PIN ไม่ตรงกัน โปรดลองใหม่');
            setNewPin('');
            setConfirmPin('');
          }
        }
      }
    }
  };

  const handleDisablePin = () => {
    onSaveSettings({
      ...settings,
      isPinEnabled: false,
      pinCode: undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 text-center space-y-5">
        {/* Header Icon */}
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shadow-inner">
          <KeyRound className="w-7 h-7" />
        </div>

        {/* Title */}
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {isLocked
              ? 'กรุณากรอกรหัส PIN เพื่อเข้าใช้งาน'
              : mode === 'setup'
              ? 'ตั้งรหัส PIN ใหม่ (4 หลัก)'
              : 'การรักษาความปลอดภัยข้อมูล (PIN Lock)'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isLocked
              ? 'ปกป้องข้อมูลทางการเงินส่วนตัวของคุณ'
              : mode === 'setup'
              ? 'ตั้งรหัสผ่าน 4 ตัวอักษรสำหรับเปิดเข้าแอป'
              : settings.isPinEnabled
              ? 'ระบบตั้งรหัสผ่านล็อกหน้าจอเปิดอยู่'
              : 'เปิดใช้งานรหัสผ่านเพื่อความปลอดภัยของข้อมูล'}
          </p>
        </div>

        {/* PIN Dots Display */}
        {(isLocked || mode === 'setup') && (
          <div className="flex items-center justify-center gap-3 my-2">
            {[0, 1, 2, 3].map((idx) => {
              const currentVal = isLocked ? pinInput : confirmPin.length > 0 ? confirmPin : newPin;
              const isFilled = idx < currentVal.length;
              return (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border transition-all ${
                    isFilled
                      ? 'bg-amber-400 border-amber-400 scale-110 shadow-lg shadow-amber-400/50'
                      : 'border-slate-700 bg-slate-950'
                  }`}
                />
              );
            })}
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-rose-400 font-semibold bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
            {errorMsg}
          </p>
        )}

        {/* Numpad Buttons if Locked or Setup */}
        {(isLocked || mode === 'setup') && (
          <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  if (k === 'C') {
                    setPinInput('');
                    setNewPin('');
                    setConfirmPin('');
                  } else if (k === '⌫') {
                    if (isLocked) setPinInput(prev => prev.slice(0, -1));
                    else if (confirmPin) setConfirmPin(prev => prev.slice(0, -1));
                    else setNewPin(prev => prev.slice(0, -1));
                  } else {
                    handleNumpadPress(k);
                  }
                }}
                className="py-3.5 bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 text-slate-100 font-bold text-lg rounded-xl transition-all shadow-sm"
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {/* Settings Mode Option */}
        {!isLocked && mode === 'settings' && (
          <div className="space-y-3 pt-2">
            {settings.isPinEnabled ? (
              <>
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>ระบบ PIN กำลังทำงาน</span>
                </div>

                <button
                  onClick={handleDisablePin}
                  className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs transition-colors"
                >
                  ปิดการใช้งานรหัส PIN
                </button>
              </>
            ) : (
              <button
                onClick={() => setMode('setup')}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              >
                <Lock className="w-4 h-4" />
                <span>ตั้งรหัส PIN ป้องกันข้อมูล</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-full py-2 text-slate-400 hover:text-slate-200 text-xs"
            >
              ปิดหน้าต่างนี้
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
