import React, { useState, useEffect } from 'react';
import {
    ChevronDown, ChevronRight, Download,
    Info, Edit3, Save, Eye, EyeOff, Layout, GripVertical, Plus, Trash2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { cn } from '../lib/utils';
import { DREPreset, DREConfigItem, getDREStructure } from '../lib/dre_structure';
import { APP_CONFIG } from '../lib/app_config';

interface DREItem {
    id: string;
    label: string;
    value: number;
    highlight?: boolean;
    indent?: number;
    children?: DREItem[];
    info?: string;
    visible?: boolean;
    parentId?: string;
    isGroup?: boolean;
}

interface DREProps {
    data: DREItem[];
    t: any;
    userName?: string;
    isAdmin?: boolean;
    activePreset?: DREPreset | null;
    presets?: DREPreset[];
    onSwitchPreset?: (id: string) => void;
    onUpdatePreset?: (config: any) => void;
    onPreviewChange?: (config: Record<string, Partial<DREConfigItem>> | null) => void;
    isSaving?: boolean;
    userOverrides?: Record<string, Partial<DREConfigItem>> | null;
    isMonitoring?: boolean;
}

const DRERow: React.FC<{
    item: DREItem;
    depth?: number;
    isEditing?: boolean;
    onUpdateItem?: (id: string, updates: Partial<DREConfigItem>) => void;
    onAddItem?: (parentId: string) => void;
    onDeleteItem?: (id: string) => void;
    config?: Record<string, Partial<DREConfigItem>>;
}> = ({ item, depth = 0, isEditing, onUpdateItem, onAddItem, onDeleteItem, config }) => {
    const [isOpen, setIsOpen] = useState(true);
    const hasChildren = item.children && item.children.length > 0;

    const formatter = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });

    return (
        <div className={cn(!item.visible && !isEditing && "hidden")}>
            <div className="relative">
                <div
                    className={cn(
                        "flex flex-col md:flex-row md:items-center justify-between py-2 md:py-4 px-3 md:px-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group select-none gap-1 md:gap-0",
                        item.highlight && "bg-slate-100/50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 font-black",
                        depth > 0 && "text-xs md:text-sm",
                        !item.visible && isEditing && "opacity-30 grayscale bg-slate-100/50 dark:bg-slate-900/20 border-dashed border border-slate-300 dark:border-slate-700"
                    )}
                    onClick={(e) => {
                        if ((e.target as HTMLElement).closest('.action-btn')) return;
                        hasChildren && setIsOpen(!isOpen);
                    }}
                >
                    <div className="flex items-center gap-1 md:gap-2 min-w-0" style={{ paddingLeft: `${depth * 0.75}rem` }}>
                        {isEditing ? (
                            <div className="action-btn p-1 text-slate-300">
                                <GripVertical size={14} />
                            </div>
                        ) : (
                            hasChildren ? (
                                isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />
                            ) : (
                                <div className="w-4" />
                            )
                        )}

                        {isEditing ? (
                            <input
                                type="text"
                                className="action-btn bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-0.5 text-xs md:text-sm font-bold w-full max-w-xs focus:ring-2 focus:ring-blue-500 outline-none"
                                value={item.label}
                                onChange={(e) => onUpdateItem?.(item.id, { label: e.target.value })}
                                onClick={e => e.stopPropagation()}
                            />
                        ) : (
                            <span className={cn(
                                "text-slate-700 dark:text-slate-300 flex items-center gap-1 md:gap-2 text-xs md:text-sm truncate",
                                item.highlight && "text-slate-900 dark:text-white"
                            )}>
                                {item.label}
                            </span>
                        )}

                        {isEditing && (
                            <div className="flex items-center gap-1">
                                {item.isGroup && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onAddItem?.(item.id);
                                        }}
                                        className="action-btn p-1.5 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-emerald-600"
                                        title="Adicionar detalhamento"
                                    >
                                        <Plus size={14} />
                                    </button>
                                )}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onUpdateItem?.(item.id, { visible: !item.visible });
                                    }}
                                    className="action-btn p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400"
                                >
                                    {item.visible ? <Eye size={14} className="text-blue-500" /> : <EyeOff size={14} />}
                                </button>
                                {item.parentId && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm(`Tem certeza que deseja remover "${item.label}"?`)) {
                                                onDeleteItem?.(item.id);
                                            }
                                        }}
                                        className="action-btn p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600"
                                        title="Remover item"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2 md:gap-4 pl-5 md:pl-0">
                        <span className={cn(
                            "font-mono font-bold text-xs md:text-base shrink-0",
                            item.value < 0 ? "text-red-500" : (item.highlight ? "text-blue-600 dark:text-blue-400" : "text-slate-900 dark:text-white")
                        )}>
                            {formatter.format(item.value)}
                        </span>
                    </div>
                </div>
            </div>

            {hasChildren && isOpen && (
                <div className="animate-in slide-in-from-top-1 duration-200">
                    {item.children!.map((child: DREItem) => (
                        <DRERow
                            key={child.id}
                            item={child}
                            depth={depth + 1}
                            isEditing={isEditing}
                            onUpdateItem={onUpdateItem}
                            onAddItem={onAddItem}
                            onDeleteItem={onDeleteItem}
                            config={config}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const DRE: React.FC<DREProps> = ({
    data, userName, isAdmin, activePreset, presets, onSwitchPreset, onUpdatePreset, onPreviewChange, isSaving, userOverrides, isMonitoring
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [localConfig, setLocalConfig] = useState<Record<string, Partial<DREConfigItem>>>({});

    useEffect(() => {
        const initialConfig = userOverrides || activePreset?.config?.items;
        if (initialConfig) {
            setLocalConfig(initialConfig);
        } else {
            setLocalConfig({});
        }
    }, [activePreset, userOverrides]);

    const handleUpdateItem = (id: string, updates: Partial<DREConfigItem>) => {
        const next = { ...(localConfig || {}), [id]: { ...(localConfig[id] || {}), ...updates } };
        setLocalConfig(next);
        onPreviewChange?.(next);
    };

    const handleAddItem = (parentId: string) => {
        const newId = `custom_${Date.now()}`;
        setLocalConfig(prev => {
            const structure = getDREStructure(prev);
            const children = structure.filter((i: any) => i.parent_id === parentId);
            const maxOrder = children.length > 0 ? Math.max(...children.map((c: any) => c.order)) : 0;

            const next = {
                ...prev,
                [newId]: {
                    id: newId,
                    label: 'Novo Detalhamento',
                    visible: true,
                    order: maxOrder + 1,
                    parent_id: parentId
                }
            };
            onPreviewChange?.(next);
            return next;
        });
    };

    const handleDeleteItem = (id: string) => {
        setLocalConfig(prev => {
            const next = { ...prev };
            delete next[id];
            onPreviewChange?.(next);
            return next;
        });
    };

    const handleSave = () => {
        onUpdatePreset?.({ items: localConfig });
        onPreviewChange?.(null);
        setIsEditing(false);
    };

    const exportToExcel = () => {
        const flattenData = (items: DREItem[], depth = 0): any[] => {
            let result: any[] = [];
            items.forEach((item: DREItem) => {
                if (!isEditing && item.visible === false) return;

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
            [APP_CONFIG.dre_type === 'pessoal' ? "ATLAS - FLUXO FINANCEIRO PESSOAL" : "ATLAS DRE - RELATÓRIO ANALÍTICO"],
            ["Exportado em:", exportDate],
            ["Usuário:", userName || "Usuário do Sistema"],
            ["Preset:", activePreset?.name || "Padrão"],
            [],
            ["DESCRIÇÃO", "VALOR (BRL)"]
        ];

        const ws = XLSX.utils.aoa_to_sheet(headerInfo);
        XLSX.utils.sheet_add_json(ws, flattenData(data), {
            skipHeader: true,
            origin: "A7"
        });

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "DRE Atlas");
        XLSX.writeFile(wb, `DRE_Atlas_${activePreset?.slug || 'analitica'}_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="space-y-6">
            {isAdmin && (
                <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 md:p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-2xl">
                            <Layout size={20} />
                        </div>
                        <div>
                            <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">Presets de Estrutura</h4>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Personalize a visualização da DRE</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                            {presets?.map(p => (
                                <button
                                    key={p.id}
                                    onClick={() => onSwitchPreset?.(p.id)}
                                    className={cn(
                                        "px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all",
                                        activePreset?.id === p.id
                                            ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm"
                                            : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                    )}
                                >
                                    {p.name}
                                </button>
                            ))}
                        </div>

                        <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-700 mx-2" />

                        {isEditing ? (
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                            >
                                {isSaving ? <span className="animate-spin">...</span> : <Save size={16} />}
                                Salvar Alterações
                            </button>
                        ) : (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-500/20"
                            >
                                <Edit3 size={16} />
                                Editar Estrutura
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
                <div className="p-4 md:p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50 dark:bg-slate-800/50">
                    <div>
                        <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                            {isEditing
                                ? (isMonitoring ? `Editando DRE de: ${userName}` : `Editando Preset: ${activePreset?.name}`)
                                : (APP_CONFIG.dre_type === 'pessoal' ? 'Fluxo Analítico' : 'DRE Analítica')}
                        </h3>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">
                            {isMonitoring ? 'Personalização de Usuário' : (activePreset?.name || 'Estrutura Padrão')}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {isEditing && (
                            <button
                                onClick={() => {
                                    setIsEditing(false);
                                    setLocalConfig(userOverrides || activePreset?.config?.items || {});
                                    onPreviewChange?.(null);
                                }}
                                className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                            >
                                Cancelar
                            </button>
                        )}
                        <button
                            onClick={exportToExcel}
                            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black dark:hover:bg-slate-700 transition-all active:scale-95 shadow-lg"
                        >
                            <Download size={16} /> Exportar XLSX
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto no-scrollbar">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                        {data.map(item => (
                            <DRERow
                                key={item.id}
                                item={item}
                                isEditing={isEditing}
                                onUpdateItem={handleUpdateItem}
                                onAddItem={handleAddItem}
                                onDeleteItem={handleDeleteItem}
                                config={localConfig}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {isEditing && (
                <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 rounded-2xl">
                    <p className="text-xs text-amber-600 dark:text-amber-500 font-bold flex items-center gap-2">
                        <Info size={14} />
                        {isMonitoring ? (
                            <>Você está editando a DRE <strong>exclusiva</strong> do usuário <strong>{userName}</strong>. Estas mudanças não afetarão o preset global.</>
                        ) : (
                            <>Modo de Edição Ativo: As alterações feitas aqui serão aplicadas ao preset <strong>{activePreset?.name}</strong> e afetarão a visualização de todos os usuários.</>
                        )}
                    </p>
                </div>
            )}
        </div>
    );
};

export default DRE;
