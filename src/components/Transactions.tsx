import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { APP_CONFIG } from '../lib/app_config';
import {
    Plus, Trash2, FileText, DollarSign, X, TrendingUp, TrendingDown,
    Filter, Pencil, UserCog, Lock, Unlock
} from 'lucide-react';
import { cn } from '../lib/utils';
import { getDREStructure, DREPreset, DREConfigItem } from '../lib/dre_structure';
import ImportTransactionsModal from './ImportTransactionsModal';

interface Transaction {
    id: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
    payment_method?: string;
    last_edited_by?: string;
}

interface TransactionsProps {
    user: any;
    selectedPeriod: { month: number; year: number };
    isMonthClosed: boolean;
    onToggleClosure: () => void;
    isMonitoring: boolean;
    adminUser?: any;
    activePreset?: DREPreset | null;
    userOverrides?: Record<string, Partial<DREConfigItem>> | null;
}

// Static fallbacks for structure if needed, but we'll prefer dynamic building
const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const PAYMENT_METHODS = [
    { id: 'dinheiro', label: 'Dinheiro' },
    { id: 'pix', label: 'Pix' },
    { id: 'cartao_credito', label: 'Cartão Crédito' },
    { id: 'cartao_debito', label: 'Cartão Débito' },
    { id: 'cheque', label: 'Cheque' },
    { id: 'outro', label: 'Outro' }
];

