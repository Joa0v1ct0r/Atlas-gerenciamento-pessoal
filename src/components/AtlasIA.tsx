import React, { useState, useEffect } from 'react';
import {
    Brain,
    TrendingDown,
    AlertTriangle,
    CheckCircle2,
    Lightbulb,
    ArrowRight,
    Search,
    ChevronRight,
    Zap,
    History,
    ShieldCheck,
    Lock,
    X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Summary } from '../lib/calculations';
import { generateInsights, Insight } from '../lib/atlas_ia_engine';
import { supabase } from '../lib/supabase';
import { getDREStructure } from '../lib/dre_structure';

interface AtlasIAProps {
    summary: Summary;
    user: any;
    profileId?: string;
    onNavigate?: (tab: string) => void;
}

const AtlasIA: React.FC<AtlasIAProps> = ({ summary, user, profileId = 'clt', onNavigate }) => {
    const [insights, setInsights] = useState<Insight[]>([]);
    const [aiSettings, setAiSettings] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeAction, setActiveAction] = useState<string | null>(null);

    useEffect(() => {
        const fetchSettings = async () => {
            if (!user?.id) return;
            const { data } = await supabase
                .from('atlas_ai_user_settings')
                .select('*')
                .eq('user_id', user.id)
                .single();
            setAiSettings(data);
            setLoading(false);
        };
        fetchSettings();
    }, [user?.id]);

    useEffect(() => {
        if (!loading) {
            const generated = generateInsights(summary, profileId, aiSettings);
            setInsights(generated);
        }
    }, [summary, profileId, aiSettings, loading]);

    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <Brain className="w-10 h-10 text-blue-500 animate-pulse" />
            </div>
        );
    }

    if (aiSettings && aiSettings.is_active === false) {
        return (
            <div className="flex flex-col items-center justify-center p-20 text-center space-y-6">
                <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-3xl flex items-center justify-center text-slate-400">
                    <Lock size={40} />
                </div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Ferramenta Indisponível</h3>
                <p className="max-w-md text-slate-500 font-medium italic">A ferramenta não está disponível para você no momento!</p>
            </div>
        );
    }

    const alerts = insights.filter(i => i.type === 'alerta');
    const recommendations = insights.filter(i => i.type === 'recomendacao' || i.type === 'insight');
    const positives = insights.filter(i => i.type === 'positivo');

    const guidedActions = [
        { id: 'profit_drop', label: 'Por que meu lucro caiu?', icon: TrendingDown },
        { id: 'increase_profit', label: 'Como aumentar meu lucro?', icon: Zap },
        { id: 'expense_audit', label: 'Onde estou gastando demais?', icon: Search },
        { id: 'health_check', label: 'Minha conta está saudável?', icon: ShieldCheck },
        { id: 'profile_advice', label: 'Recomendações para meu perfil', icon: Lightbulb },
    ];

    return (
        <div className="space-y-8 animate-fade-in pb-20">
            {/* Header section with AI Brain visual */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-xl shadow-blue-600/20">
                        <Brain className="text-white" size={32} />
                    </div>
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                            Atlas IA
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[10px] uppercase font-black tracking-widest rounded-lg">Beta Determinística</span>
                        </h2>
                        <p className="text-slate-500 font-medium mt-1">Seu assistente financeiro baseado em dados reais.</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Sistema Conectado</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Analysis Area */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Guided Action Response (if active) */}
                    {activeAction && (
                        <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-600/40 animate-in slide-in-from-top-4 duration-500 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                                <Brain size={120} />
                            </div>
                            <div className="relative z-10 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-black uppercase tracking-tight">Análise ATLAS IA</h3>
                                    <button onClick={() => setActiveAction(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                                        <X size={20} />
                                    </button>
                                </div>
                                <div className="p-6 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20">
                                    <p className="font-medium text-lg italic leading-relaxed">
                                        {activeAction === 'profit_drop' && (
                                            summary.netIncome < 0
                                                ? "Sua rentabilidade está negativa este mês. O principal fator é o descolamento entre sua receita e seus custos fixos, que consomem a maior parte do que entra."
                                                : "Seu lucro está pressionado. Notei que, embora a receita esteja estável, houve um aumento marginal nas despesas variáveis que drenou sua margem líquida."
                                        )}
                                        {activeAction === 'increase_profit' && "Para aumentar seu lucro agora, o caminho curto é a renegociação de custos fixos. No seu perfil, cada 5% economizado em aluguel ou serviços recorrentes impacta diretamente no seu saldo final."}
                                        {activeAction === 'expense_audit' && (() => {
                                            const sortedExpenses = Object.entries(summary.categorySums)
                                                .filter(([id, val]) => val < 0 && !id.startsWith('group_')) // Only real negative expenses, exclude groups
                                                .sort((a, b) => a[1] - b[1]); // Most negative first

                                            const topId = sortedExpenses[0]?.[0];
                                            const structure = getDREStructure();
                                            const label = structure.find(i => i.id === topId)?.label || topId || 'Despesas Gerais';

                                            return `Notei gastos significativos em categorias como ${label}. Vamos auditar esses lançamentos?`;
                                        })()}
                                        {activeAction === 'health_check' && (
                                            parseFloat(summary.netMargin) > 20
                                                ? "Sua conta está em estado de excelência. Com uma margem superior a 20%, você está pronto para novos investimentos ou expansão da reserva."
                                                : "Sua saúde financeira é moderada. Você está na zona de segurança, mas sem muita margem para imprevistos."
                                        )}
                                        {activeAction === 'profile_advice' && (() => {
                                            const profile = profileId?.toUpperCase() || 'PADRÃO';
                                            let advice = `Como perfil ${profile}, seu foco deve ser manter sua liquidez. Evite imobilizar capital em ativos de baixa liquidez neste semestre.`;

                                            if (profile === 'ESTUDANTE') advice = "Sua prioridade deve ser a criação de uma reserva de oportunidade. Como estudante, reduzir custos variáveis em 10% pode acelerar sua independência financeira.";
                                            if (profile === 'AUTÔNOMO') advice = "Devido à volatilidade da renda, sugerimos manter uma reserva equivalente a 6 meses de custos fixos antes de expandir gastos variáveis.";

                                            return advice;
                                        })()}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            if (activeAction === 'profit_drop') onNavigate?.('dre');
                                            if (activeAction === 'increase_profit') onNavigate?.('dashboard');
                                            if (activeAction === 'expense_audit') onNavigate?.('transactions');
                                            if (activeAction === 'health_check') onNavigate?.('detailed_dashboard');
                                            if (activeAction === 'profile_advice') onNavigate?.('settings');
                                        }}
                                        className="px-6 py-3 bg-white text-blue-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-50 transition-all active:scale-95 shadow-lg"
                                    >
                                        Ver Detalhes
                                    </button>
                                    <button
                                        onClick={() => window.print()}
                                        className="px-6 py-3 bg-white/10 border border-white/20 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/20 transition-all active:scale-95"
                                    >
                                        Exportar Relatório
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Top Alert Bar - Highlights critical issues */}
                    {alerts.length > 0 && (
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
                                <AlertTriangle size={14} /> Alertas Prioritários
                            </h3>
                            <div className="grid grid-cols-1 gap-4">
                                {alerts.map(alert => (
                                    <div key={alert.id} className="bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 p-6 rounded-2xl flex gap-4 transition-all hover:translate-x-1">
                                        <div className="bg-red-500 text-white p-2 rounded-xl h-fit">
                                            <AlertTriangle size={20} />
                                        </div>
                                        <div>
                                            <h4 className="font-black text-slate-900 dark:text-white uppercase text-sm tracking-tight">{alert.title}</h4>
                                            <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm font-medium leading-relaxed">{alert.message}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Positive Highlights */}
                    {positives.length > 0 && (
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 flex items-center gap-2">
                                <CheckCircle2 size={14} /> Destaques Positivos
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {positives.map(item => (
                                    <div key={item.id} className="bg-emerald-50/50 dark:bg-emerald-900/5 border border-emerald-500/10 p-5 rounded-[2rem] flex gap-4">
                                        <div className="bg-emerald-500 text-white p-2 rounded-2xl h-fit">
                                            <CheckCircle2 size={18} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{item.title}</h4>
                                            <p className="text-slate-500 dark:text-slate-400 mt-1 text-xs font-medium leading-tight">{item.message}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Detailed Recommendations */}
                    <div className="space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-blue-500 flex items-center gap-2">
                            <Lightbulb size={14} /> Recomendações Práticas
                        </h3>
                        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                            <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                                {recommendations.length > 0 ? (
                                    recommendations.map(rec => (
                                        <div key={rec.id} className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                                            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/20 text-blue-600 flex items-center justify-center shrink-0">
                                                {rec.category === 'reserva' ? <History size={20} /> : <Lightbulb size={20} />}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-1">
                                                    <h4 className="font-black text-slate-900 dark:text-white uppercase text-[10px] tracking-widest">{rec.title}</h4>
                                                    <span className="text-[8px] font-black uppercase tracking-tighter text-blue-500 bg-blue-500/5 px-2 py-0.5 rounded-full">Ação Recomendada</span>
                                                </div>
                                                <p className="text-sm text-slate-500 font-medium leading-relaxed">{rec.message}</p>
                                            </div>
                                            <ChevronRight className="text-slate-300 mt-2" size={20} />
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-12 text-center text-slate-400 italic font-medium">
                                        Nenhuma recomendação específica para os dados deste período.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Actions Area */}
                <div className="space-y-8">
                    <div className="bg-slate-900 rounded-[3rem] p-8 text-white relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/20 rounded-full blur-3xl group-hover:bg-blue-600/30 transition-all duration-700"></div>
                        <h3 className="text-xl font-black mb-6 flex items-center gap-3">
                            <Zap className="text-yellow-400" size={24} />
                            Ações Guiadas
                        </h3>
                        <div className="space-y-3">
                            {guidedActions.map(action => (
                                <button
                                    key={action.id}
                                    onClick={() => setActiveAction(action.id)}
                                    className={cn(
                                        "w-full p-4 rounded-2xl border flex items-center gap-4 transition-all text-left",
                                        activeAction === action.id
                                            ? "bg-blue-600 border-blue-500 shadow-lg shadow-blue-600/30 font-black"
                                            : "bg-white/5 border-white/10 hover:bg-white/10"
                                    )}
                                >
                                    <action.icon size={20} className={activeAction === action.id ? "text-white" : "text-blue-400"} />
                                    <span className="text-xs uppercase font-bold tracking-widest">{action.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Info Card */}
                    <div className="bg-blue-600/10 border border-blue-600/20 p-8 rounded-[3rem] space-y-4">
                        <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center">
                            <ShieldCheck size={24} />
                        </div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">Privacidade Atlas</h4>
                        <p className="text-slate-500 text-sm font-medium leading-relaxed">
                            A Atlas IA processa seus dados de forma 100% determinística e local. Suas informações nunca são enviadas para modelos externos de treinamento.
                        </p>
                        <div className="pt-4 flex items-center gap-2 text-[10px] font-black uppercase text-blue-500 tracking-widest">
                            Saiba mais sobre nossa segurança <ArrowRight size={12} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AtlasIA;
