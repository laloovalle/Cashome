import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Trash2, Plus, Loader2, Pencil, X, Save, AlertTriangle } from 'lucide-react';
import { CategoryType, Category } from '../types';
import { suggestCategoryIcon } from '../services/geminiService';

export const Categories: React.FC = () => {
  const { categories, addCategory, updateCategory, deleteCategory, isLoading } = useAppContext();
  
  // Ref to scroll to top of component content
  const topRef = useRef<HTMLDivElement>(null);
  
  // State for Add/Edit Form
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // State for Delete Confirmation
  const [itemToDelete, setItemToDelete] = useState<Category | null>(null);
  
  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>(CategoryType.VARIABLE);
  const [icon, setIcon] = useState('🏷️');

  const resetForm = () => {
    setName('');
    setType(CategoryType.VARIABLE);
    setIcon('🏷️');
    setEditingId(null);
    setIsFormOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setIsFormOpen(true);
    // Use timeout to ensure rendering happened, then scroll into view
    setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setType(cat.type);
    setIcon(cat.icon);
    setIsFormOpen(true);
    // Ensure we scroll the container to show the form
    setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsProcessing(true);
    
    try {
      if (editingId) {
        // Update logic
        await updateCategory(editingId, name, type, icon);
      } else {
        // Add logic
        const generatedIcon = await suggestCategoryIcon(name);
        await addCategory(name, type, generatedIcon);
      }
      resetForm();
    } catch (e) {
      console.error(e);
      alert('Error al guardar');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const confirmDelete = async () => {
    if (itemToDelete) {
      await deleteCategory(itemToDelete.id);
      setItemToDelete(null);
    }
  };

  const getTypeColor = (type: CategoryType) => {
    switch (type) {
      case CategoryType.FIXED: return 'bg-blue-100 text-blue-700';
      case CategoryType.VARIABLE: return 'bg-orange-100 text-orange-700';
      case CategoryType.EVENTUAL: return 'bg-purple-100 text-purple-700';
    }
  };

  return (
    <div className="p-6 pb-24" ref={topRef}>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Rubros</h1>
        {!isFormOpen && (
          <button 
            onClick={openAdd}
            className="p-2 bg-emerald-100 text-emerald-700 rounded-full hover:bg-emerald-200 transition-colors shadow-sm"
          >
            <Plus size={24} />
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="mb-8 bg-white p-4 rounded-xl shadow-lg border border-emerald-100 animate-in fade-in slide-in-from-top-2">
          <div className="flex justify-between items-center mb-4">
             <h3 className="font-bold text-slate-700">
               {editingId ? 'Editar Rubro' : 'Nuevo Rubro'}
             </h3>
             <button onClick={resetForm} className="text-slate-400 hover:text-slate-600">
               <X size={20} />
             </button>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Nombre</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              placeholder="Ej: Gimnasio"
              disabled={isProcessing}
              autoFocus
            />
          </div>
          
          <div className="mb-6">
             <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Tipo</label>
             <div className="flex gap-2 flex-wrap">
               {Object.values(CategoryType).map(t => (
                 <button
                   key={t}
                   onClick={() => setType(t)}
                   disabled={isProcessing}
                   className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${type === t ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500'}`}
                 >
                   {t}
                 </button>
               ))}
             </div>
          </div>
          
          <button 
            onClick={handleSave}
            disabled={isProcessing || !name.trim()}
            className="w-full py-3 bg-emerald-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-emerald-700 transition-colors"
          >
            {isProcessing ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {editingId ? 'Guardando...' : 'Generando...'}
              </>
            ) : (
              <>
                <Save size={18} />
                {editingId ? 'Guardar Cambios' : 'Crear Rubro'}
              </>
            )}
          </button>
        </div>
      )}

      <div className="space-y-3">
        {categories.filter(c => !c.isArchived).map(cat => (
          <div key={cat.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between group">
             <div className="flex items-center gap-3">
               <div className={`w-10 h-10 flex items-center justify-center rounded-lg text-xl ${getTypeColor(cat.type)} bg-opacity-50`}>
                 {cat.icon || '🏷️'}
               </div>
               <div>
                 <div className="font-semibold text-slate-700">{cat.name}</div>
                 <div className="text-xs text-slate-400">{cat.type}</div>
               </div>
             </div>
             
             <div className="flex items-center gap-1">
               <button 
                 onClick={(e) => { e.stopPropagation(); openEdit(cat); }}
                 className="p-2 text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-all cursor-pointer"
               >
                 <Pencil size={18} />
               </button>
               <button 
                 onClick={(e) => { 
                    e.stopPropagation();
                    setItemToDelete(cat);
                 }}
                 className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all cursor-pointer"
               >
                 <Trash2 size={18} />
               </button>
             </div>
          </div>
        ))}

        {categories.length === 0 && !isLoading && (
          <div className="text-center text-slate-400 py-10">
            No hay rubros creados.
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-xs rounded-2xl p-6 shadow-2xl scale-100">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-500">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">¿Eliminar Rubro?</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Estás a punto de eliminar <span className="font-semibold text-slate-700">"{itemToDelete.name}"</span>. Esta acción no se puede deshacer.
                </p>
              </div>
              <div className="flex w-full gap-3 mt-2">
                <button 
                  onClick={() => setItemToDelete(null)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 bg-red-500 text-white font-medium rounded-xl hover:bg-red-600 transition-colors shadow-red-200 shadow-lg"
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