const Transactions: React.FC<TransactionsProps> = ({ user, selectedPeriod, isMonthClosed, onToggleClosure, isMonitoring, adminUser, activePreset, userOverrides }) => {
    // Build Dynamic Groups from Preset and Overrides
    const dreStructure = getDREStructure(userOverrides || activePreset?.config?.items, user?.financial_profile_preset);

    // Get all visible leaf categories (items with parent_id)
    const allItems = dreStructure.filter(i => i.visible && i.parent_id);
    const allGroups = dreStructure.filter(i => i.visible && i.is_group);

    const buildGroups = (rootGroupId: string) => {
        // Find immediate children of the root that are groups
        const subGroups = allGroups.filter(g => g.parent_id === rootGroupId);

        const groups: any[] = [];

        // Root might have direct leaf children
        const rootLeafs = allItems.filter(i => i.parent_id === rootGroupId);
        if (rootLeafs.length > 0) {
            groups.push({
                id: rootGroupId,
                label: dreStructure.find(s => s.id === rootGroupId)?.label || 'Principal',
                options: rootLeafs.map(l => ({ id: l.id, label: l.label }))
            });
        }

        // Add subgroups and their leaf children
        subGroups.forEach(sg => {
            const sgLeafs = allItems.filter(i => i.parent_id === sg.id);
            if (sgLeafs.length > 0) {
                groups.push({
                    id: sg.id,
                    label: sg.label,
                    options: sgLeafs.map(l => ({ id: l.id, label: l.label }))
                });
            }
        });

        return groups;
    };

    const incomeGroups = APP_CONFIG.dre_type === 'pessoal'
        ? buildGroups('group_inflows')
        : buildGroups('group_gross_revenue');

    const expenseGroups = APP_CONFIG.dre_type === 'pessoal' ? [
        ...buildGroups('group_fixed_costs'),
        ...buildGroups('group_variable_expenses'),
        ...buildGroups('group_investments')
    ] : [
        ...buildGroups('group_deductions'),
        ...buildGroups('group_costs'),
        ...buildGroups('group_op_expenses'),
        ...buildGroups('group_depreciation'),
        ...buildGroups('group_taxes')
    ];
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        type: 'income' as 'income' | 'expense',
        group: '', // Selected broad category ID
        category: '', // Selected detail ID (actual value saved)
        payment_method: '',
        date: '' // Will be set on open
    });

    const getSelectedPeriodDefaultDate = () => {
        const now = new Date();
        const isCurrentPeriod = now.getMonth() === selectedPeriod.month && now.getFullYear() === selectedPeriod.year;
        const day = isCurrentPeriod ? now.getDate() : 1;
        return `${selectedPeriod.year}-${String(selectedPeriod.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    };

    useEffect(() => {
        fetchTransactions();
    }, [selectedPeriod, user?.id]);

    const fetchTransactions = async () => {
        setIsLoading(true);
        // Date range for selected period
        const startDate = new Date(selectedPeriod.year, selectedPeriod.month, 1).toISOString();
        const endDate = new Date(selectedPeriod.year, selectedPeriod.month + 1, 0, 23, 59, 59, 999).toISOString();

        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('user_id', user.id)
            .gte('date', startDate)
            .lte('date', endDate)
            .order('date', { ascending: false });

        if (error) {
            console.error('Error fetching transactions:', error);
        } else {
            setTransactions(data || []);
        }
        setIsLoading(false);
    };

    const handleEdit = (transaction: Transaction) => {
        // Find group based on category
        const allGroups = transaction.type === 'income' ? incomeGroups : expenseGroups;
        let foundGroup = '';
        for (const group of allGroups) {
            if (group.options.find((opt: any) => opt.id === transaction.category)) {
                foundGroup = group.id;
                break;
            }
        }

        setEditingId(transaction.id);
        setFormData({
            description: transaction.description,
            amount: transaction.amount.toString(),
            type: transaction.type,
            group: foundGroup,
            category: transaction.category,
            payment_method: transaction.payment_method || '',
            date: transaction.date.split('T')[0]
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (isMonthClosed && !isMonitoring) {
            alert("Este mês está fechado para edições.");
            return;
        }

        setIsSubmitting(true);

        // Fix amount parsing for number input
        const amountValue = parseFloat(formData.amount);

        if (isNaN(amountValue)) {
            alert('Valor inválido');
            setIsSubmitting(false);
            return;
        }

        // If description is empty, use the category label
        let descriptionToSend = formData.description.trim();
        if (!descriptionToSend) {
            const allGroups = [...incomeGroups, ...expenseGroups];
            for (const group of allGroups) {
                const option = group.options.find((opt: any) => opt.id === formData.category);
                if (option) {
                    descriptionToSend = option.label;
                    break;
                }
            }
        }
        // Fallback if still empty (shouldn't happen with valid category)
        if (!descriptionToSend) descriptionToSend = 'Lançamento';

        let error;

        const commonData = {
            description: descriptionToSend,
            amount: amountValue,
            type: formData.type,
            category: formData.category,
            payment_method: formData.payment_method,
            date: `${formData.date}T12:00:00.000Z`,
            last_edited_by: adminUser ? adminUser.full_name : null,
            last_edited_at: adminUser ? new Date().toISOString() : null
        };

        if (editingId) {
            // Update existing
            const result = await supabase
                .from('transactions')
                .update(commonData)
                .eq('id', editingId)
                .eq('user_id', user.id); // Extra safety
            error = result.error;
        } else {
            // Insert new
            const result = await supabase
                .from('transactions')
                .insert({
                    user_id: user.id,
                    ...commonData
                });
            error = result.error;
        }

        if (error) {
            console.error('Error saving transaction:', error);
            alert('Erro ao salvar lançamento: ' + (error.message || 'Erro desconhecido'));
        } else {
            setIsModalOpen(false);
            setEditingId(null); // Reset editing state
            setFormData({
                description: '',
                amount: '',
                type: 'income',
                group: '',
                category: '',
                payment_method: '',
                date: getSelectedPeriodDefaultDate()
            });
            fetchTransactions();
        }
        setIsSubmitting(false);
    };

    const handleDelete = async (id: string) => {
        if (isMonthClosed && !isMonitoring) {
            alert("Este mês está fechado para edições.");
            return;
        }

        if (!confirm('Tem certeza que deseja excluir este lançamento?')) return;

        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting transaction:', error);
        } else {
            fetchTransactions();
        }
    };

    const formatter = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });

    const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    const balance = totalIncome - totalExpense;

    // Helper to find label for a category ID
    const getCategoryLabel = (id: string) => {
        const allGroups = [...incomeGroups, ...expenseGroups];
        for (const group of allGroups) {
            const option = group.options.find((opt: any) => opt.id === id);
            if (option) return option.label;
        }
        return id;
    };

    const currentGroups = formData.type === 'income' ? incomeGroups : expenseGroups;

    const getDynamicFontSize = (value: number) => {
        const absValue = Math.abs(value);
        const digits = Math.floor(absValue).toString().length;
        if (digits > 8) return "text-[16px] md:text-2xl"; // Very long numbers
        if (digits > 5) return "text-[20px] md:text-2xl"; // Medium numbers
        return "text-2xl"; // Standard
    };

    return (
        <div className="space-y-8 animate-fade-in text-slate-900 dark:text-white">
            {/* Header / Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 p-4 md:p-6 rounded-xl md:rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-500 mb-1">Entradas</p>
                        <h3 className={cn("font-black text-emerald-500 transition-all", getDynamicFontSize(totalIncome))}>
                            {formatter.format(totalIncome)}
                        </h3>
                    </div>
                    <div className="p-3 bg-emerald-100 dark:bg-emerald-900/20 text-emerald-500 rounded-xl">
                        <TrendingUp size={24} />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 md:p-6 rounded-xl md:rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-500 mb-1">Saídas</p>
                        <h3 className={cn("font-black text-red-500 transition-all", getDynamicFontSize(totalExpense))}>
                            {formatter.format(totalExpense)}
                        </h3>
                    </div>
                    <div className="p-3 bg-red-100 dark:bg-red-900/20 text-red-500 rounded-xl">
                        <TrendingDown size={24} />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 md:p-6 rounded-xl md:rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-500 mb-1">Saldo do Período</p>
                        <h3 className={cn("font-black transition-all",
                            balance >= 0 ? "text-blue-500" : "text-red-500",
                            getDynamicFontSize(balance)
                        )}>
                            {formatter.format(balance)}
                        </h3>
                    </div>
                    <div className={cn("p-3 rounded-xl", balance >= 0 ? "bg-blue-100 dark:bg-blue-900/20 text-blue-500" : "bg-red-100 dark:bg-red-900/20 text-red-500")}>
                        <DollarSign size={24} />
                    </div>
                </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between bg-white dark:bg-slate-900 p-3 md:p-4 rounded-xl md:rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden relative">

                {isMonthClosed && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 text-slate-500 text-[10px] md:text-sm font-bold bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                        <Filter size={14} className="md:w-4 md:h-4" />
                        <span>{selectedPeriod.month + 1}/{selectedPeriod.year}</span>
                    </div>

                    {isMonthClosed && (
                        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-[10px] md:text-sm font-black bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20 uppercase tracking-tighter">
                            <Lock size={14} className="animate-pulse" />
                            <span>Mês Fechado</span>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {/* Botão Fechar Mês (Solo para Admins em Monitoração) */}
                    {isMonitoring && (
                        <button
                            onClick={onToggleClosure}
                            className={cn(
                                "flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-sm transition-all active:scale-95 shadow-lg",
                                isMonthClosed
                                    ? "bg-amber-500 text-white shadow-amber-500/20"
                                    : "bg-slate-900 dark:bg-white dark:text-slate-900 text-white hover:opacity-90"
                            )}
                        >
                            {isMonthClosed ? <Unlock size={16} /> : <Lock size={16} />}
                            {isMonthClosed ? "Reabrir Mês" : "Fechar Mês"}
                        </button>
                    )}

                    {/* Botões de Ação - Só aparecem se o mês NÃO estiver fechado ou se for monitoração */}
                    {!(isMonthClosed && !isMonitoring) && (
                        <>
                            <button
                                onClick={() => setIsImportModalOpen(true)}
                                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 md:px-8 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-sm border-2 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all active:scale-95"
                            >
                                <FileText size={16} className="md:w-5 md:h-5" />
                                Lançar por PDF/Extrato
                            </button>

                            <button
                                onClick={() => {
                                    setEditingId(null);
                                    setFormData({
                                        description: '',
                                        amount: '',
                                        type: 'income',
                                        group: '',
                                        category: '',
                                        payment_method: '',
                                        date: getSelectedPeriodDefaultDate()
                                    });
                                    setIsModalOpen(true);
                                }}
                                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 md:px-8 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-sm shadow-xl bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20 transition-all active:scale-95"
                            >
                                <Plus size={16} className="md:w-5 md:h-5" />
                                Lançar Dados
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* List - Desktop Table */}
            <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                            <tr>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500">Data</th>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500">Descrição</th>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500">Categoria</th>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500">Pagamento</th>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500 text-right">Valor</th>
                                <th className="p-6 text-xs font-black uppercase tracking-widest text-slate-500 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="p-12 text-center text-slate-500">Carregando lançamentos...</td>
                                </tr>
                            ) : transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-12 text-center text-slate-500">
                                        <div className="flex flex-col items-center justify-center gap-4">
                                            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300">
                                                <FileText size={32} />
                                            </div>
                                            <p>Nenhum lançamento neste período.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                transactions.map(t => (
                                    <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                        <td className="p-6 font-medium text-slate-600 dark:text-slate-400">
                                            {new Date(t.date).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                                        </td>
                                        <td className="p-6 font-bold">
                                            {t.description}
                                            {t.last_edited_by && (
                                                <div className="flex items-center gap-1 mt-1 text-[10px] text-blue-500 font-bold uppercase tracking-wide bg-blue-50 dark:bg-blue-900/20 w-fit px-2 py-0.5 rounded-full">
                                                    <UserCog size={10} />
                                                    Editado por {t.last_edited_by}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-6">
                                            <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400">
                                                {getCategoryLabel(t.category)}
                                            </span>
                                        </td>
                                        <td className="p-6">
                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">
                                                {PAYMENT_METHODS.find(pm => pm.id === t.payment_method)?.label || '-'}
                                            </span>
                                        </td>
                                        <td className={cn("p-6 text-right font-black font-mono", t.type === 'income' ? "text-emerald-500" : "text-red-500")}>
                                            {formatter.format(t.amount)}
                                        </td>
                                        <td className="p-6 text-center">
                                            <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => {
                                                        if (isMonthClosed && !isMonitoring) {
                                                            alert("Este mês está fechado para edições.");
                                                            return;
                                                        }
                                                        handleEdit(t);
                                                    }}
                                                    className={cn(
                                                        "p-2 rounded-lg transition-colors",
                                                        isMonthClosed && !isMonitoring
                                                            ? "bg-slate-50 dark:bg-slate-800 text-slate-300 cursor-not-allowed"
                                                            : "hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-400 hover:text-blue-500"
                                                    )}
                                                    title={isMonthClosed && !isMonitoring ? "Mês Fechado" : "Editar"}
                                                >
                                                    {isMonthClosed && !isMonitoring ? <Lock size={16} /> : <Pencil size={18} />}
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(t.id)}
                                                    className={cn(
                                                        "p-2 rounded-lg transition-colors",
                                                        isMonthClosed && !isMonitoring
                                                            ? "bg-slate-50 dark:bg-slate-800 text-slate-300 cursor-not-allowed"
                                                            : "hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500"
                                                    )}
                                                    title={isMonthClosed && !isMonitoring ? "Mês Fechado" : "Excluir"}
                                                >
                                                    {isMonthClosed && !isMonitoring ? <Lock size={16} /> : <Trash2 size={18} />}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* List - Mobile Cards */}
            <div className="md:hidden space-y-3">
                {isLoading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 text-center text-slate-500 border border-slate-200 dark:border-slate-800">
                        Carregando lançamentos...
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 text-center text-slate-500 border border-slate-200 dark:border-slate-800">
                        <div className="flex flex-col items-center justify-center gap-3">
                            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300">
                                <FileText size={24} />
                            </div>
                            <p className="text-sm">Nenhum lançamento neste período.</p>
                        </div>
                    </div>
                ) : (
                    transactions.map(t => (
                        <div key={t.id} className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{t.description}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <p className="text-[10px] text-slate-400 font-medium">{getCategoryLabel(t.category)}</p>
                                        <span className="text-[10px] text-slate-300">•</span>
                                        <p className="text-[10px] text-blue-500 font-bold uppercase tracking-tight">
                                            {PAYMENT_METHODS.find(pm => pm.id === t.payment_method)?.label || '-'}
                                        </p>
                                    </div>
                                </div>
                                <span className={cn("font-mono font-black text-sm shrink-0 ml-2", t.type === 'income' ? "text-emerald-500" : "text-red-500")}>
                                    {formatter.format(t.amount)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <span className="text-[10px] text-slate-400 font-medium">
                                    {new Date(t.date).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => {
                                            if (isMonthClosed && !isMonitoring) {
                                                alert("Este mês está fechado para edições.");
                                                return;
                                            }
                                            handleEdit(t);
                                        }}
                                        className={cn(
                                            "p-1.5 rounded-lg transition-colors",
                                            isMonthClosed && !isMonitoring
                                                ? "bg-slate-100 dark:bg-slate-800 text-slate-300"
                                                : "text-slate-400 hover:text-blue-500"
                                        )}
                                    >
                                        {isMonthClosed && !isMonitoring ? <Lock size={14} /> : <Pencil size={14} />}
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (isMonthClosed && !isMonitoring) {
                                                alert("Este mês está fechado para edições.");
                                                return;
                                            }
                                            handleDelete(t.id);
                                        }}
                                        className={cn(
                                            "p-1.5 rounded-lg transition-colors",
                                            isMonthClosed && !isMonitoring
                                                ? "bg-slate-100 dark:bg-slate-800 text-slate-300"
                                                : "text-slate-400 hover:text-red-500"
                                        )}
                                    >
                                        {isMonthClosed && !isMonitoring ? <Lock size={14} /> : <Trash2 size={14} />}
                                    </button>
                                </div>
                            </div>
                            {t.last_edited_by && (
                                <div className="flex items-center gap-1 mt-2 text-[9px] text-blue-500 font-bold uppercase tracking-wide bg-blue-50 dark:bg-blue-900/20 w-fit px-2 py-0.5 rounded-full">
                                    <UserCog size={8} />
                                    Editado por {t.last_edited_by}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl md:rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                        <div className="p-4 md:p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 shrink-0">
                            <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
                                {editingId ? 'Editar Lançamento' : 'Novo Lançamento'}
                            </h3>
                            <button onClick={() => { setIsModalOpen(false); setEditingId(null); }} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                                <X size={18} className="md:w-5 md:h-5" />
                            </button>
                        </div>

                        {adminUser && (
                            <div className="px-4 md:px-6 py-1.5 md:py-2 bg-blue-500 text-white text-[10px] md:text-xs font-bold text-center shrink-0">
                                MODO DE MONITORAÇÃO: Você está editando como {adminUser.full_name}
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto p-4 md:p-6 no-scrollbar">
                            <form id="transaction-form" onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                                <div className="grid grid-cols-2 gap-3 md:gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, type: 'income', group: '', category: '' })}
                                        className={cn(
                                            "p-3 md:p-4 rounded-xl border-2 font-black flex items-center justify-center gap-2 transition-all text-xs md:text-base",
                                            formData.type === 'income'
                                                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600"
                                                : "border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-300"
                                        )}
                                    >
                                        <TrendingUp size={18} className="md:w-5 md:h-5" /> Receita
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, type: 'expense', group: '', category: '' })}
                                        className={cn(
                                            "p-3 md:p-4 rounded-xl border-2 font-black flex items-center justify-center gap-2 transition-all text-xs md:text-base",
                                            formData.type === 'expense'
                                                ? "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-600"
                                                : "border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-300"
                                        )}
                                    >
                                        <TrendingDown size={18} className="md:w-5 md:h-5" /> Despesa
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {/* Step 1: Broad Category */}
                                    <div>
                                        <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5 md:mb-2">Categoria Geral</label>
                                        <select
                                            required
                                            className="input-field appearance-none py-2.5 md:py-3 text-sm"
                                            value={formData.group}
                                            onChange={e => setFormData({ ...formData, group: e.target.value, category: '' })}
                                        >
                                            <option value="">Selecione o grupo...</option>
                                            {currentGroups.map((group: any) => (
                                                <option key={group.id} value={group.id}>{group.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Step 2: Detail (Dependent on Step 1) */}
                                    <div>
                                        <label className={cn(
                                            "block text-[10px] md:text-xs font-black uppercase tracking-widest mb-1.5 md:mb-2 transition-colors",
                                            formData.group ? "text-slate-500" : "text-slate-300"
                                        )}>
                                            Detalhamento
                                        </label>
                                        <select
                                            required
                                            disabled={!formData.group}
                                            className={cn(
                                                "input-field appearance-none transition-all py-2.5 md:py-3 text-sm",
                                                !formData.group
                                                    ? "bg-slate-100 dark:bg-slate-800/50 text-slate-400 cursor-not-allowed border-slate-100 dark:border-slate-800"
                                                    : "bg-white dark:bg-slate-900"
                                            )}
                                            value={formData.category}
                                            onChange={e => setFormData({ ...formData, category: e.target.value })}
                                        >
                                            <option value="">
                                                {formData.group ? "Selecione o detalhe..." : "Selecione primeiro a categoria"}
                                            </option>
                                            {formData.group && currentGroups.find((g: any) => g.id === formData.group)?.options.map((opt: any) => (
                                                <option key={opt.id} value={opt.id}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 md:gap-4">
                                        <div>
                                            <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5 md:mb-2">Valor (R$)</label>
                                            <input
                                                required
                                                type="number"
                                                step="0.01"
                                                placeholder="0,00"
                                                className="input-field font-mono py-2.5 md:py-3 text-sm"
                                                value={formData.amount}
                                                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5 md:mb-2">Data</label>
                                            <div className="input-field flex items-center px-4 py-2.5 md:py-3 gap-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                                                <div className="relative flex items-center gap-1 group">
                                                    <select
                                                        required
                                                        className="bg-slate-100 dark:bg-slate-800 border-none px-2 py-0.5 rounded-md focus:ring-1 focus:ring-blue-500 font-black text-sm outline-none cursor-pointer appearance-none text-blue-600 dark:text-blue-400 min-w-[40px] text-center"
                                                        value={formData.date ? parseInt(formData.date.split('-')[2]) : 1}
                                                        onChange={e => {
                                                            const newDay = e.target.value.padStart(2, '0');
                                                            const [y, m] = formData.date.split('-');
                                                            setFormData({ ...formData, date: `${y}-${m}-${newDay}` });
                                                        }}
                                                    >
                                                        {Array.from({ length: new Date(selectedPeriod.year, selectedPeriod.month + 1, 0).getDate() }, (_, i) => i + 1).map(day => (
                                                            <option key={day} value={day}>{day}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <span className="text-slate-400 dark:text-slate-500 text-sm font-bold truncate">
                                                    de {MONTH_NAMES[selectedPeriod.month]} de {selectedPeriod.year}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5 md:mb-2">Forma de Pagamento</label>
                                        <select
                                            required
                                            className="input-field appearance-none py-2.5 md:py-3 text-sm"
                                            value={formData.payment_method}
                                            onChange={e => setFormData({ ...formData, payment_method: e.target.value })}
                                        >
                                            <option value="">Selecione a forma de pagamento...</option>
                                            {PAYMENT_METHODS.map(method => (
                                                <option key={method.id} value={method.id}>{method.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5 md:mb-2">Descrição (Opcional)</label>
                                        <input
                                            type="text"
                                            placeholder="Ex: Venda de Consultoria, Conta de Luz..."
                                            className="input-field py-2.5 md:py-3 text-sm"
                                            value={formData.description}
                                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="p-4 md:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 shrink-0">
                            <button
                                type="submit"
                                form="transaction-form"
                                disabled={isSubmitting}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 md:py-3.5 rounded-xl font-black flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 text-sm md:text-base shadow-lg shadow-blue-500/20"
                            >
                                {isSubmitting ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        {editingId ? <Pencil size={18} /> : <Plus size={18} />}
                                        {editingId ? 'Salvar Alterações' : 'Confirmar Lançamento'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ImportTransactionsModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                user={user}
                selectedPeriod={selectedPeriod}
                onSuccess={fetchTransactions}
                activePreset={activePreset}
            />
        </div>
    );
};

export default Transactions;
