import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, PieChart, Settings, History, Plus, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoading, configError } = useAppContext();
  const navigate = useNavigate();
  
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center w-12 h-full transition-colors ${
      isActive ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
    }`;

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans relative">
      {/* Config Error Banner */}
      {configError && (
        <div className="bg-amber-100 text-amber-900 px-4 py-3 flex items-start gap-2 text-sm border-b border-amber-200 sticky top-0 z-50">
           <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
           <span>{configError}</span>
        </div>
      )}

      {/* Top Status Bar (Loading only) */}
      {!configError && (
        <div className="h-1 bg-slate-50 sticky top-0 z-50">
          {isLoading && <div className="h-full bg-emerald-500 animate-pulse w-full"></div>}
        </div>
      )}

      {/* Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar pb-32 relative">
        {children}
      </main>

      {/* Bottom Floating Navigation */}
      <nav className="fixed bottom-6 left-4 right-4 z-40 max-w-md mx-auto">
        <div className="flex items-center justify-between bg-white/90 backdrop-blur-md rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/20 px-6 h-16 relative">
            
            {/* Left Items */}
            <NavLink to="/" className={linkClass}>
              <Home size={24} strokeWidth={2.5} />
            </NavLink>
            <NavLink to="/list" className={linkClass}>
              <History size={24} strokeWidth={2.5} />
            </NavLink>

            {/* Center Spacer for FAB */}
            <div className="w-12"></div>

            {/* Right Items */}
            <NavLink to="/reports" className={linkClass}>
              <PieChart size={24} strokeWidth={2.5} />
            </NavLink>
            <NavLink to="/settings" className={linkClass}>
              <Settings size={24} strokeWidth={2.5} />
            </NavLink>

            {/* Floating Action Button (Center) */}
            <button
                onClick={() => navigate('/manual')}
                className="absolute left-1/2 -translate-x-1/2 -top-6 w-14 h-14 bg-red-500 rounded-full text-white shadow-lg shadow-red-200 flex items-center justify-center border-4 border-slate-50 hover:scale-105 active:scale-95 transition-all"
            >
                <Plus size={32} strokeWidth={3} />
            </button>
        </div>
      </nav>
    </div>
  );
};