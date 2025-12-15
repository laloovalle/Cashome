import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Expense, User, Category, CategoryType } from '../types';
import * as sheetService from '../services/sheetService';

interface AppContextType {
  expenses: Expense[];
  users: User[];
  categories: Category[];
  isLoading: boolean;
  configError: string | null;
  addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
  updateExpense: (id: string, expense: Omit<Expense, 'id'>) => Promise<void>;
  addInstallmentExpense: (baseExpense: Omit<Expense, 'id' | 'installments'>, months: number) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addUser: (name: string, avatar: string) => Promise<void>;
  updateUser: (id: string, name: string, avatar: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  addCategory: (name: string, type: CategoryType, icon: string) => Promise<void>;
  updateCategory: (id: string, name: string, type: CategoryType, icon: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  getCategoryName: (id: string) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to safely extract properties regardless of casing
const safeGet = (obj: any, keys: string[]) => {
  if (!obj) return undefined;
  const objKeys = Object.keys(obj);
  for (const key of keys) {
    if (obj[key] !== undefined) return obj[key];
    const found = objKeys.find(k => k.toLowerCase() === key.toLowerCase());
    if (found && obj[found] !== undefined) return obj[found];
  }
  return undefined;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setConfigError(null);
      try {
        const data = await sheetService.fetchAllData();
        
        if (data.users) {
           const mappedUsers = data.users.map((u: any) => {
             const name = safeGet(u, ['nombre', 'name']) || 'Usuario';
             const id = safeGet(u, ['id']) || name; 
             return {
               id,
               name,
               avatar: safeGet(u, ['url-imagen', 'url-image', 'avatar', 'image']) || '👤'
             };
           });
           setUsers(mappedUsers);
        }

        if (data.categories) {
          if (data.categories.length > 0 && !data.categories[0].id && !data.categories[0].ID && !data.categories[0].Id) {
             // Config warning handled by UI check
          }

          const mappedCategories = data.categories.map((c: any) => ({
             id: safeGet(c, ['id']),
             name: safeGet(c, ['name', 'nombre']) || 'Rubro',
             type: safeGet(c, ['type', 'tipo']) || CategoryType.VARIABLE,
             icon: safeGet(c, ['icon', 'icono']) || '🏷️',
             isArchived: String(safeGet(c, ['isArchived', 'archivado'])).toLowerCase() === 'true'
          })).filter((c: any) => c.id);
          setCategories(mappedCategories);
        }

        if (data.expenses) {
          const mappedExpenses = data.expenses.map((e: any) => ({
            id: safeGet(e, ['id']),
            date: (safeGet(e, ['fecha', 'date']) || new Date().toISOString()).split('T')[0],
            amount: Number(safeGet(e, ['gasto', 'amount', 'monto']) || 0),
            categoryId: safeGet(e, ['categoria', 'categoryId', 'category']),
            userId: safeGet(e, ['user', 'userId', 'usuario']),
            description: safeGet(e, ['descripcion', 'description']),
            paymentMethod: safeGet(e, ['metodo', 'paymentMethod', 'method']),
            installments: safeGet(e, ['installments', 'cuotas']) ? JSON.parse(safeGet(e, ['installments', 'cuotas'])) : undefined
          })).filter((e: any) => e.id);
          setExpenses(mappedExpenses);
        }

      } catch (e) {
        console.error("Failed to load data", e);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const handleError = (e: any, context: string) => {
    console.error(`Error in ${context}:`, e);
    const msg = e.message || '';
    if (msg.includes('ID column not found')) {
      const errorText = "Falta la columna 'id' en tu Google Sheet. Agrégala en la fila 1 para sincronizar.";
      setConfigError(errorText);
      return true; 
    } else {
      // NON-BLOCKING ERROR: We just log it and maybe set a temp warning state, but we DO NOT alert().
      // This prevents the UI from freezing.
      console.warn(`Sync failed for ${context}. Data might revert.`);
      return false;
    }
  };

  const addExpense = async (expenseData: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: crypto.randomUUID(),
    };
    setExpenses(prev => [...prev, newExpense]);
    try {
      await sheetService.saveExpenseToSheet(newExpense);
    } catch (e) {
      if (!handleError(e, 'addExpense')) {
         // Silent revert or let user know via banner eventually
         setExpenses(prev => prev.filter(x => x.id !== newExpense.id));
      }
    }
  };

  const updateExpense = async (id: string, expenseData: Omit<Expense, 'id'>) => {
    const prevExpenses = [...expenses];
    
    // We keep the original installment info if it existed, unless specific update logic needed
    const existing = expenses.find(e => e.id === id);
    const updatedExpense: Expense = {
      ...expenseData,
      id: id,
      installments: existing?.installments // Preserve installments if editing other fields
    };

    setExpenses(prev => prev.map(e => e.id === id ? updatedExpense : e));
    
    try {
      await sheetService.updateExpenseInSheet(updatedExpense);
    } catch (e) {
      if (!handleError(e, 'updateExpense')) {
         setExpenses(prevExpenses);
      }
    }
  };

  const addInstallmentExpense = async (baseExpense: Omit<Expense, 'id' | 'installments'>, months: number) => {
    const newExpenses: Expense[] = [];
    const groupId = crypto.randomUUID();
    const amountPerMonth = Math.round((baseExpense.amount / months) * 100) / 100;
    
    const startDate = new Date(baseExpense.date);

    for (let i = 0; i < months; i++) {
      const date = new Date(startDate);
      date.setMonth(startDate.getMonth() + i);
      
      newExpenses.push({
        ...baseExpense,
        id: crypto.randomUUID(),
        amount: amountPerMonth,
        date: date.toISOString().split('T')[0],
        installments: {
          current: i + 1,
          total: months,
          groupId
        }
      });
    }
    
    setExpenses(prev => [...prev, ...newExpenses]);
    
    try {
      await Promise.all(newExpenses.map(e => sheetService.saveExpenseToSheet(e)));
    } catch (e) {
      handleError(e, 'addInstallmentExpense');
      // Installments are complex to revert partially, we might need a full reload or ignore for now
    }
  };

  const deleteExpense = async (id: string) => {
    const prevExpenses = [...expenses];
    setExpenses(prev => prev.filter(e => e.id !== id));
    try {
      await sheetService.deleteExpenseFromSheet(id);
    } catch (e) {
      if (!handleError(e, 'deleteExpense')) {
         setExpenses(prevExpenses);
      }
    }
  };

  const addUser = async (name: string, avatar: string) => {
    const newUser: User = { id: crypto.randomUUID(), name, avatar };
    setUsers(prev => [...prev, newUser]);
    try {
      await sheetService.saveUserToSheet(newUser);
    } catch (e) {
      if (!handleError(e, 'addUser')) {
        setUsers(prev => prev.filter(u => u.id !== newUser.id));
      }
    }
  };

  const updateUser = async (id: string, name: string, avatar: string) => {
    const prevUsers = [...users];
    const updatedUser: User = { id, name, avatar };
    setUsers(prev => prev.map(u => u.id === id ? updatedUser : u));
    try {
      await sheetService.updateUserInSheet(updatedUser);
    } catch (e) {
      if (!handleError(e, 'updateUser')) {
         setUsers(prevUsers);
      }
    }
  };

  const deleteUser = async (id: string) => {
     const prevUsers = [...users];
     setUsers(prev => prev.filter(u => u.id !== id));
     try {
       await sheetService.deleteUserFromSheet(id);
     } catch (e) {
       if (!handleError(e, 'deleteUser')) {
         setUsers(prevUsers);
       }
     }
  };

  const addCategory = async (name: string, type: CategoryType, icon: string) => {
    const newCat: Category = { id: crypto.randomUUID(), name, type, icon, isArchived: false };
    setCategories(prev => [...prev, newCat]);
    try {
      await sheetService.saveCategoryToSheet(newCat);
    } catch (e) {
      if (!handleError(e, 'addCategory')) {
        setCategories(prev => prev.filter(c => c.id !== newCat.id));
      }
    }
  };

  const updateCategory = async (id: string, name: string, type: CategoryType, icon: string) => {
    const prevCategories = [...categories];
    const updatedCat: Category = { id, name, type, icon, isArchived: false };
    setCategories(prev => prev.map(c => c.id === id ? updatedCat : c));
    try {
      await sheetService.updateCategoryInSheet(updatedCat);
    } catch (e) {
      if (!handleError(e, 'updateCategory')) {
         setCategories(prevCategories);
      }
    }
  };

  const deleteCategory = async (id: string) => {
    const prevCategories = [...categories];
    setCategories(prev => prev.filter(c => c.id !== id));
    try {
      await sheetService.deleteCategoryFromSheet(id);
    } catch (e) {
      if (!handleError(e, 'deleteCategory')) {
         setCategories(prevCategories);
      }
    }
  };

  const getCategoryName = (id: string) => {
    return categories.find(c => c.id === id)?.name || 'Desconocido';
  };

  return (
    <AppContext.Provider value={{
      expenses, users, categories, isLoading, configError,
      addExpense, updateExpense, addInstallmentExpense, deleteExpense,
      addUser, updateUser, deleteUser,
      addCategory, updateCategory, deleteCategory, getCategoryName
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};