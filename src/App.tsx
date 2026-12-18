import { useCallback, useEffect, useState } from 'react';
import { AccountsWorkspace } from './components/AccountsWorkspace.tsx';
import { AssistantWorkspace } from './components/AssistantWorkspace.tsx';
import { BankingSidebar } from './components/BankingSidebar.tsx';
import { ChangeAccountModal } from './components/ChangeAccountModal.tsx';
import { DisputesWorkspace } from './components/DisputesWorkspace.tsx';
import { EscalateModal } from './components/EscalateModal.tsx';
import { PoliciesWorkspace } from './components/PoliciesWorkspace.tsx';
import { TopBar, type WorkspaceTab } from './components/TopBar.tsx';
import type {
  BankingState,
  ChatAttachment,
  ChatMessage,
  TicketPriority,
} from './types/banking.ts';
import { formatTimeNow, getOrCreateSessionId } from './utils/formatters.ts';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'msg_welcome',
  role: 'assistant',
  text: 'Hello Ananya! I am your Rosan Bank helper.\n\nAsk me anything in simple words — check your ₹ balance, move money between accounts, lock your card, check an unusual payment, or calculate a monthly loan EMI. I noticed an unusual payment of **₹24,850.00** at **Global Tech Store Dubai** today. Would you like me to check it?',
  timestamp: formatTimeNow(),
  suggestedPrompts: [
    'Check the unusual ₹24,850 payment',
    'Show my account balances',
    'Move ₹10,000 to FD Savings',
    'Find monthly EMI for a ₹5,00,000 loan',
  ],
};

