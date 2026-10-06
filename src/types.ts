export type ExpenseStatus = 'pending' | 'paid';
export type ExpenseType = 'single' | 'installment' | 'recurring';

export type ExpenseCategory =
  | 'Moradia'
  | 'Alimentação'
  | 'Transporte'
  | 'Lazer'
  | 'Saúde'
  | 'Educação'
  | 'Cartão de Crédito'
  | 'Serviços'
  | 'Investimentos'
  | 'Outros';

export type PaymentMethod =
  | 'Cartão de Crédito'
  | 'PIX'
  | 'Boleto'
  | 'Débito Automático'
  | 'Dinheiro'
  | 'Transferência'
  | 'Outro';

export interface InstallmentDetails {
  installmentId: string; // ID of the installment group
  installmentNumber: number; // e.g. 1
  totalInstallments: number; // e.g. 12
  totalPurchaseAmount: number; // total amount of the entire purchase
}

export interface ExpenseUpdateOptions {
  updateAllInstallments?: boolean;
  newTotalInstallments?: number;
  newCurrentInstallment?: number;
  newInstallmentAmount?: number;
  newTotalAmount?: number;
  convertToInstallment?: boolean;
  convertToSingle?: boolean;
  deleteRemainingInstallmentsOnSingle?: boolean;
}

export interface RecurringDetails {
  recurringTemplateId: string;
  isAutomatic: boolean;
}

export interface Expense {
  id: string;
  userId?: string;
  description: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  status: ExpenseStatus;
  paidAt?: string | null; // ISO string or YYYY-MM-DD
  type: ExpenseType;
  icon?: string;
  iconBg?: string;
  installmentDetails?: InstallmentDetails;
  recurringDetails?: RecurringDetails;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InstallmentGroup {
  id: string;
  userId?: string;
  title: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  installmentAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  firstDueDate: string; // YYYY-MM-DD
  lastDueDate: string; // YYYY-MM-DD
  createdAt: string;
  notes?: string;
  icon?: string;
  iconBg?: string;
  status: 'active' | 'completed';
}

export interface RecurringTemplate {
  id: string;
  userId?: string;
  title: string;
  amount: number;
  dueDay: number; // 1 - 31
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  active: boolean;
  notes?: string;
  icon?: string;
  iconBg?: string;
  createdAt: string;
}

export interface UserFinancialSettings {
  userId?: string;
  monthlyIncome: number; // Renda mensal líquida para cálculo de saldo livre
  currency: string;
  phraseIntervalSeconds: number; // default 60
  showMotivationalBanner: boolean;
}

export type ViewTab = 'overview' | 'calendar';

export type FilterStatus = 'all' | 'pending' | 'paid' | 'overdue';

export type AccountRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccountRequest {
  id: string;
  name: string;
  whatsapp: string;
  passwordHash: string;
  status: AccountRequestStatus;
  createdAt: string;
  approvedAt?: string;
  notes?: string;
}

export interface AuthSession {
  isUnlocked: boolean;
  isAdmin: boolean;
  user?: {
    id: string;
    name: string;
    whatsapp: string;
  };
}
