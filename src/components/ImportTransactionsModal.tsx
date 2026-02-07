import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, FileText, Check, Trash2, AlertCircle, History } from 'lucide-react';
import Papa from 'papaparse';
import * as pdfjsLib from 'pdfjs-dist';
import { cn } from '../lib/utils';
import { suggestCategory, saveUserRule } from '../lib/import_rules';
import { getDREStructure } from '../lib/dre_structure';
import { supabase } from '../lib/supabase';

// Setup PDF.js worker using unpkg for consistency
const PDFJS_VERSION = pdfjsLib.version || '5.4.624';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

interface ImportTransactionsModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: any;
    selectedPeriod: { month: number; year: number };
    onSuccess: () => void;
    activePreset?: any;
}

interface SuggestedTransaction {
    id: string;
    date: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    payment_method: string;
    manual_category_set?: boolean;
}

const ImportTransactionsModal: React.FC<ImportTransactionsModalProps> = ({ isOpen, onClose, user, selectedPeriod, onSuccess, activePreset }) => {
    const [step, setStep] = useState<'upload' | 'review'>('upload');
    const [fileName, setFileName] = useState('');
    const [suggestions, setSuggestions] = useState<SuggestedTransaction[]>([]);
    const [importedHistory, setImportedHistory] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const dreStructure = getDREStructure(activePreset?.config?.items, user?.financial_profile_preset);
    const leafCategories = dreStructure.filter(i => i.visible && i.parent_id && !i.is_group);

    // Load import history for this specific user and month
    useEffect(() => {
        if (isOpen && user?.id) {
            const key = `atlas_import_history_${user.id}_${selectedPeriod.year}_${selectedPeriod.month}`;
            const stored = localStorage.getItem(key);
            if (stored) {
                try {
                    setImportedHistory(JSON.parse(stored));
                } catch (e) {
                    setImportedHistory([]);
                }
            } else {
                setImportedHistory([]);
            }
        }
    }, [isOpen, user?.id, selectedPeriod]);

    if (!isOpen) return null;

    const normalizeDate = (dateStr: string): string | null => {
        const dmy = dateStr.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
        const dm = dateStr.match(/(\d{2})\/(\d{2})/);
        if (dm) return `${selectedPeriod.year}-${dm[2]}-${dm[1]}`;
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return dateStr;
        return null;
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        setIsLoading(true);
        const reader = new FileReader();

        if (file.name.endsWith('.csv')) {
            reader.onload = (event) => {
                const text = event.target?.result as string;
                processCSV(text);
            };
            reader.readAsText(file);
        } else if (file.name.endsWith('.pdf')) {
            reader.onload = async (event) => {
                const arrayBuffer = event.target?.result as ArrayBuffer;
                processPDF(arrayBuffer);
            };
            reader.readAsArrayBuffer(file);
        } else {
            setIsLoading(false);
            alert('Formato de arquivo não suportado. Por favor, use .csv ou .pdf');
        }
    };

    const processCSV = (text: string) => {
        Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const parsed: SuggestedTransaction[] = [];
                results.data.forEach((row: any) => {
                    const keys = Object.keys(row);
                    const dateKey = keys.find(k => k.toLowerCase().includes('data') || k.toLowerCase().includes('date'));
                    const descKey = keys.find(k => k.toLowerCase().includes('desc') || k.toLowerCase().includes('hist'));
                    const valorKey = keys.find(k => k.toLowerCase().includes('valor') || k.toLowerCase().includes('amount'));

                    if (dateKey && valorKey && row[dateKey]) {
                        const dateStr = String(row[dateKey]);
                        const amountStr = String(row[valorKey] || '0');
                        const amount = parseFloat(amountStr.replace(',', '.').replace(/[^\d.-]/g, ''));
                        const description = descKey ? String(row[descKey] || 'Importado') : 'Importado';

                        if (!isNaN(amount)) {
                            const date = normalizeDate(dateStr);
                            if (date) {
                                parsed.push({
                                    id: Math.random().toString(36).substring(2, 11),
                                    date,
                                    description,
                                    amount: Math.abs(amount),
                                    type: amount >= 0 ? 'income' : 'expense',
                                    category: suggestCategory(description, user.id),
                                    payment_method: 'outro'
                                });
                            }
                        }
                    }
                });
                setSuggestions(parsed);
                setStep('review');
                setIsLoading(false);
            },
            error: () => {
                alert('Erro ao processar CSV.');
                setIsLoading(false);
            }
        });
    };

    const processPDF = async (arrayBuffer: ArrayBuffer) => {
        try {
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const items = textContent.items as any[];
                const sortedItems = items.sort((a, b) => {
                    if (Math.abs(a.transform[5] - b.transform[5]) < 5) {
                        return a.transform[4] - b.transform[4];
                    }
                    return b.transform[5] - a.transform[5];
                });
                const pageText = sortedItems.map(item => item.str).join(' ');
                fullText += pageText + '\n';
            }

            if (!fullText.trim()) throw new Error('O PDF parece estar vazio ou não possui texto selecionável.');

            const parsed: SuggestedTransaction[] = [];
            const normalizedText = fullText.replace(/[ \t]+/g, ' ');
            const dateRegex = /(\d{2}\/\d{2}\/\d{4})|(\d{2}\/\d{2})/g;
            const amountRegex = /(-?\d{1,3}(\.\d{3})*,\d{2})|(-?\d+,\d{2})/g;

            const anchorPoints: { index: number, date: string }[] = [];
            let match;
            while ((match = dateRegex.exec(normalizedText)) !== null) {
                anchorPoints.push({ index: match.index, date: match[0] });
            }

            for (let i = 0; i < anchorPoints.length; i++) {
                const current = anchorPoints[i];
                const next = anchorPoints[i + 1];
                const segment = normalizedText.substring(current.index, next ? next.index : normalizedText.length);
                const amounts = segment.match(amountRegex);

                if (amounts && amounts.length > 0) {
                    const amountStr = amounts[amounts.length - 1];
                    const amount = parseFloat(amountStr.replace(/\./g, '').replace(',', '.'));

                    if (!isNaN(amount)) {
                        let description = segment.replace(current.date, '').replace(amountStr, '').trim();
                        description = description.replace(/\s+/g, ' ');

                        const ignoreKeywords = ['SALDO', 'TOTAL', 'EXTRATO', 'CONTA', 'AGENCIA', 'RESUMO', 'LIMITE', 'ENCARGOS', 'DISPONIVEL', 'LANCAMENTOS'];
                        const isMeta = ignoreKeywords.some(kw => description.toUpperCase().includes(kw));

                        if (description.length >= 3 && !isMeta) {
                            const date = normalizeDate(current.date);
                            if (date && !dateRegex.test(description)) {
                                parsed.push({
                                    id: Math.random().toString(36).substring(2, 11),
                                    date,
                                    description: description.substring(0, 70),
                                    amount: Math.abs(amount),
                                    type: amount >= 0 ? 'income' : 'expense',
                                    category: suggestCategory(description, user.id),
                                    payment_method: 'pix'
                                });
                            }
                        }
                    }
                }
            }

            setSuggestions(parsed);
            setStep('review');
        } catch (error: any) {
            console.error('PDF Processing Error:', error);
            alert(`Erro ao processar PDF: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const updateSuggestion = (id: string, updates: Partial<SuggestedTransaction>) => {
        setSuggestions(prev => prev.map(s => s.id === id ? { ...s, ...updates, manual_category_set: updates.category ? true : s.manual_category_set } : s));
    };

    const removeSuggestion = (id: string) => {
        setSuggestions(prev => prev.filter(s => s.id !== id));
    };

    const handleConfirmAll = async () => {
        const missingCategories = suggestions.some(s => !s.category);
        if (missingCategories) {
            alert('Por favor, defina uma categoria para cada lançamento antes de confirmar.');
            return;
        }

        setIsSaving(true);
        try {
            const toInsert = suggestions.map(s => ({
                user_id: user.id,
                description: s.description,
                amount: s.amount,
                type: s.type,
                category: s.category,
                payment_method: s.payment_method,
                date: `${s.date}T12:00:00.000Z`,
            }));

            const { error } = await supabase.from('transactions').insert(toInsert);
            if (error) throw error;

            const key = `atlas_import_history_${user.id}_${selectedPeriod.year}_${selectedPeriod.month}`;
            const newHistory = [...new Set([...importedHistory, fileName])];
            localStorage.setItem(key, JSON.stringify(newHistory));
            setImportedHistory(newHistory);

            suggestions.forEach(s => {
                if (s.manual_category_set) {
                    saveUserRule(user.id, s.description, s.category);
                }
            });

            onSuccess();
            onClose();
            setTimeout(() => {
                setStep('upload');
                setSuggestions([]);
                setFileName('');
            }, 300);
        } catch (error: any) {
            console.error('Save error:', error);
            alert(`Erro ao salvar lançamentos: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                    <div>
                        <h3 className="text-xl font-black text-slate-900 dark:text-white leading-tight">Importação de Extrato</h3>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Processamento Digital de Finanças</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 no-scrollbar">
                    {step === 'upload' ? (
                        <div className="max-w-2xl mx-auto space-y-8">
                            <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2rem] bg-slate-50/50 dark:bg-slate-950/20 transition-all hover:bg-slate-100/50 dark:hover:bg-slate-900/40">
                                {isLoading ? (
                                    <div className="flex flex-col items-center gap-4 py-6">
                                        <div className="w-16 h-16 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
                                        <p className="text-slate-600 dark:text-slate-400 font-black uppercase tracking-widest text-[10px] animate-pulse">Analisando faturas...</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 text-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
                                            <Upload size={32} />
                                        </div>
                                        <h4 className="text-base font-black text-slate-800 dark:text-white mb-1">Selecione seu arquivo para importar</h4>
                                        <p className="text-[11px] text-slate-500 mb-6 max-w-xs text-center font-medium">Extratos em PDF ou faturas CSV para o período de {selectedPeriod.month + 1}/{selectedPeriod.year}</p>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileUpload}
                                            accept=".csv,.pdf"
                                            className="hidden"
                                        />
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="btn-primary flex items-center gap-2 px-8 py-3.5 text-xs font-black shadow-lg shadow-blue-500/20"
                                        >
                                            <FileText size={18} />
                                            Selecionar Arquivo
                                        </button>
                                    </>
                                )}
                            </div>

                            {importedHistory.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 text-slate-400 px-2">
                                        <History size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-widest">Arquivos já importados</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {importedHistory.map((name, i) => (
                                            <div key={i} className="flex items-center justify-between p-3.5 bg-emerald-50/30 dark:bg-emerald-900/10 border border-emerald-100/50 dark:border-emerald-900/20 rounded-2xl group transition-all">
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <FileText className="text-emerald-500 group-hover:scale-110 transition-transform" size={18} />
                                                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">{name}</span>
                                                </div>
                                                <div className="flex items-center gap-2 bg-emerald-500 text-white p-1 rounded-full shadow-lg shadow-emerald-500/30">
                                                    <Check size={10} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600">
                                        <FileText size={24} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800 dark:text-white mb-0.5">{fileName}</p>
                                        <div className="flex items-center gap-2">
                                            <span className="flex items-center gap-1 text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-full uppercase tracking-tighter">
                                                {suggestions.length} Itens
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-400">Referência: {selectedPeriod.month + 1}/{selectedPeriod.year}</span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setStep('upload')}
                                    className="text-[10px] font-black text-slate-400 hover:text-blue-600 uppercase tracking-widest border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-xl transition-all"
                                >
                                    Trocar Arquivo
                                </button>
                            </div>

                            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                                <div className="overflow-x-auto no-scrollbar">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-slate-50/50 dark:bg-slate-800/40 border-b border-slate-50 dark:border-slate-800">
                                            <tr>
                                                <th className="p-4 text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Data</th>
                                                <th className="p-4 text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Descrição</th>
                                                <th className="p-4 text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Valor (R$)</th>
                                                <th className="p-4 text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Fluxo</th>
                                                <th className="p-4 text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Categoria Analítica</th>
                                                <th className="p-4 w-10"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                            {suggestions.map(s => (
                                                <tr key={s.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                                    <td className="p-4">
                                                        <input
                                                            type="date"
                                                            value={s.date}
                                                            onChange={(e) => updateSuggestion(s.id, { date: e.target.value })}
                                                            className="bg-transparent text-xs font-black outline-none text-slate-600 dark:text-slate-400 focus:text-blue-600"
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <input
                                                            type="text"
                                                            value={s.description}
                                                            onChange={(e) => updateSuggestion(s.id, { description: e.target.value })}
                                                            className="bg-transparent text-xs font-bold w-full outline-none text-slate-700 dark:text-white focus:text-blue-600"
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={s.amount}
                                                            onChange={(e) => updateSuggestion(s.id, { amount: parseFloat(e.target.value) || 0 })}
                                                            className={cn(
                                                                "bg-slate-100/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg text-xs font-black w-24 outline-none transition-all",
                                                                s.type === 'income' ? "text-emerald-500 focus:ring-2 ring-emerald-500/20" : "text-red-500 focus:ring-2 ring-red-500/20"
                                                            )}
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <select
                                                            value={s.type}
                                                            onChange={(e) => updateSuggestion(s.id, { type: e.target.value as 'income' | 'expense' })}
                                                            className="bg-transparent text-[9px] font-black uppercase outline-none text-slate-500"
                                                        >
                                                            <option value="income">Entrada</option>
                                                            <option value="expense">Saída</option>
                                                        </select>
                                                    </td>
                                                    <td className="p-4">
                                                        <select
                                                            value={s.category}
                                                            onChange={(e) => updateSuggestion(s.id, { category: e.target.value })}
                                                            className={cn(
                                                                "w-full bg-slate-50 dark:bg-slate-800/80 p-2 rounded-xl text-[10px] font-black uppercase outline-none border-2 transition-all",
                                                                !s.category ? "border-amber-500/30 text-amber-600 bg-amber-50/50 dark:bg-amber-900/10" : (s.manual_category_set ? "border-blue-500/20 text-blue-600" : "border-transparent text-slate-500")
                                                            )}
                                                        >
                                                            <option value="">-- Vincular --</option>
                                                            {leafCategories.map(cat => (
                                                                <option key={cat.id} value={cat.id}>{cat.label}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="p-4">
                                                        <button onClick={() => removeSuggestion(s.id)} className="text-slate-300 hover:text-red-500 transition-colors p-2 opacity-0 group-hover:opacity-100">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-col gap-6">
                    {/* Disclaimer Centralizado */}
                    <div className="flex justify-center w-full">
                        <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-[0.2em] flex items-center justify-center gap-2 px-6 py-2 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full border border-emerald-500/20 shadow-sm animate-pulse">
                            <AlertCircle size={10} />
                            A extração automática pode não ser 100% precisa. Revise os dados antes de confirmar.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="flex items-center gap-4">
                            {step === 'review' && suggestions.length > 0 && (
                                <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                                        {suggestions.filter(s => s.category).length} de {suggestions.length} Itens Prontos
                                    </span>
                                </div>
                            )}
                            {step === 'review' && (
                                <div className="text-[10px] font-black text-slate-400 uppercase hidden sm:block">
                                    Saldo: {formatter.format(suggestions.reduce((acc, s) => acc + (s.type === 'income' ? s.amount : -s.amount), 0))}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 w-full sm:w-auto">
                            <button onClick={onClose} className="flex-1 sm:flex-none px-6 py-3 font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors">Fechar</button>
                            {step === 'review' && (
                                <button
                                    disabled={isSaving || suggestions.length === 0}
                                    onClick={handleConfirmAll}
                                    className={cn(
                                        "flex-1 sm:flex-none flex items-center justify-center gap-2 px-10 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl transition-all active:scale-95",
                                        suggestions.some(s => !s.category)
                                            ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none"
                                            : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/30"
                                    )}
                                >
                                    {isSaving ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <Check size={16} />
                                            Confirmar Lançamentos
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImportTransactionsModal;
