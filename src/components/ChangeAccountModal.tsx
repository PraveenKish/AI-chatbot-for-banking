import { Check, UserCheck, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { BankingState } from '../types/banking.ts';

interface ChangeAccountModalProps {
  open: boolean;
  onClose: () => void;
  currentState: BankingState;
  onSelectPreset: (presetId: string) => Promise<void>;
  onSaveCustom: (params: {
    fullName: string;
    upiId: string;
    homeBranch: string;
    savingsBalance: number;
    fdBalance: number;
  }) => Promise<void>;
}

const PRESETS = [
  {
    id: 'ananya',
    name: 'Ananya Sharma',
    branch: 'Mumbai — Bandra Kurla Complex',
    upi: 'ananya.sharma@rosan',
    summary: 'Savings ₹1,84,650 · FD ₹6,45,000',
  },
  {
    id: 'rohan',
    name: 'Rohan Kulkarni',
    branch: 'Bengaluru — Indiranagar',
    upi: 'rohan.k@rosan',
    summary: 'Savings ₹92,400 · FD ₹3,50,000',
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    branch: 'Chennai — Anna Nagar',
    upi: 'priya.nair@rosan',
    summary: 'Savings ₹2,45,800 · FD ₹9,10,000',
  },
];

export function ChangeAccountModal({
  open,
  onClose,
  currentState,
  onSelectPreset,
  onSaveCustom,
}: ChangeAccountModalProps) {
  const [mode, setMode] = useState<'presets' | 'custom'>('presets');
  const [fullName, setFullName] = useState(currentState.customer.fullName);
  const [upiId, setUpiId] = useState(currentState.customer.upiId);
  const [homeBranch, setHomeBranch] = useState(currentState.customer.homeBranch);
  const [savingsStr, setSavingsStr] = useState('100000');
  const [fdStr, setFdStr] = useState('250000');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(currentState.customer.fullName);
      setUpiId(currentState.customer.upiId);
      setHomeBranch(currentState.customer.homeBranch);
      const sav = currentState.accounts.find((a) => a.type === 'savings');
      const fd = currentState.accounts.find((a) => a.type === 'fd_sweep');
      if (sav) setSavingsStr(String(sav.balance));
      if (fd) setFdStr(String(fd.balance));
    }
  }, [open, currentState]);

  if (!open) return null;

  const handlePresetClick = async (presetId: string) => {
    setBusy(true);
    await onSelectPreset(presetId);
    setBusy(false);
    onClose();
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setBusy(true);
    await onSaveCustom({
      fullName: fullName.trim(),
      upiId: upiId.trim() || `${fullName.trim().toLowerCase().replace(/\s+/g, '.')}@rosan`,
      homeBranch: homeBranch.trim() || 'Mumbai Main Branch',
      savingsBalance: Math.max(0, Number(savingsStr) || 0),
      fdBalance: Math.max(0, Number(fdStr) || 0),
    });
    setBusy(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-account-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2
              id="change-account-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Change Bank Account
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick another sample account or enter your own details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('presets')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'presets'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sample Accounts
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'custom'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Enter Your Own Details
            </button>
          </div>

          {mode === 'presets' ? (
            <div className="space-y-2.5">
              {PRESETS.map((preset) => {
                const isCurrent = currentState.customer.fullName === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handlePresetClick(preset.id)}
                    className={`w-full p-3.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-3 ${
                      isCurrent
                        ? 'border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/30 dark:border-emerald-600'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {preset.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {preset.branch} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono">{preset.upi}</span>
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {preset.summary}
                      </p>
                    </div>
                    {isCurrent ? (
                      <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Lalith Kishore"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="name@rosan"
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    City / Branch
                  </label>
                  <input
                    type="text"
                    value={homeBranch}
                    onChange={(e) => setHomeBranch(e.target.value)}
                    placeholder="Hyderabad — Jubilee Hills"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Savings Balance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={savingsStr}
                    onChange={(e) => setSavingsStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    FD Savings Balance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={fdStr}
                    onChange={(e) => setFdStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !fullName.trim()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
