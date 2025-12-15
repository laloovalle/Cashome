import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Plus, Loader2, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { expenses, categories, isLoading } = useAppContext();

  // --- Calculations ---
  
  const { currentTotal, trendPercentage, isPositiveTrend } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = lastMonthDate.getMonth();
    const lastYear = lastMonthDate.getFullYear();

    let thisMonthSum = 0;
    let lastMonthSum = 0;

    expenses.forEach(e => {
        const d = new Date(e.date);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
            thisMonthSum += e.amount;
        }
        if (d.getMonth() === lastMonth && d.getFullYear() === lastYear) {
            lastMonthSum += e.amount;
        }
    });

    let percent = 0;
    let isPositive = false; // "Positive" here means SPENDING MORE, which is usually bad, but visually we follow the math.
    
    if (lastMonthSum > 0) {
        percent = ((thisMonthSum - lastMonthSum) / lastMonthSum) * 100;
    } else if (thisMonthSum > 0) {
        percent = 100;
    }

    // In expense tracking: 
    // spending MORE (percent > 0) -> generally "bad" or just "up"
    // spending LESS (percent < 0) -> generally "good" or "down"
    
    return {
        currentTotal: thisMonthSum,
        trendPercentage: Math.abs(percent).toFixed(0),
        isPositiveTrend: percent > 0 
    };
  }, [expenses]);

  const recentActivity = useMemo(() => {
    return [...expenses]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 3);
  }, [expenses]);

  // --- Helpers ---

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'Varios';
  const getCategoryIcon = (id: string) => categories.find(c => c.id === id)?.icon || '🏷️';
  
  // Helper to generate soft background colors for icons based on index/random
  const getIconStyles = (index: number) => {
      const styles = [
          'bg-blue-50 text-blue-600',
          'bg-orange-50 text-orange-600',
          'bg-purple-50 text-purple-600',
          'bg-emerald-50 text-emerald-600',
          'bg-pink-50 text-pink-600',
      ];
      return styles[index % styles.length];
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center flex-col gap-4 text-slate-400">
        <Loader2 size={40} className="animate-spin text-emerald-500" />
        <p>Sincronizando...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-full px-6 pt-8 pb-4 bg-slate-50">
      
      {/* 1. Total Balance Card */}
      <div className="w-full mt-2 mb-8">
        <div className="flex flex-col items-center justify-center w-full p-8 bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <p className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-3">
            Total Este Mes
          </p>
          <h2 className="text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            ${formatCurrency(currentTotal)}
          </h2>
          
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${isPositiveTrend ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
            {isPositiveTrend ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <p className="text-xs font-bold">
              {trendPercentage}% vs mes anterior
            </p>
          </div>
        </div>
      </div>

      {/* 2. Action Buttons Grid */}
      <div className="grid grid-cols-2 gap-4 mb-10">
        <button 
          onClick={() => navigate('/manual')}
          className="group relative flex flex-col items-center justify-center h-40 rounded-[2rem] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all duration-300 active:scale-95"
        >
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-50 text-red-500 mb-3 group-hover:bg-red-500 group-hover:text-white transition-colors duration-300">
            <Plus size={32} strokeWidth={2.5} />
          </div>
          <span className="text-sm font-bold text-slate-700">Añadir Manual</span>
        </button>

        <button 
          onClick={() => navigate('/voice')}
          className="group relative flex flex-col items-center justify-center h-40 rounded-[2rem] bg-gradient-to-tr from-orange-500 to-red-500 shadow-[0_0_20px_rgba(255,59,48,0.35)] transition-all duration-300 active:scale-95 overflow-hidden"
        >
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-white/20 text-white mb-3 backdrop-blur-md">
              <Mic size={32} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold text-white">Grabación de Voz</span>
          </div>
        </button>
      </div>

      {/* 3. Recent Activity */}
      <div className="flex flex-col gap-5 mb-8">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xl font-bold text-slate-800 tracking-tight">Actividad Reciente</h3>
          <button 
            onClick={() => navigate('/list')}
            className="text-sm font-bold text-blue-500 hover:opacity-80 transition-opacity flex items-center gap-1"
          >
            Ver Todo <ArrowRight size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {recentActivity.length === 0 ? (
              <div className="p-6 text-center text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
                  Sin gastos recientes
              </div>
          ) : (
              recentActivity.map((expense, idx) => (
                <div key={expense.id} className="flex items-center justify-between p-4 bg-white rounded-3xl shadow-sm border border-transparent">
                    <div className="flex items-center gap-4">
                    <div className={`flex items-center justify-center w-12 h-12 rounded-full shrink-0 text-xl ${getIconStyles(idx)}`}>
                        {getCategoryIcon(expense.categoryId)}
                    </div>
                    <div className="flex flex-col">
                        <p className="text-base font-bold text-slate-800 line-clamp-1">
                            {expense.description || getCategoryName(expense.categoryId)}
                        </p>
                        <p className="text-xs font-bold text-slate-400">
                            {getCategoryName(expense.categoryId)}
                        </p>
                    </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0 ml-2">
                    <p className="text-base font-bold text-slate-800">-${formatCurrency(expense.amount)}</p>
                    <p className="text-xs text-slate-400 font-medium">
                        {format(new Date(expense.date), "d MMM", { locale: es })}
                    </p>
                    </div>
                </div>
              ))
          )}
        </div>
      </div>

    </div>
  );
};