const CHAT_STORAGE_KEY = 'rosan_bank_in_chat_history_v1';
const THEME_STORAGE_KEY = 'rosan_bank_theme';

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [bankingState, setBankingState] = useState<BankingState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('assistant');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [changeAccountOpen, setChangeAccountOpen] = useState(false);
  const [cardUpdatingId, setCardUpdatingId] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid storage
    }
    return [WELCOME_MESSAGE];
  });

  const [previousInteractionId, setPreviousInteractionId] = useState<string | undefined>(undefined);
  const [isSending, setIsSending] = useState(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Persist messages locally (excluding heavy base64 preview images)
  useEffect(() => {
    try {
      const serializable = messages.slice(-30).map((m) => ({
        ...m,
        attachment: m.attachment
          ? { name: m.attachment.name, mimeType: m.attachment.mimeType }
          : undefined,
      }));
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // ignore quota
    }
  }, [messages]);

  const fetchState = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await fetch(`/api/banking/state?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) {
        throw new Error('Failed to load Rosan Bank account records.');
      }
      const data: BankingState = await res.json();
      setBankingState(data);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to connect to Rosan Bank services.');
    }
  }, [sessionId]);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handleSendMessage = async (text: string, attachment?: ChatAttachment) => {
    if (isSending) return;
    const cleanText = text.trim();
    if (!cleanText && !attachment) return;

    setActiveTab('assistant');

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: cleanText || `Uploaded document: ${attachment?.name}`,
      timestamp: formatTimeNow(),
      attachment: attachment
        ? {
            name: attachment.name,
            mimeType: attachment.mimeType,
            previewUrl: attachment.previewUrl,
          }
        : undefined,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        body: JSON.stringify({
          sessionId,
          message: cleanText,
          previousInteractionId,
          history: nextMessages
            .filter((m) => !m.isError)
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          attachment: attachment
            ? {
                name: attachment.name,
                mimeType: attachment.mimeType,
                dataBase64: attachment.dataBase64,
              }
            : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to complete your request.');
      }

      if (data.interactionId) {
        setPreviousInteractionId(data.interactionId);
      }
      if (data.state) {
        setBankingState(data.state);
      }

      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: formatTimeNow(),
        toolEvents: data.toolEvents,
        suggestedPrompts: data.suggestedPrompts,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        text: err?.message || 'An unexpected error occurred while contacting Rosan Bank Support.',
        timestamp: formatTimeNow(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleCardLock = async (cardLast4: string, action: 'freeze' | 'unfreeze') => {
    setCardUpdatingId(cardLast4);
    try {
      const res = await fetch('/api/banking/card-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({
          sessionId,
          cardLast4,
          action,
          reason: action === 'freeze' ? 'Customer instant security lock' : 'Customer reactivated card',
        }),
      });
      const data = await res.json();
      if (res.ok && data.state) {
        setBankingState(data.state);
        setMessages((prev) => [
          ...prev,
          {
            id: `msg_sys_${Date.now()}`,
            role: 'assistant',
            text: data.message,
            timestamp: formatTimeNow(),
            toolEvents: data.audit ? [data.audit] : undefined,
          },
        ]);
      }
    } finally {
      setCardUpdatingId(null);
    }
  };

  const handleTransfer = async (params: {
    fromAccount: 'savings' | 'fd_sweep';
    toAccount: 'savings' | 'fd_sweep';
    amount: number;
    memo: string;
  }) => {
    const res = await fetch('/api/banking/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
      body: JSON.stringify({ sessionId, ...params }),
    });
    const data = await res.json();
    if (data.state) {
      setBankingState(data.state);
    }
    if (res.ok) {
      return { ok: true, message: data.message };
    }
    return { ok: false, message: data.error || 'Transfer failed.' };
  };

  const handleDisputeTransaction = async (transactionId: string, merchant: string) => {
    const res = await fetch('/api/banking/dispute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
      body: JSON.stringify({
        sessionId,
        transactionId,
        reason: `Customer disputed charge at ${merchant} from transaction ledger`,
      }),
    });
    const data = await res.json();
    if (data.state) {
      setBankingState(data.state);
    }
    if (res.ok) {
      setActiveTab('disputes');
    }
  };

  const handleCreateTicket = async (params: {
    subject: string;
    category: string;
    priority: TicketPriority;
    summary: string;
  }) => {
    const res = await fetch('/api/banking/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
      body: JSON.stringify({ sessionId, ...params }),
    });
    const data = await res.json();
    if (res.ok && data.state) {
      setBankingState(data.state);
      setActiveTab('disputes');
      return true;
    }
    return false;
  };

  const handleNewConversation = (customName?: string) => {
    setPreviousInteractionId(undefined);
    const firstName = (customName || bankingState?.customer.fullName || 'Ananya').split(' ')[0];
    setMessages([
      {
        ...WELCOME_MESSAGE,
        id: `msg_welcome_${Date.now()}`,
        text: `Hello ${firstName}! I am your Rosan Bank helper.\n\nAsk me anything in simple words — check your ₹ balance, move money between accounts, lock your card, check an unusual payment, or calculate a monthly loan EMI.`,
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const handleSelectPresetAccount = async (presetId: string) => {
    const res = await fetch('/api/banking/account-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
      body: JSON.stringify({ sessionId, presetId }),
    });
    if (res.ok) {
      const updated: BankingState = await res.json();
      setBankingState(updated);
      handleNewConversation(updated.customer.fullName);
    }
  };

  const handleSaveCustomAccount = async (params: {
    fullName: string;
    upiId: string;
    homeBranch: string;
    savingsBalance: number;
    fdBalance: number;
  }) => {
    const res = await fetch('/api/banking/account-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
      body: JSON.stringify({ sessionId, ...params }),
    });
    if (res.ok) {
      const updated: BankingState = await res.json();
      setBankingState(updated);
      handleNewConversation(updated.customer.fullName);
    }
  };

  const handleResetSession = async () => {
    try {
      const res = await fetch('/api/banking/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId }),
      });
      if (res.ok) {
        const freshState: BankingState = await res.json();
        setBankingState(freshState);
      }
    } catch {
      // ignore
    }
    handleNewConversation();
    setMobileMenuOpen(false);
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Connection Interrupted
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{loadError}</p>
          <button
            type="button"
            onClick={fetchState}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!bankingState) {
    return (
      <div className="h-screen bg-white dark:bg-slate-950 flex flex-col">
        <div className="h-14 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between">
          <div className="h-5 w-28 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-8 w-28 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="space-y-3 text-center">
            <div className="h-4 w-48 mx-auto rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-3 w-32 mx-auto rounded bg-slate-100 dark:bg-slate-900 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenEscalate={() => setEscalateOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 relative">
        {/* Desktop Persistent Sidebar */}
        <div className="hidden lg:flex h-full">
          <BankingSidebar
            state={bankingState}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onQuickPrompt={(prompt) => handleSendMessage(prompt)}
            onToggleCardLock={handleToggleCardLock}
            cardUpdatingId={cardUpdatingId}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onResetSession={handleResetSession}
            onOpenChangeAccount={() => setChangeAccountOpen(true)}
          />
        </div>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-14 z-40 flex">
            <div className="h-full bg-white dark:bg-slate-950 shadow-xl">
              <BankingSidebar
                state={bankingState}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onQuickPrompt={(prompt) => handleSendMessage(prompt)}
                onToggleCardLock={handleToggleCardLock}
                cardUpdatingId={cardUpdatingId}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onResetSession={handleResetSession}
                onOpenChangeAccount={() => setChangeAccountOpen(true)}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </div>
            <button
              type="button"
              aria-label="Close menu backdrop"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 bg-slate-950/40"
            />
          </div>
        )}

        {/* Active Workspace Viewport */}
        <main className="flex-1 min-w-0 min-h-0">
          {activeTab === 'assistant' && (
            <AssistantWorkspace
              state={bankingState}
              messages={messages}
              isSending={isSending}
              onSendMessage={handleSendMessage}
              onNewConversation={() => handleNewConversation()}
              onToggleCardLock={handleToggleCardLock}
              cardUpdatingId={cardUpdatingId}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsWorkspace
              state={bankingState}
              onTransfer={handleTransfer}
              onAskAboutTransaction={(prompt) => handleSendMessage(prompt)}
              onDisputeTransaction={handleDisputeTransaction}
              onToggleCardLock={handleToggleCardLock}
              cardUpdatingId={cardUpdatingId}
            />
          )}

          {activeTab === 'disputes' && (
            <DisputesWorkspace
              state={bankingState}
              onCreateTicket={handleCreateTicket}
              onAskAboutTicket={(prompt) => handleSendMessage(prompt)}
            />
          )}

          {activeTab === 'policies' && (
            <PoliciesWorkspace onAskPolicy={(prompt) => handleSendMessage(prompt)} />
          )}
        </main>
      </div>

      <EscalateModal
        open={escalateOpen}
        onClose={() => setEscalateOpen(false)}
        onSubmit={handleCreateTicket}
      />

      <ChangeAccountModal
        open={changeAccountOpen}
        onClose={() => setChangeAccountOpen(false)}
        currentState={bankingState}
        onSelectPreset={handleSelectPresetAccount}
        onSaveCustom={handleSaveCustomAccount}
      />
    </div>
  );
}
