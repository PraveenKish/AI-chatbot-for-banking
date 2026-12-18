import { GoogleGenAI } from '@google/genai';
import type { ToolAuditEvent } from '../src/types/banking.ts';
import {
  calculateLoanSchedule,
  createSupportTicket,
  getBankingState,
  searchTransactions,
  submitTransactionDispute,
  toggleCardLock,
  transferFunds,
} from './bankingStore.ts';

let sharedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAi;
}

const sessionInteractionMap = new Map<string, Set<string>>();

function registerInteractionId(sessionId: string, interactionId: string | undefined) {
  if (!interactionId) return;
  if (!sessionInteractionMap.has(sessionId)) {
    sessionInteractionMap.set(sessionId, new Set());
  }
  sessionInteractionMap.get(sessionId)!.add(interactionId);
}

function isVerifiedInteraction(sessionId: string, interactionId?: string): boolean {
  if (!interactionId) return false;
  return sessionInteractionMap.get(sessionId)?.has(interactionId) ?? false;
}

const bankingTools = [
  {
    type: 'function' as const,
    name: 'get_account_summary',
    description:
      'Retrieve current INR balances, IFSC codes, interest rates, available credit limit, UPI ID, and card lock statuses for the customer.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    type: 'function' as const,
    name: 'search_transactions',
    description:
      'Search and filter recent banking transactions by merchant name, category, status (settled, pending, flagged, disputed), or account type (savings, fd_sweep, credit).',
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
    type: 'function' as const,
    name: 'toggle_card_lock',
    description:
      'Immediately freeze or unfreeze a customer debit or credit card for security protection.',
    parameters: {
      type: 'object',
      properties: {
        cardLast4: {
          type: 'string',
          description: 'Last 4 digits of the card (e.g., 4829 for RuPay Debit or 7731 for Reserve Credit).',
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
    type: 'function' as const,
    name: 'transfer_funds',
    description:
      'Transfer INR funds instantly between the customer Rosan Savings Account and FD Savings accounts.',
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
    type: 'function' as const,
    name: 'submit_transaction_dispute',
    description:
      'Open a formal fraud or billing dispute under RBI Zero-Liability guidelines for a specific transaction and assign it to the Fraud Resolution & Nodal Desk.',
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
    type: 'function' as const,
    name: 'calculate_loan_schedule',
    description:
      'Calculate monthly EMI, total interest, and total repayment in INR for a personal, car, or home loan.',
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
    type: 'function' as const,
    name: 'create_support_ticket',
    description:
      'Escalate a complex inquiry or Nodal Officer / human specialist request by creating a tracked support ticket.',
    parameters: {
      type: 'object',
      properties: {
        subject: {
          type: 'string',
          description: 'Concise ticket subject line.',
        },
        category: {
          type: 'string',
          description: 'Support category such as Fraud & RBI Disputes, NEFT / RTGS & Limits, UPI Services, or Loans & EMI.',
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

function buildSystemInstruction(sessionId: string): string {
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

function buildSuggestedPrompts(toolEvents: ToolAuditEvent[], replyText: string): string[] {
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

export interface ChatTurnPayload {
  sessionId: string;
  message: string;
  previousInteractionId?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  attachment?: {
    name: string;
    mimeType: string;
    dataBase64: string;
  };
}

export async function runBankingChatTurn(payload: ChatTurnPayload) {
  const ai = getAiClient();
  const { sessionId, message, attachment, history } = payload;
  const toolEvents: ToolAuditEvent[] = [];

  const validPrevId = isVerifiedInteraction(sessionId, payload.previousInteractionId)
    ? payload.previousInteractionId
    : undefined;

  let initialInput: unknown;
  if (attachment?.dataBase64) {
    initialInput = [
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
  } else if (!validPrevId && history && history.length > 0) {
    const recentTranscript = history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.text}`)
      .join('\n');
    initialInput = `Prior conversation context:\n${recentTranscript}\n\nCustomer: ${message}`;
  } else {
    initialInput = message;
  }

  const systemInstruction = buildSystemInstruction(sessionId);

  let interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: initialInput as any,
    ...(validPrevId ? { previous_interaction_id: validPrevId } : {}),
    system_instruction: systemInstruction,
    tools: bankingTools,
  });

  registerInteractionId(sessionId, interaction.id);

  for (let round = 0; round < 5; round++) {
    const functionCalls = (interaction.steps ?? []).filter(
      (step): step is Extract<typeof step, { type: 'function_call' }> =>
        step.type === 'function_call'
    );

    if (functionCalls.length === 0) {
      break;
    }

    const resultSteps = await Promise.all(
      functionCalls.map(async (call) => {
        const args = (call.arguments ?? {}) as Record<string, any>;
        let output: Record<string, unknown>;

        switch (call.name) {
          case 'get_account_summary': {
            const state = getBankingState(sessionId);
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
              limit: args.limit,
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
            const action = args.action === 'unfreeze' ? 'unfreeze' : 'freeze';
            const res = toggleCardLock(sessionId, {
              cardLast4: args.cardLast4,
              action,
              reason: args.reason,
            });
            toolEvents.push(res.audit);
            output = { ok: res.ok, message: res.message };
            break;
          }
          case 'transfer_funds': {
            const res = transferFunds(sessionId, {
              fromAccount: args.fromAccount === 'fd_sweep' ? 'fd_sweep' : 'savings',
              toAccount: args.toAccount === 'savings' ? 'savings' : 'fd_sweep',
              amount: Number(args.amount),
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
              principal: Number(args.principal),
              annualRatePercent: Number(args.annualRatePercent),
              termMonths: Number(args.termMonths),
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
              subject: args.subject || 'Customer Support Escalation',
              category: args.category || 'Wealth Priority Desk',
              priority: args.priority,
              summary: args.summary || 'Escalated from AI Banking Assistant.',
            });
            toolEvents.push(res.audit);
            output = { ok: res.ok, ticket: res.ticket };
            break;
          }
          default:
            output = { error: `Unknown tool: ${call.name}` };
        }

        return {
          type: 'function_result' as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(output),
        };
      })
    );

    interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      previous_interaction_id: interaction.id,
      input: resultSteps as any,
      system_instruction: systemInstruction,
      tools: bankingTools,
    });

    registerInteractionId(sessionId, interaction.id);
  }

  const replyText =
    interaction.output_text?.trim() ||
    'I have completed your request and updated your Rosan Bank India account records.';

  return {
    reply: replyText,
    interactionId: interaction.id,
    toolEvents,
    suggestedPrompts: buildSuggestedPrompts(toolEvents, replyText),
    state: getBankingState(sessionId),
  };
}
