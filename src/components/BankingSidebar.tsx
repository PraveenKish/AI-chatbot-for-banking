import {
  ArrowRightLeft,
  Calculator,
  Lock,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sun,
  Unlock,
} from 'lucide-react';
import type { BankingState } from '../types/banking.ts';
import { formatCurrency } from '../utils/formatters.ts';
import type { WorkspaceTab } from './TopBar.tsx';

interface BankingSidebarProps {
  state: BankingState;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onQuickPrompt: (prompt: string) => void;
  onToggleCardLock: (cardLast4: string, action: 'freeze' | 'unfreeze') => void;
  cardUpdatingId: string | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetSession: () => void;
  onOpenChangeAccount: () => void;
  onCloseMobile?: () => void;
}

const MOBILE_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'assistant', label: 'Chat' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'disputes', label: 'Help' },
  { id: 'policies', label: 'Guides' },
];

const QUICK_PROMPTS = [
  {
    label: 'Check unusual payment',
    prompt: 'Check the unusual ₹24,850 payment on my account.',
    icon: ShieldAlert,
  },
  {
    label: 'Move ₹10,000 to FD',
    prompt: 'Move ₹10,000 from my Savings Account to FD Savings.',
    icon: ArrowRightLeft,
  },
  {
    label: 'Calculate loan EMI',
    prompt: 'What is the monthly EMI for a ₹5,00,000 loan at 10.5% for 36 months?',
    icon: Calculator,
  },
];

export function BankingSidebar({
  state,
  activeTab,
  onSelectTab,
  onQuickPrompt,
  onToggleCardLock,
  cardUpdatingId,
  darkMode,
  onToggleDarkMode,
  onResetSession,
  onOpenChangeAccount,
  onCloseMobile,
}: BankingSidebarProps) {
  return (
    <aside className="w-[264px] shrink-0 h-full flex flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-y-auto">
      <div className="p-4 space-y-6">
        {/* Mobile Tab Switcher (visible < md) */}
        <div className="md:hidden grid grid-cols-2 gap-1.5 pb-3 border-b border-slate-200 dark:border-slate-800">
          {MOBILE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onSelectTab(tab.id);
                onCloseMobile?.();
              }}
              className={`px-3 py-2 text-xs font-medium rounded-md text-left transition-colors ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Simple User Summary + Change Account */}
        <section className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {state.customer.fullName}
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenChangeAccount();
                onCloseMobile?.();
              }}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              Change
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
            UPI: {state.customer.upiId}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            {state.customer.homeBranch}
          </p>
        </section>

        {/* Simple Account Balances */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Your Balances
            </h2>
            <button
              type="button"
              onClick={() => {
                onSelectTab('accounts');
                onCloseMobile?.();
              }}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              See All
            </button>
          </div>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            {state.accounts.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => {
                  onQuickPrompt(
                    `Show my ${account.name} balance and recent payments.`
                  );
                  onCloseMobile?.();
                }}
                className="w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors first:rounded-t-lg last:rounded-b-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {account.name}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                    {formatCurrency(account.balance)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{account.maskedNumber}</span>
                  <span>
                    {account.interestRate
                      ? `${account.interestRate.toFixed(2)}% interest`
                      : `Left ${formatCurrency(account.availableBalance)}`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Simple Card Lock Controls */}
        <section>
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2.5">
            Your Cards
          </h2>
          <div className="space-y-2">
            {state.cards.map((card) => {
              const isFrozen = card.status === 'frozen';
              const isBusy = cardUpdatingId === card.last4;
              return (
                <div
                  key={card.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {card.label} <span className="font-mono">•••• {card.last4}</span>
                    </p>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium ${
                        isFrozen
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-800 dark:text-emerald-400'
                      }`}
                    >
                      {isFrozen ? (
                        <>
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>Locked</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3 shrink-0" />
                          <span>Active</span>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      onToggleCardLock(card.last4, isFrozen ? 'unfreeze' : 'freeze')
                    }
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:opacity-50 ${
                      isFrozen
                        ? 'border-emerald-700 text-emerald-800 dark:text-emerald-300 dark:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isBusy ? 'Wait...' : isFrozen ? 'Unlock' : 'Lock'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Simple Quick Help Buttons */}
        <section>
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            Quick Help
          </h2>
          <div className="space-y-1">
            {QUICK_PROMPTS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onQuickPrompt(item.prompt);
                    onCloseMobile?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-md text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                >
                  <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Simple Utility Buttons */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded-md border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{darkMode ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          onClick={onResetSession}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded-md border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </aside>
  );
}
