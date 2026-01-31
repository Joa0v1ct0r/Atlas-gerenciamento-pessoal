import React, { useState, useEffect, useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area, Legend, Line, ComposedChart
} from 'recharts';
import {
    TrendingUp, DollarSign, Wallet, Activity,
    Loader2,
    LayoutGrid,
    AlertCircle, ThumbsUp, TrendingDown,
    Info,
    Target, Zap, PieChart as PieIcon, BarChart3, Calendar
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { getSummaryFromTransactions, Transaction } from '../lib/calculations';
import { APP_CONFIG } from '../lib/app_config';

interface DetailedDashboardProps {
    user: any;
    selectedPeriod: { month: number; year: number };
    currentTransactions: Transaction[];
}

const months = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
    'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
];

const DetailedDashboard: React.FC<DetailedDashboardProps> = ({ user, selectedPeriod, currentTransactions }) => {
    const isPersonal = APP_CONFIG.dre_type === 'pessoal';
    const [isLoading, setIsLoading] = useState(true);
    const [historicalData, setHistoricalData] = useState<any[]>([]);
    const [prevPeriodData, setPrevPeriodData] = useState<any>(null);
    const [yearlyComparisonData, setYearlyComparisonData] = useState<any[]>([]);

    useEffect(() => {
        if (user?.id) {
            fetchDeepData();
        }
    }, [user?.id, selectedPeriod.month, selectedPeriod.year]);

    const fetchDeepData = async () => {
        setIsLoading(true);
        try {
            // 1. Fetch Previous Month Data for variations
            const prevMonth = selectedPeriod.month === 0 ? 11 : selectedPeriod.month - 1;
            const prevYear = selectedPeriod.month === 0 ? selectedPeriod.year - 1 : selectedPeriod.year;

            // 2. Fetch Current Year Data for Evolution
            const yearEnd = new Date(selectedPeriod.year, 11, 31, 23, 59, 59, 999).toISOString();

            // 3. Fetch Last 3 Years for Annual Comparison
            const threeYearsAgo = new Date(selectedPeriod.year - 2, 0, 1).toISOString();

            const { data: allData, error } = await supabase
                .from('transactions')
                .select('*')
                .eq('user_id', user.id)
                .gte('date', threeYearsAgo)
                .lte('date', yearEnd);

            if (error) throw error;

            const transactions = (allData || []) as Transaction[];

            // Process Previous Month
            const prevTrans = transactions.filter(t => {
                const d = new Date(t.date);
                // Adjust for timezone offset if necessary or use UTC methods depending on how data is stored.
                // Assuming t.date is UTC ISO string but we want partial matching of local month
                // Ideally, we should respect the stored date literal.
                // Since t.date from supabase is full ISO, new Date(t.date) converts to local browser time.
                // We just need to match year and month.
                return d.getFullYear() === prevYear && d.getMonth() === prevMonth;
            });
            setPrevPeriodData(getSummaryFromTransactions(prevTrans));

            // Process Monthly Evolution (Current Year)

            const monthlyStats = months.map((name, index) => {
                const monthTrans = transactions.filter(t => {
                    const d = new Date(t.date);
                    return d.getFullYear() === selectedPeriod.year && d.getMonth() === index;
                });
                const summary = getSummaryFromTransactions(monthTrans);
                const isPersonal = APP_CONFIG.dre_type === 'pessoal';
                return {
                    name,
                    index,
                    revenue: isPersonal ? (summary.personal?.totalInflows || 0) : summary.grossRevenue,
                    costs: isPersonal ? Math.abs(summary.personal?.totalFixedCosts || 0) : Math.abs(summary.costs),
                    expenses: isPersonal ? Math.abs(summary.personal?.totalVariableExpenses || 0) : Math.abs(summary.opExpenses + summary.deductions + summary.taxProfit),
                    profit: isPersonal ? (summary.personal?.personalResult || 0) : summary.netIncome,
                    margin: isPersonal ? parseFloat(summary.personal?.metrics.savingsCapacity || '0') : parseFloat(summary.netMargin)
                };
            });
            setHistoricalData(monthlyStats);

            // Process Yearly Comparison
            const yearlyStats = [selectedPeriod.year - 2, selectedPeriod.year - 1, selectedPeriod.year].map(year => {
                const yTrans = transactions.filter(t => {
                    const d = new Date(t.date);
                    return d.getFullYear() === year;
                });
                const summary = getSummaryFromTransactions(yTrans);
                const isPersonal = APP_CONFIG.dre_type === 'pessoal';
                return {
                    year: year.toString(),
                    revenue: isPersonal ? (summary.personal?.totalInflows || 0) : summary.grossRevenue,
                    profit: isPersonal ? (summary.personal?.personalResult || 0) : summary.netIncome
                };
            });
            setYearlyComparisonData(yearlyStats);

        } catch (err) {
            console.error("Error fetching deep dashboard data:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const currentSummary = useMemo(() => getSummaryFromTransactions(currentTransactions), [currentTransactions]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);
    };

    const calculateVariation = (current: number, prev: number) => {
        if (!prev || prev === 0) return 0;
        return ((current - prev) / Math.abs(prev)) * 100;
    };

    // KPIs Data
    const kpis = [
        {
            label: isPersonal ? "Renda Total" : "Receita Total",
            value: formatCurrency(isPersonal ? (currentSummary.personal?.totalInflows || 0) : currentSummary.grossRevenue),
            variation: calculateVariation(isPersonal ? (currentSummary.personal?.totalInflows || 0) : currentSummary.grossRevenue, prevPeriodData ? (isPersonal ? (prevPeriodData.personal?.totalInflows || 0) : prevPeriodData.grossRevenue) : 0),
            icon: DollarSign,
            color: "bg-blue-500"
        },
        {
            label: isPersonal ? "Custos Fixos" : "Custo Total",
            value: formatCurrency(Math.abs(isPersonal ? (currentSummary.personal?.totalFixedCosts || 0) : currentSummary.costs)),
            variation: calculateVariation(Math.abs(isPersonal ? (currentSummary.personal?.totalFixedCosts || 0) : currentSummary.costs), Math.abs(prevPeriodData ? (isPersonal ? (prevPeriodData.personal?.totalFixedCosts || 0) : prevPeriodData.costs) : 0)),
            icon: Wallet,
            color: "bg-amber-500",
            inverse: true
        },
        {
            label: isPersonal ? "Despesas Variáveis" : "Despesas Totais",
            value: formatCurrency(Math.abs(isPersonal ? (currentSummary.personal?.totalVariableExpenses || 0) : (currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit))),
            variation: calculateVariation(Math.abs(isPersonal ? (currentSummary.personal?.totalVariableExpenses || 0) : (currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit)), Math.abs(prevPeriodData ? (isPersonal ? (prevPeriodData.personal?.totalVariableExpenses || 0) : ((prevPeriodData.opExpenses || 0) + (prevPeriodData.deductions || 0) + (prevPeriodData.taxProfit || 0))) : 0)),
            icon: Activity,
            color: "bg-red-500",
            inverse: true
        },
        {
            label: isPersonal ? "Poupança / Sobras" : "Lucro Líquido",
            value: formatCurrency(isPersonal ? (currentSummary.personal?.personalResult || 0) : currentSummary.netIncome),
            variation: calculateVariation(isPersonal ? (currentSummary.personal?.personalResult || 0) : currentSummary.netIncome, prevPeriodData ? (isPersonal ? (prevPeriodData.personal?.personalResult || 0) : prevPeriodData.netIncome) : 0),
            icon: TrendingUp,
            color: (isPersonal ? (currentSummary.personal?.personalResult || 0) : currentSummary.netIncome) >= 0 ? "bg-emerald-500" : "bg-red-500"
        }
    ];

    // DRE Visual Data
    const ps = currentSummary.personal || {};

    const dreVisualData = isPersonal ? [
        { label: 'Renda Total', value: ps.totalInflows || 0, percent: 100, color: '#0d9488' },
        { label: 'Custos Fixos', value: Math.abs(ps.totalFixedCosts || 0), percent: (ps.totalInflows || 0) !== 0 ? (Math.abs(ps.totalFixedCosts || 0) / (ps.totalInflows || 1)) * 100 : 0, color: '#f59e0b' },
        { label: 'Sobras Op.', value: (ps.totalInflows || 0) - Math.abs(ps.totalFixedCosts || 0), percent: (ps.totalInflows || 0) !== 0 ? (((ps.totalInflows || 0) - Math.abs(ps.totalFixedCosts || 0)) / (ps.totalInflows || 1)) * 100 : 0, color: '#6366f1' },
        { label: 'Despesas Var.', value: Math.abs(ps.totalVariableExpenses || 0), percent: (ps.totalInflows || 0) !== 0 ? (Math.abs(ps.totalVariableExpenses || 0) / (ps.totalInflows || 1)) * 100 : 0, color: '#ef4444' },
        { label: 'Poupança', value: ps.personalResult || 0, percent: (ps.totalInflows || 0) !== 0 ? ((ps.personalResult || 0) / (ps.totalInflows || 1)) * 100 : 0, color: '#2dd4bf' },
    ] : [
        { label: 'Receita Bruta', value: currentSummary.grossRevenue, percent: 100, color: '#0d9488' },
        { label: 'Custos', value: Math.abs(currentSummary.costs), percent: currentSummary.grossRevenue !== 0 ? (Math.abs(currentSummary.costs) / currentSummary.grossRevenue) * 100 : 0, color: '#f59e0b' },
        { label: 'Lucro Bruto', value: currentSummary.grossProfit, percent: currentSummary.grossRevenue !== 0 ? (currentSummary.grossProfit / currentSummary.grossRevenue) * 100 : 0, color: '#6366f1' },
        { label: 'Despesas', value: Math.abs(currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit), percent: currentSummary.grossRevenue !== 0 ? (Math.abs(currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit) / currentSummary.grossRevenue) * 100 : 0, color: '#ef4444' },
        { label: 'Lucro Líquido', value: currentSummary.netIncome, percent: currentSummary.grossRevenue !== 0 ? (currentSummary.netIncome / currentSummary.grossRevenue) * 100 : 0, color: '#2dd4bf' },
    ];

    // Revenue Composition (Profit vs Cost)
    const revenueCompData = isPersonal ? [
        { name: 'Poupança', value: Math.max(0, ps.personalResult || 0), color: '#2dd4bf' },
        { name: 'Gastos Totais', value: Math.abs(ps.totalFixedCosts || 0) + Math.abs(ps.totalVariableExpenses || 0), color: '#0d9488' },
    ].filter(d => d.value > 0) : [
        { name: 'Lucro Líquido', value: Math.max(0, currentSummary.netIncome), color: '#2dd4bf' },
        { name: 'Custo Total', value: Math.abs(currentSummary.costs) + Math.abs(currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit), color: '#0d9488' },
    ].filter(d => d.value > 0);

    // Costs & Expenses Breakdowns
    const costsPieData = isPersonal ? [
        { name: 'Habitação', value: Math.abs(ps.fixRent || 0), color: '#f59e0b' },
        { name: 'Alimentação', value: Math.abs(ps.fixFood || 0), color: '#d97706' },
        { name: 'Transporte', value: Math.abs(ps.fixTransport || 0), color: '#b45309' },
        { name: 'Saúde', value: Math.abs(ps.fixHealth || 0), color: '#92400e' },
        { name: 'Educação', value: Math.abs(ps.fixEducation || 0), color: '#78350f' },
        { name: 'Utilidades', value: Math.abs(ps.fixUtilities || 0), color: '#f59e0b' },
    ].filter(d => d.value > 0) : [
        { name: 'Suprimentos', value: Math.abs(currentSummary.costSuppliersTotal), color: '#f59e0b' },
        { name: 'Mão de Obra', value: Math.abs(currentSummary.costLabor), color: '#d97706' },
        { name: 'Depreciação', value: Math.abs(currentSummary.costDepreciationStore), color: '#b45309' },
    ].filter(d => d.value > 0);

    const expensesPieData = isPersonal ? [
        { name: 'Lazer', value: Math.abs(ps.varLeisure || 0), color: '#ef4444' },
        { name: 'Compras', value: Math.abs(ps.varShopping || 0), color: '#dc2626' },
        { name: 'Delivery', value: Math.abs(ps.varDelivery || 0), color: '#b91c1c' },
        { name: 'Viagem', value: Math.abs(ps.varTravel || 0), color: '#991b1b' },
        { name: 'Assinaturas', value: Math.abs(ps.varSubscriptions || 0), color: '#7f1d1d' },
    ].filter(d => d.value > 0) : [
        { name: 'Instalações', value: Math.abs(currentSummary.expFacilities), color: '#ef4444' },
        { name: 'Pessoal', value: Math.abs(currentSummary.expPersonnel), color: '#dc2626' },
        { name: 'Admin', value: Math.abs(currentSummary.expAdmin), color: '#b91c1c' },
        { name: 'Impostos', value: Math.abs(currentSummary.deductions + currentSummary.taxProfit), color: '#991b1b' },
    ].filter(d => d.value > 0);

    // Efficiency Data
    const efficiencyData = historicalData.map(d => ({
        name: d.name,
        grossMargin: d.revenue !== 0 ? ((d.revenue - d.costs) / d.revenue) * 100 : 0,
        netMargin: d.margin,
        costRatio: d.revenue !== 0 ? (d.costs / d.revenue) * 100 : 0,
        expenseRatio: d.revenue !== 0 ? (d.expenses / d.revenue) * 100 : 0,
    }));

    // Best/Worst Month
    const bestMonth = [...historicalData].filter(d => d.revenue > 0).sort((a, b) => b.profit - a.profit)[0];
    const avgProfit = historicalData.reduce((acc, curr) => acc + curr.profit, 0) / (historicalData.filter(d => d.revenue > 0).length || 1);

    // DYNAMIC INSIGHTS GENERATION
    const insights = useMemo(() => {
        if (!historicalData.length || historicalData.filter(d => d.revenue > 0).length === 0) return [];

        const activeMonths = historicalData.filter(d => d.revenue > 0);
        const currentData = historicalData[selectedPeriod.month];
        const prevData = selectedPeriod.month > 0 ? historicalData[selectedPeriod.month - 1] : null;

        const res: { type: 'success' | 'warning' | 'info'; text: string; icon: any }[] = [];

        if (!currentData || currentData.revenue === 0) return [];

        // 1. REVENUE INSIGHTS
        const avgRevenue = activeMonths.reduce((a, b) => a + b.revenue, 0) / activeMonths.length;

        // BASELINE INSIGHTS (When only 1 month exists or for absolute performance)
        if (activeMonths.length === 1) {
            res.push({
                type: 'info',
                icon: Info,
                text: `Iniciando análise de ${currentData.name}: Sua performance inicial servirá como base para as próximas comparações e métricas de eficiência.`
            });
        }

        // 1. REVENUE INSIGHTS
        if (activeMonths.length > 1) {
            if (currentData.revenue > avgRevenue * 1.1) {
                res.push({
                    type: 'success',
                    icon: TrendingUp,
                    text: isPersonal
                        ? `A renda de ${currentData.name} superou a média anual em ${(((currentData.revenue / avgRevenue) - 1) * 100).toFixed(0)}%, indicando um mês de abundância.`
                        : `A receita de ${currentData.name} superou a média anual em ${(((currentData.revenue / avgRevenue) - 1) * 100).toFixed(0)}%, demonstrando um forte fôlego comercial.`
                });
            } else if (currentData.revenue < avgRevenue * 0.9) {
                res.push({
                    type: 'info',
                    icon: AlertCircle,
                    text: isPersonal
                        ? `A renda de ${currentData.name} ficou abaixo da média anual. Pode ser necessário ajustar o orçamento.`
                        : `O faturamento de ${currentData.name} ficou abaixo da média anual. Avalie se houve sazonalidade ou necessidade de novas ações comerciais.`
                });
            }
        }

        // 2. TREND DETECTION (3 Months)
        if (selectedPeriod.month >= 2 && historicalData[selectedPeriod.month - 1].revenue > 0 && historicalData[selectedPeriod.month - 2].revenue > 0) {
            const last3 = historicalData.slice(selectedPeriod.month - 2, selectedPeriod.month + 1);
            const isRevenueFalling = last3[0].revenue > last3[1].revenue && last3[1].revenue > last3[2].revenue;
            const isCostsRising = last3[0].costs < last3[1].costs && last3[1].costs < last3[2].costs;

            if (isRevenueFalling) {
                res.push({
                    type: 'warning',
                    icon: TrendingDown,
                    text: isPersonal
                        ? `Atenção: A renda vem caindo nos últimos 3 meses.`
                        : `Atenção: A receita vem apresentando queda consecutiva há 3 meses. Recomenda-se revisar as estratégias de captação.`
                });
            }
            if (isCostsRising && !isRevenueFalling) {
                res.push({
                    type: 'warning',
                    icon: AlertCircle,
                    text: isPersonal
                        ? `Os custos fixos subiram pelo terceiro mês seguido. Cuidado para não comprometer sua capacidade de poupança.`
                        : `Os custos cresceram pelo terceiro mês seguido. Fique atento para que a estrutura não comprometa a estabilidade da margem.`
                });
            }
        }

        // 3. PROFITABILITY & MARGIN
        const avgMargin = activeMonths.reduce((a, b) => a + b.margin, 0) / activeMonths.length;
        if (currentData.margin > 20) { // Absolute good margin threshold
            res.push({
                type: 'success',
                icon: ThumbsUp,
                text: isPersonal
                    ? `Com uma taxa de poupança de ${currentData.margin.toFixed(1)}%, você teve um excelente controle financeiro em ${currentData.name}.`
                    : `Com uma margem líquida de ${currentData.margin.toFixed(1)}%, sua operação demonstrou uma saúde financeira robusta neste mês de ${currentData.name}.`
            });
        } else if (currentData.margin < 5 && currentData.revenue > 0) {
            res.push({
                type: 'warning',
                icon: AlertCircle,
                text: isPersonal
                    ? `Sua taxa de poupança está em ${currentData.margin.toFixed(1)}% (nível crítico). Cuidado com gastos supérfluos.`
                    : `A margem de ${currentData.margin.toFixed(1)}% está em nível crítico. Revise custos e despesas fixas para proteger a rentabilidade.`
            });
        }

        if (activeMonths.length > 1 && currentData.margin < avgMargin * 0.9) {
            res.push({
                type: 'warning',
                icon: Info,
                text: isPersonal
                    ? `Sua capacidade de poupança neste mês foi menor que a média anual.`
                    : `A margem deste mês ficou significativamente abaixo da média do ano, indicando pressão por custos ou despesas variáveis.`
            });
        }

        // 4. EFFICIENCY ALERT
        if (prevData && prevData.revenue > 0) {
            const revVar = (currentData.revenue / prevData.revenue) - 1;
            const costVar = (currentData.costs / (prevData.costs || 1)) - 1;
            if (costVar > revVar && revVar > 0) {
                res.push({
                    type: 'warning',
                    icon: Activity,
                    text: `Neste mês, os custos cresceram mais rápido do que a receita, o que reduziu a eficiência em comparação ao período anterior.`
                });
            }
        }

        return res.slice(0, 3); // Top 3 insights
    }, [historicalData, selectedPeriod]);

    if (isLoading) {
        return (
            <div className="w-full h-[60vh] flex flex-col items-center justify-center gap-4">
                <Loader2 size={48} className="text-blue-500 animate-spin" />
                <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Gerando Insights Profundos...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* 1. KPIs SECTION */}
            <div className="grid grid-cols-4 gap-1.5 md:gap-6">
                {kpis.map((kpi, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-900 p-1.5 sm:p-6 rounded-xl sm:rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                        <div className={cn("absolute top-0 right-0 w-8 h-8 sm:w-24 sm:h-24 rounded-full blur-2xl opacity-10 -mr-4 -mt-4", kpi.color)}></div>
                        <div className="flex justify-between items-start mb-1 sm:mb-4">
                            <div className={cn("p-1 sm:p-3 rounded-md sm:rounded-2xl text-white shadow-lg", kpi.color)}>
                                <kpi.icon className="w-2.5 h-2.5 sm:w-5 sm:h-5" />
                            </div>
                            {kpi.variation !== 0 && (
                                <div className={cn(
                                    "flex items-center gap-0 sm:gap-1 px-0.5 sm:px-2 py-0 sm:py-1 rounded-sm sm:rounded-lg text-[6px] sm:text-[10px] font-black",
                                    (kpi.inverse ? kpi.variation < 0 : kpi.variation > 0) ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                                )}>
                                    {Math.abs(kpi.variation).toFixed(0)}%
                                </div>
                            )}
                        </div>
                        <p className="text-[5.5px] sm:text-[10px] font-black uppercase tracking-tighter sm:tracking-widest text-slate-400 mb-0 sm:mb-1 truncate leading-none">{kpi.label}</p>
                        <h4 className="text-[8px] sm:text-2xl font-black text-slate-900 dark:text-white tracking-tighter sm:tracking-tight truncate">
                            {kpi.value.replace('R$', '').trim()}
                        </h4>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-8">
                {/* 2. DRE ANALÍTICA VISUAL */}
                <div className="bg-white dark:bg-slate-900 p-3 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-[10px] sm:text-lg font-black text-slate-900 dark:text-white mb-4 sm:mb-6 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                        <BarChart3 className="text-blue-500 w-3 h-3 sm:w-6 sm:h-6" />
                        {isPersonal ? 'Fluxo Financeiro' : 'DRE Visual'}
                    </h3>
                    <div className="space-y-3 sm:space-y-6">
                        {dreVisualData.map((item, idx) => (
                            <div key={idx} className="space-y-1 sm:space-y-2">
                                <div className="flex justify-between text-[6px] sm:text-xs font-black uppercase tracking-tighter sm:tracking-widest">
                                    <span className="text-slate-500">{item.label}</span>
                                    <span className="text-slate-900 dark:text-white">
                                        <span className="sm:hidden">{item.value > 1000 ? `${(item.value / 1000).toFixed(0)}k` : item.value}</span>
                                        <span className="text-blue-500 ml-1 sm:ml-2">{item.percent.toFixed(0)}%</span>
                                    </span>
                                </div>
                                <div className="h-1 sm:h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-1000 ease-out"
                                        style={{ width: `${Math.min(100, item.percent)}%`, backgroundColor: item.color }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. COMPOSIÇÃO DA RECEITA */}
                <div className="bg-white dark:bg-slate-900 p-3 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
                    <h3 className="text-[10px] sm:text-lg font-black text-slate-900 dark:text-white mb-1 sm:mb-2 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                        <PieIcon className="text-emerald-500 w-3 h-3 sm:w-6 sm:h-6" />
                        {isPersonal ? 'Renda' : 'Receita'}
                    </h3>
                    <p className="text-[7px] sm:text-xs text-slate-500 font-bold uppercase tracking-tighter sm:tracking-widest mb-2 sm:mb-6 hidden sm:block">Distribuição Econômica</p>
                    <div className="flex-1 flex flex-col items-center justify-center">
                        <div className="w-full h-[120px] sm:h-[180px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={revenueCompData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius="60%"
                                        outerRadius="90%"
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {revenueCompData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: '#fff' }}
                                        formatter={(val: any) => [formatCurrency(val || 0), '']}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="w-full sm:w-48 space-y-1 sm:space-y-4 sm:ml-4">
                            {revenueCompData.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between w-full gap-2">
                                    <div className="flex items-center gap-1 sm:gap-2 overflow-hidden">
                                        <div className="w-1.5 h-1.5 sm:w-3 sm:h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></div>
                                        <span className="text-[7px] sm:text-xs font-black text-slate-900 dark:text-white truncate">{item.name}</span>
                                    </div>
                                    <p className="text-[7px] sm:text-sm font-bold text-slate-500 truncate shrink-0">
                                        <span className="sm:hidden">{item.value > 1000000 ? `${(item.value / 1000000).toFixed(1)}M` : `${(item.value / 1000).toFixed(0)}k`}</span>
                                        <span className="hidden sm:inline">{formatCurrency(item.value)}</span>
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. COMPOSIÇÃO DE CUSTOS E DESPESAS */}
            <div className="grid grid-cols-2 gap-3 lg:gap-8">
                <div className="bg-white dark:bg-slate-900 p-2 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm text-center min-h-[160px] sm:min-h-0">
                    <h3 className="text-[7px] sm:text-sm font-black text-slate-400 uppercase tracking-tighter sm:tracking-widest mb-1 sm:mb-8 truncate lowercase first-letter:uppercase text-center">
                        {isPersonal ? 'Custos Fixos' : 'Custos'}
                    </h3>
                    <div className="h-[200px] sm:h-[180px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={costsPieData}
                                    cx="50%"
                                    cy={typeof window !== 'undefined' && window.innerWidth < 640 ? "30%" : "40%"}
                                    innerRadius={typeof window !== 'undefined' && window.innerWidth < 640 ? "45%" : "40%"}
                                    outerRadius={typeof window !== 'undefined' && window.innerWidth < 640 ? "60%" : "80%"}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                    label={typeof window !== 'undefined' && window.innerWidth < 640 ? false : ({ percent }) => (percent || 0) > 0.15 ? `${((percent || 0) * 100).toFixed(0)}%` : ''}
                                >
                                    {costsPieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(val: any) => [formatCurrency(val || 0), '']} />
                                <Legend
                                    verticalAlign="bottom"
                                    height={40}
                                    wrapperStyle={{
                                        fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? '7px' : '12px',
                                        fontWeight: 'bold',
                                        paddingTop: typeof window !== 'undefined' && window.innerWidth < 640 ? '20px' : '10px',
                                        width: '100%',
                                        textAlign: 'center'
                                    }}
                                    iconSize={typeof window !== 'undefined' && window.innerWidth < 640 ? 6 : 12}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm text-center min-h-[160px] sm:min-h-0">
                    <h3 className="text-[7px] sm:text-sm font-black text-slate-400 uppercase tracking-tighter sm:tracking-widest mb-1 sm:mb-8 truncate lowercase first-letter:uppercase text-center">
                        {isPersonal ? 'Despesas Variáveis' : 'Despesas'}
                    </h3>
                    <div className="h-[200px] sm:h-[180px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={expensesPieData}
                                    cx="50%"
                                    cy={typeof window !== 'undefined' && window.innerWidth < 640 ? "30%" : "40%"}
                                    innerRadius={typeof window !== 'undefined' && window.innerWidth < 640 ? "45%" : "40%"}
                                    outerRadius={typeof window !== 'undefined' && window.innerWidth < 640 ? "60%" : "80%"}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                    label={typeof window !== 'undefined' && window.innerWidth < 640 ? false : ({ percent }) => (percent || 0) > 0.15 ? `${((percent || 0) * 100).toFixed(0)}%` : ''}
                                >
                                    {expensesPieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(val: any) => [formatCurrency(val || 0), '']} />
                                <Legend
                                    verticalAlign="bottom"
                                    height={40}
                                    wrapperStyle={{
                                        fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? '7px' : '12px',
                                        fontWeight: 'bold',
                                        paddingTop: typeof window !== 'undefined' && window.innerWidth < 640 ? '20px' : '10px',
                                        width: '100%',
                                        textAlign: 'center'
                                    }}
                                    iconSize={typeof window !== 'undefined' && window.innerWidth < 640 ? 6 : 12}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* 5. EVOLUÇÃO TEMPORAL */}
            <div className="bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex justify-between items-center mb-4 sm:mb-10">
                    <div>
                        <h3 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                            {isPersonal ? 'Evolução Financeira' : 'Evolução de Performance'}
                        </h3>
                        <p className="text-[8px] sm:text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Análise mensal acumulada do ano: {selectedPeriod.year}</p>
                    </div>
                </div>
                <div className="h-[180px] sm:h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={historicalData} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                            <defs>
                                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.1} />
                                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2} />
                                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="opacity-40" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? 8 : 12, fontWeight: 700, fill: '#a8a29e' }} dy={typeof window !== 'undefined' && window.innerWidth < 640 ? 5 : 15} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? 7 : 10, fontWeight: 700, fill: '#a8a29e' }} tickFormatter={(val) => `R$ ${val / 1000}k`} />
                            <Tooltip
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                formatter={(val: any) => [formatCurrency(val || 0), '']}
                            />
                            <Legend
                                verticalAlign={typeof window !== 'undefined' && window.innerWidth < 640 ? "bottom" : "top"}
                                align={typeof window !== 'undefined' && window.innerWidth < 640 ? "center" : "right"}
                                height={typeof window !== 'undefined' && window.innerWidth < 640 ? 25 : 36}
                                iconSize={typeof window !== 'undefined' && window.innerWidth < 640 ? 8 : 10}
                                wrapperStyle={{
                                    fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? '8px' : '12px',
                                    fontWeight: 'bold',
                                    paddingTop: typeof window !== 'undefined' && window.innerWidth < 640 ? '5px' : '0px'
                                }}
                            />
                            <Area type="monotone" name="Receita" dataKey="revenue" stroke="#0d9488" strokeWidth={typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 3} fillOpacity={1} fill="url(#colorRev)" />
                            <Area type="monotone" name="Lucro Líquido" dataKey="profit" stroke="#2dd4bf" strokeWidth={typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 3} fillOpacity={1} fill="url(#colorProfit)" />
                            <Line type="monotone" name="Custos" dataKey="costs" stroke="#f59e0b" strokeWidth={typeof window !== 'undefined' && window.innerWidth < 640 ? 1 : 2} strokeDasharray="5 5" dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* NEW: HEATMAP MENSAL */}
            <div className="bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <h3 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white mb-4 sm:mb-8 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                    <LayoutGrid className="text-blue-500 w-4 h-4 sm:w-6 sm:h-6" />
                    Mapa de Calor de Desempenho
                </h3>
                <div className="overflow-x-auto pb-4">
                    <div className="min-w-[800px] space-y-2">
                        <div className="grid grid-cols-[120px_repeat(12,1fr)] gap-2 mb-4">
                            <div></div>
                            {months.map(m => (
                                <div key={m} className="text-center text-[10px] font-black uppercase text-slate-400">{m}</div>
                            ))}
                        </div>

                        {[
                            { label: 'Receita', key: 'revenue', format: (v: number) => `R$ ${(v / 1000).toFixed(0)}k` },
                            { label: 'Custos', key: 'costs', format: (v: number) => `R$ ${(v / 1000).toFixed(0)}k`, inverse: true },
                            { label: 'Despesas', key: 'expenses', format: (v: number) => `R$ ${(v / 1000).toFixed(0)}k`, inverse: true },
                            { label: 'Lucro Líq.', key: 'profit', format: (v: number) => `R$ ${(v / 1000).toFixed(0)}k` },
                            { label: 'Margem (%)', key: 'margin', format: (v: number) => `${v.toFixed(1)}%` },
                        ].map((ind, i) => (
                            <div key={i} className="grid grid-cols-[120px_repeat(12,1fr)] gap-2">
                                <div className="text-[10px] font-black uppercase text-slate-500 flex items-center">{ind.label}</div>
                                {historicalData.map((d, idx) => {
                                    const values = historicalData.map(h => h[ind.key]).filter(v => v !== 0);
                                    const avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);
                                    const val = d[ind.key];
                                    const diff = (val - avg) / (avg || 1);

                                    let colorClass = "bg-slate-50 dark:bg-slate-800/50 text-slate-400";
                                    if (d.revenue > 0) {
                                        const isGood = ind.inverse ? diff < -0.05 : diff > 0.05;
                                        const isBad = ind.inverse ? diff > 0.05 : diff < -0.05;

                                        if (isGood) colorClass = "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
                                        else if (isBad) colorClass = "bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20";
                                        else colorClass = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/10";
                                    }

                                    return (
                                        <div
                                            key={idx}
                                            className={cn(
                                                "h-12 rounded-xl flex flex-col items-center justify-center p-1 transition-all hover:scale-105 group relative",
                                                colorClass
                                            )}
                                        >
                                            <span className="text-[9px] font-black">
                                                {d.revenue > 0 ? ind.format(val) : '-'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* INSIGHTS AUTOMÁTICOS */}
                {insights.length > 0 && (
                    <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-8">
                        {insights.map((insight, idx) => (
                            <div
                                key={idx}
                                className={cn(
                                    "p-4 sm:p-5 rounded-3xl border flex gap-3 sm:gap-4 items-start transition-all hover:translate-y-[-2px] animate-fade-in",
                                    insight.type === 'success' ? "bg-emerald-500/5 border-emerald-500/20" :
                                        insight.type === 'warning' ? "bg-amber-500/5 border-amber-500/20" :
                                            "bg-blue-500/5 border-blue-500/20"
                                )}
                                style={{ animationDelay: `${idx * 150}ms` }}
                            >
                                <div className={cn(
                                    "p-2 rounded-xl shrink-0 shadow-sm",
                                    insight.type === 'success' ? "bg-emerald-500 text-white" :
                                        insight.type === 'warning' ? "bg-amber-500 text-white" :
                                            "bg-blue-500 text-white"
                                )}>
                                    <insight.icon size={18} />
                                </div>
                                <div className="space-y-1">
                                    <h5 className={cn(
                                        "text-[10px] font-black uppercase tracking-widest",
                                        insight.type === 'success' ? "text-emerald-600" :
                                            insight.type === 'warning' ? "text-amber-600" :
                                                "text-blue-600"
                                    )}>
                                        {insight.type === 'success' ? 'Destaque Positivo' :
                                            insight.type === 'warning' ? 'Ponto de Atenção' : 'Insight de Gestão'}
                                    </h5>
                                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-bold leading-relaxed italic">
                                        "{insight.text}"
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 6. COMPARAÇÃO ANUAL */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white mb-4 sm:mb-8 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                        <Calendar className="text-blue-500 w-4 h-4 sm:w-6 sm:h-6" />
                        Comparativo Anual
                    </h3>
                    <div className="h-[160px] sm:h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={yearlyComparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="opacity-40" />
                                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 14, fontWeight: 900, fill: '#a8a29e' }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#a8a29e' }} tickFormatter={(val) => `R$ ${val / 1000}k`} />
                                <Tooltip formatter={(val: any) => [formatCurrency(val || 0), '']} />
                                <Legend verticalAlign="top" align="right" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingBottom: '10px' }} />
                                <Bar name={isPersonal ? "Renda" : "Faturamento"} dataKey="revenue" fill="#0d9488" radius={[6, 6, 0, 0]} barSize={40} />
                                <Bar name={isPersonal ? "Poupança" : "Lucro"} dataKey="profit" fill="#2dd4bf" radius={[6, 6, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 8. COMPARATIVOS INTELIGENTES */}
                <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col justify-center">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl"></div>
                    <div className="relative z-10 space-y-6">
                        <div className="p-3 bg-white/10 rounded-2xl w-fit">
                            <Zap className="text-yellow-400" size={24} />
                        </div>
                        <h3 className="text-2xl font-black tracking-tight leading-tight">Insights de Gestão</h3>

                        <div className="space-y-4">
                            <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                                <p className="text-[10px] font-black uppercase text-blue-400 mb-1">Melhor Mês do Ano</p>
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-black">{bestMonth?.name || months[0]}</span>
                                    <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-md">+{formatCurrency(bestMonth?.profit || 0)}</span>
                                </div>
                            </div>

                            <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                                <p className="text-[10px] font-black uppercase text-amber-400 mb-1">
                                    {isPersonal ? 'Média de Poupança' : 'Média de Lucro Mensal'}
                                </p>
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-black">{formatCurrency(avgProfit)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 7. ANÁLISE DE EFICIÊNCIA */}
            <div className="bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white mb-4 sm:mb-10 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                    <Target className="text-indigo-500 w-4 h-4 sm:w-6 sm:h-6" />
                    {isPersonal ? 'Qualidade da Poupança' : 'Eficiência e Margens'}
                </h3>
                <div className="h-[180px] sm:h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={efficiencyData} margin={{ top: 10, right: 10, left: 10, bottom: 30 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="opacity-40" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700 }} tickFormatter={(val) => `${val.toFixed(0)}%`} />
                            <Tooltip
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                formatter={(val: any) => [`${(val || 0).toFixed(1)}%`, '']}
                            />
                            <Legend
                                verticalAlign="bottom"
                                align="center"
                                iconSize={typeof window !== 'undefined' && window.innerWidth < 640 ? 6 : 10}
                                iconType="circle"
                                wrapperStyle={{
                                    fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? '7px' : '10px',
                                    fontWeight: 'bold',
                                    paddingTop: typeof window !== 'undefined' && window.innerWidth < 640 ? '10px' : '20px'
                                }}
                            />
                            <Bar name={isPersonal ? "Peso Fixos (%)" : "Peso Custos (%)"} dataKey="costRatio" fill="#a8a29e" radius={[4, 4, 0, 0]} barSize={20} opacity={0.3} />
                            <Bar name={isPersonal ? "Peso Var. (%)" : "Peso Despesas (%)"} dataKey="expenseRatio" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} opacity={0.3} />
                            <Line type="monotone" name={isPersonal ? "Poupança (%)" : "M. Líquida (%)"} dataKey="netMargin" stroke="#2dd4bf" strokeWidth={typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 4} dot={{ r: typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 4, fill: '#2dd4bf' }} />
                            <Line type="monotone" name={isPersonal ? "Margem Disp. (%)" : "M. Bruta (%)"} dataKey="grossMargin" stroke="#0d9488" strokeWidth={typeof window !== 'undefined' && window.innerWidth < 640 ? 1 : 2} dot={{ r: typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 4, fill: '#0d9488' }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 9. EFICIÊNCIA REAL */}
            <div className="bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white mb-4 sm:mb-8 uppercase tracking-tight flex items-center gap-2 sm:gap-3">
                    <Target className="text-indigo-500 w-4 h-4 sm:w-6 sm:h-6" />
                    {isPersonal ? 'Destino Real (por R$ 1,00)' : 'Eficiência Real (por R$ 1,00 faturado)'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
                    {(() => {
                        const baseRevenue = isPersonal ? (currentSummary.personal?.totalInflows || 0) : currentSummary.grossRevenue;

                        let costValue = 0;
                        let expenseValue = 0;
                        let profitValue = 0;

                        if (baseRevenue !== 0) {
                            if (isPersonal) {
                                costValue = Math.abs(currentSummary.personal?.totalFixedCosts || 0) / baseRevenue;
                                expenseValue = Math.abs(currentSummary.personal?.totalVariableExpenses || 0) / baseRevenue;
                            } else {
                                costValue = Math.abs(currentSummary.costs) / baseRevenue;
                                expenseValue = Math.abs(currentSummary.opExpenses + currentSummary.deductions + currentSummary.taxProfit) / baseRevenue;
                            }

                            // Round cost and expense to 2 decimals
                            const costRounded = Math.round(costValue * 100) / 100;
                            const expenseRounded = Math.round(expenseValue * 100) / 100;

                            // Calculate profit as exact residual to ensure sum = 1.00
                            costValue = costRounded;
                            expenseValue = expenseRounded;
                            profitValue = 1 - costRounded - expenseRounded;
                        }

                        return [
                            {
                                label: isPersonal ? 'Sobras (Poupança)' : 'Lucro Real',
                                value: profitValue,
                                color: 'emerald',
                                icon: TrendingUp,
                                desc: isPersonal ? 'Para o Futuro' : 'O que sobra limpo'
                            },
                            {
                                label: isPersonal ? 'Custo Fixo Real' : 'Custo Real',
                                value: costValue,
                                color: 'amber',
                                icon: Wallet,
                                desc: isPersonal ? 'Compromisso Mensal' : 'O que o produto consome'
                            },
                            {
                                label: isPersonal ? 'Despesa Var. Real' : 'Despesa Real',
                                value: expenseValue,
                                color: 'red',
                                icon: Activity,
                                desc: isPersonal ? 'Estilo de Vida' : 'O que a estrutura consome'
                            },
                        ].map((item, idx) => (
                            <div key={idx} className="relative p-6 sm:p-8 rounded-[2rem] bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 overflow-hidden group transition-all hover:shadow-lg">
                                <div className="flex justify-between items-start mb-6">
                                    <div className={cn(
                                        "p-3 rounded-2xl text-white shadow-lg",
                                        item.color === 'emerald' ? 'bg-emerald-500' :
                                            item.color === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                                    )}>
                                        <item.icon size={typeof window !== 'undefined' && window.innerWidth < 640 ? 16 : 24} />
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">{item.label}</span>
                                        <span className="text-[8px] font-bold text-slate-500 uppercase">{item.desc}</span>
                                    </div>
                                </div>

                                <div className="flex items-baseline gap-1 mb-4">
                                    <span className="text-sm font-black text-slate-400">R$</span>
                                    <h4 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
                                        {item.value.toFixed(2)}
                                    </h4>
                                </div>

                                <div className="space-y-2">
                                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className={cn(
                                                "h-full rounded-full transition-all duration-1000 ease-out",
                                                item.color === 'emerald' ? 'bg-emerald-500' :
                                                    item.color === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                                            )}
                                            style={{ width: `${Math.min(100, item.value * 100)}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest text-center">a cada R$ 1,00 {isPersonal ? 'ganho' : 'faturado'}</p>
                                </div>
                            </div>
                        ));
                    })()}
                </div>
            </div>
        </div>
    );
};

export default DetailedDashboard;
