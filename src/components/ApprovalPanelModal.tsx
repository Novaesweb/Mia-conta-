import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  MessageCircle,
  Trash2,
  UserCheck,
  UserX,
  ExternalLink,
  Users,
  AlertCircle,
  Plus,
  RefreshCw,
  Send,
  KeyRound,
  Sparkles,
  Lock,
} from 'lucide-react';
import { AccountRequest, AccountRequestStatus } from '../types';
import {
  approveAccountRequest,
  rejectAccountRequest,
  deleteAccountRequestFromFirestore,
  formatPhoneDisplay,
  getWhatsAppDirectLink,
  submitAccountRequest,
  adminResetUserPin,
} from '../lib/accountRequests';
import toast from 'react-hot-toast';

interface ApprovalPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: AccountRequest[];
  onRefresh?: () => void;
}

export const ApprovalPanelModal: React.FC<ApprovalPanelModalProps> = ({
  isOpen,
  onClose,
  requests,
  onRefresh,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Manual Add Modal State
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualPassword, setManualPassword] = useState('');

  // Password Reset Modal State
  const [resetModalUser, setResetModalUser] = useState<AccountRequest | null>(null);
  const [newResetPin, setNewResetPin] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessData, setResetSuccessData] = useState<{
    user: AccountRequest;
    pin: string;
  } | null>(null);

  const counts = useMemo(() => {
    return {
      pending: requests.filter((r) => r.status === 'pending').length,
      approved: requests.filter((r) => r.status === 'approved').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
      total: requests.length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchesFilter = activeFilter === 'all' ? true : r.status === activeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.whatsapp.includes(q) ||
        formatPhoneDisplay(r.whatsapp).includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [requests, activeFilter, searchQuery]);

  if (!isOpen) return null;

  // Handle Approve
  const handleApprove = async (req: AccountRequest) => {
    setProcessingId(req.id);
    const success = await approveAccountRequest(req.id);
    setProcessingId(null);

    if (success) {
      toast.success(
        (t) => (
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-emerald-400">Conta de {req.name} aprovada!</span>
            <span className="text-slate-300">Deseja avisar no WhatsApp?</span>
            <a
              href={getWhatsAppDirectLink(
                req.whatsapp,
                `Olá ${req.name}! Seu cadastro no aplicativo Contas em Dia foi liberado e aprovado! Você já pode entrar digitando o seu código de 6 dígitos.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => toast.dismiss(t.id)}
              className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] self-start"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Enviar mensagem no WhatsApp
            </a>
          </div>
        ),
        { duration: 8000 }
      );
    } else {
      toast.error('Erro ao aprovar solicitação. Tente novamente.');
    }
  };

  // Handle Reject
  const handleReject = async (req: AccountRequest) => {
    setProcessingId(req.id);
    const success = await rejectAccountRequest(req.id);
    setProcessingId(null);
    if (success) {
      toast.success(`Conta de ${req.name} recusada.`, { icon: '🚫' });
    } else {
      toast.error('Erro ao recusar solicitação.');
    }
  };

  // Handle Delete
  const handleDelete = async (req: AccountRequest) => {
    if (window.confirm(`Tem certeza que deseja excluir o registro de ${req.name}?`)) {
      setProcessingId(req.id);
      const success = await deleteAccountRequestFromFirestore(req.id);
      setProcessingId(null);
      if (success) {
        toast.success('Registro excluído com sucesso.');
      } else {
        toast.error('Erro ao excluir registro.');
      }
    }
  };

  // Handle Manual Add
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim() || !manualPhone.trim() || !manualPassword.trim()) {
      toast.error('Preencha todos os campos.');
      return;
    }

    const res = await submitAccountRequest(manualName, manualPhone, manualPassword);
    if (res.success && res.request) {
      toast.success(`Usuário ${manualName} cadastrado com sucesso!`);
      setManualName('');
      setManualPhone('');
      setManualPassword('');
      setShowManualAdd(false);
    } else {
      toast.error(res.message);
    }
  };

  // Handle Admin Reset PIN Submit
  const handleResetPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser) return;

    if (newResetPin.length !== 6 || !/^\d{6}$/.test(newResetPin)) {
      toast.error('O novo código de acesso deve ter exatamente 6 números.');
      return;
    }

    setIsResetting(true);
    try {
      const res = await adminResetUserPin(resetModalUser.id, newResetPin);
      if (res.success) {
        setResetSuccessData({
          user: resetModalUser,
          pin: newResetPin,
        });
        toast.success(`Senha de ${resetModalUser.name} alterada para ${newResetPin}!`, {
          icon: '🔑',
          duration: 4000,
        });
      } else {
        toast.error(res.message);
      }
    } finally {
      setIsResetting(false);
    }
  };

  // Generate random 6-digit PIN
  const handleGenerateRandomPin = () => {
    const randomPin = Math.floor(100000 + Math.random() * 900000).toString();
    setNewResetPin(randomPin);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Painel do Administrador (Lucas Alencar)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  👑 Acesso Total
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Gerencie todos os usuários cadastrados, aprove contas e troque senhas esquecidas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                title="Atualizar lista"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills & Actions */}
        <div className="p-3 border-b border-slate-800/80 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                activeFilter === 'all'
                  ? 'bg-purple-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Todos ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('approved')}
              className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                activeFilter === 'approved'
                  ? 'bg-emerald-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Ativos ({counts.approved})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('pending')}
              className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                activeFilter === 'pending'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pendentes ({counts.pending})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('rejected')}
              className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                activeFilter === 'rejected'
                  ? 'bg-rose-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Recusados ({counts.rejected})</span>
            </button>
          </div>

          {/* New User Manual Button */}
          <button
            type="button"
            onClick={() => setShowManualAdd(!showManualAdd)}
            className="px-2.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar Manualmente</span>
          </button>
        </div>

        {/* Manual Add Form (Expandable) */}
        {showManualAdd && (
          <form
            onSubmit={handleManualSubmit}
            className="p-3 bg-slate-950/80 border-b border-purple-500/20 flex flex-col sm:flex-row gap-2 items-center"
          >
            <input
              type="text"
              placeholder="Nome Completo"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              className="w-full sm:flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              required
            />
            <input
              type="text"
              placeholder="WhatsApp (ex: 11987654321)"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              className="w-full sm:w-44 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              required
            />
            <input
              type="text"
              maxLength={6}
              placeholder="Código de 6 dígitos"
              value={manualPassword}
              onChange={(e) => setManualPassword(e.target.value.replace(/\D/g, ''))}
              className="w-full sm:w-36 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 font-mono tracking-widest text-center"
              required
            />
            <button
              type="submit"
              className="w-full sm:w-auto px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Criar Conta
            </button>
          </form>
        )}

        {/* Search input */}
        <div className="px-3 py-2 bg-slate-950/40 border-b border-slate-800/60">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome ou número de WhatsApp..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* List of Requests & User Accounts */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 no-scrollbar">
          {filteredRequests.length === 0 ? (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center">
              <Users className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-sm font-medium">Nenhuma conta encontrada.</p>
              <p className="text-xs text-slate-600 mt-1 max-w-xs">
                {activeFilter === 'pending'
                  ? 'Não há novos cadastros pendentes de aprovação no momento.'
                  : 'Nenhum usuário corresponde ao filtro selecionado.'}
              </p>
            </div>
          ) : (
            filteredRequests.map((req) => {
              const isPending = req.status === 'pending';
              const isApproved = req.status === 'approved';
              const isRejected = req.status === 'rejected';

              const initials = req.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              const formattedDate = new Date(req.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={req.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isPending
                      ? 'bg-amber-500/5 border-amber-500/30 shadow-sm'
                      : isApproved
                      ? 'bg-slate-950/70 border-purple-500/20'
                      : 'bg-slate-950/40 border-slate-800 opacity-70'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* User Info */}
                    <div className="flex items-start gap-3">
                      {/* Avatar */}
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm ${
                          isPending
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : isApproved
                            ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {initials}
                      </div>

                      {/* Details */}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{req.name}</span>
                          {/* Status Badge */}
                          {isPending && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              Pendente
                            </span>
                          )}
                          {isApproved && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Ativo
                            </span>
                          )}
                          {isRejected && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                              <XCircle className="w-2.5 h-2.5" />
                              Recusado
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                          {/* WhatsApp Link */}
                          <a
                            href={getWhatsAppDirectLink(
                              req.whatsapp,
                              `Olá ${req.name}! Sou o Lucas, administrador do Contas em Dia.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 hover:underline"
                            title="Conversar no WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{formatPhoneDisplay(req.whatsapp)}</span>
                          </a>

                          <span className="text-slate-600">•</span>

                          <span className="text-slate-400 text-[11px]">
                            Cadastrado em {formattedDate}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 flex-wrap self-end sm:self-center">
                      {/* 🔑 Reset Password Button for Admin */}
                      <button
                        type="button"
                        onClick={() => {
                          setResetModalUser(req);
                          setNewResetPin('');
                          setResetSuccessData(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        title="Trocar o código de 6 dígitos deste usuário"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Trocar Senha (6 Dígitos)</span>
                      </button>

                      {isPending && (
                        <>
                          <button
                            type="button"
                            disabled={processingId === req.id}
                            onClick={() => handleApprove(req)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprovar</span>
                          </button>

                          <button
                            type="button"
                            disabled={processingId === req.id}
                            onClick={() => handleReject(req)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 font-semibold text-xs flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Recusar</span>
                          </button>
                        </>
                      )}

                      {isApproved && (
                        <button
                          type="button"
                          disabled={processingId === req.id}
                          onClick={() => handleReject(req)}
                          className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 text-xs font-medium transition-colors cursor-pointer"
                          title="Bloquear ou desativar conta"
                        >
                          Desativar
                        </button>
                      )}

                      {isRejected && (
                        <button
                          type="button"
                          disabled={processingId === req.id}
                          onClick={() => handleApprove(req)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                        >
                          Reativar
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={processingId === req.id}
                        onClick={() => handleDelete(req)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-900/40 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Excluir Registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ============================================================== */}
        {/* MODAL DE REDEFINIÇÃO DE SENHA (6 DÍGITOS) PELO ADMIN LUCAS     */}
        {/* ============================================================== */}
        {resetModalUser && (
          <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-slate-900 border border-purple-500/40 rounded-2xl w-full max-w-sm p-4 text-left shadow-2xl shadow-purple-950/50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Redefinir Senha do Usuário</h3>
                    <p className="text-[11px] text-slate-400">{resetModalUser.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResetModalUser(null);
                    setResetSuccessData(null);
                  }}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {resetSuccessData ? (
                /* Success View with Direct WhatsApp Link to send user their new PIN */
                <div className="space-y-3 text-center py-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Código Redefinido com Sucesso!</h4>
                    <p className="text-xs text-slate-300 mt-1">
                      O novo código de 6 dígitos de <strong className="text-white">{resetSuccessData.user.name}</strong> agora é:
                    </p>
                    <div className="my-2 p-2 rounded-xl bg-slate-950 border border-purple-500/40 text-lg font-black font-mono tracking-widest text-purple-300 inline-block px-6">
                      {resetSuccessData.pin}
                    </div>
                  </div>

                  {/* Send to User on WhatsApp Button */}
                  <a
                    href={getWhatsAppDirectLink(
                      resetSuccessData.user.whatsapp,
                      `Olá ${resetSuccessData.user.name}! Sou o Lucas, administrador do Contas em Dia. Redefini seu código de acesso de 6 dígitos para: *${resetSuccessData.pin}*. Você já pode entrar no aplicativo!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar Novo Código no WhatsApp do Usuário</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setResetModalUser(null);
                      setResetSuccessData(null);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                /* Form to set new 6-digit PIN */
                <form onSubmit={handleResetPinSubmit} className="space-y-3">
                  <p className="text-xs text-slate-300">
                    Digite os novos 6 números de acesso para <strong className="text-white">{resetModalUser.name}</strong> ({formatPhoneDisplay(resetModalUser.whatsapp)}):
                  </p>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400">
                      Novo Código de 6 Dígitos *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={newResetPin}
                        onChange={(e) => setNewResetPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="Ex: 654321"
                        required
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-center font-mono text-base font-bold text-white tracking-widest focus:outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateRandomPin}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-xl text-xs font-semibold flex items-center gap-1 border border-slate-700 cursor-pointer"
                        title="Gerar 6 dígitos automáticos"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Gerar</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setResetModalUser(null)}
                      className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isResetting || newResetPin.length !== 6}
                      className="flex-1 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/30 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isResetting ? 'Salvando...' : 'Salvar Senha'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
