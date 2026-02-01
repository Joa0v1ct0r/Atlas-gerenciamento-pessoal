import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    Users,
    Shield,
    ShieldAlert,
    CheckCircle,
    XCircle,
    Search,
    RefreshCw,
    UserCheck,
    Lock,
    UserPlus,
    Mail,
    Trash2,
    Eye
} from 'lucide-react';
import { FINANCIAL_PROFILES } from '../lib/financial_profiles';
import { cn } from '../lib/utils';

interface UserProfile {
    id: string;
    email: string;
    full_name: string;
    role: 'user' | 'admin';
    is_authorized: boolean;
    created_at: string;
    dre_overrides?: any;
    financial_profile_preset?: string;
    ai_settings?: {
        is_active: boolean;
        ai_level: string;
    };
}

interface AuthorizedEmail {
    email: string;
    created_at: string;
}

interface AdminPanelProps {
    onMonitor?: (user: UserProfile) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onMonitor }) => {
    const [activeTab, setActiveTab] = useState<'users' | 'whitelist'>('users');
    // ... existing state ...

    const [users, setUsers] = useState<UserProfile[]>([]);
    const [authorizedEmails, setAuthorizedEmails] = useState<AuthorizedEmail[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const ROOT_ADMIN = 'joaovictorbarrosmaia31@gmail.com';

    useEffect(() => {
        if (activeTab === 'users') {
            fetchUsers();
        } else {
            fetchWhitelist();
        }
    }, [activeTab]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Fetch AI settings for all users
            const { data: aiData } = await supabase.from('atlas_ai_user_settings').select('*');

            if (data) {
                const combined = data.map(u => ({
                    ...u,
                    ai_settings: aiData?.find(a => a.user_id === u.id) || { is_active: true, ai_level: 'completo' }
                }));
                setUsers(combined);
            }
        } catch (error: any) {
            console.error('Error fetching users:', error);
            alert('Erro ao carregar usuários: ' + (error.message || 'Erro desconhecido'));
        } finally {
            setLoading(false);
        }
    };

    const fetchWhitelist = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('authorized_emails')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (data) setAuthorizedEmails(data);
        } catch (error: any) {
            console.error('Error fetching whitelist:', error);
            alert('Erro ao carregar lista autorizada: ' + (error.message || 'Erro desconhecido'));
        } finally {
            setLoading(false);
        }
    };

    const handleAuthorizeEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEmail) return;

        setActionLoading('add-whitelist');
        try {
            const { error } = await supabase
                .from('authorized_emails')
                .insert({ email: newEmail.toLowerCase().trim() });

            if (error) throw error;
            setNewEmail('');
            fetchWhitelist();
        } catch (error: any) {
            alert('Erro ao autorizar e-mail: ' + (error.message || 'E-mail pode já estar na lista'));
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteWhitelist = async (email: string) => {
        if (!confirm(`Remover ${email} da lista de autorizados?`)) return;

        setActionLoading('delete-' + email);
        try {
            const { error } = await supabase
                .from('authorized_emails')
                .delete()
                .eq('email', email);

            if (error) throw error;
            fetchWhitelist();
        } catch (error: any) {
            alert('Erro ao remover e-mail: ' + error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleToggleAuth = async (userId: string, currentStatus: boolean, email: string) => {
        if (email.toLowerCase().trim() === ROOT_ADMIN) {
            alert("O Administrador Raiz não pode ter o acesso revogado.");
            return;
        }

        setActionLoading(userId);
        try {
            const { error } = await supabase
                .from('users')
                .update({ is_authorized: !currentStatus })
                .eq('id', userId);

            if (error) throw error;
            fetchUsers();
        } catch (error: any) {
            alert(error.message || 'Erro ao alterar autorização');
        } finally {
            setActionLoading(null);
        }
    };

    const handleToggleRole = async (userId: string, currentRole: string, email: string) => {
        if (email.toLowerCase().trim() === ROOT_ADMIN) {
            alert("O cargo do Administrador Raiz não pode ser alterado.");
            return;
        }

        setActionLoading(userId + '-role');
        const newRole = currentRole === 'admin' ? 'user' : 'admin';
        try {
            const { error } = await supabase
                .from('users')
                .update({ role: newRole })
                .eq('id', userId);

            if (error) throw error;
            fetchUsers();
        } catch (error: any) {
            alert(error.message || 'Erro ao alterar cargo');
        } finally {
            setActionLoading(null);
        }
    };

    const handleUpdatePreset = async (userId: string, newPreset: string) => {
        setActionLoading(userId + '-preset');
        try {
            const { error } = await supabase
                .from('users')
                .update({ financial_profile_preset: newPreset })
                .eq('id', userId);

            if (error) throw error;
            fetchUsers();
        } catch (error: any) {
            alert(error.message || 'Erro ao alterar perfil');
        } finally {
            setActionLoading(null);
        }
    };

    const handleToggleAI = async (userId: string, currentStatus: boolean) => {
        setActionLoading(userId + '-ai');
        try {
            const { error } = await supabase
                .from('atlas_ai_user_settings')
                .upsert({ user_id: userId, is_active: !currentStatus }, { onConflict: 'user_id' });

            if (error) throw error;
            fetchUsers();
        } catch (error: any) {
            alert(error.message || 'Erro ao alterar IA');
        } finally {
            setActionLoading(null);
        }
    };


    const filteredUsers = users.filter(u =>
        (u.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredWhitelist = authorizedEmails.filter(e =>
        e.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8 animate-fade-in pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2 md:gap-3">
                        <Lock className="text-blue-500 shrink-0 w-6 h-6 md:w-8 md:h-8" />
                        Controle de Acesso
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Gerencie permissões e cargos de todos os usuários do Atlas</p>
                </div>

                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                    <button
                        onClick={() => setActiveTab('users')}
                        className={cn(
                            "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                            activeTab === 'users' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-sm" : "text-slate-500"
                        )}
                    >
                        Usuários Ativos
                    </button>
                    <button
                        onClick={() => setActiveTab('whitelist')}
                        className={cn(
                            "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                            activeTab === 'whitelist' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-sm" : "text-slate-500"
                        )}
                    >
                        Lista Autorizada
                    </button>
                </div>
            </div>

            {activeTab === 'users' ? (
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="relative group max-w-md w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input
                                type="text"
                                placeholder="Buscar por nome ou e-mail..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-6 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
                            />
                        </div>
                        <div className="bg-blue-600/10 text-blue-600 px-6 py-3 rounded-2xl border border-blue-600/20 flex items-center gap-3 whitespace-nowrap">
                            <Users size={20} />
                            <span className="font-black uppercase tracking-widest text-xs">{users.length} Registrados</span>
                        </div>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Usuário</th>
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Cargo</th>
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Perfil</th>
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Atlas IA</th>
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Acesso</th>
                                        <th className="px-4 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={4} className="px-8 py-20 text-center">
                                                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500 mb-4" />
                                                <p className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Carregando usuários...</p>
                                            </td>
                                        </tr>
                                    ) : filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-8 py-20 text-center">
                                                <p className="font-bold text-slate-500 italic">Nenhum usuário encontrado.</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((u) => {
                                            const isRoot = u.email.toLowerCase().trim() === ROOT_ADMIN;
                                            return (
                                                <tr key={u.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                                    <td className="px-2 py-5">
                                                        <div className="flex items-center gap-4">
                                                            <div className={cn(
                                                                "w-10 h-10 rounded-full flex items-center justify-center font-black",
                                                                isRoot ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                                            )}>
                                                                {(u.full_name || u.email).charAt(0).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-slate-900 dark:text-white leading-tight flex items-center gap-2">
                                                                    {u.full_name || 'Usuário Sem Nome'}
                                                                    {isRoot && <Shield className="text-blue-500" size={14} />}
                                                                </p>
                                                                <p className="text-xs font-medium text-slate-500">{u.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 text-center">
                                                        <button
                                                            disabled={isRoot || actionLoading === u.id + '-role'}
                                                            onClick={() => handleToggleRole(u.id, u.role, u.email)}
                                                            className={cn(
                                                                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                                                                u.role === 'admin'
                                                                    ? "bg-blue-600 text-white"
                                                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200"
                                                            )}
                                                        >
                                                            {u.role === 'admin' ? <Shield size={12} /> : <Users size={12} />}
                                                            {u.role}
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-5 text-center">
                                                        <select
                                                            disabled={isRoot || actionLoading === u.id + '-preset'}
                                                            value={u.financial_profile_preset || 'clt'}
                                                            onChange={(e) => handleUpdatePreset(u.id, e.target.value)}
                                                            className="bg-slate-50 dark:bg-slate-800 border-none text-[10px] font-black uppercase tracking-widest rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                                                        >
                                                            {FINANCIAL_PROFILES.map(p => (
                                                                <option key={p.id} value={p.id}>{p.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="px-4 py-5 text-center">
                                                        <button
                                                            onClick={() => handleToggleAI(u.id, u.ai_settings?.is_active ?? true)}
                                                            disabled={actionLoading === u.id + '-ai'}
                                                            className={cn(
                                                                "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all w-28",
                                                                u.ai_settings?.is_active !== false
                                                                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                                                                    : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                                                            )}
                                                        >
                                                            {u.ai_settings?.is_active !== false ? 'Ativado' : 'Desativado'}
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-5 text-center">
                                                        <div className={cn(
                                                            "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest",
                                                            u.is_authorized || u.role === 'admin'
                                                                ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400"
                                                                : "bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400"
                                                        )}>
                                                            {(u.is_authorized || u.role === 'admin') ? <CheckCircle size={12} /> : <ShieldAlert size={12} />}
                                                            {(u.is_authorized || u.role === 'admin') ? 'Autorizado' : 'Bloqueado'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            {onMonitor && (
                                                                <button
                                                                    onClick={() => onMonitor(u)}
                                                                    disabled={isRoot}
                                                                    className="p-2 rounded-xl transition-all active:scale-95 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                                                    title="Monitorar / Acessar conta"
                                                                >
                                                                    <Eye size={20} />
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => handleToggleAuth(u.id, u.is_authorized, u.email)}
                                                                disabled={isRoot || actionLoading === u.id}
                                                                className={cn(
                                                                    "p-2 rounded-xl transition-all active:scale-95 disabled:opacity-30",
                                                                    u.is_authorized
                                                                        ? "text-red-500 hover:bg-red-50"
                                                                        : "text-emerald-500 hover:bg-emerald-50"
                                                                )}
                                                                title={u.is_authorized ? "Bloquear" : "Autorizar"}
                                                            >
                                                                {u.is_authorized ? <XCircle size={20} /> : <UserCheck size={20} />}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile Cards */}
                    <div className="md:hidden space-y-3">
                        {loading ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 text-center border border-slate-200 dark:border-slate-800">
                                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-500 mb-2" />
                                <p className="text-xs font-bold text-slate-500">Carregando...</p>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 text-center border border-slate-200 dark:border-slate-800">
                                <p className="text-sm text-slate-500">Nenhum usuário encontrado.</p>
                            </div>
                        ) : (
                            filteredUsers.map((u) => {
                                const isRoot = u.email.toLowerCase().trim() === ROOT_ADMIN;
                                return (
                                    <div key={u.id} className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
                                        <div className="flex items-start gap-3 mb-3">
                                            <div className={cn(
                                                "w-10 h-10 rounded-full flex items-center justify-center font-black shrink-0 text-sm",
                                                isRoot ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                            )}>
                                                {(u.full_name || u.email).charAt(0).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-sm text-slate-900 dark:text-white truncate flex items-center gap-1">
                                                    {u.full_name || 'Sem Nome'}
                                                    {isRoot && <Shield className="text-blue-500 shrink-0" size={12} />}
                                                </p>
                                                <p className="text-[10px] text-slate-400 truncate">{u.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className={cn(
                                                    "px-2 py-1 rounded-md text-[9px] font-black uppercase",
                                                    u.role === 'admin' ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                                )}>
                                                    {u.role}
                                                </span>
                                                <span className={cn(
                                                    "px-2 py-1 rounded-md text-[9px] font-black uppercase",
                                                    u.is_authorized || u.role === 'admin'
                                                        ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
                                                        : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                                                )}>
                                                    {(u.is_authorized || u.role === 'admin') ? '✓' : '✕'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                {onMonitor && !isRoot && (
                                                    <button
                                                        onClick={() => onMonitor(u)}
                                                        className="p-1.5 text-blue-500 rounded-lg"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleToggleAuth(u.id, u.is_authorized, u.email)}
                                                    disabled={isRoot || actionLoading === u.id}
                                                    className={cn(
                                                        "p-1.5 rounded-lg disabled:opacity-30",
                                                        u.is_authorized ? "text-red-500" : "text-emerald-500"
                                                    )}
                                                >
                                                    {u.is_authorized ? <XCircle size={16} /> : <UserCheck size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                                <UserPlus size={24} />
                            </div>
                            <h3 className="text-xl font-black tracking-tight mb-2">Pré-Autorizar E-mail</h3>
                            <p className="text-slate-500 text-sm font-medium mb-8">E-mails nesta lista serão autorizados automaticamente ao criar conta.</p>

                            <form onSubmit={handleAuthorizeEmail} className="space-y-4">
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input
                                        type="email"
                                        placeholder="email@exemplo.com"
                                        value={newEmail}
                                        onChange={(e) => setNewEmail(e.target.value)}
                                        required
                                        className="w-full pl-12 pr-6 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/5 transition-all text-sm font-bold"
                                    />
                                </div>
                                <button
                                    disabled={actionLoading === 'add-whitelist'}
                                    type="submit"
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2"
                                >
                                    {actionLoading === 'add-whitelist' ? <RefreshCw className="animate-spin" size={18} /> : 'Autorizar Acesso'}
                                </button>
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                        <div className="relative group max-w-md w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input
                                type="text"
                                placeholder="Buscar e-mail na lista..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-6 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
                            />
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                            <div className="px-4 md:px-8 py-4 md:py-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                <h3 className="font-black uppercase tracking-widest text-[9px] md:text-[10px] text-slate-400">Emails Pré-Autorizados</h3>
                                <span className="bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-[10px] font-black whitespace-nowrap shrink-0">{authorizedEmails.length} Ativos</span>
                            </div>
                            <div className="max-h-[500px] overflow-y-auto no-scrollbar">
                                <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
                                    {loading ? (
                                        <div className="px-8 py-20 text-center">
                                            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500 mb-4" />
                                            <p className="font-bold text-slate-500">Sincronizando lista...</p>
                                        </div>
                                    ) : filteredWhitelist.length === 0 ? (
                                        <div className="px-8 py-20 text-center">
                                            <p className="font-bold text-slate-500 italic">Nenhum e-mail pré-autorizado.</p>
                                        </div>
                                    ) : (
                                        filteredWhitelist.map((item) => (
                                            <div key={item.email} className="px-4 md:px-8 py-3 md:py-5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                                <div className="flex items-center gap-2 md:gap-4 min-w-0">
                                                    <div className="p-1.5 md:p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-lg md:rounded-xl shrink-0">
                                                        <CheckCircle size={16} className="md:w-[18px] md:h-[18px]" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-[13px] md:text-base text-slate-800 dark:text-slate-200 truncate md:whitespace-normal break-all">{item.email}</p>
                                                        <p className="text-[9px] md:text-[10px] text-slate-400 font-medium italic">Adicionado em {new Date(item.created_at).toLocaleDateString('pt-BR')}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleDeleteWhitelist(item.email)}
                                                    disabled={actionLoading === 'delete-' + item.email}
                                                    className="p-1.5 md:p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg md:rounded-xl transition-all shrink-0"
                                                >
                                                    {actionLoading === 'delete-' + item.email ? <RefreshCw className="animate-spin" size={16} /> : <Trash2 size={16} className="md:w-[18px] md:h-[18px]" />}
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
