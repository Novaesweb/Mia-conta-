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
  ArrowRight,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  Expense,
  ExpenseCategory,
  PaymentMethod,
  ExpenseType,
  ExpenseUpdateOptions,
  InstallmentGroup,
} from '../types';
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
  onUpdateExpense?: (expense: Expense, options?: ExpenseUpdateOptions) => void;
  onDeleteExpense?: (id: string) => void;
  allExpenses?: Expense[];
  installmentGroups?: InstallmentGroup[];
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
  allExpenses = [],
  installmentGroups = [],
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
      return [
        'transporte', 'gasolina', 'onibus', 'delivery', 'compras', 'lazer', 'games', 'pet',
        'academia', 'viagem', 'cafe', 'roupas', 'beleza', 'festa', 'churrasco', 'reforma', 'limpeza'
      ].includes(item.id);
    }
    return true;
  });

  // Installment Specific Fields
  const [installmentsCount, setInstallmentsCount] = useState<number>(3);
  const [installmentCalcMode, setInstallmentCalcMode] = useState<'total' | 'installment'>('total');
  const [installmentTotalAmount, setInstallmentTotalAmount] = useState('');
  const [installmentPerMonthAmount, setInstallmentPerMonthAmount] = useState('');
  const [firstPaid, setFirstPaid] = useState(false);

  // Installment Editing Controls
  const [editingCurrentInstallment, setEditingCurrentInstallment] = useState<number>(1);
  const [initialInstallmentCount, setInitialInstallmentCount] = useState<number>(3);
  const [initialCurrentInstallment, setInitialCurrentInstallment] = useState<number>(1);
  const [updateAllInstallments, setUpdateAllInstallments] = useState<boolean>(true);
  const [deleteRemainingOnSingle, setDeleteRemainingOnSingle] = useState<boolean>(true);

  // Recurring Specific Fields
  const [recurringDueDay, setRecurringDueDay] = useState<number>(10);

  // Initialize dates and default values
  useEffect(() => {
    if (!isOpen) return;

    if (editingExpense) {
      setConfirmDelete(false);
      setShowIconPicker(false);
      setTab(editingExpense.type);

      // Clean title if it contains legacy (X/Y) or X/Y
      const cleanDesc = editingExpense.description
        .replace(/\s*\(\d+\/\d+\)\s*$/, '')
        .replace(/\s*\d+\/\d+\s*$/, '')
        .trim();
      setDescription(cleanDesc || editingExpense.description);

      // Format amount with 2 decimals or standard string
      setAmount(String(editingExpense.amount));
      setDueDate(editingExpense.dueDate);
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setNotes(editingExpense.notes || '');
      setStatus(editingExpense.status);

      // Installment details initialization
      const isInst = editingExpense.type === 'installment' || Boolean(editingExpense.installmentDetails);
      let currNum = editingExpense.installmentDetails?.installmentNumber || 1;
      let totNum = editingExpense.installmentDetails?.totalInstallments || 3;

      // Match pattern in title if legacy
      const matchP = editingExpense.description.match(/\((\d+)\/(\d+)\)/);
      if (matchP) {
        currNum = parseInt(matchP[1], 10) || currNum;
        totNum = parseInt(matchP[2], 10) || totNum;
      }

      const totAmt = editingExpense.installmentDetails?.totalPurchaseAmount || (editingExpense.amount * totNum);

      setEditingCurrentInstallment(currNum);
      setInitialCurrentInstallment(currNum);
      setInstallmentsCount(totNum);
      setInitialInstallmentCount(totNum);
      setInstallmentPerMonthAmount(String(editingExpense.amount));
      setInstallmentTotalAmount(String(totAmt));
      setInstallmentCalcMode('installment');
      setUpdateAllInstallments(true);
      setDeleteRemainingOnSingle(true);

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
      setInitialInstallmentCount(3);
      setEditingCurrentInstallment(1);
      setInitialCurrentInstallment(1);
      setInstallmentCalcMode('total');
      setInstallmentTotalAmount('');
      setInstallmentPerMonthAmount('');
      setFirstPaid(false);
      setUpdateAllInstallments(true);
      setDeleteRemainingOnSingle(true);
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
      setAmount(perMonth);
    } else {
      setInstallmentPerMonthAmount('');
    }
  };

  const handlePerMonthAmountChange = (valStr: string) => {
    setInstallmentPerMonthAmount(valStr);
    setAmount(valStr);
    const perMonth = parseCurrencyNumber(valStr);
    if (perMonth > 0 && installmentsCount > 0) {
      const total = (perMonth * installmentsCount).toFixed(2);
      setInstallmentTotalAmount(total);
    } else {
      setInstallmentTotalAmount('');
    }
  };

  const handleInstallmentsCountChange = (count: number) => {
    const safeCount = Math.max(2, Math.min(60, count));
    setInstallmentsCount(safeCount);

    if (editingCurrentInstallment > safeCount) {
      setEditingCurrentInstallment(safeCount);
    }

    if (installmentCalcMode === 'total') {
      const total = parseCurrencyNumber(installmentTotalAmount);
      if (total > 0) {
        const perMonth = (total / safeCount).toFixed(2);
        setInstallmentPerMonthAmount(perMonth);
        setAmount(perMonth);
      }
    } else {
      const perMonth = parseCurrencyNumber(installmentPerMonthAmount) || parseCurrencyNumber(amount);
      if (perMonth > 0) {
        setInstallmentTotalAmount((perMonth * safeCount).toFixed(2));
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. EDIT MODE: Save changes with full installment support
    if (editingExpense && onUpdateExpense) {
      const parsedAmount =
        tab === 'installment'
          ? parseCurrencyNumber(installmentPerMonthAmount) || parseCurrencyNumber(amount)
          : parseCurrencyNumber(amount);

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

      // Case A: Converted from installment to single
      if (editingExpense.type === 'installment' && tab === 'single') {
        onUpdateExpense(updatedExp, {
          convertToSingle: true,
          deleteRemainingInstallmentsOnSingle: deleteRemainingOnSingle,
        });
        onClose();
        return;
      }

      // Case B: Converted from single to installment
      if (editingExpense.type === 'single' && tab === 'installment') {
        const total = parseCurrencyNumber(installmentTotalAmount) || (parsedAmount * installmentsCount);
        onUpdateExpense(updatedExp, {
          convertToInstallment: true,
          newTotalInstallments: installmentsCount,
          newCurrentInstallment: editingCurrentInstallment,
          newInstallmentAmount: parsedAmount,
          newTotalAmount: total,
          updateAllInstallments: true,
        });
        onClose();
        return;
      }

      // Case C: Editing installment
      if (tab === 'installment') {
        const total = parseCurrencyNumber(installmentTotalAmount) || (parsedAmount * installmentsCount);
        onUpdateExpense(updatedExp, {
          updateAllInstallments: updateAllInstallments,
          newTotalInstallments: installmentsCount,
          newCurrentInstallment: editingCurrentInstallment,
          newInstallmentAmount: parsedAmount,
          newTotalAmount: total,
        });
        onClose();
        return;
      }

      // Case D: Regular single expense update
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 text-left">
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
                <span>{editingExpense ? 'Editar Dívida / Parcelas' : 'Nova Conta / Dívida'}</span>
                {editingExpense && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6332ec]/20 text-purple-300 border border-purple-500/30">
                    Modo Edição
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                {editingExpense
                  ? 'Ajuste a quantidade de parcelas, valores, vencimento ou nome'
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

        {/* Tab Selection (Available in BOTH creation and edit mode!) */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 p-1.5 gap-1.5 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => {
              setTab('single');
              if (installmentPerMonthAmount) {
                setAmount(installmentPerMonthAmount);
              }
            }}
            className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'single'
                ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/25'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Conta Única</span>
            {editingExpense?.type === 'installment' && tab === 'single' && (
              <span className="text-[10px] bg-amber-500/30 text-amber-300 px-1.5 py-0.2 rounded font-bold">
                Desvincular
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('installment');
              if (amount && !installmentPerMonthAmount) {
                setInstallmentPerMonthAmount(amount);
                setInstallmentTotalAmount(String(parseCurrencyNumber(amount) * installmentsCount));
              }
            }}
            className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'installment'
                ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/25'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>Compra Parcelada</span>
            {editingExpense?.type === 'single' && tab === 'installment' && (
              <span className="text-[10px] bg-purple-500/30 text-purple-300 px-1.5 py-0.2 rounded font-bold">
                Converter
              </span>
            )}
          </button>

          {!editingExpense && (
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
          )}
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* SELEÇÃO DO ESCOPO DE EDIÇÃO DE PARCELA */}
          {editingExpense && (editingExpense.type === 'installment' || Boolean(editingExpense.installmentDetails)) && (
            <div className="p-3.5 bg-slate-950/80 border border-purple-500/30 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-200 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#6332ec]" />
                  <span>Escolha o alcance da alteração:</span>
                </span>
                <span className="text-[11px] font-mono font-bold text-purple-300 bg-purple-900/40 px-2 py-0.5 rounded-full border border-purple-500/30">
                  Parcela {editingCurrentInstallment} de {installmentsCount}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUpdateAllInstallments(false)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    !updateAllInstallments
                      ? 'bg-[#6332ec]/20 border-[#6332ec] text-white shadow-md shadow-purple-600/20 ring-1 ring-[#6332ec]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-black text-xs text-white">
                    <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${!updateAllInstallments ? 'border-[#6332ec] bg-[#6332ec]' : 'border-slate-600'}`}>
                      {!updateAllInstallments && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span>Editar somente este mês</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 pl-6 leading-tight">
                    Altera apenas a parcela do mês selecionado, mantendo todas as demais parcelas dos outros meses como estão.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setUpdateAllInstallments(true)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    updateAllInstallments
                      ? 'bg-[#6332ec]/20 border-[#6332ec] text-white shadow-md shadow-purple-600/20 ring-1 ring-[#6332ec]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-black text-xs text-white">
                    <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${updateAllInstallments ? 'border-[#6332ec] bg-[#6332ec]' : 'border-slate-600'}`}>
                      {updateAllInstallments && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span>Editar todos os meses</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 pl-6 leading-tight">
                    Altera todas as parcelas pertencentes ao mesmo grupo de parcelamento, incluindo os meses futuros e demais parcelas relacionadas.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* 1. SEÇÃO: NOME / DESCRIÇÃO E ÍCONE */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-bold text-xs">
                {tab === 'installment' ? 'Nome da Compra Parcelada *' : 'Nome da Dívida / Conta *'}
              </label>
              <button
                type="button"
                onClick={() => setShowIconPicker(!showIconPicker)}
                className="text-[11px] font-bold text-[#6332ec] hover:text-purple-300 flex items-center gap-1 cursor-pointer"
              >
                <Smile className="w-3.5 h-3.5" />
                <span>{showIconPicker ? 'Fechar Ícones' : 'Trocar Ícone'}</span>
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                required
                placeholder={tab === 'installment' ? 'Ex: Sofá Novo, Celular Samsung, Curso...' : 'Ex: Aluguel, Supermercado, Luz...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
              />
            </div>

            {/* Icon Picker Accordion */}
            {showIconPicker && (
              <div className="mt-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Escolha um ícone para esta conta:</span>
                </div>

                {/* Filter Pills */}
                <div className="flex gap-1 overflow-x-auto pb-1 text-[11px] font-bold no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setIconFilter('all')}
                    className={`px-2.5 py-1 rounded-xl transition-colors cursor-pointer shrink-0 ${
                      iconFilter === 'all' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('essential')}
                    className={`px-2.5 py-1 rounded-xl transition-colors cursor-pointer shrink-0 ${
                      iconFilter === 'essential' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Básicos
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('services')}
                    className={`px-2.5 py-1 rounded-xl transition-colors cursor-pointer shrink-0 ${
                      iconFilter === 'services' ? 'bg-[#6332ec] text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    Serviços & Cartões
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconFilter('lifestyle')}
                    className={`px-2.5 py-1 rounded-xl transition-colors cursor-pointer shrink-0 ${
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

          {/* 2. SEÇÃO: CONFIGURAÇÃO DE PARCELAS OU CONTA ÚNICA */}
          {tab === 'installment' ? (
            /* ======================================================== */
            /* CARD COMPLETO DE EDIÇÃO / CRIAÇÃO DE PARCELAS            */
            /* ======================================================== */
            <div className="space-y-3.5 p-3.5 sm:p-4 rounded-2xl bg-slate-950/80 border border-purple-500/30 shadow-inner">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span>{editingExpense ? 'Editar Configuração das Parcelas' : 'Divisão de Parcelas'}</span>
                </span>
                <div className="flex items-center gap-1 text-[10px] bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('installment')}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      installmentCalcMode === 'installment' ? 'bg-[#6332ec] text-white' : 'text-slate-400'
                    }`}
                  >
                    Por Parcela
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallmentCalcMode('total')}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      installmentCalcMode === 'total' ? 'bg-[#6332ec] text-white' : 'text-slate-400'
                    }`}
                  >
                    Valor Total
                  </button>
                </div>
              </div>

              {/* Grid: Parcela Atual + Total de Parcelas */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Parcela Atual (em modo de edição) */}
                {editingExpense ? (
                  <div>
                    <label className="block text-slate-300 font-bold text-xs mb-1">
                      Parcela Atual *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={installmentsCount}
                        required
                        value={editingCurrentInstallment || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setEditingCurrentInstallment(isNaN(val) ? 1 : Math.max(1, Math.min(installmentsCount, val)));
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none focus:border-[#6332ec]"
                      />
                      <span className="absolute right-3 top-2 text-xs font-bold text-purple-300 pointer-events-none">
                        Parcela {editingCurrentInstallment}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-300 font-bold text-xs mb-1">
                      1ª Parcela Vence Em *
                    </label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#6332ec]"
                    />
                  </div>
                )}

                {/* Total de Parcelas */}
                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    Total de Parcelas *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={2}
                      max={60}
                      step={1}
                      required
                      placeholder="Ex: 2, 5, 10, 12..."
                      value={installmentsCount || ''}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        handleInstallmentsCountChange(isNaN(val) ? 0 : val);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none focus:border-[#6332ec]"
                    />
                    <span className="absolute right-3 top-2 text-xs font-bold text-purple-300 pointer-events-none">
                      de {installmentsCount}x
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Count Presets */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[10px] text-slate-400 font-semibold mr-1 shrink-0">Atalhos:</span>
                {[2, 3, 4, 5, 6, 7, 8, 10, 12, 18, 24, 36].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleInstallmentsCountChange(num)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer shrink-0 ${
                      installmentsCount === num
                        ? 'bg-[#6332ec] text-white shadow-xs scale-105'
                        : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {num}x
                  </button>
                ))}
              </div>

              {/* Grid: Valor por Parcela + Valor Total */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    Valor de Cada Parcela *
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-slate-400 text-xs font-bold">R$</span>
                    <input
                      type="text"
                      required
                      placeholder="0,00"
                      value={installmentPerMonthAmount}
                      onChange={(e) => handlePerMonthAmountChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-7 pr-2 py-2 text-sm font-black text-white focus:outline-none focus:border-[#6332ec]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    Valor Total da Compra *
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-slate-400 text-xs font-bold">R$</span>
                    <input
                      type="text"
                      required
                      placeholder="0,00"
                      value={installmentTotalAmount}
                      onChange={(e) => handleTotalAmountChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-7 pr-2 py-2 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec]"
                    />
                  </div>
                </div>
              </div>

              {/* In Edit Mode: Due date of this specific installment */}
              {editingExpense && (
                <div>
                  <label className="block text-slate-300 font-bold text-xs mb-1">
                    Data de Vencimento Desta Parcela *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#6332ec]"
                  />
                </div>
              )}

              {/* Summary Calculation */}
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

              {/* EDIT MODE: SCOPE SELECTION (Update all vs only this installment) */}
              {editingExpense && (
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 text-left">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#6332ec]" />
                    <span>Como aplicar esta alteração nas parcelas?</span>
                  </span>

                  <div className="space-y-1.5">
                    <label
                      className={`flex items-start gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                        updateAllInstallments
                          ? 'bg-[#6332ec]/15 border-[#6332ec] text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="installmentUpdateScope"
                        checked={updateAllInstallments}
                        onChange={() => setUpdateAllInstallments(true)}
                        className="mt-0.5 text-[#6332ec] focus:ring-0 cursor-pointer"
                      />
                      <div className="text-xs leading-tight">
                        <strong className="block font-bold">
                          Editar todos os meses
                        </strong>
                        <span className="text-[11px] opacity-80">
                          Altera todas as parcelas pertencentes ao mesmo grupo de parcelamento, incluindo os meses futuros e demais parcelas relacionadas.
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                        !updateAllInstallments
                          ? 'bg-[#6332ec]/15 border-[#6332ec] text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="installmentUpdateScope"
                        checked={!updateAllInstallments}
                        onChange={() => setUpdateAllInstallments(false)}
                        className="mt-0.5 text-[#6332ec] focus:ring-0 cursor-pointer"
                      />
                      <div className="text-xs leading-tight">
                        <strong className="block font-bold">
                          Editar somente este mês
                        </strong>
                        <span className="text-[11px] opacity-80">
                          Altera apenas a parcela do mês selecionado, mantendo todas as demais parcelas dos outros meses como estão.
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* Real-time Dynamic Guidance */}
                  {installmentsCount > initialInstallmentCount && updateAllInstallments && (
                    <div className="p-2 rounded-xl bg-purple-950/60 border border-purple-500/30 text-[11px] text-purple-200 flex items-center gap-1.5">
                      <span className="text-sm">➕</span>
                      <span>
                        O total aumentou de {initialInstallmentCount}x para {installmentsCount}x. As parcelas {initialInstallmentCount + 1} até {installmentsCount} serão geradas automaticamente para os próximos meses!
                      </span>
                    </div>
                  )}

                  {installmentsCount < initialInstallmentCount && updateAllInstallments && (
                    <div className="p-2 rounded-xl bg-amber-950/60 border border-amber-500/30 text-[11px] text-amber-200 flex items-center gap-1.5">
                      <span className="text-sm">✂️</span>
                      <span>
                        O total diminuiu de {initialInstallmentCount}x para {installmentsCount}x. As parcelas excedentes serão removidas com segurança deste parcelamento.
                      </span>
                    </div>
                  )}

                  {editingExpense.type === 'single' && (
                    <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center gap-1.5">
                      <span className="text-sm">🚀</span>
                      <span>
                        Esta conta única será transformada na Parcela {editingCurrentInstallment} de {installmentsCount}x e as outras parcelas serão criadas automaticamente!
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* First Paid Checkbox (creation only) */}
              {!editingExpense && (
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 text-xs pt-1">
                  <input
                    type="checkbox"
                    checked={firstPaid}
                    onChange={(e) => setFirstPaid(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-[#6332ec] focus:ring-0 w-4 h-4 cursor-pointer"
                  />
                  <span>Marcar 1ª parcela como já paga hoje</span>
                </label>
              )}
            </div>
          ) : (
            /* ======================================================== */
            /* CONTA ÚNICA OU FIXA MENSAL                               */
            /* ======================================================== */
            <div className="space-y-3">
              {/* Warning if converting from installment to single */}
              {editingExpense?.type === 'installment' && (
                <div className="p-3 rounded-2xl bg-amber-950/50 border border-amber-500/30 text-amber-200 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Desvinculando esta conta do parcelamento</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-300/90">
                    Ao salvar como Conta Única, esta dívida deixará de ter controle de parcelas.
                  </p>
                  <label className="flex items-center gap-2 pt-0.5 cursor-pointer text-xs font-semibold text-white">
                    <input
                      type="checkbox"
                      checked={deleteRemainingOnSingle}
                      onChange={(e) => setDeleteRemainingOnSingle(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-[#6332ec] focus:ring-0 w-4 h-4 cursor-pointer"
                    />
                    <span>Excluir também as outras parcelas restantes deste parcelamento</span>
                  </label>
                </div>
              )}

              {/* Standard Amount and Due Date inputs */}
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
                    {tab === 'recurring' ? 'Dia do Vencimento Mensal *' : 'Data de Vencimento *'}
                  </label>
                  {tab === 'recurring' && !editingExpense ? (
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        required
                        value={recurringDueDay}
                        onChange={(e) => setRecurringDueDay(parseInt(e.target.value, 10) || 1)}
                        className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-[#6332ec]"
                      />
                      <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 pointer-events-none">
                        Todo dia {recurringDueDay}
                      </span>
                    </div>
                  ) : (
                    <div className="relative">
                      <input
                        type="date"
                        required
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#6332ec] focus:ring-1 focus:ring-[#6332ec] transition-all"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. SEÇÃO: FORMA DE PAGAMENTO & CATEGORIA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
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

          {/* 4. SEÇÃO: SITUAÇÃO DO PAGAMENTO (Pendente vs Pago) */}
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
                  onDeleteExpense(editingExpense.id);
                  onClose();
                }}
                className="px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30"
                title={editingExpense.type === 'installment' ? 'Excluir esta parcela' : 'Excluir esta dívida definitivamente'}
              >
                <Trash2 className="w-4 h-4" />
                <span>{editingExpense.type === 'installment' ? 'Excluir Parcela' : 'Excluir Dívida'}</span>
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
