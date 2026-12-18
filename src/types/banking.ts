export type AccountType = 'savings' | 'fd_sweep' | 'credit';

export interface BankAccount {
  id: string;
  name: string;
  type: AccountType;
  maskedNumber: string;
  ifscCode: string;
  balance: number;
  availableBalance: number;
  interestRate?: number;
  creditLimit?: number;
  currency: 'INR';
}

export type CardStatus = 'active' | 'frozen';

export interface BankCard {
  id: string;
  accountId: string;
  label: string;
  network: 'RuPay' | 'Mastercard' | 'Visa';
  last4: string;
  expiry: string;
  status: CardStatus;
  dailyLimit: number;
  spentToday: number;
  internationalEnabled: boolean;
  contactlessEnabled: boolean;
  freezeReason?: string;
}

export type TransactionStatus = 'settled' | 'pending' | 'flagged' | 'disputed';

export interface BankTransaction {
  id: string;
  accountId: string;
  date: string;
  merchant: string;
  category: string;
  amount: number; // negative for debit/charge, positive for deposit/credit
  status: TransactionStatus;
  location: string;
  referenceCode: string;
  flagReason?: string;
}

export type TicketStatus = 'open' | 'in_review' | 'resolved';
export type TicketPriority = 'standard' | 'high' | 'urgent';

export interface SupportTicket {
  id: string;
  createdAt: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  summary: string;
  assignedUnit: string;
  relatedTransactionId?: string;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  upiId: string;
  tier: string;
  memberSince: string;
  homeBranch: string;
  securityVerified: boolean;
}

export interface BankingState {
  sessionId: string;
  customer: CustomerProfile;
  accounts: BankAccount[];
  cards: BankCard[];
  transactions: BankTransaction[];
  tickets: SupportTicket[];
}

export interface ToolAuditEvent {
  id: string;
  toolName: string;
  title: string;
  status: 'completed' | 'warning';
  summary: string;
  details: Array<{ label: string; value: string }>;
  timestamp: string;
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  dataBase64: string;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  toolEvents?: ToolAuditEvent[];
  suggestedPrompts?: string[];
  attachment?: {
    name: string;
    mimeType: string;
    previewUrl?: string;
  };
  isError?: boolean;
}
