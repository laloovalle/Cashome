import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, Calendar as CalendarIcon, Trash2, ArrowRight } from 'lucide-react';
import { Expense } from '../types';

export const Reports: React.FC = () => {
  const { expenses, categories, users, deleteExpense } = useAppContext();
  
  // Date Selection State
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  
  // Navigation State (Drill-down)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  
  // Delete State
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // --- Helpers ---
  const monthsList = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const yearsList = Array.from({length: 5}, (_, i) => today.getFullYear() - 2 + i);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount);
  };

  const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'Varios';
  const getCategoryIcon = (id: string) => categories.find(c => c.id === id)?.icon || '🏷️';
  const getUserAvatar = (id: string) => users.find(u => u.id === id)?.avatar || '👤';

  // --- Data Logic ---

  // 1. Filter by Date
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });
  }, [expenses, selectedMonth, selectedYear]);

  // 2. Total Period
  const totalPeriod = useMemo(() => filteredExpenses.reduce((sum, e) => sum + e.amount, 0), [filteredExpenses]);

  // 3. Group by Category for Main View
  const categoryStats = useMemo(() => {
    const stats: Record<string, { id: string; amount: number; count: number }> = {};

    filteredExpenses.forEach(e => {
      const catId = e.categoryId;
      if (!stats[catId]) {
        stats[catId] = { id: catId, amount: 0, count: 0 };
      }
      stats[catId].amount += e.amount;
      stats[catId].count += 1;
    });

    return Object.values(stats).sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses]);

  const maxCategoryAmount = categoryStats.length > 0 ? categoryStats[0].amount : 0;

  // 4. Drill down expenses (Detail View)
  const detailExpenses = useMemo(() => {
    if (!selectedCategoryId) return [];
    return filteredExpenses
      .filter(e => e.categoryId === selectedCategoryId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredExpenses, selectedCategoryId]);

  // --- Handlers ---
  const confirmDelete = async () => {
    if (expenseToDelete) {
      await deleteExpense(expenseToDelete.id);
      setExpenseToDelete(null);
    }
  };

  // --- Render ---

  // VIEW 1: DETAILED CATEGORY VIEW
  if (selectedCategoryId) {
    const categoryName = getCategoryName(selectedCategoryId);
    const categoryTotal = detailExpenses.reduce((sum, e) => sum + e.amount, 0);

    return (
      <div className="min-h-full bg-slate-50 relative animate-in slide-in-from-right duration-300">
        
        {/* Header Detail */}
        <div className="sticky top-0 z-10 bg-slate-50/80 backdrop-blur-md px-6 pt-6 pb-2">
            <button 
                onClick={() => setSelectedCategoryId(null)}
                className="flex items-center gap-1 text-slate-500 hover:text-slate-800 transition-colors mb-4"
            >
                <ChevronLeft size={24} />
                <span className="font-semibold text-sm">Volver</span>
            </button>
            
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">{categoryName}</h2>
                    <p className="text-sm text-slate-500">Detalle del mes</p>
                </div>
                <div className="text-right">
                    <p className="text-xl font-bold text-slate-800">{formatCurrency(categoryTotal)}</p>
                    <p className="text-xs text-slate-400">{detailExpenses.length} movimientos</p>
                </div>
            </div>
        </div>

        {/* List (Expanded, no internal scroll) */}
        <div className="p-6 pt-4 space-y-3">
            {detailExpenses.map(expense => (
              <div key={expense.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-xl shrink-0">
                      {getUserAvatar(expense.userId)}
                   </div>
                   <div className="min-w-0">
                     <div className="text-slate-800 font-medium truncate max-w-[150px]">{expense.description || 'Sin descripción'}</div>
                     <div className="text-xs text-slate-400 capitalize">
                        {format(new Date(expense.date), 'dd MMM', { locale: es })}
                        {expense.installments && ` • Cuota ${expense.installments.current}/${expense.installments.total}`}
                     </div>
                   </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="font-bold text-slate-700">
                    {formatCurrency(expense.amount)}
                  </div>
                  <button 
                    onClick={() => setExpenseToDelete(expense)}
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
        </div>

        {/* Delete Modal */}
        {expenseToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white w-full max-w-xs rounded-2xl p-6 shadow-2xl">
                <h3 className="text-lg font-bold text-slate-800 text-center mb-2">¿Eliminar Gasto?</h3>
                <div className="flex w-full gap-3 mt-4">
                    <button onClick={() => setExpenseToDelete(null)} className="flex-1 py-2 bg-slate-100 rounded-xl font-medium">Cancelar</button>
                    <button onClick={confirmDelete} className="flex-1 py-2 bg-red-500 text-white rounded-xl font-medium">Eliminar</button>
                </div>
            </div>
            </div>
        )}
      </div>
    );
  }

  // VIEW 2: MAIN REPORTS VIEW
  return (
    <div className="min-h-full bg-slate-50 p-6 relative">
      
      {/* Date Filter */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Informes</h1>
        <div className="flex gap-2">
            <div className="relative">
                <select 
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="appearance-none bg-white border border-slate-200 text-slate-700 py-2 pl-3 pr-8 rounded-xl text-sm font-semibold focus:outline-none shadow-sm"
                >
                    {monthsList.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
                <CalendarIcon size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <select 
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-white border border-slate-200 text-slate-700 py-2 px-3 rounded-xl text-sm font-semibold focus:outline-none shadow-sm"
            >
                {yearsList.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
        </div>
      </div>

      {/* 1. Total Card */}
      <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] text-center mb-8">
         <p className="text-xs font-bold tracking-[0.2em] text-slate-400 uppercase mb-2">Total Gastado</p>
         <h2 className="text-5xl font-black text-slate-900 tracking-tight">
            {formatCurrency(totalPeriod)}
         </h2>
      </div>

      {/* 2. Categories List (Expanded, no internal scroll) */}
      <div className="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] flex flex-col">
        <h3 className="text-lg font-bold text-slate-800 mb-6 px-1">Gastos por Categoría</h3>
        
        <div className="space-y-6">
            {categoryStats.length === 0 ? (
                <div className="text-center text-slate-400 py-8 text-sm">No hay datos en este período</div>
            ) : (
                categoryStats.map((stat) => {
                    const percentage = maxCategoryAmount > 0 ? (stat.amount / maxCategoryAmount) * 100 : 0;
                    
                    return (
                        <div 
                            key={stat.id} 
                            onClick={() => setSelectedCategoryId(stat.id)}
                            className="cursor-pointer group active:opacity-70 transition-opacity"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-xl shrink-0 group-hover:bg-slate-100 transition-colors">
                                        {getCategoryIcon(stat.id)}
                                    </div>
                                    <div>
                                        <p className="text-base font-bold text-slate-800">{getCategoryName(stat.id)}</p>
                                        <p className="text-xs text-slate-400 font-medium">{stat.count} transacciones</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-base font-bold text-slate-800">{formatCurrency(stat.amount)}</p>
                                    <ChevronRightIcon />
                                </div>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-[#ea2a33] rounded-full" 
                                    style={{ width: `${percentage}%` }}
                                ></div>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
      </div>
    </div>
  );
};

// Mini helper for the chevron
const ChevronRightIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300 inline-block ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <path d="M9 18l6-6-6-6"/>
    </svg>
);