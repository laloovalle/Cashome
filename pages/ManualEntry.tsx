import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Save, Calendar, User as UserIcon, Loader2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PaymentMethod, ParsedExpenseData, Expense } from '../types';
import { PAYMENT_METHODS } from '../constants';

export const ManualEntry: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { categories, users, addExpense, updateExpense, addInstallmentExpense } = useAppContext();

  // State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>(''); // formatted string
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [userId, setUserId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  
  // Saving State
  const [isSaving, setIsSaving] = useState(false);
  
  // Installments logic (Disable if editing existing)
  const [isInstallments, setIsInstallments] = useState(false);
  const [months, setMonths] = useState(1);

  // Helper to format string with dots for thousands and comma for decimal
  const formatAsCurrency = (val: string | number) => {
    if (val === '' || val === undefined || val === null) return '';
    
    // If it's a number, convert to our string format
    if (typeof val === 'number') {
        return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(val);
    }

    // Cleaning: keep only digits and comma
    let clean = val.replace(/[^0-9,]/g, '');
    
    // Handle multiple commas: keep first
    const parts = clean.split(',');
    if (parts.length > 2) {
       clean = parts[0] + ',' + parts.slice(1).join('');
    }
    
    const [int, dec] = clean.split(',');
    
    // Remove leading zeros from integer part
    let formattedInt = int.replace(/^0+/, '');
    if (formattedInt === '' && parts.length > 1) formattedInt = '0'; // Allow 0,xx
    
    // Add thousands separators
    formattedInt = formattedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    if (clean.includes(',')) {
        return `${formattedInt},${dec || ''}`;
    }
    return formattedInt;
  };

  const parseCurrency = (val: string): number => {
      if (!val) return 0;
      // Remove dots, replace comma with dot
      const clean = val.replace(/\./g, '').replace(',', '.');
      return parseFloat(clean);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setAmount(formatAsCurrency(e.target.value));
  };

  // Load Data
  useEffect(() => {
    // 1. From Voice Entry
    if (location.state?.prefill) {
      const data = location.state.prefill as ParsedExpenseData;
      if (data.amount) setAmount(formatAsCurrency(data.amount));
      if (data.description) setDescription(data.description);
      if (data.transcription && !data.description) setDescription(data.transcription);
      if (data.paymentMethod) setPaymentMethod(data.paymentMethod);
      
      if (data.categoryName) {
        const match = categories.find(c => 
          c.name.toLowerCase().includes(data.categoryName!.toLowerCase()) ||
          data.categoryName!.toLowerCase().includes(c.name.toLowerCase())
        );
        if (match) setCategoryId(match.id);
      }
    }

    // 2. From Edit Button (Expense List)
    if (location.state?.expenseToEdit) {
        const exp = location.state.expenseToEdit as Expense;
        setEditingId(exp.id);
        setAmount(formatAsCurrency(exp.amount));
        setDescription(exp.description);
        setCategoryId(exp.categoryId);
        setUserId(exp.userId);
        setDate(exp.date);
        setPaymentMethod(exp.paymentMethod);
    }
  }, [location.state, categories]);

  const handleSubmit = async () => {
    if (isSaving) return;

    const numAmount = parseCurrency(amount);
    if (!numAmount || !categoryId || !userId) return;

    setIsSaving(true);

    const baseData = {
      amount: numAmount,
      categoryId,
      userId,
      description,
      date,
      paymentMethod,
    };

    try {
        if (editingId) {
            // UPDATE
            await updateExpense(editingId, baseData);
        } else {
            // CREATE
            if (isInstallments && months > 1) {
                await addInstallmentExpense(baseData, months);
            } else {
                await addExpense(baseData);
            }
        }
        
        // Success
        navigate(-1);
    } catch (e) {
        console.error("Error saving from UI:", e);
        // Even if error, we probably want to let user go back if it was an optimistic update failure
        // But if it was a critical error caught here, we stop spinning
        setIsSaving(false);
    }
  };

  const isFormValid = parseCurrency(amount) > 0 && categoryId !== '' && userId !== '';

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <header className="flex items-center p-4 bg-white border-b border-slate-200 sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-slate-600">
          <ArrowLeft size={24} />
        </button>
        <h1 className="ml-2 text-lg font-semibold text-slate-800">
            {editingId ? 'Editar Gasto' : 'Cargar Gasto'}
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        
        {/* Amount */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Monto</label>
          <div className="relative">
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-3xl font-bold text-slate-400">$</span>
            <input
              type="tel" 
              inputMode="decimal"
              value={amount}
              onChange={handleAmountChange}
              placeholder="0"
              className="w-full bg-transparent text-5xl font-bold text-slate-800 pl-8 focus:outline-none placeholder:text-slate-300"
              autoFocus={!location.state?.prefill && !editingId}
              disabled={isSaving}
            />
          </div>
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Rubro</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={isSaving}
            className="w-full p-4 bg-white border border-slate-200 rounded-xl text-lg text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 appearance-none"
          >
            <option value="" disabled>Seleccionar Rubro</option>
            {categories.filter(c => !c.isArchived).map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Descripción</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej: Supermercado"
            disabled={isSaving}
            className="w-full p-4 bg-white border border-slate-200 rounded-xl text-lg text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        {/* Date & User Row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
             <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Fecha</label>
             <div className="relative">
               <Calendar size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
               <input
                 type="date"
                 value={date}
                 onChange={(e) => setDate(e.target.value)}
                 disabled={isSaving}
                 className="w-full p-3 pl-10 bg-white border border-slate-200 rounded-xl text-base text-slate-800 focus:outline-none"
               />
             </div>
          </div>
          
          <div className="space-y-2">
             <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Quién</label>
             <div className="relative">
               <UserIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
               <select
                 value={userId}
                 onChange={(e) => setUserId(e.target.value)}
                 disabled={isSaving}
                 className={`w-full p-3 pl-10 bg-white border border-slate-200 rounded-xl text-base appearance-none focus:outline-none ${userId ? 'text-slate-800' : 'text-slate-400'}`}
               >
                 <option value="" disabled>Elegir...</option>
                 {users.map(u => (
                   <option key={u.id} value={u.id}>{u.name}</option>
                 ))}
               </select>
             </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="space-y-2">
           <label className="block text-sm font-medium text-slate-500 uppercase tracking-wider">Método de Pago</label>
           <div className="grid grid-cols-2 gap-2">
             {PAYMENT_METHODS.map(method => (
               <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                disabled={isSaving}
                className={`p-3 rounded-xl text-sm font-medium transition-colors ${
                  paymentMethod === method 
                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200 border'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
               >
                 {method}
               </button>
             ))}
           </div>
        </div>

        {/* Installments Toggle (Hidden when editing to prevent partial update complexity) */}
        {!editingId && (
            <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
                <span className="text-slate-700 font-medium">¿Es en cuotas?</span>
                <input 
                    type="checkbox" 
                    checked={isInstallments}
                    onChange={(e) => setIsInstallments(e.target.checked)}
                    disabled={isSaving}
                    className="w-6 h-6 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                />
            </div>
            
            {isInstallments && (
                <div className="p-4 bg-emerald-50 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between">
                    <span className="text-sm text-emerald-800">Cantidad de cuotas:</span>
                    <span className="font-bold text-emerald-900 text-lg">{months}</span>
                </div>
                <input 
                    type="range" 
                    min="2" 
                    max="24" 
                    value={months}
                    onChange={(e) => setMonths(parseInt(e.target.value))}
                    disabled={isSaving}
                    className="w-full accent-emerald-600"
                />
                <p className="text-xs text-emerald-600">
                    Se crearán {months} gastos mensuales de ${(parseCurrency(amount) / months).toLocaleString('es-AR', { style: 'decimal', maximumFractionDigits: 2 })}.
                </p>
                </div>
            )}
            </div>
        )}

        {/* Spacer for bottom button */}
        <div className="h-20"></div>
      </div>

      {/* Sticky Save Button */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200">
        <button
          onClick={handleSubmit}
          disabled={!isFormValid || isSaving}
          className={`w-full flex items-center justify-center gap-2 p-4 rounded-xl font-bold text-lg transition-all ${
            isFormValid 
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-[0.98]' 
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {isSaving ? (
            <>
                <Loader2 size={20} className="animate-spin" />
                Guardando...
            </>
          ) : (
            <>
                <Save size={20} />
                {editingId ? 'Actualizar Gasto' : 'Guardar Gasto'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};