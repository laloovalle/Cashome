export enum PaymentMethod {
  CASH = 'Efectivo',
  DEBIT = 'Débito',
  CREDIT = 'Crédito',
  TRANSFER = 'Transferencia',
}

export enum CategoryType {
  FIXED = 'Fijo',
  VARIABLE = 'Variable',
  EVENTUAL = 'Eventual',
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string; // Emoji char
  isArchived: boolean;
}

export interface User {
  id: string;
  name: string;
  avatar: string; // URL or emoji char
}

export interface Expense {
  id: string;
  amount: number;
  categoryId: string;
  userId: string;
  description: string;
  date: string; // ISO String YYYY-MM-DD
  paymentMethod: PaymentMethod;
  installments?: {
    current: number;
    total: number;
    groupId: string;
  };
}

export interface ParsedExpenseData {
  amount?: number;
  categoryName?: string;
  paymentMethod?: PaymentMethod;
  description?: string;
  transcription?: string;
}
