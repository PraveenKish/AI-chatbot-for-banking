import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Search,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BankingState, TransactionStatus } from '../types/banking.ts';
import { formatCurrency } from '../utils/formatters.ts';

interface AccountsWorkspaceProps {
  state: BankingState;
  onTransfer: (params: {
    fromAccount: 'savings' | 'fd_sweep';
    toAccount: 'savings' | 'fd_sweep';
    amount: number;
    memo: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onAskAboutTransaction: (prompt: string) => void;
  onDisputeTransaction: (transactionId: string, merchant: string) => void;
  onToggleCardLock: (cardLast4: string, action: 'freeze' | 'unfreeze') => void;
  cardUpdatingId: string | null;
}

type StatusFilter = 'all' | TransactionStatus;

const CARD_ART_URL = '/src/assets/images/card_rosan_bank_1797571847730.jpg';

export function AccountsWorkspace({
  state,
  onTransfer,
  onAskAboutTransaction,
  onDisputeTransaction,
  onToggleCardLock,
  cardUpdatingId,
}: AccountsWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [cardImgError, setCardImgError] = useState(false);

  const [fromAcc, setFromAcc] = useState<'savings' | 'fd_sweep'>('savings');
  const [toAcc, setToAcc] = useState<'savings' | 'fd_sweep'>('fd_sweep');
  const [amountStr, setAmountStr] = useState('10000');
  const [memo, setMemo] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferFeedback, setTransferFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const primaryCard = state.cards[0];

  const filteredTransactions = useMemo(() => {
    return state.transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          tx.merchant.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.referenceCode.toLowerCase().includes(q) ||
          tx.location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.transactions, statusFilter, searchQuery]);

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setTransferFeedback({ ok: false, text: 'Please enter an amount greater than ₹0.' });
      return;
    }
    setTransferBusy(true);
    setTransferFeedback(null);
    const res = await onTransfer({
      fromAccount: fromAcc,
      toAccount: toAcc,
      amount: numericAmount,
      memo: memo.trim(),
    });
    setTransferBusy(false);
    setTransferFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setMemo('');
    }
  };

  const renderStatus = (status: TransactionStatus) => {
    switch (status) {
      case 'settled':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Paid</span>
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Pending</span>
          </span>
        );
      case 'flagged':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Check</span>
          </span>
        );
      case 'disputed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Reported</span>
          </span>
        );
    }
  };

  return (
    <div className="h-full w-full min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-5 lg:p-8 bg-slate-50/40 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto space-y-8 min-w-0">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Your Money & Payments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            See your balances, move money between accounts, lock your card, or report a payment problem.
          </p>
        </div>

        {/* Account Summary Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.accounts.map((acc) => (
            <div
              key={acc.id}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium">{acc.name}</span>
                <span className="font-mono">{acc.maskedNumber}</span>
              </div>
              <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                {formatCurrency(acc.balance)}
              </p>
              <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {acc.ifscCode !== '—' ? `IFSC: ${acc.ifscCode}` : 'Credit Card'}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Available: {formatCurrency(acc.availableBalance)}</span>
                {acc.interestRate !== undefined ? (
                  <span className="font-mono text-emerald-800 dark:text-emerald-400 font-medium">
                    {acc.interestRate.toFixed(2)}% interest
                  </span>
                ) : acc.creditLimit ? (
                  <span className="font-mono">Limit {formatCurrency(acc.creditLimit)}</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {/* Simple Send Money + Card Safety Row */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
          {/* Send Money Form */}
          <section className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-4">
              <ArrowRightLeft className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Move Money Between Accounts
              </h2>
            </div>

            <form onSubmit={handleTransferSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  From
                </label>
                <select
                  value={fromAcc}
                  onChange={(e) => {
                    const val = e.target.value as 'savings' | 'fd_sweep';
                    setFromAcc(val);
                    setToAcc(val === 'savings' ? 'fd_sweep' : 'savings');
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="savings">Savings Account (•••• 4829)</option>
                  <option value="fd_sweep">FD Savings (•••• 9104)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  To
                </label>
                <select
                  value={toAcc}
                  onChange={(e) => {
                    const val = e.target.value as 'savings' | 'fd_sweep';
                    setToAcc(val);
                    setFromAcc(val === 'savings' ? 'fd_sweep' : 'savings');
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="fd_sweep">FD Savings (•••• 9104)</option>
                  <option value="savings">Savings Account (•••• 4829)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="Monthly savings"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Instant transfer with zero fees
                </p>
                <button
                  type="submit"
                  disabled={transferBusy}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {transferBusy ? 'Sending...' : 'Send Money'}
                </button>
              </div>
            </form>

            {transferFeedback && (
              <p
                className={`mt-3 text-xs font-medium ${
                  transferFeedback.ok
                    ? 'text-emerald-800 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {transferFeedback.text}
              </p>
            )}
          </section>

          {/* Visual Card Quick Safety Control */}
          {primaryCard && (
            <section className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Debit Card •••• {primaryCard.last4}
                </span>
                <span
                  className={`font-medium ${
                    primaryCard.status === 'frozen'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-800 dark:text-emerald-400'
                  }`}
                >
                  {primaryCard.status === 'frozen' ? 'Locked' : 'Active'}
                </span>
              </div>

              <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[4/3]">
                {!cardImgError ? (
                  <img
                    src={CARD_ART_URL}
                    alt="Rosan Bank Debit Card"
                    referrerPolicy="no-referrer"
                    onError={() => setCardImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-800 p-4 flex flex-col justify-between text-white">
                    <CreditCard className="w-5 h-5 text-emerald-400" />
                    <p className="font-mono text-xs">•••• •••• •••• {primaryCard.last4}</p>
                  </div>
                )}

                {primaryCard.status === 'frozen' && (
                  <div className="absolute inset-0 bg-slate-950/70 flex flex-col items-center justify-center text-white text-center p-3">
                    <Lock className="w-5 h-5 text-amber-400 mb-1" />
                    <p className="text-xs font-semibold">Card Locked</p>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={cardUpdatingId === primaryCard.last4}
                onClick={() =>
                  onToggleCardLock(
                    primaryCard.last4,
                    primaryCard.status === 'frozen' ? 'unfreeze' : 'freeze'
                  )
                }
                className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {primaryCard.status === 'frozen' ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock Card</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock Card</span>
                  </>
                )}
              </button>
            </section>
          )}
        </div>

        {/* Simple Payments Table */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'settled', label: 'Paid' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'flagged', label: 'Check' },
                  { id: 'disputed', label: 'Reported' },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shop, UPI, or amount..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching payments found
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="mt-3 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Show All Payments
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/80">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Paid To / Details</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-right">Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {tx.merchant}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {tx.location} <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono">{tx.referenceCode}</span>
                        </p>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">{renderStatus(tx.status)}</td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          tx.amount > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatCurrency(tx.amount, true)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              onAskAboutTransaction(
                                `Explain the ${formatCurrency(Math.abs(tx.amount))} payment at ${tx.merchant} (${tx.referenceCode}) on ${tx.date}.`
                              )
                            }
                            className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline"
                          >
                            Ask Helper
                          </button>
                          {tx.amount < 0 && tx.status !== 'disputed' && (
                            <button
                              type="button"
                              onClick={() => onDisputeTransaction(tx.id, tx.merchant)}
                              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:underline"
                            >
                              Report Problem
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
