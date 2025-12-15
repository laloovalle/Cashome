import { Category, CategoryType, User, PaymentMethod } from './types';

export const INITIAL_USERS: User[] = [
  { id: '1', name: 'Mamá', avatar: '👩' },
  { id: '2', name: 'Papá', avatar: '👨' },
  { id: '3', name: 'Hijo', avatar: '👦' },
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat_1', name: 'Supermercado', type: CategoryType.VARIABLE, icon: '🛒', isArchived: false },
  { id: 'cat_2', name: 'Farmacia', type: CategoryType.EVENTUAL, icon: '💊', isArchived: false },
  { id: 'cat_3', name: 'Cena/Delivery', type: CategoryType.VARIABLE, icon: '🍕', isArchived: false },
  { id: 'cat_4', name: 'Alquiler', type: CategoryType.FIXED, icon: '🏠', isArchived: false },
  { id: 'cat_5', name: 'Internet/Servicios', type: CategoryType.FIXED, icon: '⚡', isArchived: false },
  { id: 'cat_6', name: 'Transporte', type: CategoryType.VARIABLE, icon: '🚌', isArchived: false },
];

export const PAYMENT_METHODS = [
  PaymentMethod.CASH,
  PaymentMethod.DEBIT,
  PaymentMethod.CREDIT,
  PaymentMethod.TRANSFER,
];
