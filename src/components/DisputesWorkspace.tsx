import { CheckCircle2, Clock, FileWarning, Plus } from 'lucide-react';
import React, { useState } from 'react';
import type { BankingState, TicketPriority } from '../types/banking.ts';

interface DisputesWorkspaceProps {
  state: BankingState;
  onCreateTicket: (params: {
    subject: string;
    category: string;
    priority: TicketPriority;
    summary: string;
  }) => Promise<boolean>;
  onAskAboutTicket: (prompt: string) => void;
}

export function DisputesWorkspace({
  state,
  onCreateTicket,
  onAskAboutTicket,
}: DisputesWorkspaceProps) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Wrong Payment / Fraud');
  const [priority, setPriority] = useState<TicketPriority>('high');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !summary.trim()) return;
    setSubmitting(true);
    const ok = await onCreateTicket({
      subject: subject.trim(),
      category,
      priority,
      summary: summary.trim(),
    });
    setSubmitting(false);
    if (ok) {
      setSubject('');
      setSummary('');
    }
  };

  return (
    <div className="h-full w-full min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-5 lg:p-8 bg-slate-50/40 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto space-y-8 min-w-0">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Complaints & Help Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Check the status of your reported problems or send a message to our support team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
          {/* Case List */}
          <div className="space-y-3">
            {state.tickets.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No help requests yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Use the form on the right or ask in Chat if you need help.
                </p>
              </div>
            ) : (
              state.tickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {ticket.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ticket.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ticket.createdAt}</span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize ${
                        ticket.status === 'resolved'
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : ticket.status === 'in_review'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {ticket.status === 'resolved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : ticket.status === 'in_review' ? (
                        <FileWarning className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {ticket.status === 'in_review'
                          ? 'Checking'
                          : ticket.status === 'resolved'
                            ? 'Done'
                            : 'Open'}
                      </span>
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {ticket.subject}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ticket.summary}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Team:{' '}
                      <strong className="font-medium text-slate-700 dark:text-slate-300">
                        {ticket.assignedUnit}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAboutTicket(
                          `Tell me the status and next steps for my request ${ticket.id} (${ticket.subject}).`
                        )
                      }
                      className="font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Ask in Chat
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Open New Case Form */}
          <form
            onSubmit={handleCreate}
            className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Need Help With Something?
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                What happened?
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Going abroad next week"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Topic
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option>Wrong Payment / Fraud</option>
                  <option>UPI / Card Issue</option>
                  <option>Transfer Limits</option>
                  <option>Loans & EMI</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Urgency
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="standard">Normal</option>
                  <option value="high">Important</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tell us more
              </label>
              <textarea
                rows={4}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write the date, ₹ amount, or details here..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !subject.trim() || !summary.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Request'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
