import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Trash2, Plus, AlertTriangle, Pencil, X, Save, Image, Smile, Loader2 } from 'lucide-react';
import { User } from '../types';

export const Users: React.FC = () => {
  const { users, addUser, updateUser, deleteUser } = useAppContext();
  
  // Ref to scroll to top
  const topRef = useRef<HTMLDivElement>(null);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [avatarType, setAvatarType] = useState<'emoji' | 'url'>('emoji');
  const [selectedEmoji, setSelectedEmoji] = useState('🙂');
  const [imageUrl, setImageUrl] = useState('');

  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const resetForm = () => {
    setName('');
    setAvatarType('emoji');
    setSelectedEmoji('🙂');
    setImageUrl('');
    setEditingId(null);
    setIsFormOpen(false);
    setIsSaving(false);
  };

  const openAdd = () => {
    resetForm();
    setIsFormOpen(true);
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const openEdit = (user: User) => {
    setEditingId(user.id);
    setName(user.name);
    
    // Check if avatar is a URL
    if (user.avatar.startsWith('http')) {
        setAvatarType('url');
        setImageUrl(user.avatar);
        setSelectedEmoji('🙂'); // default
    } else {
        setAvatarType('emoji');
        setSelectedEmoji(user.avatar);
        setImageUrl('');
    }
    
    setIsFormOpen(true);
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);

    const finalAvatar = avatarType === 'url' ? (imageUrl.trim() || '👤') : selectedEmoji;

    try {
        if (editingId) {
            await updateUser(editingId, name, finalAvatar);
        } else {
            await addUser(name, finalAvatar);
        }
        resetForm();
    } catch (error) {
        console.error(error);
        // Error is handled in context/alert, but we need to stop spinner
        setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (userToDelete) {
      await deleteUser(userToDelete.id);
      setUserToDelete(null);
    }
  };

  const avatars = [
    // Generic
    '🙂', '😎', '🤓', '🥳',
    // Men (Diverse tones)
    '👨', '👨🏻', '👨🏼', '👨🏽', '👨🏾', '👨🏿',
    '🧔', '🧔🏻', '🧔🏽', '🧔🏿',
    '👴', '👴🏻', '👴🏽', '👴🏿',
    // Women (Diverse tones)
    '👩', '👩🏻', '👩🏼', '👩🏽', '👩🏾', '👩🏿',
    '👵', '👵🏻', '👵🏽', '👵🏿',
    // Children
    '👶', '👶🏻', '👶🏿',
    '👦', '👦🏻', '👦🏿',
    '👧', '👧🏻', '👧🏿',
    // Fantasy/Animals
    '😺', '🐶', '🦊', '🦁', '🐸', '🦄', '🤖', '👽', '👻',
    // Objects
    '🏠', '🚗', '🎮', '⚽', '🎨'
  ];

  return (
    <div className="p-6 pb-24 h-full relative" ref={topRef}>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Usuarios</h1>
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
        <div className="mb-8 bg-white p-5 rounded-2xl shadow-lg border border-emerald-100 animate-in fade-in slide-in-from-top-2">
          <div className="flex justify-between items-center mb-4">
             <h3 className="font-bold text-slate-700">
               {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
             </h3>
             <button 
                onClick={resetForm} 
                disabled={isSaving}
                className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
             >
               <X size={20} />
             </button>
          </div>

          {/* Name Input */}
          <div className="mb-4">
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Nombre</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              placeholder="Ej: Juan"
              autoFocus
              disabled={isSaving}
            />
          </div>
          
          {/* Avatar Type Selector */}
          <div className="mb-4">
             <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Imagen de Perfil</label>
             <div className="flex p-1 bg-slate-100 rounded-lg mb-3">
                <button
                   onClick={() => setAvatarType('emoji')}
                   disabled={isSaving}
                   className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${avatarType === 'emoji' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
                >
                    <Smile size={16} /> Emoji
                </button>
                <button
                   onClick={() => setAvatarType('url')}
                   disabled={isSaving}
                   className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${avatarType === 'url' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
                >
                    <Image size={16} /> Link / URL
                </button>
             </div>

             {/* Emoji Picker */}
             {avatarType === 'emoji' && (
                <div className="flex gap-2 flex-wrap pb-2 justify-center max-h-40 overflow-y-auto">
                    {avatars.map((a, idx) => (
                        <button 
                        key={`${a}-${idx}`}
                        onClick={() => setSelectedEmoji(a)}
                        disabled={isSaving}
                        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xl transition-all ${selectedEmoji === a ? 'bg-emerald-100 ring-2 ring-emerald-500' : 'bg-slate-50 hover:bg-slate-100'}`}
                        >
                        {a}
                        </button>
                    ))}
                </div>
             )}

             {/* URL Input */}
             {avatarType === 'url' && (
                 <div className="space-y-3">
                     <input 
                        type="url" 
                        value={imageUrl} 
                        onChange={(e) => setImageUrl(e.target.value)} 
                        className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="https://ejemplo.com/foto.jpg"
                        disabled={isSaving}
                     />
                     {imageUrl && (
                         <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg">
                             <div className="w-10 h-10 rounded-full bg-white border border-slate-200 overflow-hidden shrink-0">
                                 <img src={imageUrl} alt="Vista previa" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                             </div>
                             <span className="text-xs text-slate-500">Vista previa</span>
                         </div>
                     )}
                 </div>
             )}
          </div>

          <button 
            onClick={handleSave}
            disabled={!name.trim() || isSaving}
            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            {isSaving ? (
                <>
                    <Loader2 size={18} className="animate-spin" />
                    Guardando...
                </>
            ) : (
                <>
                    <Save size={18} />
                    {editingId ? 'Guardar Cambios' : 'Crear Usuario'}
                </>
            )}
          </button>
        </div>
      )}

      {/* User List */}
      <div className="grid grid-cols-2 gap-4">
        {users.map(user => {
            const isUrl = user.avatar.startsWith('http');
            return (
                <div key={user.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-3 relative group">
                    <div className="w-20 h-20 rounded-full bg-slate-50 border-2 border-slate-100 flex items-center justify-center text-4xl overflow-hidden shadow-inner">
                        {isUrl ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                            <span>{user.avatar}</span>
                        )}
                    </div>
                    <div className="font-semibold text-slate-700 text-center truncate w-full px-2">{user.name}</div>
                    
                    {/* Actions Overlay */}
                    <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button 
                            onClick={() => openEdit(user)}
                            disabled={isFormOpen && isSaving}
                            className="p-1.5 bg-white text-slate-400 hover:text-emerald-600 rounded-full shadow-sm border border-slate-100 disabled:opacity-50"
                        >
                            <Pencil size={14} />
                        </button>
                        {users.length > 1 && (
                            <button 
                                onClick={() => setUserToDelete(user)}
                                disabled={isFormOpen && isSaving}
                                className="p-1.5 bg-white text-slate-400 hover:text-red-500 rounded-full shadow-sm border border-slate-100 disabled:opacity-50"
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                </div>
            );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-xs rounded-2xl p-6 shadow-2xl scale-100">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-500">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">¿Eliminar Usuario?</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Estás a punto de eliminar a <span className="font-semibold text-slate-700">"{userToDelete.name}"</span>.
                </p>
              </div>
              <div className="flex w-full gap-3 mt-2">
                <button 
                  onClick={() => setUserToDelete(null)}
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