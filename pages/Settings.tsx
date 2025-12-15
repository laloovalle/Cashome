import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Tags, ChevronRight, Settings as SettingsIcon } from 'lucide-react';

export const Settings: React.FC = () => {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: 'Usuarios',
      subtitle: 'Gestionar perfiles de la familia',
      icon: <Users size={24} />,
      color: 'bg-blue-100 text-blue-600',
      path: '/users'
    },
    {
      title: 'Rubros',
      subtitle: 'Editar categorías y tipos de gastos',
      icon: <Tags size={24} />,
      color: 'bg-orange-100 text-orange-600',
      path: '/categories'
    }
  ];

  return (
    <div className="p-6 h-full bg-slate-50">
      <header className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400">
           <SettingsIcon size={20} />
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Configuración</h1>
      </header>

      <div className="space-y-4">
        {menuItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${item.color}`}>
                {item.icon}
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold text-slate-800">{item.title}</h3>
                <p className="text-xs text-slate-500 font-medium">{item.subtitle}</p>
              </div>
            </div>
            <ChevronRight size={20} className="text-slate-300" />
          </button>
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="text-xs text-slate-400">Versión 1.0.0</p>
        <p className="text-[10px] text-slate-300 mt-1">Hogar Simplificado</p>
      </div>
    </div>
  );
};