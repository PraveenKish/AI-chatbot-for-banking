import {
  AlertTriangle,
  CheckCircle2,
  Paperclip,
  RotateCcw,
  RotateCw,
  Send,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type {
  BankingState,
  ChatAttachment,
  ChatMessage,
} from '../types/banking.ts';
import { formatCurrency } from '../utils/formatters.ts';
import { MessageContent } from './MessageContent.tsx';
import type { WorkspaceTab } from './TopBar.tsx';

interface AssistantWorkspaceProps {
  state: BankingState;
  messages: ChatMessage[];
  isSending: boolean;
  onSendMessage: (text: string, attachment?: ChatAttachment) => void;
  onNewConversation: () => void;
  onToggleCardLock: (cardLast4: string, action: 'freeze' | 'unfreeze') => void;
  cardUpdatingId: string | null;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const ADVISOR_AVATAR_URL = '/src/assets/images/avatar_banking_advisor_1797570031310.jpg';

export function AssistantWorkspace({
  state,
  messages,
  isSending,
  onSendMessage,
  onNewConversation,
}: AssistantWorkspaceProps) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | undefined>(undefined);
  const [avatarError, setAvatarError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const flaggedTx = state.transactions.find((t) => t.status === 'flagged');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const dataBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      setAttachment({
        name: file.name,
        mimeType: file.type || 'image/png',
        dataBase64,
        previewUrl: result,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSending) return;
    if (!input.trim() && !attachment) return;
    onSendMessage(input.trim(), attachment);
    setInput('');
    setAttachment(undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="h-full w-full flex flex-col min-h-0 min-w-0 overflow-hidden bg-white dark:bg-slate-950">
      {/* Clean Helper Header */}
      <div className="w-full px-4 sm:px-5 lg:px-8 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 min-w-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {!avatarError ? (
            <img
              src={ADVISOR_AVATAR_URL}
              alt="Rosan Bank Helper"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-800 text-white flex items-center justify-center font-display font-semibold text-sm shrink-0">
              RB
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Rosan Bank Helper
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Check balances, lock cards, send money, or ask questions anytime
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewConversation}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Start Fresh</span>
        </button>
      </div>

      {/* Centered, Easy-to-Read Chat Area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-5 lg:px-8 py-6 min-w-0">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Simple Flagged Payment Notice */}
          {flaggedTx && (
            <div className="px-4 py-3 rounded-lg border border-amber-300 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Unusual payment noticed: {flaggedTx.merchant} (
                    <span className="font-mono">{formatCurrency(Math.abs(flaggedTx.amount))}</span>)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {flaggedTx.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSendMessage(
                    `Check the ${formatCurrency(Math.abs(flaggedTx.amount))} payment at ${flaggedTx.merchant} and help me keep my account safe.`
                  )
                }
                className="px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-md hover:bg-amber-100/60 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
              >
                Check This Payment
              </button>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {isUser ? 'You' : 'Rosan Helper'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px]">{msg.timestamp}</span>
                </div>

                <div
                  className={`max-w-full sm:max-w-2xl rounded-xl px-4 py-3 border break-words ${
                    msg.isError
                      ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
                      : isUser
                        ? 'bg-slate-900 dark:bg-emerald-900/40 border-slate-900 dark:border-emerald-800 text-white'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.attachment?.previewUrl && (
                    <div className="mb-2.5">
                      <img
                        src={msg.attachment.previewUrl}
                        alt={msg.attachment.name}
                        className="max-h-48 rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                      />
                      <p className="mt-1 text-[11px] opacity-75">{msg.attachment.name}</p>
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <MessageContent text={msg.text} />
                  )}

                  {/* Simple Action Summary Card */}
                  {msg.toolEvents && msg.toolEvents.length > 0 && (
                    <div className="mt-3.5 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                      {msg.toolEvents.map((evt) => (
                        <div
                          key={evt.id}
                          className="rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {evt.status === 'warning' ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                              )}
                              <span>{evt.title}</span>
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {evt.timestamp}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            {evt.summary}
                          </p>
                          {evt.details.length > 0 && (
                            <dl className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                              {evt.details.map((d) => (
                                <div key={d.label}>
                                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {d.label}
                                  </dt>
                                  <dd className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {d.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Easy Follow-Up Buttons */}
                {!isUser &&
                  msg.suggestedPrompts &&
                  msg.suggestedPrompts.length > 0 &&
                  msg.id === messages[messages.length - 1]?.id &&
                  !isSending && (
                    <div className="mt-2.5 flex flex-wrap gap-2 max-w-2xl">
                      {msg.suggestedPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => onSendMessage(prompt)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-emerald-700 hover:text-emerald-800 dark:hover:border-emerald-500 dark:hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            );
          })}

          {isSending && (
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Rosan Helper
                </span>
                <span aria-hidden="true">·</span>
                <span>Checking your details</span>
              </div>
              <div className="max-w-md w-full rounded-xl px-4 py-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Simple Message Box */}
      <form
        onSubmit={handleSubmit}
        className="px-5 lg:px-8 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0"
      >
        <div className="max-w-3xl mx-auto">
          {attachment && (
            <div className="mb-2.5 inline-flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              {attachment.previewUrl && (
                <img
                  src={attachment.previewUrl}
                  alt={attachment.name}
                  className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700"
                />
              )}
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[200px] truncate">
                {attachment.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachment(undefined)}
                aria-label="Remove photo"
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 focus-within:border-emerald-700 dark:focus-within:border-emerald-500 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach a bill or receipt photo"
              aria-label="Attach a bill or receipt photo"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your question in simple words (e.g., Show my balance, Lock my card)..."
              className="flex-1 min-w-0 resize-none bg-transparent py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-32"
            />

            <button
              type="submit"
              disabled={isSending || (!input.trim() && !attachment)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              {isSending ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending</span>
                </>
              ) : (
                <>
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            You can also upload a bill or receipt photo using the paperclip button.
          </p>
        </div>
      </form>
    </div>
  );
}
