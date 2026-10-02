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

  // Installment Specific Fields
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
      setTab(editingExpense.type);
      setDescription(editingExpense.description);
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

  // When category changes, auto-select matching icon as a convenient default
  const handleCategoryChange = (newCat: ExpenseCategory) => {
    setCategory(newCat);
    const match = ACCOUNT_ICONS.find((i) => i.categoryDefault === newCat);
    if (match) {
      setSelectedIcon(match.emoji);
      setSelectedIconBg(match.bg);
    }
  };

  // Installment calculations
  const handleTotalAmountChange = (valStr: string) => {
    setInstallmentTotalAmount(valStr);
    const total = parseFloat(valStr.replace(',', '.'));
    if (!isNaN(total) && total > 0 && installmentsCount > 0) {
      const perMonth = (total / installmentsCount).toFixed(2);
      setInstallmentPerMonthAmount(perMonth);
    } else {
      setInstallmentPerMonthAmount('');
    }
  };

  const handlePerMonthAmountChange = (valStr: string) => {
    setInstallmentPerMonthAmount(valStr);
    const perMonth = parseFloat(valStr.replace(',', '.'));
    if (!isNaN(perMonth) && perMonth > 0 && installmentsCount > 0) {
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
      const total = parseFloat(installmentTotalAmount.replace(',', '.'));
      if (!isNaN(total) && total > 0) {
        setInstallmentPerMonthAmount((total / safeCount).toFixed(2));
      }
    } else {
      const perMonth = parseFloat(installmentPerMonthAmount.replace(',', '.'));
      if (!isNaN(perMonth) && perMonth > 0) {
        setInstallmentTotalAmount((perMonth * safeCount).toFixed(2));
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingExpense && onUpdateExpense) {
      const parsedAmount = parseFloat(amount.replace(',', '.'));
      if (isNaN(parsedAmount) || parsedAmount <= 0) return;

      onUpdateExpense({
        ...editingExpense,
        description: description.trim(),
        amount: parsedAmount,
        dueDate,
        monthKey: dueDate.substring(0, 7),
        category,
        paymentMethod,
        notes: notes.trim(),
        status,
        icon: selectedIcon,
        iconBg: selectedIconBg,
        updatedAt: new Date().toISOString(),
      });
      onClose();
      return;
    }

    if (tab === 'single') {
      const parsedAmount = parseFloat(amount.replace(',', '.'));
      if (isNaN(parsedAmount) || parsedAmount <= 0) return;

      onSaveSingle({
        description: description.trim(),
        amount: parsedAmount,
        dueDate,
        monthKey: dueDate.substring(0, 7),
        category,
        paymentMethod,
        status,
        paidAt: status === 'paid' ? new Date().toISOString() : null,
        type: 'single',
        icon: selectedIcon,
        iconBg: selectedIconBg,
        notes: notes.trim(),
      });
    } else if (tab === 'installment') {
      const total = parseFloat(installmentTotalAmount.replace(',', '.'));
      const perMonth = parseFloat(installmentPerMonthAmount.replace(',', '.'));
      if (isNaN(total) || total <= 0 || isNaN(perMonth) || perMonth <= 0) return;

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
    } else if (tab === 'recurring') {
      const parsedAmount = parseFloat(amount.replace(',', '.'));
      if (isNaN(parsedAmount) || parsedAmount <= 0) return;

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
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
        {/* Header - Sticky */}
        <div className="flex items-center justify-between px-3.5 sm:px-4 py-3 border-b border-slate-800 bg-slate-900 shrink-0">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              {editingExpense ? 'Editar Dívida / Conta' : 'Nova Despesa'}
            </h3>
            <p className="text-[11px] text-slate-400">
              {editingExpense
                ? 'Altere o nome, valor, data de vencimento ou exclua esta dívida'
                : 'Cadastre contas avulsas, compras parceladas ou fixas'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        {!editingExpense && (
          <div className="flex border-b border-slate-800 bg-slate-950/50 p-1.5 gap-1 text-xs font-semibold shrink-0">
            <button
              type="button"
              onClick={() => setTab('single')}
              className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                tab === 'single'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Única</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('installment')}
              className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                tab === 'installment'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Parcelada</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('recurring')}
              className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                tab === 'recurring'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Fixa Mensal</span>
            </button>
          </div>
        )}

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-3.5 sm:p-4 space-y-3 flex-1">
          {/* Small Image / Icon Selector (37 Ícones Selecionáveis com categorias e prévia) */}
          <div className="bg-slate-950/60 border border-slate-800 p-2.5 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <label className="text-slate-300 font-bold text-xs flex items-center gap-1.5">
                <span>Imagem Pequena / Ícone:</span>
              </label>
              <span className="text-[10px] text-slate-400 font-medium">Toque para selecionar</span>
            </div>

            {/* Selected Icon Preview Card */}
            <div className="flex items-center gap-2.5 p-2 bg-slate-900 border border-slate-800 rounded-xl mb-2.5 shadow-sm">
              <div
                className={`w-10 h-10 rounded-xl ${selectedIconBg} flex items-center justify-center text-2xl shrink-0 shadow-md ring-2 ring-[#6332ec]/40`}
              >
                {selectedIcon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{ACCOUNT_ICONS.find((i) => i.emoji === selectedIcon)?.label || 'Personalizado'}</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 rounded-md font-semibold">
                    Ativo
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  Esta imagem pequena aparecerá nas listas e no calendário da sua conta
                </div>
              </div>
            </div>

            {/* Quick Filter Categories */}
            <div className="flex items-center gap-1 mb-2 overflow-x-auto no-scrollbar pb-0.5 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => setIconFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  iconFilter === 'all'
                    ? 'bg-[#6332ec] text-white font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                Todos ({ACCOUNT_ICONS.length})
              </button>
              <button
                type="button"
                onClick={() => setIconFilter('essential')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  iconFilter === 'essential'
                    ? 'bg-[#6332ec] text-white font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                Casa & Essenciais
              </button>
              <button
                type="button"
                onClick={() => setIconFilter('services')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  iconFilter === 'services'
                    ? 'bg-[#6332ec] text-white font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                Contas & Boletos
              </button>
              <button
                type="button"
                onClick={() => setIconFilter('lifestyle')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  iconFilter === 'lifestyle'
                    ? 'bg-[#6332ec] text-white font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                Dia a Dia & Lazer
              </button>
            </div>

            {/* Icons Grid: Clean scrollable grid so all images are easily clickable */}
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 p-1.5 bg-slate-900/90 border border-slate-800 rounded-xl max-h-40 overflow-y-auto pr-1">
              {filteredIcons.map((item) => {
                const isSelected = selectedIcon === item.emoji;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedIcon(item.emoji);
                      setSelectedIconBg(item.bg);
                    }}
                    className={`h-13 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative p-1 ${
                      isSelected
                        ? 'bg-[#6332ec] text-white shadow-md ring-2 ring-purple-400 scale-102'
                        : 'bg-slate-950/70 hover:bg-slate-800 text-slate-300'
                    }`}
                    title={item.label}
                  >
                    <span className="text-xl leading-none">{item.emoji}</span>
                    <span className="text-[8px] leading-tight font-medium mt-1 truncate max-w-full text-center">
                      {item.label}
                    </span>
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black flex items-center justify-center shadow-sm">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description - 16px text-base on mobile to avoid iOS Safari zoom */}
          <div>
            <label className="block text-slate-300 font-medium text-xs mb-1">
              {tab === 'installment'
                ? 'Nome da Compra Parcelada *'
                : tab === 'recurring'
                ? 'Nome da Conta Fixa *'
                : 'Descrição da Conta *'}
            </label>
            <input
              type="text"
              required
              placeholder={
                tab === 'installment'
                  ? 'Ex: Celular, Geladeira, Curso...'
                  : tab === 'recurring'
                  ? 'Ex: Aluguel, Internet, Academia...'
                  : 'Ex: Luz, Mercado, Cartão, Farmácia...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Conditional Amount & Installments */}
          {tab === 'installment' ? (
            <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/60 border border-indigo-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  Cálculo de Parcelas
                </span>
                <div className="flex items-center gap-1 text-[11px] bg-slate-800 p-0.5 rounded-md border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('total')}
                    className={`px-2 py-0.5 rounded ${
                      installmentCalcMode === 'total' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Valor Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('installment')}
                    className={`px-2 py-0.5 rounded ${
                      installmentCalcMode === 'installment' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Por Parcela
                  </button>
                </div>
              </div>

              {/* Installment count & amount */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 font-medium text-xs mb-1">
                    Nº de Parcelas *
                  </label>
                  <select
                    value={installmentsCount}
                    onChange={(e) => handleInstallmentsCountChange(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    {Array.from({ length: 47 }, (_, i) => i + 2).map((num) => (
                      <option key={num} value={num}>
                        {num}x vezes
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium text-xs mb-1">
                    {installmentCalcMode === 'total' ? 'Valor Total *' : 'Valor Parcela *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2.5 text-slate-500 text-xs">R$</span>
                    {installmentCalcMode === 'total' ? (
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="0,00"
                        value={installmentTotalAmount}
                        onChange={(e) => handleTotalAmountChange(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-7 pr-2 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                      />
                    ) : (
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="0,00"
                        value={installmentPerMonthAmount}
                        onChange={(e) => handlePerMonthAmountChange(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-7 pr-2 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Auto calculated result summary */}
              <div className="p-2 rounded-lg bg-indigo-950/40 border border-indigo-500/20 text-xs text-slate-300 flex items-center justify-between">
                <div>
                  <span className="text-slate-400">Resultado: </span>
                  <span className="font-semibold text-white">
                    {installmentsCount}x de R${' '}
                    {parseFloat(installmentPerMonthAmount || '0').toFixed(2)}
                  </span>
                </div>
                <div className="text-right font-bold text-indigo-300">
                  Total: R$ {parseFloat(installmentTotalAmount || '0').toFixed(2)}
                </div>
              </div>

              {/* First Paid Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer pt-0.5 text-slate-300 text-xs">
                <input
                  type="checkbox"
                  checked={firstPaid}
                  onChange={(e) => setFirstPaid(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                />
                <span>Marcar 1ª parcela como já paga hoje</span>
              </label>
            </div>
          ) : (
            <div>
              <label className="block text-slate-300 font-medium text-xs mb-1">
                {tab === 'recurring' ? 'Valor Mensal Estimado *' : 'Valor da Conta (R$) *'}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">R$</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0,00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-base sm:text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
          )}

          {/* Date & Payment method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {tab === 'recurring' ? (
              <div>
                <label className="block text-slate-300 font-medium text-xs mb-1">
                  Dia do Vencimento Todo Mês *
                </label>
                <select
                  value={recurringDueDay}
                  onChange={(e) => setRecurringDueDay(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      Dia {day} de cada mês
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-slate-300 font-medium text-xs mb-1">
                  {tab === 'installment' ? 'Vencimento da 1ª Parcela *' : 'Data de Vencimento *'}
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-slate-300 font-medium text-xs mb-1">
                Forma de Pagamento *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Selection - Compact Chips */}
          <div>
            <label className="block text-slate-300 font-medium text-xs mb-1">Categoria *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-950/40 rounded-xl border border-slate-800">
              {CATEGORIES.map((cat) => {
                const colors = CATEGORY_COLORS[cat];
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-left transition-all ${
                      isSelected
                        ? `${colors.bg} ${colors.border} ${colors.text} border shadow-sm ring-1 ring-indigo-500/50 font-semibold`
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: colors.hex }}
                    />
                    <span className="truncate">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status option for single accounts OR when editing */}
          {(tab === 'single' || !!editingExpense) && (
            <div className="flex items-center gap-2 pt-0.5 text-xs">
              <span className="text-slate-300 font-medium">Status da Conta:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    status === 'pending'
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-sm'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  ⏳ Pendente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('paid')}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    status === 'paid'
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-sm'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  ✅ Já Pago
                </button>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-slate-300 font-medium text-xs mb-1">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              placeholder="Código de barras, código pix, anotações..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1.5 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Sticky Actions Footer */}
          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800 sticky bottom-0 bg-slate-900 pb-1">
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
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                  confirmDelete
                    ? 'bg-rose-600 text-white animate-pulse shadow-md shadow-rose-600/30'
                    : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30'
                }`}
                title="Excluir esta dívida definitivamente"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmDelete ? 'Confirmar Exclusão?' : 'Excluir Dívida'}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#6332ec] hover:bg-[#5225d3] text-white font-bold text-xs transition-all shadow-md shadow-purple-600/30 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingExpense ? 'Salvar Alterações' : 'Cadastrar Despesa'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
