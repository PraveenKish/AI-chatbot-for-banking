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
import { createDefaultBankingState } from './utils/defaultBankingState.ts';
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
const STATE_STORAGE_KEY = 'rosan_bank_state_v1';
const THEME_STORAGE_KEY = 'rosan_bank_theme';

async function parseJsonSafe(res: Response): Promise<any | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [bankingState, setBankingState] = useState<BankingState>(() => {
    try {
      const saved = localStorage.getItem(STATE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.accounts) && parsed.customer) {
          return { ...parsed, sessionId };
        }
      }
    } catch {
      // ignore invalid storage
    }
    return createDefaultBankingState(sessionId);
  });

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

  // Persist banking state locally so serverless/static deployments never lose state
  useEffect(() => {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(bankingState));
    } catch {
      // ignore quota
    }
  }, [bankingState]);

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

  // Sync gently with backend if available; never block the UI if static/offline
  const syncWithServer = useCallback(async () => {
    try {
      const hasLocalSaved = Boolean(localStorage.getItem(STATE_STORAGE_KEY));
      const res = await fetch(`/api/banking/state?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) return;
      const data = await parseJsonSafe(res);
      if (data && Array.isArray(data.accounts) && !hasLocalSaved) {
        setBankingState(data);
      }
    } catch {
      // Offline / static host: local state remains active
    }
  }, [sessionId]);

  useEffect(() => {
    syncWithServer();
  }, [syncWithServer]);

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

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        signal: controller.signal,
        body: JSON.stringify({
          sessionId,
          message: cleanText,
          previousInteractionId,
          clientState: bankingState,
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

      const data = await parseJsonSafe(response);
      if (!data) {
        throw new Error(
          'AI chat service is unavailable right now. Please try again in a moment.'
        );
      }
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
      const isAbort = err?.name === 'AbortError';
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        text: isAbort
          ? 'The request took too long to answer. Please try sending your question again.'
          : err?.message || 'An unexpected error occurred while contacting Rosan Bank Support.',
        timestamp: formatTimeNow(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      window.clearTimeout(timeoutId);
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
          clientState: bankingState,
        }),
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data?.state) {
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
        return;
      }
    } catch {
      // fall through to local update
    } finally {
      setCardUpdatingId(null);
    }

    // Resilient client-side update if API route unavailable
    const nextStatus = action === 'freeze' ? 'frozen' : 'active';
    setBankingState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.last4 === cardLast4 ? { ...c, status: nextStatus } : c
      ),
    }));
  };

  const handleTransfer = async (params: {
    fromAccount: 'savings' | 'fd_sweep';
    toAccount: 'savings' | 'fd_sweep';
    amount: number;
    memo: string;
  }) => {
    try {
      const res = await fetch('/api/banking/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId, clientState: bankingState, ...params }),
      });
      const data = await parseJsonSafe(res);
      if (data) {
        if (data.state) setBankingState(data.state);
        if (res.ok) return { ok: true, message: data.message };
        return { ok: false, message: data.error || 'Transfer failed.' };
      }
    } catch {
      // fallback below
    }

    const src = bankingState.accounts.find((a) => a.type === params.fromAccount);
    const dst = bankingState.accounts.find((a) => a.type === params.toAccount);
    if (!src || !dst || params.fromAccount === params.toAccount) {
      return { ok: false, message: 'Choose two different accounts.' };
    }
    if (params.amount <= 0 || src.availableBalance < params.amount) {
      return { ok: false, message: 'Insufficient balance for this transfer.' };
    }

    const refCode = `IMPS-${Math.floor(100000 + Math.random() * 900000)}`;
    const today = new Date().toISOString().slice(0, 10);
    setBankingState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id === src.id) {
          return {
            ...a,
            balance: Number((a.balance - params.amount).toFixed(2)),
            availableBalance: Number((a.availableBalance - params.amount).toFixed(2)),
          };
        }
        if (a.id === dst.id) {
          return {
            ...a,
            balance: Number((a.balance + params.amount).toFixed(2)),
            availableBalance: Number((a.availableBalance + params.amount).toFixed(2)),
          };
        }
        return a;
      }),
      transactions: [
        {
          id: `tx_${Date.now()}_in`,
          accountId: dst.id,
          date: today,
          merchant: `Transfer from ${src.name}`,
          category: 'Transfer',
          amount: params.amount,
          status: 'settled',
          location: 'Rosan Instant IMPS',
          referenceCode: refCode,
        },
        {
          id: `tx_${Date.now()}_out`,
          accountId: src.id,
          date: today,
          merchant: `Transfer to ${dst.name}`,
          category: 'Transfer',
          amount: -params.amount,
          status: 'settled',
          location: 'Rosan Instant IMPS',
          referenceCode: refCode,
        },
        ...prev.transactions,
      ],
    }));

    return { ok: true, message: `Money sent successfully. Reference: ${refCode}.` };
  };

  const handleDisputeTransaction = async (transactionId: string, merchant: string) => {
    try {
      const res = await fetch('/api/banking/dispute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({
          sessionId,
          transactionId,
          clientState: bankingState,
          reason: `Customer reported problem with payment at ${merchant}`,
        }),
      });
      const data = await parseJsonSafe(res);
      if (data?.state) {
        setBankingState(data.state);
        if (res.ok) setActiveTab('disputes');
        return;
      }
    } catch {
      // fallback below
    }

    setBankingState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === transactionId ? { ...t, status: 'disputed' } : t
      ),
      tickets: [
        {
          id: `DSP-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: formatTimeNow(),
          subject: `Problem reported: ${merchant}`,
          category: 'Wrong Payment / Fraud',
          priority: 'urgent',
          status: 'in_review',
          summary: `Reported payment at ${merchant} for review under RBI protection.`,
          assignedUnit: 'Fraud Resolution Desk',
          relatedTransactionId: transactionId,
        },
        ...prev.tickets,
      ],
    }));
    setActiveTab('disputes');
  };

  const handleCreateTicket = async (params: {
    subject: string;
    category: string;
    priority: TicketPriority;
    summary: string;
  }) => {
    try {
      const res = await fetch('/api/banking/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId, clientState: bankingState, ...params }),
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data?.state) {
        setBankingState(data.state);
        setActiveTab('disputes');
        return true;
      }
    } catch {
      // fallback below
    }

    setBankingState((prev) => ({
      ...prev,
      tickets: [
        {
          id: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: formatTimeNow(),
          subject: params.subject,
          category: params.category,
          priority: params.priority,
          status: 'open',
          summary: params.summary,
          assignedUnit: 'Support Team',
        },
        ...prev.tickets,
      ],
    }));
    setActiveTab('disputes');
    return true;
  };

  const handleNewConversation = (customName?: string) => {
    setPreviousInteractionId(undefined);
    const firstName = (customName || bankingState.customer.fullName || 'Ananya').split(' ')[0];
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
    try {
      const res = await fetch('/api/banking/account-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId, presetId, clientState: bankingState }),
      });
      const updated = await parseJsonSafe(res);
      if (res.ok && updated?.customer) {
        setBankingState(updated);
        handleNewConversation(updated.customer.fullName);
        return;
      }
    } catch {
      // fallback below
    }

    const presets: Record<string, { fullName: string; upiId: string; homeBranch: string; s: number; f: number }> = {
      ananya: { fullName: 'Ananya Sharma', upiId: 'ananya.sharma@rosan', homeBranch: 'Mumbai — Bandra Kurla Complex', s: 184650.5, f: 645000 },
      rohan: { fullName: 'Rohan Kulkarni', upiId: 'rohan.k@rosan', homeBranch: 'Bengaluru — Indiranagar', s: 92400, f: 350000 },
      priya: { fullName: 'Priya Nair', upiId: 'priya.nair@rosan', homeBranch: 'Chennai — Anna Nagar', s: 245800, f: 910000 },
    };
    const p = presets[presetId];
    if (p) {
      setBankingState((prev) => ({
        ...prev,
        customer: { ...prev.customer, fullName: p.fullName, upiId: p.upiId, homeBranch: p.homeBranch },
        accounts: prev.accounts.map((a) =>
          a.type === 'savings' ? { ...a, balance: p.s, availableBalance: p.s } : a.type === 'fd_sweep' ? { ...a, balance: p.f, availableBalance: p.f } : a
        ),
      }));
      handleNewConversation(p.fullName);
    }
  };

  const handleSaveCustomAccount = async (params: {
    fullName: string;
    upiId: string;
    homeBranch: string;
    savingsBalance: number;
    fdBalance: number;
  }) => {
    try {
      const res = await fetch('/api/banking/account-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId, clientState: bankingState, ...params }),
      });
      const updated = await parseJsonSafe(res);
      if (res.ok && updated?.customer) {
        setBankingState(updated);
        handleNewConversation(updated.customer.fullName);
        return;
      }
    } catch {
      // fallback below
    }

    setBankingState((prev) => ({
      ...prev,
      customer: {
        ...prev.customer,
        fullName: params.fullName,
        upiId: params.upiId,
        homeBranch: params.homeBranch,
      },
      accounts: prev.accounts.map((a) =>
        a.type === 'savings'
          ? { ...a, balance: params.savingsBalance, availableBalance: params.savingsBalance }
          : a.type === 'fd_sweep'
            ? { ...a, balance: params.fdBalance, availableBalance: params.fdBalance }
            : a
      ),
    }));
    handleNewConversation(params.fullName);
  };

  const handleResetSession = async () => {
    try {
      localStorage.removeItem(STATE_STORAGE_KEY);
      localStorage.removeItem(CHAT_STORAGE_KEY);
      const res = await fetch('/api/banking/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: JSON.stringify({ sessionId }),
      });
      const freshState = await parseJsonSafe(res);
      if (res.ok && freshState?.accounts) {
        setBankingState(freshState);
        handleNewConversation(freshState.customer.fullName);
        setMobileMenuOpen(false);
        return;
      }
    } catch {
      // ignore
    }
    const fresh = createDefaultBankingState(sessionId);
    setBankingState(fresh);
    handleNewConversation(fresh.customer.fullName);
    setMobileMenuOpen(false);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenEscalate={() => setEscalateOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 min-w-0 w-full relative overflow-hidden">
        {/* Desktop Persistent Sidebar */}
        <div className="hidden lg:flex h-full shrink-0">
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
        <main className="flex-1 min-w-0 min-h-0 w-full overflow-hidden">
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
