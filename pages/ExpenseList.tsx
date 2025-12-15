import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startOfWeek, endOfWeek, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Trash2, AlertTriangle, CalendarDays, ChevronDown, ChevronUp, ChevronRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Expense } from '../types';

export const ExpenseList: React.FC = () => {
  const { expenses, categories, users, deleteExpense } = useAppContext();
  const navigate = useNavigate();
  
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  
  // State to track collapsed weeks. Key = startDate string
  const [collapsedWeeks, setCollapsedWeeks] = useState<Record<string, boolean>>({});

  // Group by Week
  const groupedExpenses = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    
    // Sort expenses by date desc
    const sorted = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    sorted.forEach(exp => {
       const date = parseISO(exp.date);
       // Get Monday as start of week
       const start = startOfWeek(date, { weekStartsOn: 1 });
       const key = format(start, 'yyyy-MM-dd');
       
       if (!groups[key]) groups[key] = [];
       groups[key].push(exp);
    });
    
    // Return sorted keys (newest week first)
    return Object.keys(groups).sort((a,b) => b.localeCompare(a)).map(key => ({
        startDate: key,
        expenses: groups[key]
    }));
  }, [expenses]);

  const toggleWeek = (dateKey: string) => {
      setCollapsedWeeks(prev => ({
          ...prev,
          [dateKey]: !prev[dateKey]
      }));
  };

  const getWeekRangeLabel = (dateStr: string) => {
      const start = parseISO(dateStr);
      const end = endOfWeek(start, { weekStartsOn: 1 });
      
      const startFmt = format(start, 'd MMM', { locale: es });
      const endFmt = format(end, 'd MMM', { locale: es });

      // Capitalize first letter
      const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

      return `${capitalize(startFmt)} - ${capitalize(endFmt)}`;
  };

  const getCategoryIcon = (id: string) => categories.find(c => c.id === id)?.icon || '🏷️';
  const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'Otros';
  const getUser = (id: string) => users.find(u => u.id === id);

  const confirmDelete = async () => {
      if (expenseToDelete) {
          await deleteExpense(expenseToDelete.id);
          setExpenseToDelete(null);
      }
  };

  const handleEdit = (expense: Expense) => {
      navigate('/manual', { state: { expenseToEdit: expense } });
  };

  return (
    <div className="p-4 pb-24 min-h-full bg-slate-50">
      <header className="flex items-center justify-between mb-6 pt-2 sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm py-2">
         <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Historial</h1>
         <div className="h-10 w-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 border border-slate-100">
            <CalendarDays size={20} />
         </div>
      </header>

      {groupedExpenses.length === 0 && (
          <div className="text-center text-slate-400 mt-20">
              <p className="text-lg font-medium">No hay movimientos</p>
              <p className="text-sm">Tus gastos aparecerán aquí</p>
          </div>
      )}

      <div className="space-y-4">
        {groupedExpenses.map((group) => {
            const weekTotal = group.expenses.reduce((sum, e) => sum + e.amount, 0);
            const isCollapsed = collapsedWeeks[group.startDate];
            
            return (
                <div key={group.startDate} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                    {/* Header (Clickable for collapse) */}
                    <button 
                        onClick={() => toggleWeek(group.startDate)}
                        className="w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-100 transition-colors border-b border-slate-100/50"
                    >
                        <div className="flex flex-col items-start">
                            <span className="text-sm font-bold text-slate-700">
                                {getWeekRangeLabel(group.startDate)}
                            </span>
                            <span className="text-xs text-slate-400 font-medium mt-0.5">
                                Total: ${weekTotal.toLocaleString('es-AR')}
                            </span>
                        </div>
                        <div className="text-slate-400">
                            {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                        </div>
                    </button>

                    {/* Expenses List */}
                    {!isCollapsed && (
                        <div className="divide-y divide-slate-50">
                            {group.expenses.map(expense => {
                                const user = getUser(expense.userId);
                                const isUrl = user?.avatar?.startsWith('http');
                                const dayNum = format(parseISO(expense.date), 'd', { locale: es });
                                const dayName = format(parseISO(expense.date), 'EEE', { locale: es }); // Vie
                                
                                return (
                                <div 
                                    key={expense.id} 
                                    onClick={() => handleEdit(expense)}
                                    className="group relative p-4 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer active:scale-[0.99]"
                                >
                                    {/* Date Column (Left side for quick scan) */}
                                    <div className="flex flex-col items-center justify-center w-10 shrink-0">
                                        <span className="text-[10px] uppercase font-bold text-slate-400">{dayName}</span>
                                        <span className="text-lg font-bold text-slate-700 leading-none">{dayNum}</span>
                                    </div>

                                    {/* Category Icon */}
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-xl shrink-0">
                                        {getCategoryIcon(expense.categoryId)}
                                    </div>
                                    
                                    {/* Middle Content */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-bold text-slate-800 truncate">
                                                {getCategoryName(expense.categoryId)}
                                            </p>
                                            {/* User Avatar Mini */}
                                            {user && (
                                                <div className="w-4 h-4 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center text-[8px] border border-white">
                                                    {isUrl ? (
                                                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span>{user.avatar}</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 truncate mt-0.5 pr-2">
                                            {expense.description || 'Sin detalle'}
                                            {expense.installments && (
                                                <span className="ml-1 text-blue-600 font-semibold bg-blue-50 px-1.5 py-0.5 rounded text-[10px]">
                                                    {expense.installments.current}/{expense.installments.total}
                                                </span>
                                            )}
                                        </p>
                                    </div>

                                    {/* Amount & Actions */}
                                    <div className="shrink-0 flex flex-col items-end gap-1">
                                        <p className="text-sm font-bold text-slate-900">
                                            ${expense.amount.toLocaleString('es-AR')}
                                        </p>
                                        
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation(); // Prevent opening edit
                                                setExpenseToDelete(expense);
                                            }}
                                            className="p-1.5 -mr-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            )})}
                        </div>
                    )}
                </div>
            );
        })}
      </div>

       {/* Delete Confirmation Modal */}
       {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl scale-100">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-2">
                <AlertTriangle size={28} strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">¿Eliminar Gasto?</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed px-4">
                  Vas a eliminar <span className="font-semibold text-slate-800 block mt-1 text-base">{expenseToDelete.description || getCategoryName(expenseToDelete.categoryId)}</span>
                </p>
                
                {expenseToDelete.installments && (
                     <div className="mt-4 bg-amber-50 border border-amber-100 rounded-xl p-3 text-left">
                        <div className="flex items-start gap-3">
                             <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                             <span className="text-xs text-amber-900 font-medium leading-relaxed">
                                 <strong>Nota:</strong> Este gasto es la cuota {expenseToDelete.installments.current} de {expenseToDelete.installments.total}. 
                                 Al eliminarlo, solo borras este mes.
                             </span>
                        </div>
                     </div>
                )}
              </div>
              <div className="flex w-full gap-3 mt-4">
                <button 
                  onClick={() => setExpenseToDelete(null)}
                  className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-200"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
