const sessions = new Map();
function createInitialState(sessionId) {
    return {
        sessionId,
        customer: {
            id: 'CUS-88410',
            fullName: 'Ananya Sharma',
            email: 'ananya.sharma@rosanbank.in',
            upiId: 'ananya.sharma@rosan',
            tier: 'Wealth Priority',
            memberSince: 'March 2021',
            homeBranch: 'Mumbai — Bandra Kurla Complex',
            securityVerified: true,
        },
        accounts: [
            {
                id: 'acc_savings',
                name: 'Savings Account',
                type: 'savings',
                maskedNumber: '•••• 4829',
                ifscCode: 'ROSN0000104',
                balance: 184650.5,
                availableBalance: 182150.5,
                interestRate: 3.5,
                currency: 'INR',
            },
            {
                id: 'acc_sweep',
                name: 'FD Savings',
                type: 'fd_sweep',
                maskedNumber: '•••• 9104',
                ifscCode: 'ROSN0000104',
                balance: 645000.0,
                availableBalance: 645000.0,
                interestRate: 7.15,
                currency: 'INR',
            },
            {
                id: 'acc_credit',
                name: 'Credit Card',
                type: 'credit',
                maskedNumber: '•••• 7731',
                ifscCode: '—',
                balance: -28450.0,
                availableBalance: 271550.0,
                creditLimit: 300000,
                currency: 'INR',
            },
        ],
        cards: [
            {
                id: 'card_debit_4829',
                accountId: 'acc_savings',
                label: 'Debit Card',
                network: 'RuPay',
                last4: '4829',
                expiry: '09/29',
                status: 'active',
                dailyLimit: 100000,
                spentToday: 4250.0,
                internationalEnabled: true,
                contactlessEnabled: true,
            },
            {
                id: 'card_credit_7731',
                accountId: 'acc_credit',
                label: 'Credit Card',
                network: 'Visa',
                last4: '7731',
                expiry: '11/28',
                status: 'active',
                dailyLimit: 200000,
                spentToday: 18900.0,
                internationalEnabled: true,
                contactlessEnabled: true,
            },
        ],
        transactions: [
            {
                id: 'tx_901',
                accountId: 'acc_savings',
                date: '2026-12-17',
                merchant: 'Global Tech Store Dubai',
                category: 'Electronics',
                amount: -24850.0,
                status: 'flagged',
                location: 'Dubai, AE (International E-Comm)',
                referenceCode: 'ROS-884192',
                flagReason: 'Unusual international card-not-present transaction outside India',
            },
            {
                id: 'tx_902',
                accountId: 'acc_savings',
                date: '2026-12-17',
                merchant: 'Third Wave Coffee',
                category: 'Dining',
                amount: -420.0,
                status: 'pending',
                location: 'Bengaluru, KA (UPI)',
                referenceCode: 'ROS-884155',
            },
            {
                id: 'tx_903',
                accountId: 'acc_savings',
                date: '2026-12-16',
                merchant: "Nature's Basket",
                category: 'Groceries',
                amount: -3480.5,
                status: 'settled',
                location: 'Mumbai, MH',
                referenceCode: 'ROS-883921',
            },
            {
                id: 'tx_904',
                accountId: 'acc_savings',
                date: '2026-12-15',
                merchant: 'Meridian Tech India Salary NEFT',
                category: 'Salary',
                amount: 165000.0,
                status: 'settled',
                location: 'NEFT Direct Credit',
                referenceCode: 'ROS-883504',
            },
            {
                id: 'tx_905',
                accountId: 'acc_credit',
                date: '2026-12-14',
                merchant: 'IndiGo Airlines',
                category: 'Travel',
                amount: -11420.0,
                status: 'settled',
                location: 'New Delhi, DL',
                referenceCode: 'ROS-883118',
            },
            {
                id: 'tx_906',
                accountId: 'acc_savings',
                date: '2026-12-13',
                merchant: 'Tata Power Electricity BBPS',
                category: 'Utilities',
                amount: -4680.0,
                status: 'settled',
                location: 'Bharat BillPay · Mumbai',
                referenceCode: 'ROS-882904',
            },
            {
                id: 'tx_907',
                accountId: 'acc_sweep',
                date: '2026-12-12',
                merchant: 'Quarterly Auto-Sweep Interest',
                category: 'Interest',
                amount: 5420.0,
                status: 'settled',
                location: 'Rosan Treasury India',
                referenceCode: 'ROS-882610',
            },
            {
                id: 'tx_908',
                accountId: 'acc_credit',
                date: '2026-12-11',
                merchant: 'Cult.fit Annual Renewal',
                category: 'Health & Wellness',
                amount: -14990.0,
                status: 'settled',
                location: 'Mumbai, MH (UPI AutoPay)',
                referenceCode: 'ROS-882104',
            },
            {
                id: 'tx_909',
                accountId: 'acc_savings',
                date: '2026-12-09',
                merchant: 'JioFiber Postpaid BBPS',
                category: 'Telecom',
                amount: -1178.82,
                status: 'settled',
                location: 'Bharat BillPay AutoPay',
                referenceCode: 'ROS-881750',
            },
            {
                id: 'tx_910',
                accountId: 'acc_credit',
                date: '2026-12-08',
                merchant: 'Taj Mahal Palace Dining',
                category: 'Dining',
                amount: -6850.0,
                status: 'settled',
                location: 'Mumbai, MH',
                referenceCode: 'ROS-881302',
            },
        ],
        tickets: [
            {
                id: 'TCK-4092',
                createdAt: '12 Dec 2026, 09:40 IST',
                subject: 'RTGS & NEFT daily transfer limit enhancement',
                category: 'NEFT / RTGS & Limits',
                priority: 'standard',
                status: 'resolved',
                summary: 'Approved temporary outbound RTGS threshold increase to ₹10,00,000 through 15 Jan.',
                assignedUnit: 'Wealth Priority Desk',
            },
        ],
    };
}
export function getBankingState(sessionId) {
    const cleanId = sessionId?.trim() || 'default-session';
    if (!sessions.has(cleanId)) {
        sessions.set(cleanId, createInitialState(cleanId));
    }
    return sessions.get(cleanId);
}
export function resetBankingState(sessionId) {
    const cleanId = sessionId?.trim() || 'default-session';
    const fresh = createInitialState(cleanId);
    sessions.set(cleanId, fresh);
    return fresh;
}
export function hydrateBankingState(sessionId, clientState) {
    const cleanId = sessionId?.trim() || 'default-session';
    if (!sessions.has(cleanId) && clientState && Array.isArray(clientState.accounts)) {
        sessions.set(cleanId, JSON.parse(JSON.stringify({ ...clientState, sessionId: cleanId })));
    }
    return getBankingState(cleanId);
}
export const ACCOUNT_PRESETS = {
    ananya: {
        fullName: 'Ananya Sharma',
        email: 'ananya.sharma@rosanbank.in',
        upiId: 'ananya.sharma@rosan',
        homeBranch: 'Mumbai — Bandra Kurla Complex',
        ifscCode: 'ROSN0000104',
        savingsBalance: 184650.5,
        fdBalance: 645000.0,
        creditUsed: -28450.0,
    },
    rohan: {
        fullName: 'Rohan Kulkarni',
        email: 'rohan.kulkarni@rosanbank.in',
        upiId: 'rohan.k@rosan',
        homeBranch: 'Bengaluru — Indiranagar',
        ifscCode: 'ROSN0000218',
        savingsBalance: 92400.0,
        fdBalance: 350000.0,
        creditUsed: -14200.0,
    },
    priya: {
        fullName: 'Priya Nair',
        email: 'priya.nair@rosanbank.in',
        upiId: 'priya.nair@rosan',
        homeBranch: 'Chennai — Anna Nagar',
        ifscCode: 'ROSN0000309',
        savingsBalance: 245800.0,
        fdBalance: 910000.0,
        creditUsed: -9650.0,
    },
};
export function switchAccountProfile(sessionId, params) {
    const state = getBankingState(sessionId);
    if (params.presetId && ACCOUNT_PRESETS[params.presetId]) {
        const p = ACCOUNT_PRESETS[params.presetId];
        state.customer.fullName = p.fullName;
        state.customer.email = p.email;
        state.customer.upiId = p.upiId;
        state.customer.homeBranch = p.homeBranch;
        const savings = state.accounts.find((a) => a.type === 'savings');
        const fd = state.accounts.find((a) => a.type === 'fd_sweep');
        const credit = state.accounts.find((a) => a.type === 'credit');
        if (savings) {
            savings.ifscCode = p.ifscCode;
            savings.balance = p.savingsBalance;
            savings.availableBalance = Math.max(0, p.savingsBalance - 2500);
        }
        if (fd) {
            fd.ifscCode = p.ifscCode;
            fd.balance = p.fdBalance;
            fd.availableBalance = p.fdBalance;
        }
        if (credit) {
            credit.balance = p.creditUsed;
            credit.availableBalance = (credit.creditLimit ?? 300000) + p.creditUsed;
        }
        return state;
    }
    if (params.fullName?.trim()) {
        state.customer.fullName = params.fullName.trim();
    }
    if (params.upiId?.trim()) {
        state.customer.upiId = params.upiId.trim();
    }
    if (params.homeBranch?.trim()) {
        state.customer.homeBranch = params.homeBranch.trim();
    }
    if (typeof params.savingsBalance === 'number' && Number.isFinite(params.savingsBalance) && params.savingsBalance >= 0) {
        const savings = state.accounts.find((a) => a.type === 'savings');
        if (savings) {
            savings.balance = Number(params.savingsBalance.toFixed(2));
            savings.availableBalance = Number(params.savingsBalance.toFixed(2));
        }
    }
    if (typeof params.fdBalance === 'number' && Number.isFinite(params.fdBalance) && params.fdBalance >= 0) {
        const fd = state.accounts.find((a) => a.type === 'fd_sweep');
        if (fd) {
            fd.balance = Number(params.fdBalance.toFixed(2));
            fd.availableBalance = Number(params.fdBalance.toFixed(2));
        }
    }
    return state;
}
function formatMoney(amount) {
    const abs = Math.abs(amount).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return amount < 0 ? `-₹${abs}` : `₹${abs}`;
}
function makeTimestamp() {
    return (new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }) + ' IST');
}
export function toggleCardLock(sessionId, params) {
    const state = getBankingState(sessionId);
    const card = params.cardLast4
        ? state.cards.find((c) => c.last4 === params.cardLast4 || c.id === params.cardLast4)
        : state.cards[0];
    if (!card) {
        return {
            ok: false,
            message: `No card ending in ${params.cardLast4} was found on this profile.`,
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'toggle_card_lock',
                title: 'Card lookup failed',
                status: 'warning',
                summary: `Card ${params.cardLast4} not found.`,
                details: [{ label: 'Requested Card', value: params.cardLast4 || 'Unknown' }],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    const nextStatus = params.action === 'freeze' ? 'frozen' : 'active';
    card.status = nextStatus;
    card.freezeReason =
        nextStatus === 'frozen'
            ? params.reason || 'Customer security lock requested'
            : undefined;
    const refCode = `SEC-${Math.floor(100000 + Math.random() * 900000)}`;
    return {
        ok: true,
        message: `${card.label} (•••• ${card.last4}) is now ${nextStatus}. Reference: ${refCode}.`,
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'toggle_card_lock',
            title: nextStatus === 'frozen' ? 'Card Locked Immediately' : 'Card Reactivated',
            status: 'completed',
            summary: `${card.label} ending in ${card.last4} status updated to ${nextStatus.toUpperCase()}.`,
            details: [
                { label: 'Card', value: `${card.network} •••• ${card.last4}` },
                { label: 'Security State', value: nextStatus === 'frozen' ? 'Frozen' : 'Active' },
                { label: 'Reference', value: refCode },
            ],
            timestamp: makeTimestamp(),
        },
        state,
    };
}
export function transferFunds(sessionId, params) {
    const state = getBankingState(sessionId);
    const amount = Number(params.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
        return {
            ok: false,
            message: 'Transfer amount must be greater than ₹0.00.',
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'transfer_funds',
                title: 'Transfer Rejected',
                status: 'warning',
                summary: 'Invalid transfer amount supplied.',
                details: [{ label: 'Amount', value: String(params.amount) }],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    if (params.fromAccount === params.toAccount) {
        return {
            ok: false,
            message: 'Source and destination accounts must be different.',
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'transfer_funds',
                title: 'Transfer Rejected',
                status: 'warning',
                summary: 'Cannot transfer to the same account.',
                details: [{ label: 'Account', value: params.fromAccount }],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    const source = state.accounts.find((a) => a.type === params.fromAccount);
    const dest = state.accounts.find((a) => a.type === params.toAccount);
    if (!source || !dest) {
        return {
            ok: false,
            message: 'Requested account could not be located.',
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'transfer_funds',
                title: 'Account Not Found',
                status: 'warning',
                summary: 'One or more accounts were unavailable.',
                details: [],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    if (source.availableBalance < amount) {
        return {
            ok: false,
            message: `Insufficient available balance in ${source.name} (${formatMoney(source.availableBalance)} available).`,
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'transfer_funds',
                title: 'Insufficient Funds',
                status: 'warning',
                summary: `${source.name} has ${formatMoney(source.availableBalance)} available.`,
                details: [
                    { label: 'Requested', value: formatMoney(amount) },
                    { label: 'Available', value: formatMoney(source.availableBalance) },
                ],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    source.balance = Number((source.balance - amount).toFixed(2));
    source.availableBalance = Number((source.availableBalance - amount).toFixed(2));
    dest.balance = Number((dest.balance + amount).toFixed(2));
    dest.availableBalance = Number((dest.availableBalance + amount).toFixed(2));
    const refCode = `IMPS-${Math.floor(100000 + Math.random() * 900000)}`;
    const today = new Date().toISOString().slice(0, 10);
    const memoLabel = params.memo?.trim() ? ` (${params.memo.trim()})` : '';
    const outTx = {
        id: `tx_${Date.now()}_out`,
        accountId: source.id,
        date: today,
        merchant: `Internal Transfer to ${dest.name}${memoLabel}`,
        category: 'Transfer',
        amount: -amount,
        status: 'settled',
        location: 'Rosan Instant IMPS Ledger',
        referenceCode: refCode,
    };
    const inTx = {
        id: `tx_${Date.now()}_in`,
        accountId: dest.id,
        date: today,
        merchant: `Internal Transfer from ${source.name}${memoLabel}`,
        category: 'Transfer',
        amount: amount,
        status: 'settled',
        location: 'Rosan Instant IMPS Ledger',
        referenceCode: refCode,
    };
    state.transactions.unshift(inTx, outTx);
    return {
        ok: true,
        message: `Transferred ${formatMoney(amount)} from ${source.name} to ${dest.name}. New balances: ${source.name} ${formatMoney(source.balance)}, ${dest.name} ${formatMoney(dest.balance)}. Reference: ${refCode}.`,
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'transfer_funds',
            title: 'Internal Transfer Settled',
            status: 'completed',
            summary: `Moved ${formatMoney(amount)} from ${source.maskedNumber} to ${dest.maskedNumber}.`,
            details: [
                { label: 'Amount', value: formatMoney(amount) },
                { label: 'From', value: `${source.name} (${formatMoney(source.balance)})` },
                { label: 'To', value: `${dest.name} (${formatMoney(dest.balance)})` },
                { label: 'Reference', value: refCode },
            ],
            timestamp: makeTimestamp(),
        },
        state,
    };
}
export function submitTransactionDispute(sessionId, params) {
    const state = getBankingState(sessionId);
    let tx = params.transactionId
        ? state.transactions.find((t) => t.id === params.transactionId || t.referenceCode === params.transactionId)
        : undefined;
    if (!tx && params.merchantQuery) {
        const q = params.merchantQuery.toLowerCase();
        tx = state.transactions.find((t) => t.merchant.toLowerCase().includes(q));
    }
    if (!tx) {
        return {
            ok: false,
            message: 'Could not find a matching transaction to dispute.',
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'submit_transaction_dispute',
                title: 'Transaction Not Found',
                status: 'warning',
                summary: 'No matching charge found in recent ledger.',
                details: [],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    if (tx.status === 'disputed') {
        return {
            ok: false,
            message: `Transaction ${tx.referenceCode} (${tx.merchant}) is already under active dispute review.`,
            audit: {
                id: `aud_${Date.now()}`,
                toolName: 'submit_transaction_dispute',
                title: 'Dispute Already Active',
                status: 'warning',
                summary: `Charge ${tx.referenceCode} is already being investigated.`,
                details: [{ label: 'Merchant', value: tx.merchant }],
                timestamp: makeTimestamp(),
            },
            state,
        };
    }
    tx.status = 'disputed';
    tx.flagReason = params.reason;
    const ticketId = `DSP-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTicket = {
        id: ticketId,
        createdAt: new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        }) + ' IST',
        subject: `Charge dispute: ${tx.merchant} (${formatMoney(Math.abs(tx.amount))})`,
        category: 'Fraud & RBI Disputes',
        priority: 'urgent',
        status: 'in_review',
        summary: `Reason: ${params.reason}. Logged under RBI Zero-Liability guidelines; shadow credit review within 10 working days.`,
        assignedUnit: 'Fraud Resolution & Nodal Desk',
        relatedTransactionId: tx.id,
    };
    state.tickets.unshift(newTicket);
    return {
        ok: true,
        message: `Dispute ${ticketId} opened for ${tx.merchant} (${formatMoney(Math.abs(tx.amount))}). Eligible for RBI Zero-Liability protection with shadow credit review.`,
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'submit_transaction_dispute',
            title: 'Dispute Case Opened',
            status: 'completed',
            summary: `Filed fraud/billing dispute for ${tx.merchant}.`,
            details: [
                { label: 'Case ID', value: ticketId },
                { label: 'Merchant', value: tx.merchant },
                { label: 'Disputed Amount', value: formatMoney(Math.abs(tx.amount)) },
                { label: 'Assigned Unit', value: 'Fraud Resolution & Nodal Desk' },
            ],
            timestamp: makeTimestamp(),
        },
        state,
    };
}
export function createSupportTicket(sessionId, params) {
    const state = getBankingState(sessionId);
    const ticketId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    const priority = params.priority || 'standard';
    const ticket = {
        id: ticketId,
        createdAt: new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        }) + ' IST',
        subject: params.subject,
        category: params.category,
        priority,
        status: 'open',
        summary: params.summary,
        assignedUnit: priority === 'urgent' || params.category.toLowerCase().includes('fraud')
            ? 'Priority Fraud & Nodal Desk'
            : 'Wealth Priority Support Desk',
    };
    state.tickets.unshift(ticket);
    return {
        ok: true,
        ticket,
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'create_support_ticket',
            title: 'Specialist Case Created',
            status: 'completed',
            summary: `Escalated to ${ticket.assignedUnit}.`,
            details: [
                { label: 'Ticket ID', value: ticketId },
                { label: 'Priority', value: priority.toUpperCase() },
                { label: 'Department', value: ticket.assignedUnit },
            ],
            timestamp: makeTimestamp(),
        },
        state,
    };
}
export function calculateLoanSchedule(params) {
    const P = Math.max(1000, Number(params.principal) || 500000);
    const annualRate = Math.max(0.1, Number(params.annualRatePercent) || 10.5);
    const n = Math.max(1, Math.round(Number(params.termMonths) || 36));
    const r = annualRate / 100 / 12;
    const monthlyEmi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = monthlyEmi * n;
    const totalInterest = totalPayment - P;
    return {
        monthlyEmi: Number(monthlyEmi.toFixed(2)),
        totalPayment: Number(totalPayment.toFixed(2)),
        totalInterest: Number(totalInterest.toFixed(2)),
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'calculate_loan_schedule',
            title: `${params.loanType || 'Loan'} EMI Schedule`,
            status: 'completed',
            summary: `${n}-month EMI plan at ${annualRate.toFixed(2)}% p.a.`,
            details: [
                { label: 'Principal', value: formatMoney(P) },
                { label: 'Monthly EMI', value: formatMoney(monthlyEmi) },
                { label: 'Total Interest', value: formatMoney(totalInterest) },
                { label: 'Total Payable', value: formatMoney(totalPayment) },
            ],
            timestamp: makeTimestamp(),
        },
    };
}
export function searchTransactions(sessionId, params) {
    const state = getBankingState(sessionId);
    let results = [...state.transactions];
    if (params.accountType) {
        const acc = state.accounts.find((a) => a.type === params.accountType);
        if (acc) {
            results = results.filter((t) => t.accountId === acc.id);
        }
    }
    if (params.status) {
        results = results.filter((t) => t.status.toLowerCase() === params.status.toLowerCase());
    }
    if (params.category) {
        results = results.filter((t) => t.category.toLowerCase().includes(params.category.toLowerCase()));
    }
    if (params.query) {
        const q = params.query.toLowerCase();
        results = results.filter((t) => t.merchant.toLowerCase().includes(q) ||
            t.location.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            t.referenceCode.toLowerCase().includes(q));
    }
    const sliced = results.slice(0, params.limit ?? 10);
    const totalOutflow = sliced
        .filter((t) => t.amount < 0)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const totalInflow = sliced
        .filter((t) => t.amount > 0)
        .reduce((sum, t) => sum + t.amount, 0);
    return {
        transactions: sliced,
        totalOutflow: Number(totalOutflow.toFixed(2)),
        totalInflow: Number(totalInflow.toFixed(2)),
        audit: {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            toolName: 'search_transactions',
            title: 'Ledger Query Executed',
            status: 'completed',
            summary: `Found ${results.length} matching transaction(s).`,
            details: [
                { label: 'Matches', value: String(results.length) },
                { label: 'Outflows', value: formatMoney(totalOutflow) },
                { label: 'Inflows', value: formatMoney(totalInflow) },
            ],
            timestamp: makeTimestamp(),
        },
    };
}
