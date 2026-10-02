import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Calendar,
  Layers,
  Repeat,
  DollarSign,
  FileText,
  Check,
  Smile,
  Trash2,
  Tag,
  Info,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Expense, ExpenseCategory, PaymentMethod, ExpenseType } from '../types';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  CATEGORY_COLORS,
  formatBRL,
  ACCOUNT_ICONS,
} from '../lib/constants';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMonthKey: string; // YYYY-MM
  onSaveSingle: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onSaveInstallment: (params: {
    title: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    totalAmount: number;
    installmentAmount: number;
    installmentsCount: number;
    firstDueDate: string;
    firstPaid: boolean;
    notes?: string;
    icon?: string;
    iconBg?: string;
  }) => void;
  onSaveRecurring: (params: {
    title: string;
    amount: number;
    dueDay: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    notes?: string;
    icon?: string;
    iconBg?: string;
  }) => void;
  editingExpense?: Expense | null;
  onUpdateExpense?: (expense: Expense) => void;
  onDeleteExpense?: (id: string) => void;
}

// Robust helper to parse Brazilian currency input (e.g. "150,50", "150.50", "1.500,00", "250")
function parseCurrencyNumber(val: string | number): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  let s = String(val).trim().replace(/[R$\s]/g, '');
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const num = parseFloat(s);
  return isNaN(num) ? 0 : num;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  currentMonthKey,
  onSaveSingle,
  onSaveInstallment,
  onSaveRecurring,
  editingExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const [tab, setTab] = useState<ExpenseType>('single');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Form Fields
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Outros');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'pending' | 'paid'>('pending');

  // Small Image / Icon state
  const [selectedIcon, setSelectedIcon] = useState<string>('🏠');
  const [selectedIconBg, setSelectedIconBg] = useState<string>('bg-blue-100 text-blue-800');
  const [iconFilter, setIconFilter] = useState<'all' | 'essential' | 'services' | 'lifestyle'>('all');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const filteredIcons = ACCOUNT_ICONS.filter((item) => {
    if (iconFilter === 'essential') {
      return ['moradia', 'luz_lampada', 'agua', 'alimentacao', 'saude', 'medico', 'filhos'].includes(item.id);
    }
    if (iconFilter === 'services') {
      return ['cartao', 'servicos', 'wifi', 'celular', 'boleto', 'banco', 'tv_assinatura', 'seguro', 'trabalho'].includes(item.id);
    }
    if (iconFilter === 'lifestyle') {
      return ['transporte', 'gasolina', 'onibus', 'delivery', 'compras', 'lazer', 'games', 'pet', 'academia', 'viagem', 'cafe', 'roupas', 'beleza', 'festa', 'churrasco', 'reforma', 'limpeza'].includes(item.id);
    }
    return true;
  });

  // Installment Specific Fields (when creating new)
  const [installmentsCount, setInstallmentsCount] = useState<number>(3);
  const [installmentCalcMode, setInstallmentCalcMode] = useState<'total' | 'installment'>('total');
  const [installmentTotalAmount, setInstallmentTotalAmount] = useState('');
  const [installmentPerMonthAmount, setInstallmentPerMonthAmount] = useState('');
  const [firstPaid, setFirstPaid] = useState(false);

  // Recurring Specific Fields
  const [recurringDueDay, setRecurringDueDay] = useState<number>(10);

  // Initialize dates and default values
  useEffect(() => {
    if (!isOpen) return;

    if (editingExpense) {
      setConfirmDelete(false);
      setShowIconPicker(false);
      setTab(editingExpense.type);

      // Clean title if it contains legacy (X/Y)
      const cleanDesc = editingExpense.description.replace(/\s*\(\d+\/\d+\)\s*$/, '').trim();
      setDescription(cleanDesc || editingExpense.description);

      // Format amount with 2 decimals or standard string
      setAmount(String(editingExpense.amount));
      setDueDate(editingExpense.dueDate);
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setNotes(editingExpense.notes || '');
      setStatus(editingExpense.status);

      if (editingExpense.icon) {
        setSelectedIcon(editingExpense.icon);
        setSelectedIconBg(editingExpense.iconBg || 'bg-purple-100 text-purple-800');
      } else {
        const match =
          ACCOUNT_ICONS.find((i) => i.categoryDefault === editingExpense.category) ||
          ACCOUNT_ICONS[0];
        setSelectedIcon(match.emoji);
        setSelectedIconBg(match.bg);
      }
    } else {
      const today = new Date();
      const currentDay = String(today.getDate()).padStart(2, '0');
      const defaultDate = `${currentMonthKey}-${currentDay}`;

      setConfirmDelete(false);
      setShowIconPicker(false);
      setTab('single');
      setDescription('');
      setAmount('');
      setDueDate(defaultDate);
      setCategory('Moradia');
      setPaymentMethod('PIX');
      setNotes('');
      setStatus('pending');

      const defaultMatch =
        ACCOUNT_ICONS.find((i) => i.categoryDefault === 'Moradia') || ACCOUNT_ICONS[0];
      setSelectedIcon(defaultMatch.emoji);
      setSelectedIconBg(defaultMatch.bg);

      setInstallmentsCount(3);
      setInstallmentCalcMode('total');
      setInstallmentTotalAmount('');
      setInstallmentPerMonthAmount('');
      setFirstPaid(false);
      setRecurringDueDay(today.getDate());
    }
  }, [isOpen, editingExpense, currentMonthKey]);

  // When category changes in creation mode, auto-select default matching icon
  const handleCategoryChange = (newCat: ExpenseCategory) => {
    setCategory(newCat);
    if (!editingExpense) {
      const match = ACCOUNT_ICONS.find((i) => i.categoryDefault === newCat);
      if (match) {
        setSelectedIcon(match.emoji);
        setSelectedIconBg(match.bg);
      }
    }
  };

  // Installment calculations for new installment purchase
  const handleTotalAmountChange = (valStr: string) => {
    setInstallmentTotalAmount(valStr);
    const total = parseCurrencyNumber(valStr);
    if (total > 0 && installmentsCount > 0) {
      const perMonth = (total / installmentsCount).toFixed(2);
      setInstallmentPerMonthAmount(perMonth);
    } else {
      setInstallmentPerMonthAmount('');
    }
  };

  const handlePerMonthAmountChange = (valStr: string) => {
    setInstallmentPerMonthAmount(valStr);
    const perMonth = parseCurrencyNumber(valStr);
    if (perMonth > 0 && installmentsCount > 0) {
      const total = (perMonth * installmentsCount).toFixed(2);
      setInstallmentTotalAmount(total);
    } else {
      setInstallmentTotalAmount('');
    }
  };

  const handleInstallmentsCountChange = (count: number) => {
    const safeCount = Math.max(2, Math.min(48, count));
    setInstallmentsCount(safeCount);

    if (installmentCalcMode === 'total') {
      const total = parseCurrencyNumber(installmentTotalAmount);
      if (total > 0) {
        setInstallmentPerMonthAmount((total / safeCount).toFixed(2));
      }
    } else {
      const perMonth = parseCurrencyNumber(installmentPerMonthAmount);
      if (perMonth > 0) {
        setInstallmentTotalAmount((perMonth * safeCount).toFixed(2));
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. EDIT MODE: Save changes directly to existing expense
    if (editingExpense && onUpdateExpense) {
      const parsedAmount = parseCurrencyNumber(amount);
      if (parsedAmount <= 0) {
        alert('Por favor, informe um valor válido maior que zero.');
        return;
      }

      if (!description.trim()) {
        alert('Por favor, informe o nome ou descrição da conta.');
        return;
      }

      if (!dueDate) {
        alert('Por favor, informe a data de vencimento.');
        return;
      }

      const updatedExp: Expense = {
        ...editingExpense,
        description: description.trim(),
        amount: parsedAmount,
        dueDate,
        monthKey: dueDate.substring(0, 7),
        category,
        paymentMethod,
        notes: notes.trim(),
        status,
        paidAt: status === 'paid' ? (editingExpense.paidAt || new Date().toISOString().split('T')[0]) : null,
        icon: selectedIcon,
        iconBg: selectedIconBg,
        updatedAt: new Date().toISOString(),
      };

      onUpdateExpense(updatedExp);
      onClose();
      return;
    }

    // 2. CREATION MODE: Single Expense
    if (tab === 'single') {
      const parsedAmount = parseCurrencyNumber(amount);
      if (parsedAmount <= 0) {
        alert('Por favor, informe um valor válido maior que zero.');
        return;
      }

      if (!description.trim()) {
        alert('Por favor, informe o nome da conta.');
        return;
      }

      onSaveSingle({
        description: description.trim(),
        amount: parsedAmount,
        dueDate,
        monthKey: dueDate.substring(0, 7),
        category,
        paymentMethod,
        status,
        paidAt: status === 'paid' ? new Date().toISOString().split('T')[0] : null,
        type: 'single',
        icon: selectedIcon,
        iconBg: selectedIconBg,
        notes: notes.trim(),
      });
      onClose();
      return;
    }

    // 3. CREATION MODE: Installment Purchase
    if (tab === 'installment') {
      const total = parseCurrencyNumber(installmentTotalAmount);
      const perMonth = parseCurrencyNumber(installmentPerMonthAmount);
      if (total <= 0 || perMonth <= 0) {
        alert('Por favor, informe o valor total ou das parcelas.');
        return;
      }

      if (!description.trim()) {
        alert('Por favor, informe o nome da compra parcelada.');
        return;
      }

      onSaveInstallment({
        title: description.trim(),
        category,
        paymentMethod,
        totalAmount: total,
        installmentAmount: perMonth,
        installmentsCount,
        firstDueDate: dueDate,
        firstPaid,
        notes: notes.trim(),
        icon: selectedIcon,
        iconBg: selectedIconBg,
      });
      onClose();
      return;
    }

    // 4. CREATION MODE: Recurring Account
    if (tab === 'recurring') {
      const parsedAmount = parseCurrencyNumber(amount);
      if (parsedAmount <= 0) {
        alert('Por favor, informe o valor estimado da conta fixa.');
        return;
      }

      if (!description.trim()) {
        alert('Por favor, informe o nome da conta fixa.');
        return;
      }

      onSaveRecurring({
        title: description.trim(),
        amount: parsedAmount,
        dueDay: recurringDueDay,
        category,
        paymentMethod,
        notes: notes.trim(),
        icon: selectedIcon,
        iconBg: selectedIconBg,
      });
      onClose();
      return;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl ${selectedIconBg} flex items-center justify-center text-xl shadow-sm shrink-0`}
            >
              {selectedIcon}
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>{editingExpense ? 'Editar Dívida / Conta' : 'Nova Conta / Dívida'}</span>
                {editingExpense && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6332ec]/20 text-purple-300 border border-purple-500/30">
                    Modo Edição
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                {editingExpense
                  ? 'Altere o nome, valor, vencimento ou status desta dívida'
                  : 'Cadastre contas avulsas, compras parceladas ou fixas mensais'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection (Only shown when CREATING new) */}
        {!editingExpense && (
          <div className="flex border-b border-slate-800 bg-slate-950/40 p-1.5 gap-1.5 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setTab('single')}
              className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                tab === 'single'
                  ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Conta Única</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('installment')}
              className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                tab === 'installment'
                  ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Compra Parcelada</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('recurring')}
              className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                tab === 'recurring'
                  ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Repeat className="w-4 h-4 shrink-0" />
              <span>Fixa Mensal</span>
            </button>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1">
          {/* Informational Banner if editing installment or recurring */}
          {editingExpense?.type === 'installment' && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-purple-950/40 border border-purple-800/40 text-xs text-purple-200">
              <Layers className="w-4 h-4 text-purple-400 shrink-0" />
              <span>
                Esta dívida faz parte de uma compra parcelada. Ao salvar, os dados serão sincronizados com as demais parcelas.
              </span>
            </div>
          )}

          {/* 1. SEÇÃO: IDENTIFICAÇÃO (Nome e Ícone) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300">
                Nome da Dívida / Conta *
              </label>
              <button
                type="button"
                onClick={() => setShowIconPicker(!showIconPicker)}
                className="text-[11px] text-[#6332ec] hover:text-purple-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>{showIconPicker ? 'Fechar ícones ▲' : 'Trocar ícone ▼'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Icon button */}
              <button
                type="button"
                onClick={() => setShowIconPicker(!showIconPicker)}
                className={`w-11 h-11 rounded-2xl ${selectedIconBg} flex items-center justify-center text-2xl shrink-0 shadow-sm border border-slate-700 hover:scale-105 transition-transform cursor-pointer`}
                title="Toque para mudar o ícone"
              >
                {selectedIcon}
              </button>

              {/* Description Input */}
              <input
                type="text"
                required
                placeholder="Ex: Mercado, Aluguel, Cartão Nubank..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex-1 bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
              />
            </div>

            {/* Icon Picker Accordion */}
            {showIconPicker && (
              <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2 animate-in fade-in duration-150">
                {/* Filter tags */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setIconFilter('all')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      iconFilter === 'all' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Todos ({ACCOUNT_ICONS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('essential')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      iconFilter === 'essential' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Essenciais
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('services')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      iconFilter === 'services' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Boletos & Contas
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('lifestyle')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      iconFilter === 'lifestyle' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Dia a Dia
                  </button>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {filteredIcons.map((item) => {
                    const isSelected = selectedIcon === item.emoji;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedIcon(item.emoji);
                          setSelectedIconBg(item.bg);
                          setShowIconPicker(false);
                        }}
                        className={`p-2 rounded-xl text-xl flex items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? `${item.bg} ring-2 ring-[#6332ec] scale-110 shadow-md`
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-300'
                        }`}
                        title={item.label}
                      >
                        {item.emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. SEÇÃO: VALOR E VENCIMENTO */}
          {/* If creating new installment purchase */}
          {!editingExpense && tab === 'installment' ? (
            <div className="space-y-3 p-3.5 rounded-2xl bg-slate-950/60 border border-purple-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-400" />
                  Divisão de Parcelas
                </span>
                <div className="flex items-center gap-1 text-[10px] bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('total')}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      installmentCalcMode === 'total' ? 'bg-[#6332ec] text-white' : 'text-slate-400'
                    }`}
                  >
                    Valor Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('installment')}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      installmentCalcMode === 'installment' ? 'bg-[#6332ec] text-white' : 'text-slate-400'
                    }`}
                  >
                    Por Parcela
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    Nº de Parcelas (Qualquer quantidade) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={2}
                      step={1}
                      required
                      placeholder="Ex: 2, 7, 12, 24..."
                      value={installmentsCount || ''}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        handleInstallmentsCountChange(isNaN(val) ? 0 : val);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none focus:border-[#6332ec]"
                    />
                    <span className="absolute right-3 top-2 text-xs font-bold text-purple-300 pointer-events-none">
                      {installmentsCount}x vezes
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    {installmentCalcMode === 'total' ? 'Valor Total da Compra *' : 'Valor de Cada Parcela *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2.5 text-slate-400 text-xs font-bold">R$</span>
                    {installmentCalcMode === 'total' ? (
                      <input
                        type="text"
                        required
                        placeholder="0,00"
                        value={installmentTotalAmount}
                        onChange={(e) => handleTotalAmountChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-7 pr-2 py-2 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec]"
                      />
                    ) : (
                      <input
                        type="text"
                        required
                        placeholder="0,00"
                        value={installmentPerMonthAmount}
                        onChange={(e) => handlePerMonthAmountChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-7 pr-2 py-2 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Count Presets */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[10px] text-slate-400 font-semibold mr-1 shrink-0">Atalhos:</span>
                {[2, 3, 4, 5, 6, 7, 8, 10, 12, 18, 24, 36, 48].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleInstallmentsCountChange(num)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer shrink-0 ${
                      installmentsCount === num
                        ? 'bg-[#6332ec] text-white shadow-xs'
                        : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {num}x
                  </button>
                ))}
              </div>

              {/* Summary */}
              <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20 text-xs text-purple-200 flex items-center justify-between font-medium">
                <div>
                  <span className="text-slate-400">Distribuição: </span>
                  <span className="font-bold text-white">
                    {installmentsCount}x de R$ {parseCurrencyNumber(installmentPerMonthAmount).toFixed(2)}
                  </span>
                </div>
                <div className="font-black text-purple-300">
                  Total: R$ {parseCurrencyNumber(installmentTotalAmount).toFixed(2)}
                </div>
              </div>

              {/* First Paid Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 text-xs pt-1">
                <input
                  type="checkbox"
                  checked={firstPaid}
                  onChange={(e) => setFirstPaid(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-[#6332ec] focus:ring-0 w-4 h-4 cursor-pointer"
                />
                <span>Marcar 1ª parcela como já paga hoje</span>
              </label>
            </div>
          ) : (
            /* Standard Amount and Due Date inputs */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold text-xs mb-1">
                  Valor da Dívida (R$) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-bold">R$</span>
                  <input
                    type="text"
                    required
                    placeholder="0,00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl pl-9 pr-3 py-2.5 text-base sm:text-sm font-black text-white placeholder-slate-500 focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold text-xs mb-1">
                  Data de Vencimento *
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-base sm:text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3. SEÇÃO: FORMA DE PAGAMENTO & CATEGORIA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold text-xs mb-1">
                Forma de Pagamento *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-bold text-xs mb-1">
                Categoria Principal *
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as ExpenseCategory)}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. SEÇÃO: STATUS DA CONTA (Pendente vs Pago) */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-slate-300 font-bold text-xs">
              Situação do Pagamento *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('pending')}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  status === 'pending'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md shadow-amber-500/10'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Clock className="w-4 h-4 text-amber-400" />
                <span>⏳ Pendente (A Pagar)</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('paid')}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  status === 'paid'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>✅ Quitado (Pago)</span>
              </button>
            </div>
          </div>

          {/* 5. SEÇÃO: OBSERVAÇÕES */}
          <div>
            <label className="block text-slate-300 font-bold text-xs mb-1">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              placeholder="Código de barras, chave Pix, anotações..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800 sticky bottom-0 bg-slate-900 pb-1">
            {editingExpense && onDeleteExpense ? (
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) {
                    onDeleteExpense(editingExpense.id);
                    onClose();
                  } else {
                    setConfirmDelete(true);
                  }
                }}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                  confirmDelete
                    ? 'bg-rose-600 text-white animate-pulse shadow-md shadow-rose-600/30'
                    : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30'
                }`}
                title="Excluir esta dívida definitivamente"
              >
                <Trash2 className="w-4 h-4" />
                <span>{confirmDelete ? 'Confirmar Exclusão?' : 'Excluir Dívida'}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-[#6332ec] hover:bg-[#5225d3] text-white font-black text-xs transition-all shadow-md shadow-purple-600/30 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{editingExpense ? 'Salvar Alterações' : 'Cadastrar Dívida'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
