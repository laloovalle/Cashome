import { Expense, User, Category, PaymentMethod, CategoryType } from '../types';

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby4HHlS85fJDLOxUYTpUA6T3ePlcfEb018hsasfj7oBKvPQsMVRXpE3kuvYecKJVSs0lw/exec';

// Helper to handle the API calls with Timeout
const callScript = async (action: string, payload: any = {}) => {
  // 1. Setup Timeout (15 seconds)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({ action, ...payload }),
      signal: controller.signal, // Attach signal
    });
    
    // Clear timeout on response
    clearTimeout(timeoutId);

    const result = await response.json();
    if (result.status === 'error') throw new Error(result.message);

    // Validación: Si es una acción de escritura y el script devuelve vacío, avisamos por consola pero no bloqueamos.
    if (['add', 'update', 'delete'].some(prefix => action.startsWith(prefix))) {
        if (!result.data || (typeof result.data === 'object' && Object.keys(result.data).length === 0)) {
            console.warn(`[Sync Warning] El Script devolvió datos vacíos para '${action}'.`);
        }
    }

    return result.data;
  } catch (error: any) {
    clearTimeout(timeoutId);
    
    // Handle Timeout specific error
    if (error.name === 'AbortError') {
        console.error("Sheet Sync Timeout: La solicitud tardó demasiado.");
        throw new Error("Tiempo de espera agotado. Verifica tu conexión.");
    }

    console.error("Sheet Sync Error:", error);
    throw error;
  }
};

export const fetchAllData = async () => {
  return await callScript('getAll');
};

const mapExpenseToRow = (expense: Expense) => ({
    id: expense.id,
    Id: expense.id,
    ID: expense.id,
    
    fecha: expense.date,
    Fecha: expense.date,
    Date: expense.date,
    date: expense.date,
    
    gasto: expense.amount,
    Gasto: expense.amount,
    Amount: expense.amount,
    Monto: expense.amount,
    amount: expense.amount,
    monto: expense.amount,
    
    categoria: expense.categoryId,
    Categoria: expense.categoryId,
    Category: expense.categoryId,
    CategoryId: expense.categoryId,
    category: expense.categoryId,
    categoryId: expense.categoryId,
    
    descripcion: expense.description,
    Descripcion: expense.description,
    Description: expense.description,
    description: expense.description,
    
    user: expense.userId,
    User: expense.userId,
    Usuario: expense.userId,
    UserId: expense.userId,
    userId: expense.userId,
    usuario: expense.userId,
    
    metodo: expense.paymentMethod,
    Metodo: expense.paymentMethod,
    PaymentMethod: expense.paymentMethod,
    Method: expense.paymentMethod,
    paymentMethod: expense.paymentMethod,
    method: expense.paymentMethod,
    
    installments: expense.installments ? JSON.stringify(expense.installments) : '',
    Installments: expense.installments ? JSON.stringify(expense.installments) : '',
    Cuotas: expense.installments ? JSON.stringify(expense.installments) : '',
    cuotas: expense.installments ? JSON.stringify(expense.installments) : '',
    
    createdAt: new Date().toISOString()
});

export const saveExpenseToSheet = async (expense: Expense) => {
  const sheetRow = mapExpenseToRow(expense);
  return await callScript('addExpense', { data: sheetRow });
};

export const updateExpenseInSheet = async (expense: Expense) => {
  const sheetRow = mapExpenseToRow(expense);
  return await callScript('updateExpense', { data: sheetRow });
};

export const deleteExpenseFromSheet = async (id: string) => {
  return await callScript('deleteExpense', { id });
};

const mapUserToRow = (user: User) => ({
    id: user.id,
    Id: user.id,
    ID: user.id,
    
    nombre: user.name,
    Nombre: user.name,
    Name: user.name,
    name: user.name,
    
    'url-imagen': user.avatar,
    'Url-Imagen': user.avatar,
    Avatar: user.avatar,
    Image: user.avatar,
    avatar: user.avatar,
    image: user.avatar,
    Imagen: user.avatar,
    imagen: user.avatar,
    Foto: user.avatar,
    foto: user.avatar,
    
    color: ''
});

export const saveUserToSheet = async (user: User) => {
  const sheetRow = mapUserToRow(user);
  return await callScript('addUser', { data: sheetRow });
};

export const updateUserInSheet = async (user: User) => {
  const sheetRow = mapUserToRow(user);
  return await callScript('updateUser', { data: sheetRow }); 
};

export const deleteUserFromSheet = async (id: string) => {
  return await callScript('deleteUser', { id });
};

const mapCategoryToRow = (category: Category) => ({
    id: category.id,
    Id: category.id,
    ID: category.id,
    
    nombre: category.name,
    Nombre: category.name,
    Name: category.name,
    name: category.name,
    
    tipo: category.type,
    Tipo: category.type,
    Type: category.type,
    type: category.type,
    
    icono: category.icon,
    Icono: category.icon,
    Icon: category.icon,
    icon: category.icon
});

export const saveCategoryToSheet = async (category: Category) => {
  const sheetRow = mapCategoryToRow(category);
  return await callScript('addCategory', { data: sheetRow });
};

export const updateCategoryInSheet = async (category: Category) => {
  const sheetRow = mapCategoryToRow(category);
  return await callScript('updateCategory', { data: sheetRow });
};

export const deleteCategoryFromSheet = async (id: string) => {
  return await callScript('deleteCategory', { id });
};