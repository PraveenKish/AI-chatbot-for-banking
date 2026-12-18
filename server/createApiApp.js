import 'dotenv/config';
import express from 'express';
import { createSupportTicket, getBankingState, hydrateBankingState, resetBankingState, submitTransactionDispute, switchAccountProfile, toggleCardLock, transferFunds, } from './bankingStore';
import { runBankingChatTurn } from './geminiBanking';
function resolveSessionId(req) {
    const fromHeader = req.headers['x-session-id'];
    if (typeof fromHeader === 'string' && fromHeader.trim()) {
        return fromHeader.trim();
    }
    const fromQuery = req.query.sessionId;
    if (typeof fromQuery === 'string' && fromQuery.trim()) {
        return fromQuery.trim();
    }
    if (req.body && typeof req.body.sessionId === 'string' && req.body.sessionId.trim()) {
        return req.body.sessionId.trim();
    }
    return 'default-session';
}
export function createApiApp() {
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.get('/api/health', (_req, res) => {
        res.json({ status: 'ok', service: 'rosan-banking-assistant' });
    });
    app.get('/api/banking/state', (req, res) => {
        const sessionId = resolveSessionId(req);
        res.json(getBankingState(sessionId));
    });
    app.post('/api/banking/reset', (req, res) => {
        const sessionId = resolveSessionId(req);
        res.json(resetBankingState(sessionId));
    });
    app.post('/api/banking/account-profile', (req, res) => {
        const sessionId = resolveSessionId(req);
        const { presetId, fullName, upiId, homeBranch, savingsBalance, fdBalance, clientState } = req.body ?? {};
        if (clientState)
            hydrateBankingState(sessionId, clientState);
        const updated = switchAccountProfile(sessionId, {
            presetId,
            fullName,
            upiId,
            homeBranch,
            savingsBalance: savingsBalance !== undefined ? Number(savingsBalance) : undefined,
            fdBalance: fdBalance !== undefined ? Number(fdBalance) : undefined,
        });
        res.json(updated);
    });
    app.post('/api/banking/card-status', (req, res) => {
        const sessionId = resolveSessionId(req);
        const { cardLast4, action, reason, clientState } = req.body ?? {};
        if (clientState)
            hydrateBankingState(sessionId, clientState);
        if (action !== 'freeze' && action !== 'unfreeze') {
            res.status(400).json({ error: 'Invalid card action. Expected freeze or unfreeze.' });
            return;
        }
        const result = toggleCardLock(sessionId, { cardLast4, action, reason });
        if (!result.ok) {
            res.status(404).json({ error: result.message, state: result.state });
            return;
        }
        res.json(result);
    });
    app.post('/api/banking/transfer', (req, res) => {
        const sessionId = resolveSessionId(req);
        const { fromAccount, toAccount, amount, memo, clientState } = req.body ?? {};
        if (clientState)
            hydrateBankingState(sessionId, clientState);
        const result = transferFunds(sessionId, {
            fromAccount,
            toAccount,
            amount: Number(amount),
            memo,
        });
        if (!result.ok) {
            res.status(400).json({ error: result.message, state: result.state });
            return;
        }
        res.json(result);
    });
    app.post('/api/banking/dispute', (req, res) => {
        const sessionId = resolveSessionId(req);
        const { transactionId, merchantQuery, reason, clientState } = req.body ?? {};
        if (clientState)
            hydrateBankingState(sessionId, clientState);
        const result = submitTransactionDispute(sessionId, {
            transactionId,
            merchantQuery,
            reason: reason || 'Unauthorized transaction reported by client',
        });
        if (!result.ok) {
            res.status(400).json({ error: result.message, state: result.state });
            return;
        }
        res.json(result);
    });
    app.post('/api/banking/tickets', (req, res) => {
        const sessionId = resolveSessionId(req);
        const { subject, category, priority, summary, clientState } = req.body ?? {};
        if (clientState)
            hydrateBankingState(sessionId, clientState);
        if (!subject || !summary) {
            res.status(400).json({ error: 'Subject and summary are required.' });
            return;
        }
        const result = createSupportTicket(sessionId, {
            subject: String(subject),
            category: String(category || 'General Banking'),
            priority,
            summary: String(summary),
        });
        res.json(result);
    });
    app.post('/api/chat', async (req, res) => {
        const sessionId = resolveSessionId(req);
        const { message, previousInteractionId, history, attachment, clientState } = req.body ?? {};
        if (clientState) {
            hydrateBankingState(sessionId, clientState);
        }
        if ((!message || typeof message !== 'string' || !message.trim()) && !attachment) {
            res.status(400).json({ error: 'Please enter a message or attach a document.' });
            return;
        }
        try {
            const result = await runBankingChatTurn({
                sessionId,
                message: typeof message === 'string' ? message : '',
                previousInteractionId,
                history,
                attachment,
            });
            res.json(result);
        }
        catch (err) {
            console.error('Gemini banking chat error:', err);
            const status = typeof err?.status === 'number' ? err.status : 500;
            const rawMsg = err?.message || 'Unable to process your banking request right now.';
            if (rawMsg.includes('API_KEY_INVALID') ||
                status === 403 ||
                rawMsg.includes('PERMISSION_DENIED')) {
                res.status(403).json({
                    error: 'Your Gemini API key could not be verified. Please check your GEMINI_API_KEY secret.',
                });
                return;
            }
            if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
                res.status(429).json({
                    error: 'Rate limit reached on the AI service. Please wait a moment and try again.',
                });
                return;
            }
            res.status(status >= 400 && status < 600 ? status : 500).json({ error: rawMsg });
        }
    });
    return app;
}
