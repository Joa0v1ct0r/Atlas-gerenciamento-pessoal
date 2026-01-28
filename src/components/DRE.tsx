import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, TrendingUp, TrendingDown, Info, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { cn } from '../lib/utils';

interface DREItem {
    id: string;
    label: string;
    value: number;
    highlight?: boolean;
    indent?: number;
    children?: DREItem[];
    info?: string;
}

interface DREProps {
    data: DREItem[];
    t: any;
    userName?: string;
}

const DRERow: React.FC<{ item: DREItem; depth?: number }> = ({ item, depth = 0 }) => {
    const [isOpen, setIsOpen] = useState(true);
    const [showInfo, setShowInfo] = useState(false);
    const hasChildren = item.children && item.children.length > 0;

    const formatter = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });

    return (
        <>
            <div className="relative">
                <div
                    className={cn(
                        "flex flex-col md:flex-row md:items-center justify-between py-2 md:py-4 px-3 md:px-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group select-none gap-1 md:gap-0",
                        item.highlight && "bg-slate-100/50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 font-black",
                        depth > 0 && "text-xs md:text-sm",
                        showInfo && "bg-blue-50/50 dark:bg-blue-900/10"
                    )}
                    onClick={(e) => {
                        // Prevent toggle when clicking info button
                        if ((e.target as HTMLElement).closest('.info-btn')) return;
                        hasChildren && setIsOpen(!isOpen);
                    }}
                >
                    <div className="flex items-center gap-1 md:gap-2 min-w-0" style={{ paddingLeft: `${depth * 0.75}rem` }}>
                        {hasChildren ? (
                            isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />
                        ) : (
                            <div className="w-4" />
                        )}
                        <span className={cn(
                            "text-slate-700 dark:text-slate-300 flex items-center gap-1 md:gap-2 text-xs md:text-sm truncate",
                            item.highlight && "text-slate-900 dark:text-white"
                        )}>
                            {item.label}
                            {item.info && (
                                <button
                                    onClick={() => setShowInfo(!showInfo)}
                                    className={cn(
                                        "info-btn p-1 rounded-full text-slate-400 hover:text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all",
                                        showInfo && "text-blue-500 bg-blue-100 dark:bg-blue-900/30"
                                    )}
                                    title="Mais informações"
                                >
                                    <Info size={14} />
                                </button>
                            )}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 md:gap-4 pl-5 md:pl-0">
                        <span className={cn(
                            "font-mono font-bold text-xs md:text-base shrink-0",
                            item.value < 0 ? "text-red-500" : (item.highlight ? "text-blue-600 dark:text-blue-400" : "text-slate-900 dark:text-white")
                        )}>
                            {formatter.format(item.value)}
                        </span>
                        {item.highlight && item.value > 0 && (
                            <TrendingUp size={16} className="text-emerald-500" />
                        )}
                        {item.highlight && item.value < 0 && (
                            <TrendingDown size={16} className="text-red-500" />
                        )}
                    </div>
                </div>

                {/* Info Card Popover */}
                {showInfo && (
                    <div className="absolute z-20 left-12 top-full mt-2 w-72 bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-xl border border-slate-200 dark:border-slate-700 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="text-sm font-black text-slate-900 dark:text-white">{item.label.replace(/^[+-=]\s/, '')}</h4>
                            <button
                                onClick={() => setShowInfo(false)}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                                <X size={14} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                            {item.info}
                        </p>
                        <div className="absolute top-[-6px] left-6 w-3 h-3 bg-white dark:bg-slate-800 border-t border-l border-slate-200 dark:border-slate-700 rotate-45"></div>
                    </div>
                )}
            </div>

            {hasChildren && isOpen && (
                <div className="animate-in slide-in-from-top-1 duration-200">
                    {item.children!.map(child => (
                        <DRERow key={child.id} item={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </>
    );
};

const DRE: React.FC<DREProps> = ({ data, userName }) => {
    const exportToExcel = () => {
        const flattenData = (items: DREItem[], depth = 0): any[] => {
            let result: any[] = [];
            items.forEach(item => {
                result.push({
                    "Descrição": "  ".repeat(depth) + item.label,
                    "Valor": item.value
                });
                if (item.children) {
                    result = [...result, ...flattenData(item.children, depth + 1)];
                }
            });
            return result;
        };

        const exportDate = new Date().toLocaleString('pt-BR');
        const headerInfo = [
            ["ATLAS DRE - RELATÓRIO ANALÍTICO"],
            ["Exportado em:", exportDate],
            ["Usuário:", userName || "Usuário do Sistema"],
            [], // Empty row for spacing
            ["DESCRIÇÃO", "VALOR (BRL)"] // Table Header
        ];

        // Create worksheet from Header Info
        const ws = XLSX.utils.aoa_to_sheet(headerInfo);

        // Add actual data starting after the header
        XLSX.utils.sheet_add_json(ws, flattenData(data), {
            skipHeader: true,
            origin: "A6"
        });

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "DRE Atlas");
        XLSX.writeFile(wb, `DRE_Atlas_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
            <div className="p-4 md:p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50 dark:bg-slate-800/50">
                <div>
                    <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white tracking-tight">DRE Analítica</h3>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Demonstração do Resultado do Exercício</p>
                </div>
                <button
                    onClick={exportToExcel}
                    className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black dark:hover:bg-slate-700 transition-all active:scale-95 shadow-lg"
                >
                    <Download size={16} /> Exportar XLSX
                </button>
            </div>

            <div className="overflow-x-auto no-scrollbar">
                <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {data.map(item => (
                        <DRERow key={item.id} item={item} />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DRE;
