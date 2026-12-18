import { GoogleGenAI } from '@google/genai';
import { calculateLoanSchedule, createSupportTicket, getBankingState, searchTransactions, submitTransactionDispute, toggleCardLock, transferFunds, } from './bankingStore';
let sharedAi = null;
function getAiClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        throw new Error('GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.');
    }
    if (!sharedAi) {
        sharedAi = new GoogleGenAI({
            apiKey,
            httpOptions: {
                timeout: 20000,
                headers: { 'User-Agent': 'aistudio-build' },
            },
        });
    }
    return sharedAi;
}
let hydrogenCooldownUntil = 0;
const sessionInteractionMap = new Map();
function registerInteraction(sessionId, interactionId, model) {
    if (!interactionId)
        return;
    sessionInteractionMap.set(sessionId, { id: interactionId, model });
}
function getVerifiedPreviousInteraction(sessionId, interactionId, targetModel) {
    if (!interactionId)
        return undefined;
    const stored = sessionInteractionMap.get(sessionId);
    if (!stored)
        return undefined;
    if (stored.id !== interactionId || stored.model !== targetModel)
        return undefined;
    return stored.id;
}
function sanitizeNumber(value, fallback = 0) {
    if (typeof value === 'number' && Number.isFinite(value))
        return value;
    const cleaned = String(value ?? '').replace(/[^0-9.-]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
}
function isQuotaOrTimeoutError(err) {
    const status = typeof err?.status === 'number' ? err.status : 0;
    const msg = String(err?.message || '').toLowerCase();
    return (status === 429 ||
        status === 408 ||
        status === 503 ||
        status === 504 ||
        msg.includes('rate limit') ||
        msg.includes('too_many_requests') ||
        msg.includes('resource_exhausted') ||
        msg.includes('timed out') ||
        msg.includes('timeout') ||
        msg.includes('abort'));
}
const bankingTools = [
    {
        type: 'function',
        name: 'get_account_summary',
        description: 'Retrieve current INR balances, IFSC codes, interest rates, available credit limit, UPI ID, and card lock statuses for the customer.',
        parameters: {
            type: 'object',
            properties: {},
        },
    },
    {
        type: 'function',
        name: 'search_transactions',
        description: 'Search and filter recent banking transactions by merchant name, category, status (settled, pending, flagged, disputed), or account type (savings, fd_sweep, credit).',
        parameters: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Search keyword for merchant, UPI/BBPS channel, city, or reference code.',
                },
                category: {
                    type: 'string',
                    description: 'Transaction category such as Dining, Travel, Electronics, Groceries, Utilities, Telecom.',
                },
                status: {
                    type: 'string',
                    description: 'Filter by transaction status: settled, pending, flagged, or disputed.',
                },
                accountType: {
                    type: 'string',
                    description: 'Filter by account type: savings, fd_sweep, or credit.',
                },
                limit: {
                    type: 'integer',
                    description: 'Maximum number of transactions to return (default 10).',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'toggle_card_lock',
        description: 'Immediately freeze or unfreeze a customer debit or credit card for security protection.',
        parameters: {
            type: 'object',
            properties: {
                cardLast4: {
                    type: 'string',
                    description: 'Last 4 digits of the card (e.g., 4829 for Debit Card or 7731 for Credit Card).',
                },
                action: {
                    type: 'string',
                    description: 'Must be "freeze" or "unfreeze".',
                },
                reason: {
                    type: 'string',
                    description: 'Reason for freezing or unfreezing the card.',
                },
            },
            required: ['action'],
        },
    },
    {
        type: 'function',
        name: 'transfer_funds',
        description: 'Transfer INR funds instantly between the customer Rosan Savings Account and FD Savings accounts.',
        parameters: {
            type: 'object',
            properties: {
                fromAccount: {
                    type: 'string',
                    description: 'Source account type: "savings" or "fd_sweep".',
                },
                toAccount: {
                    type: 'string',
                    description: 'Destination account type: "savings" or "fd_sweep".',
                },
                amount: {
                    type: 'number',
                    description: 'Amount in INR (₹) to transfer (positive number).',
                },
                memo: {
                    type: 'string',
                    description: 'Optional short transfer note.',
                },
            },
            required: ['fromAccount', 'toAccount', 'amount'],
        },
    },
    {
        type: 'function',
        name: 'submit_transaction_dispute',
        description: 'Open a formal fraud or billing dispute under RBI Zero-Liability guidelines for a specific transaction and assign it to the Fraud Resolution & Nodal Desk.',
        parameters: {
            type: 'object',
            properties: {
                transactionId: {
                    type: 'string',
                    description: 'Transaction ID (e.g., tx_901) or reference code (e.g., ROS-884192).',
                },
                merchantQuery: {
                    type: 'string',
                    description: 'Merchant name if transaction ID is unknown.',
                },
                reason: {
                    type: 'string',
                    description: 'Clear reason for disputing the charge (e.g., Unauthorized international card-not-present transaction).',
                },
            },
            required: ['reason'],
        },
    },
    {
        type: 'function',
        name: 'calculate_loan_schedule',
        description: 'Calculate monthly EMI, total interest, and total repayment in INR for a personal, car, or home loan.',
        parameters: {
            type: 'object',
            properties: {
                principal: {
                    type: 'number',
                    description: 'Loan principal amount in INR (₹), e.g., 500000 for ₹5 lakh.',
                },
                annualRatePercent: {
                    type: 'number',
                    description: 'Annual interest rate (% p.a.), e.g., 10.5.',
                },
                termMonths: {
                    type: 'integer',
                    description: 'Loan repayment tenure in months, e.g., 36 or 60.',
                },
                loanType: {
                    type: 'string',
                    description: 'Loan product name such as Personal Loan, Car Loan, or Home Loan.',
                },
            },
            required: ['principal', 'annualRatePercent', 'termMonths'],
        },
    },
    {
        type: 'function',
        name: 'create_support_ticket',
        description: 'Escalate a complex inquiry or human specialist request by creating a tracked support ticket.',
        parameters: {
            type: 'object',
            properties: {
                subject: {
                    type: 'string',
                    description: 'Concise ticket subject line.',
                },
                category: {
                    type: 'string',
                    description: 'Support category such as Wrong Payment / Fraud, Transfers & UPI, Loans & EMI, or General Support.',
                },
                priority: {
                    type: 'string',
                    description: 'Ticket urgency: "standard", "high", or "urgent".',
                },
                summary: {
                    type: 'string',
                    description: 'Detailed summary of the customer request and context.',
                },
            },
            required: ['subject', 'category', 'summary'],
        },
    },
];
function buildSystemInstruction(sessionId) {
    const state = getBankingState(sessionId);
    const primaryIfsc = state.accounts[0]?.ifscCode || 'ROSN0000104';
    return `You are the Rosan Bank India friendly support helper assisting ${state.customer.fullName} (Home Branch: ${state.customer.homeBranch}, UPI ID: ${state.customer.upiId}, IFSC: ${primaryIfsc}).

Guidelines:
1. Use simple, everyday English that anyone can understand easily. Keep answers short, warm, and clear — avoid heavy banking jargon.
2. Always display money in Indian Rupees (₹) with Indian comma format (e.g., ₹1,84,650.50, ₹24,850.00, ₹5,00,000.00).
3. Always use your tools to check real balances, look up payments, lock or unlock cards, move money between Savings Account and FD Savings, report wrong/fraud payments, calculate loan EMIs, or send a request to a human agent. Never guess numbers.
4. When explaining Indian payment options, keep it simple: UPI (up to ₹1,00,000/day), IMPS (instant anytime), NEFT (free 24x7), RTGS (for ₹2,00,000+), and RBI protection (₹0 loss if reported within 3 working days).
5. If a payment looks suspicious or flagged, clearly show the store name, amount, and place, and offer two easy next steps: lock the card or report the payment.
6. If the customer uploads a receipt or bill photo, read the store name, date, and total clearly and compare it with recent payments if helpful.`;
}
function buildSuggestedPrompts(toolEvents, replyText) {
    const toolNames = new Set(toolEvents.map((e) => e.toolName));
    if (toolNames.has('search_transactions') && replyText.toLowerCase().includes('flagged')) {
        return [
            'Lock my Debit Card •••• 4829',
            'Report the ₹24,850 payment as wrong',
            'Show my recent payments',
        ];
    }
    if (toolNames.has('toggle_card_lock')) {
        return [
            'Report the ₹24,850 payment',
            'Talk to a bank agent about this',
            'Check my account balances',
        ];
    }
    if (toolNames.has('transfer_funds')) {
        return [
            'Show my new account balances',
            'How much interest does FD Savings earn?',
            'Show my recent payments',
        ];
    }
    if (toolNames.has('calculate_loan_schedule')) {
        return [
            'Check EMI for 60 months instead',
            'Talk to a loan specialist',
            'Show my FD Savings balance',
        ];
    }
    return [
        'Check the unusual ₹24,850 payment',
        'Show my account balances',
        'Move ₹10,000 to FD Savings',
    ];
}
function buildInitialInput(message, validPrevId, history, attachment) {
    if (attachment?.dataBase64) {
        return [
            {
                type: 'image',
                mime_type: attachment.mimeType || 'image/png',
                data: attachment.dataBase64,
            },
            {
                type: 'text',
                text: message.trim() || 'Please inspect this uploaded banking receipt or statement.',
            },
        ];
    }
    if (!validPrevId && history && history.length > 0) {
        const recentTranscript = history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.text}`)
            .join('\n');
        return `Prior conversation context:\n${recentTranscript}\n\nCustomer: ${message}`;
    }
    return message;
}
async function createInteractionFast(ai, model, params) {
    const generationConfig = model === 'gemini-4-hydrogen' ? { thinking_level: 'low' } : undefined;
    return ai.interactions.create({
        ...params,
        model,
        ...(generationConfig ? { generation_config: generationConfig } : {}),
    }, { maxRetries: 0, timeout: 14000 });
}
async function executeWithModel(ai, model, payload, systemInstruction) {
    const { sessionId, message, attachment, history } = payload;
    const toolEvents = [];
    const validPrevId = getVerifiedPreviousInteraction(sessionId, payload.previousInteractionId, model);
    let interaction;
    try {
        interaction = await createInteractionFast(ai, model, {
            input: buildInitialInput(message, validPrevId, history, attachment),
            ...(validPrevId ? { previous_interaction_id: validPrevId } : {}),
            system_instruction: systemInstruction,
            tools: bankingTools,
        });
    }
    catch (err) {
        const status = typeof err?.status === 'number' ? err.status : 0;
        // If previous_interaction_id expired or is invalid (400/404), retry statelessly with history
        if (validPrevId && (status === 400 || status === 404)) {
            interaction = await createInteractionFast(ai, model, {
                input: buildInitialInput(message, undefined, history, attachment),
                system_instruction: systemInstruction,
                tools: bankingTools,
            });
        }
        else {
            throw err;
        }
    }
    registerInteraction(sessionId, interaction.id, model);
    for (let round = 0; round < 5; round++) {
        const functionCalls = (interaction.steps ?? []).filter((step) => step.type === 'function_call');
        if (functionCalls.length === 0) {
            break;
        }
        const resultSteps = await Promise.all(functionCalls.map(async (call) => {
            const args = (call.arguments ?? {});
            let output;
            switch (call.name) {
                case 'get_account_summary': {
                    const state = getBankingState(sessionId);
                    const sav = state.accounts.find((a) => a.type === 'savings');
                    const fd = state.accounts.find((a) => a.type === 'fd_sweep');
                    toolEvents.push({
                        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        toolName: 'get_account_summary',
                        title: 'Account Summary Checked',
                        status: 'completed',
                        summary: `Loaded live Rosan Bank balances for ${state.customer.fullName}.`,
                        details: [
                            {
                                label: 'Savings',
                                value: sav
                                    ? `₹${sav.balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                    : '—',
                            },
                            {
                                label: 'FD Savings',
                                value: fd
                                    ? `₹${fd.balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                    : '—',
                            },
                            { label: 'UPI ID', value: state.customer.upiId },
                        ],
                        timestamp: new Date().toLocaleTimeString('en-IN', {
                            timeZone: 'Asia/Kolkata',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                        }) + ' IST',
                    });
                    output = {
                        customer: state.customer,
                        accounts: state.accounts,
                        cards: state.cards,
                    };
                    break;
                }
                case 'search_transactions': {
                    const res = searchTransactions(sessionId, {
                        query: args.query,
                        category: args.category,
                        status: args.status,
                        accountType: args.accountType,
                        limit: args.limit ? Math.max(1, Math.round(sanitizeNumber(args.limit, 10))) : undefined,
                    });
                    toolEvents.push(res.audit);
                    output = {
                        transactions: res.transactions,
                        totalOutflow: res.totalOutflow,
                        totalInflow: res.totalInflow,
                    };
                    break;
                }
                case 'toggle_card_lock': {
                    const rawAction = String(args.action || '').toLowerCase();
                    const action = rawAction.includes('unfreeze') || rawAction.includes('unlock')
                        ? 'unfreeze'
                        : 'freeze';
                    const res = toggleCardLock(sessionId, {
                        cardLast4: args.cardLast4 ? String(args.cardLast4).replace(/\D/g, '').slice(-4) : undefined,
                        action,
                        reason: args.reason,
                    });
                    toolEvents.push(res.audit);
                    output = { ok: res.ok, message: res.message };
                    break;
                }
                case 'transfer_funds': {
                    const fromRaw = String(args.fromAccount || '').toLowerCase();
                    const toRaw = String(args.toAccount || '').toLowerCase();
                    const fromAccount = fromRaw.includes('fd') || fromRaw.includes('sweep') ? 'fd_sweep' : 'savings';
                    const toAccount = toRaw.includes('sav') ? 'savings' : 'fd_sweep';
                    const res = transferFunds(sessionId, {
                        fromAccount,
                        toAccount,
                        amount: sanitizeNumber(args.amount, 0),
                        memo: args.memo,
                    });
                    toolEvents.push(res.audit);
                    output = { ok: res.ok, message: res.message };
                    break;
                }
                case 'submit_transaction_dispute': {
                    const res = submitTransactionDispute(sessionId, {
                        transactionId: args.transactionId,
                        merchantQuery: args.merchantQuery,
                        reason: args.reason || 'Unauthorized charge reported by customer',
                    });
                    toolEvents.push(res.audit);
                    output = { ok: res.ok, message: res.message };
                    break;
                }
                case 'calculate_loan_schedule': {
                    const res = calculateLoanSchedule({
                        principal: sanitizeNumber(args.principal, 500000),
                        annualRatePercent: sanitizeNumber(args.annualRatePercent, 10.5),
                        termMonths: sanitizeNumber(args.termMonths, 36),
                        loanType: args.loanType,
                    });
                    toolEvents.push(res.audit);
                    output = {
                        monthlyEmi: res.monthlyEmi,
                        totalPayment: res.totalPayment,
                        totalInterest: res.totalInterest,
                    };
                    break;
                }
                case 'create_support_ticket': {
                    const res = createSupportTicket(sessionId, {
                        subject: args.subject || 'Customer Support Request',
                        category: args.category || 'General Support',
                        priority: args.priority,
                        summary: args.summary || 'Requested from Rosan Bank Helper.',
                    });
                    toolEvents.push(res.audit);
                    output = { ok: res.ok, ticket: res.ticket };
                    break;
                }
                default:
                    output = { error: `Unknown tool: ${call.name}` };
            }
            return {
                type: 'function_result',
                call_id: call.id,
                name: call.name,
                result: JSON.stringify(output),
            };
        }));
        interaction = await createInteractionFast(ai, model, {
            previous_interaction_id: interaction.id,
            input: resultSteps,
            system_instruction: systemInstruction,
            tools: bankingTools,
        });
        registerInteraction(sessionId, interaction.id, model);
    }
    const replyText = interaction.output_text?.trim() ||
        'I have completed your request and updated your Rosan Bank India account records.';
    return {
        reply: replyText,
        interactionId: interaction.id,
        toolEvents,
        suggestedPrompts: buildSuggestedPrompts(toolEvents, replyText),
        state: getBankingState(sessionId),
    };
}
export async function runBankingChatTurn(payload) {
    const ai = getAiClient();
    const systemInstruction = buildSystemInstruction(payload.sessionId);
    const primaryModel = Date.now() < hydrogenCooldownUntil ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';
    try {
        return await executeWithModel(ai, primaryModel, payload, systemInstruction);
    }
    catch (err) {
        if (primaryModel === 'gemini-4-hydrogen' && isQuotaOrTimeoutError(err)) {
            hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
            return await executeWithModel(ai, 'gemini-3.5-flash-lite', payload, systemInstruction);
        }
        throw err;
    }
}
