import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

interface PoliciesWorkspaceProps {
  onAskPolicy: (prompt: string) => void;
}

const POLICIES = [
  {
    id: 'pol_fraud',
    title: 'Protection Against Wrong Payments',
    category: 'Safety',
    summary:
      'If money is taken from your account or card without your permission, report it within 3 working days. Under RBI rules, you lose ₹0 and our team works to return your money.',
    metrics: 'Your loss: ₹0 · Report within 3 working days',
    prompt: 'Explain how I am protected if money is taken from my account without permission.',
  },
  {
    id: 'pol_rails',
    title: 'Daily UPI, IMPS, NEFT & RTGS Limits',
    category: 'Sending Money',
    summary:
      'Send up to ₹1,00,000 a day with UPI and up to ₹5,00,000 anytime with IMPS. NEFT is free 24x7 with no limit, and RTGS is instant for big payments of ₹2,00,000 or more.',
    metrics: 'UPI: ₹1,00,000/day · IMPS: ₹5,00,000/day · NEFT Fee: ₹0',
    prompt: 'Explain UPI, IMPS, NEFT, and RTGS limits in simple words.',
  },
  {
    id: 'pol_sweep',
    title: 'How Savings & FD Interest Work',
    category: 'Interest & Insurance',
    summary:
      'Your Savings Account earns 3.50% interest per year. Extra money in FD Savings earns 7.15% per year while staying ready to withdraw anytime. Deposits up to ₹5,00,000 are insured.',
    metrics: 'FD Savings: 7.15% p.a. · Insured up to ₹5,00,000',
    prompt: 'How much yearly interest will my FD Savings earn right now?',
  },
  {
    id: 'pol_fx',
    title: 'Using Your Card Outside India',
    category: 'Travel',
    summary:
      'Your Credit Card has 0% extra foreign fee when you pay in another currency while travelling or shopping online from abroad.',
    metrics: 'Foreign fee: ₹0 extra',
    prompt: 'Do I pay any extra fee when using my card outside India?',
  },
  {
    id: 'pol_lending',
    title: 'Personal & Home Loan Rules',
    category: 'Loans & EMI',
    summary:
      'Personal loans start at 10.25% per year and home loans start at 8.50% per year. There is zero penalty if you pay off a floating-rate loan early.',
    metrics: 'Personal Loan: 10.25% p.a. · Early close fee: ₹0',
    prompt: 'Calculate monthly EMI for a ₹5,00,000 personal loan at 10.25% over 36 months.',
  },
];

export function PoliciesWorkspace({ onAskPolicy }: PoliciesWorkspaceProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return POLICIES;
    const q = query.toLowerCase();
    return POLICIES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="h-full w-full min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-5 lg:p-8 bg-slate-50/40 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto space-y-6 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              Simple Banking Guides
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Easy answers about daily UPI limits, card safety, FD interest, and loan EMIs.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search UPI, safety, FD, loan..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((policy) => (
            <article
              key={policy.id}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{policy.category}</p>
                <h2 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {policy.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {policy.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                  {policy.metrics}
                </span>
                <button
                  type="button"
                  onClick={() => onAskPolicy(policy.prompt)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Ask in Chat</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
