import React, { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { BarChart3, PieChart as PieIcon, TrendingUp, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { getSummaryFromTransactions } from '../lib/calculations';

interface DashboardChartsProps {
    userId?: string;
    grossRevenue: number;
    netRevenue: number;
    costs: number;
    opExpenses: number;
    deductions: number;
    taxProfit: number;
    netIncome: number;
    netMargin: string;
    salesProducts: number;
    services: number;
    otherIncome: number;
    marginSeries: { day: number; margin: number }[];
    costBreakdown: {
        taxes: number;
        costs: number;
        opExpenses: number;
        investments: number;
    };
    isPersonal?: boolean;
}

const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const DashboardCharts: React.FC<DashboardChartsProps> = ({
    userId,
    grossRevenue,
    costs,
    opExpenses,
    deductions,
    taxProfit,
    netIncome,
    marginSeries,
    costBreakdown,
    isPersonal = false
}) => {
    const [chartType, setChartType] = useState<'flow' | 'costs' | 'margin'>('flow');
    const [isComparisonMode, setIsComparisonMode] = useState(false);

    // Comparison State
    const [period1, setPeriod1] = useState({ month: 0, year: new Date().getFullYear() }); // Jan
    const [period2, setPeriod2] = useState({ month: 1, year: new Date().getFullYear() }); // Feb
    const [compData1, setCompData1] = useState<any>(null);
    const [compData2, setCompData2] = useState<any>(null);
    const [isLoadingComp, setIsLoadingComp] = useState(false);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);
    };

    // Fetch comparison data
    useEffect(() => {
        if (isComparisonMode && userId) {
            fetchCompData();
        }
    }, [isComparisonMode, period1, period2, userId]);

    const fetchCompData = async () => {
        setIsLoadingComp(true);
        try {
            const fetchForPeriod = async (p: { month: number, year: number }) => {
                const start = new Date(p.year, p.month, 1).toISOString();
                const end = new Date(p.year, p.month + 1, 0).toISOString();
                const { data } = await supabase
                    .from('transactions')
                    .select('*')
                    .eq('user_id', userId)
                    .gte('date', start)
                    .lte('date', end);
                return getSummaryFromTransactions(data || []);
            };

            const [d1, d2] = await Promise.all([
                fetchForPeriod(period1),
                fetchForPeriod(period2)
            ]);

            setCompData1(d1);
            setCompData2(d2);
        } catch (err) {
            console.error("Error fetching comparison data:", err);
        } finally {
            setIsLoadingComp(false);
        }
    };

    const comparisonData = [
        {
            name: isPersonal ? 'Entradas' : 'Receita',
            period1: compData1?.grossRevenue || (isPersonal ? compData1?.personal?.totalInflows : 0) || 0,
            period2: compData2?.grossRevenue || (isPersonal ? compData2?.personal?.totalInflows : 0) || 0
        },
        {
            name: isPersonal ? 'Custos Fixos' : 'Custos',
            period1: Math.abs(compData1?.costs || (isPersonal ? compData1?.personal?.totalFixedCosts : 0) || 0),
            period2: Math.abs(compData2?.costs || (isPersonal ? compData2?.personal?.totalFixedCosts : 0) || 0)
        },
        {
            name: isPersonal ? 'Desp. Variáveis' : 'Despesas',
            period1: Math.abs((compData1?.opExpenses || (isPersonal ? compData1?.personal?.totalVariableExpenses : 0) || 0) + (isPersonal ? 0 : ((compData1?.deductions || 0) + (compData1?.taxProfit || 0)))),
            period2: Math.abs((compData2?.opExpenses || (isPersonal ? compData2?.personal?.totalVariableExpenses : 0) || 0) + (isPersonal ? 0 : ((compData2?.deductions || 0) + (compData2?.taxProfit || 0))))
        },
        {
            name: isPersonal ? 'Resultado' : 'Lucro',
            period1: compData1?.netIncome || (isPersonal ? compData1?.personal?.personalResult : 0) || 0,
            period2: compData2?.netIncome || (isPersonal ? compData2?.personal?.personalResult : 0) || 0
        },
    ];

    // Data for Flow Chart (Bar)
    const flowData = isPersonal ? [
        { name: 'Entradas', value: grossRevenue, color: '#0d9488' },
        { name: 'Custos Fixos', value: costs, color: '#f59e0b' },
        { name: 'Variáveis', value: opExpenses, color: '#ef4444' }, // Pure variable
        { name: 'Resultado', value: netIncome, color: netIncome >= 0 ? '#0d9488' : '#ef4444' }, // Result
    ] : [
        { name: 'Receita', value: grossRevenue, color: '#0d9488' }, // Blue
        { name: 'Custos', value: costs, color: '#f59e0b' }, // Amber
        { name: 'Despesas', value: opExpenses + deductions + taxProfit, color: '#ef4444' }, // Red
        { name: 'Lucro', value: netIncome, color: netIncome >= 0 ? '#0d9488' : '#ef4444' }, // Emerald or Red
    ];

    // Data for Cost Breakdown (Pie)
    // Data for Cost Breakdown (Pie)
    const costsData = isPersonal ? [
        { name: 'Custos Fixos', value: costBreakdown.costs, color: '#f59e0b' },
        { name: 'Variáveis', value: costBreakdown.opExpenses, color: '#ef4444' },
        { name: 'Investimentos', value: costBreakdown.investments, color: '#0d9488' } // using Green for investments
    ].filter(d => d.value > 0) : [
        { name: 'Custos (CPV)', value: costBreakdown.costs, color: '#f59e0b' }, // Amber
        { name: 'Despesas Ops', value: costBreakdown.opExpenses, color: '#ef4444' }, // Red
        { name: 'Impostos', value: costBreakdown.taxes, color: '#6366f1' }, // Indigo
        { name: 'Deprec./Inv.', value: costBreakdown.investments, color: '#8b5cf6' }, // Violet
    ].filter(d => d.value > 0);

    // Data for Margin Chart (Area)
    const marginData = marginSeries;

    const changePeriod = (pNum: 1 | 2, direction: number) => {
        const updater = pNum === 1 ? setPeriod1 : setPeriod2;
        updater(prev => {
            let nextMonth = prev.month + direction;
            let nextYear = prev.year;
            if (nextMonth > 11) { nextMonth = 0; nextYear++; }
            if (nextMonth < 0) { nextMonth = 11; nextYear--; }
            return { month: nextMonth, year: nextYear };
        });
    };

    return (
        <div className="bg-white dark:bg-slate-900 p-4 md:p-8 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm h-full flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 md:mb-8 gap-3 md:gap-4">
                <button
                    onClick={() => setIsComparisonMode(!isComparisonMode)}
                    className="flex flex-col items-center sm:items-start group transition-all active:scale-95"
                >
                    <h3 className="text-base md:text-xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-blue-500 transition-colors">
                        {isComparisonMode ? "Comparação" : "Análise Financeira"}
                    </h3>
                    <p className="text-[9px] md:text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5 md:mt-1 group-hover:text-blue-400">
                        {isComparisonMode ? "Mês a Mês" : isPersonal ? "Visão do Mês Atual" : "Situação do Mês Atual"}
                    </p>
                </button>

                {!isComparisonMode && (
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                        <button
                            onClick={() => setChartType('flow')}
                            className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                chartType === 'flow' ? "bg-white dark:bg-slate-700 text-blue-500 shadow-sm" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            )}
                            title={isPersonal ? "Fluxo de Entradas e Saídas" : "Fluxo de Caixa"}
                        >
                            <BarChart3 size={18} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setChartType('costs')}
                            className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                chartType === 'costs' ? "bg-white dark:bg-slate-700 text-orange-500 shadow-sm" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            )}
                            title={isPersonal ? "Distribuição de Gastos" : "Composição de Custos"}
                        >
                            <PieIcon size={18} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setChartType('margin')}
                            className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                chartType === 'margin' ? "bg-white dark:bg-slate-700 text-emerald-500 shadow-sm" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            )}
                            title={isPersonal ? "Capacidade de Poupança" : "Margem de Lucro"}
                        >
                            <TrendingUp size={18} strokeWidth={2.5} />
                        </button>
                    </div>
                )}

                {isComparisonMode && (
                    <div className="flex items-center gap-4 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-900 rounded-xl shadow-sm">
                            <button onClick={() => changePeriod(1, -1)} className="p-1 hover:text-blue-500 transition-colors"><ChevronLeft size={14} /></button>
                            <span className="text-[10px] font-black uppercase tracking-tight w-20 text-center">{months[period1.month]} {period1.year}</span>
                            <button onClick={() => changePeriod(1, 1)} className="p-1 hover:text-blue-500 transition-colors"><ChevronRight size={14} /></button>
                        </div>
                        <span className="text-slate-300 font-bold">vs</span>
                        <div className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-900 rounded-xl shadow-sm">
                            <button onClick={() => changePeriod(2, -1)} className="p-1 hover:text-blue-500 transition-colors"><ChevronLeft size={14} /></button>
                            <span className="text-[10px] font-black uppercase tracking-tight w-20 text-center text-blue-500">{months[period2.month]} {period2.year}</span>
                            <button onClick={() => changePeriod(2, 1)} className="p-1 hover:text-blue-500 transition-colors"><ChevronRight size={14} /></button>
                        </div>
                    </div>
                )}
            </div>

            <div className="w-full h-[250px] md:h-[350px] flex items-center justify-center relative">
                {isLoadingComp ? (
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="animate-spin text-blue-500" size={32} />
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Processando Comparativo...</p>
                    </div>
                ) : (grossRevenue === 0 && (costs === 0 && opExpenses === 0 && deductions === 0)) && !isComparisonMode ? (
                    <div className="text-center text-slate-400 flex flex-col items-center animate-pulse">
                        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                            <BarChart3 className="opacity-20" size={32} />
                        </div>
                        <p className="text-xs font-black uppercase tracking-widest">Sem dados no período</p>
                    </div>
                ) : (
                    <>
                        {isComparisonMode ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={comparisonData} margin={{ top: 20, right: 0, bottom: 0, left: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="dark:opacity-10" />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                        tickFormatter={(value: number) => {
                                            if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
                                            return value.toString();
                                        }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.95)' }}
                                        formatter={(value: any) => [formatCurrency(value), '']}
                                    />
                                    <Legend
                                        verticalAlign="top"
                                        align="right"
                                        iconType="circle"
                                        wrapperStyle={{
                                            fontSize: typeof window !== 'undefined' && window.innerWidth < 640 ? '8px' : '10px',
                                            fontWeight: 'bold',
                                            paddingBottom: '20px'
                                        }}
                                        formatter={(_, entry: any) => (
                                            <span className="text-slate-500 dark:text-slate-400">
                                                {entry.dataKey === 'period1' ? `${months[period1.month]} ${period1.year}` : `${months[period2.month]} ${period2.year}`}
                                            </span>
                                        )}
                                    />
                                    <Bar dataKey="period1" name="Period 1" fill="#a8a29e" radius={[4, 4, 0, 0]} barSize={15} />
                                    <Bar dataKey="period2" name="Period 2" fill="#0d9488" radius={[4, 4, 0, 0]} barSize={15} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <>
                                {chartType === 'flow' && (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={flowData} margin={{ top: 20, right: 0, bottom: 0, left: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="dark:opacity-10" />
                                            <XAxis
                                                dataKey="name"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                                dy={10}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                                tickFormatter={(value: number) => {
                                                    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                                                    if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
                                                    return value.toString();
                                                }}
                                            />
                                            <Tooltip
                                                cursor={{ fill: 'transparent' }}
                                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.95)' }}
                                                formatter={(value: any) => [formatCurrency(value), '']}
                                            />
                                            <Bar dataKey="value" radius={[4, 4, 4, 4]} barSize={35}>
                                                {flowData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}

                                {chartType === 'costs' && (
                                    <div className="flex items-center justify-center w-full h-full">
                                        {costsData.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center text-slate-400 animate-pulse">
                                                <PieIcon className="mb-4 opacity-20" size={48} />
                                                <p className="text-xs font-black uppercase tracking-widest">Sem despesas registradas</p>
                                                <p className="text-[10px] font-medium mt-1 opacity-70">Excelência! 100% de margem no período.</p>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Mobile Layout - Stacked */}
                                                <div className="md:hidden w-full h-full flex flex-col items-center justify-center">
                                                    <div className="w-full flex-1 flex items-center justify-center">
                                                        <ResponsiveContainer width="100%" height={140}>
                                                            <PieChart>
                                                                <Pie
                                                                    data={costsData}
                                                                    cx="50%"
                                                                    cy="50%"
                                                                    innerRadius={30}
                                                                    outerRadius={50}
                                                                    paddingAngle={5}
                                                                    dataKey="value"
                                                                    stroke="none"
                                                                >
                                                                    {costsData.map((entry, index) => (
                                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                                    ))}
                                                                </Pie>
                                                                <Tooltip
                                                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.95)' }}
                                                                    formatter={(value: any) => [formatCurrency(value), '']}
                                                                />
                                                            </PieChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                    <div className="w-full px-2 pb-2">
                                                        <div className="flex flex-wrap justify-center gap-1.5">
                                                            {costsData.map((entry, index) => (
                                                                <div key={index} className="flex items-center gap-1">
                                                                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                                                    <span className="text-[8px] font-bold text-slate-600 dark:text-slate-300">{entry.name}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Desktop Layout - Side by Side */}
                                                <div className="hidden md:block w-full h-full">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie
                                                                data={costsData}
                                                                cx="50%"
                                                                cy="45%"
                                                                innerRadius={50}
                                                                outerRadius={80}
                                                                paddingAngle={5}
                                                                dataKey="value"
                                                                stroke="none"
                                                            >
                                                                {costsData.map((entry, index) => (
                                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                                ))}
                                                            </Pie>
                                                            <Tooltip
                                                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.95)' }}
                                                                formatter={(value: any) => [formatCurrency(value), '']}
                                                            />
                                                            <Legend
                                                                layout="horizontal"
                                                                verticalAlign="bottom"
                                                                align="center"
                                                                iconType="circle"
                                                                wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
                                                                formatter={(value) => <span className="text-xs font-bold text-slate-600 dark:text-slate-300 ml-1">{value}</span>}
                                                            />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                {chartType === 'margin' && (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={marginData} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
                                            <defs>
                                                <linearGradient id="colorMargin" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" className="dark:opacity-10" />
                                            <XAxis
                                                dataKey="day"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                                dy={10}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 11, fontWeight: 800, fill: '#a8a29e' }}
                                                tickFormatter={(value: number) => `${value.toFixed(0)}%`}
                                            />
                                            <Tooltip
                                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.95)' }}
                                                formatter={(value: any) => [`${(value || 0).toFixed(1)}%`, 'Margem']}
                                                labelFormatter={(label) => `Dia ${label}`}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="margin"
                                                stroke="#0d9488"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#colorMargin)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>

            {/* Footer Info based on Chart */}
            <div className="mt-4 md:mt-8 pt-4 md:pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-2">
                <div className="flex gap-2">
                    {!isComparisonMode && (
                        <>
                            {chartType === 'flow' && <span className="text-[8px] md:text-[10px] font-black uppercase bg-blue-50 dark:bg-blue-900/20 text-blue-500 px-2 md:px-3 py-0.5 md:py-1 rounded-full">{isPersonal ? "Balanço Mensal" : "Fluxo de Caixa"}</span>}
                            {chartType === 'costs' && <span className="text-[8px] md:text-[10px] font-black uppercase bg-orange-50 dark:bg-orange-900/20 text-orange-500 px-2 md:px-3 py-0.5 md:py-1 rounded-full">{isPersonal ? "Onde foi meu dinheiro?" : "Custos e Despesas"}</span>}
                            {chartType === 'margin' && <span className="text-[8px] md:text-[10px] font-black uppercase bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 px-2 md:px-3 py-0.5 md:py-1 rounded-full">{isPersonal ? "Saúde Financeira" : "Eficiência Operacional"}</span>}
                        </>
                    )}
                    {isComparisonMode && (
                        <span className="text-[8px] md:text-[10px] font-black uppercase bg-blue-50 dark:bg-blue-900/20 text-blue-500 px-2 md:px-3 py-0.5 md:py-1 rounded-full">Comparativo Independente</span>
                    )}
                </div>
                <p className="text-[9px] md:text-[10px] text-slate-400 font-bold text-center sm:text-right">
                    {formatCurrency(grossRevenue)} <span className="font-normal opacity-50">Movimentados</span>
                </p>
            </div>
        </div>
    );
};


export default DashboardCharts;
