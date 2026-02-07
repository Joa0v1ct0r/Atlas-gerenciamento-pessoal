// DEPLOYMENT CHECK: 2026-01-31
import { DollarSign, BarChart3, TrendingUp, TrendingDown, ShieldAlert, Loader2, Wallet, PiggyBank } from 'lucide-react';
import { cn } from './lib/utils';
import { getSummaryFromTransactions } from './lib/calculations';
import { supabase } from './lib/supabase';
import { Session } from '@supabase/supabase-js';
import { useState, useEffect, useMemo } from 'react';
import AuthManager from './components/AuthManager';
import Preloader from './components/Preloader';
import Header from './components/Header';
import DashboardCharts from './components/DashboardCharts';
import DetailedDashboard from './components/DetailedDashboard';
import Transactions from './components/Transactions';
import Settings from './components/Settings';
import MobileMenu from './components/MobileMenu';
import UserProfile from './components/UserProfile';
import AdminPanel from './components/AdminPanel';
import Sidebar from './components/Sidebar';
import SummaryCard from './components/SummaryCard';
import DRE from './components/DRE';
import AtlasIA from './components/AtlasIA';
import { getDREStructure, DREPreset, DREConfigItem } from './lib/dre_structure';
import { APP_CONFIG } from './lib/app_config';
import { FINANCIAL_PROFILES } from './lib/financial_profiles';

// Translations
const translations = {
  pt: {
    appName: "Atlas Finanças",
    dashboard: "Dashboard",
    detailed_dashboard: "Dashboard Detalhado",
    transactions: "Lançar Dados",
    dre: APP_CONFIG.dre_type === 'pessoal' ? "Fluxo Financeiro" : "DRE",
    atlas_ia: "Atlas IA",
    admin: "Administração",
    settings: "Configurações",
    logout: "Sair do Sistema",
    welcome: "Bem-vindo,",
    totalRevenue: "Receita Bruta",
    netRevenue: "Receita Líquida",
    totalExpenses: "Custos e Despesas",
    netProfit: "Lucro Líquido",
    monthlyPerformance: "Performance Mensal",
    recentTransactions: "Últimas Transações",
    noTransactions: "Nenhuma transação encontrada.",
    category: "Categoria",
    date: "Data",
    amount: "Valor",
    type: "Tipo",
    income: "Receita",
    expense: "Despesa",
    addTransaction: "Nova Transação",
    editTransaction: "Editar Transação",
    deleteTransaction: "Excluir Transação",
    save: "Salvar",
    cancel: "Cancelar",
    confirmDelete: "Tem certeza que deseja excluir esta transação?",
    allTransactions: "Todas as Transações",
    filterByCategory: "Filtrar por Categoria",
    filterByMonth: "Filtrar por Mês",
    closingMonth: "Fechamento do Mês",
    openMonth: "Mês Aberto",
    closedMonth: "Mês Fechado",
    reopenMonth: "Reabrir Mês",
    closeMonth: "Fechar Mês",
    notAuthorizedDesc: "Sua conta ainda não foi autorizada por um administrador. Você será notificado assim que o acesso for concedido."
  }
};

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('atlas-theme') as 'light' | 'dark') || 'dark';
  });
  const [selectedPeriod, setSelectedPeriod] = useState({ month: new Date().getMonth(), year: new Date().getFullYear() });
  const [user, setUser] = useState<any>(null);
  const [monitoringUser, setMonitoringUser] = useState<any>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Real Data State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isMonthClosed, setIsMonthClosed] = useState(false);
  const [presets, setPresets] = useState<DREPreset[]>([]);
  const [activePreset, setActivePreset] = useState<DREPreset | null>(null);
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [drePreviewConfig, setDrePreviewConfig] = useState<Record<string, Partial<DREConfigItem>> | null>(null);

  const t = translations.pt as any;
  const effectiveUser = monitoringUser || user;

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem('atlas-theme', theme);
  }, [theme]);

  useEffect(() => {
    const startTime = Date.now();
    const minDisplayTime = 3000; // 3 segundos mínimo

    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user);
      }

      // Garantir que o preloader seja exibido por pelo menos 3 segundos
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, minDisplayTime - elapsedTime);

      setTimeout(() => {
        setIsInitialLoad(false);
      }, remainingTime);
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (effectiveUser?.id) {
      fetchTransactions();
      checkMonthClosure();
      fetchPresets();
    }
  }, [effectiveUser?.id, selectedPeriod.month, selectedPeriod.year]);

  useEffect(() => {
    if (user?.role === 'admin' && !monitoringUser && activeTab === 'admin_redirect') {
      setActiveTab('admin');
    }
  }, [user, monitoringUser, activeTab]);

  const fetchPresets = async () => {
    const { data } = await supabase.from('dre_presets').select('*').order('name');
    if (data) {
      setPresets(data);
      const active = data.find((p: any) => p.is_active) || data[0];
      setActivePreset(active);
    }
  };

  const handleUpdatePreset = async (updatedConfig: any) => {
    setIsSavingPreset(true);
    if (monitoringUser) {
      const { error } = await supabase.from('users').update({ dre_overrides: updatedConfig }).eq('id', monitoringUser.id);
      if (!error) setMonitoringUser({ ...monitoringUser, dre_overrides: updatedConfig });
    } else if (activePreset) {
      const { error } = await supabase.from('dre_presets').update({ config: updatedConfig }).eq('id', activePreset.id);
      if (!error) {
        setActivePreset({ ...activePreset, config: updatedConfig });
        setPresets(prev => prev.map(p => p.id === activePreset.id ? { ...p, config: updatedConfig } : p));
      }
    }
    setIsSavingPreset(false);
  };

  const handleSwitchPreset = async (presetId: string) => {
    await supabase.from('dre_presets').update({ is_active: false }).neq('id', presetId);
    await supabase.from('dre_presets').update({ is_active: true }).eq('id', presetId);
    fetchPresets();
  };

  const checkMonthClosure = async () => {
    if (!effectiveUser?.id) return;
    try {
      const { data, error } = await supabase
        .from('closed_months')
        .select('*')
        .eq('user_id', effectiveUser.id)
        .eq('month', selectedPeriod.month)
        .eq('year', selectedPeriod.year);

      if (error) throw error;
      setIsMonthClosed(!!data && data.length > 0);
    } catch (error) {
      console.error('Error checking month closure:', error);
    }
  };

  const toggleMonthClosure = async () => {
    if (!effectiveUser?.id) return;

    try {
      if (isMonthClosed) {
        const { error } = await supabase
          .from('closed_months')
          .delete()
          .eq('user_id', effectiveUser.id)
          .eq('month', selectedPeriod.month)
          .eq('year', selectedPeriod.year);

        if (error) throw error;
        setIsMonthClosed(false);
      } else {
        const { error } = await supabase
          .from('closed_months')
          .insert({
            user_id: effectiveUser.id,
            month: selectedPeriod.month,
            year: selectedPeriod.year,
            closed_by: user?.full_name || user?.email
          });

        if (error) throw error;
        setIsMonthClosed(true);
      }
    } catch (error: any) {
      console.error('Error toggling month closure:', error);
      alert('Erro ao alterar status do mês: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const toggleDashboardBlock = async () => {
    if (!effectiveUser?.id || !user?.role?.includes('admin')) {
      console.log('Bloqueio negado: usuário não autorizado ou não é admin');
      return;
    }

    console.log('Toggling dashboard block for user:', effectiveUser.id);
    console.log('Current status:', effectiveUser.is_dashboard_blocked);

    const newStatus = !effectiveUser.is_dashboard_blocked;
    console.log('New status will be:', newStatus);

    const { error } = await supabase.from('users').update({ is_dashboard_blocked: newStatus }).eq('id', effectiveUser.id);

    if (error) {
      console.error('Error toggling dashboard block:', error);
      alert('Erro ao atualizar bloqueio: ' + error.message);
      return;
    }

    console.log('Successfully updated database. Updating local state...');

    if (monitoringUser) {
      setMonitoringUser({ ...monitoringUser, is_dashboard_blocked: newStatus });
    } else {
      setUser({ ...user, is_dashboard_blocked: newStatus });
    }

    console.log('State updated successfully');
  };

  const fetchProfile = async (sessionUser: any) => {
    const emailToNormalize = (sessionUser.email || "").toLowerCase().trim();
    const isRootAdmin = emailToNormalize === 'joaovictorbarrosmaia31@gmail.com';
    const { data } = await supabase.from('users').select('*').eq('id', sessionUser.id).single();
    if (data) {
      setUser({ ...data, role: isRootAdmin ? 'admin' : data.role, is_authorized: isRootAdmin || data.role === 'admin' || data.is_authorized });
    } else {
      setUser({ id: sessionUser.id, email: emailToNormalize, role: isRootAdmin ? 'admin' : 'user', is_authorized: isRootAdmin });
    }
  };

  const fetchTransactions = async () => {
    const start = new Date(selectedPeriod.year, selectedPeriod.month, 1).toISOString();
    const end = new Date(selectedPeriod.year, selectedPeriod.month + 1, 0, 23, 59, 59, 999).toISOString();
    const { data, error } = await supabase.from('transactions').select('*').eq('user_id', effectiveUser.id).gte('date', start).lte('date', end);
    if (error) {
      console.error("Error fetching transactions:", error);
    }
    setTransactions(data || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  // --- Calculations ---
  const summary = useMemo(() => getSummaryFromTransactions(transactions), [transactions]);

  const buildDREData = () => {
    const configToUse = drePreviewConfig || effectiveUser?.dre_overrides?.items || activePreset?.config?.items;
    const structure = getDREStructure(configToUse, effectiveUser?.financial_profile_preset);
    const mapToDREItem = (item: any): any => {
      const children = structure.filter(child => child.parent_id === item.id).map(mapToDREItem).filter(Boolean);
      let value = 0;
      if (item.is_group) {
        value = children.reduce((sum, child) => sum + child.value, 0);
        if (item.id === 'group_gross_profit') value = summary.grossProfit;
        if (item.id === 'group_ebitda') value = summary.ebitda;
        if (item.id === 'group_ebit') value = summary.ebit;
        if (item.id === 'group_net_income') value = summary.netIncome;
        if (item.id === 'group_net_income') value = summary.netIncome;
        if (item.id === 'group_net_revenue') value = summary.netRevenue;

        // Personal Groups
        if (item.id === 'group_inflows') value = summary.personal?.totalInflows || 0;
        if (item.id === 'group_fixed_costs') value = summary.personal?.totalFixedCosts || 0;
        if (item.id === 'group_variable_expenses') value = summary.personal?.totalVariableExpenses || 0;
        if (item.id === 'group_investments') value = summary.personal?.totalInvestments || 0;
        if (item.id === 'group_result') value = summary.personal?.personalResult || 0;
      } else {
        switch (item.id) {
          case 'sales_products': value = summary.salesProducts; break;
          case 'services': value = summary.services; break;
          case 'other_income': value = summary.otherIncome; break;
          case 'tax_pis_cofins': value = summary.taxesPisCofins; break;
          case 'tax_icms': value = summary.taxIcms; break;
          case 'tax_iss': value = summary.taxIss; break;
          case 'tax_simples': value = summary.taxSimples; break;
          case 'tax_others': value = summary.taxOthers; break;
          case 'cost_suppliers_1': value = summary.costSuppliers1; break;
          case 'cost_suppliers_2': value = summary.costSuppliers2; break;
          case 'cost_suppliers_3': value = summary.costSuppliers3; break;
          case 'cost_other_variable': value = summary.costOtherVar; break;
          case 'cost_depreciation_store': value = summary.costDepreciationStore; break;
          case 'exp_rent': value = summary.expRent; break;
          case 'exp_water': value = summary.expWater; break;
          case 'exp_energy': value = summary.expEnergy; break;
          case 'exp_internet': value = summary.expInternet; break;
          case 'tax_iptu': value = summary.taxIptu; break;
          case 'exp_salary': value = summary.expSalary; break;
          case 'exp_clt': value = summary.expClt; break;
          case 'exp_prolabore': value = summary.expProlabore; break;
          case 'tax_inss': value = summary.taxInss; break;
          case 'tax_fgts': value = summary.taxFgts; break;
          case 'exp_accounting': value = summary.expAccounting; break;
          case 'exp_software': value = summary.expSoftware; break;
          case 'exp_insurance': value = summary.expInsurance; break;
          case 'exp_admin_general_leaf': value = summary.expAdminGeneral; break;
          case 'tax_irpj': value = summary.taxIrpj; break;
          case 'tax_csll': value = summary.taxCsll; break;
          case 'tax_profit_income': value = summary.taxProfitIncome; break;
          case 'depreciation': value = summary.depreciation; break;

          // Personal Categories
          case 'inc_salary': value = summary.personal?.incSalary || 0; break;
          case 'inc_freelance': value = summary.personal?.incFreelance || 0; break;
          case 'inc_benefits': value = summary.personal?.incBenefits || 0; break;
          case 'inc_passive': value = summary.personal?.incPassive || 0; break;
          case 'inc_others': value = summary.personal?.incOthers || 0; break;

          case 'fix_rent': value = summary.personal?.fixRent || 0; break;
          case 'fix_utilities': value = summary.personal?.fixUtilities || 0; break;
          case 'fix_food': value = summary.personal?.fixFood || 0; break;
          case 'fix_transport': value = summary.personal?.fixTransport || 0; break;
          case 'fix_health': value = summary.personal?.fixHealth || 0; break;
          case 'fix_education': value = summary.personal?.fixEducation || 0; break;

          case 'var_leisure': value = summary.personal?.varLeisure || 0; break;
          case 'var_subscriptions': value = summary.personal?.varSubscriptions || 0; break;
          case 'var_shopping': value = summary.personal?.varShopping || 0; break;
          case 'var_delivery': value = summary.personal?.varDelivery || 0; break;
          case 'var_travel': value = summary.personal?.varTravel || 0; break;

          case 'inv_emergency': value = summary.personal?.invEmergency || 0; break;
          case 'inv_investments': value = summary.personal?.invInvestments || 0; break;
          case 'inv_savings': value = summary.personal?.invSavings || 0; break;
          case 'inv_goals': value = summary.personal?.invGoals || 0; break;

          default: value = summary.categorySums[item.id] || 0;
        }
      }
      return { id: item.id, parentId: item.parent_id, label: item.label, value, visible: item.visible, isGroup: item.is_group, highlight: item.is_group && !item.parent_id, children: children.length > 0 ? children : undefined };
    };
    return structure.filter(item => !item.parent_id).map(mapToDREItem).filter(Boolean);
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  const summaryCards = APP_CONFIG.dre_type === 'pessoal' ? [
    { label: "Entradas", value: formatCurrency(summary.personal?.totalInflows || 0), rawValue: summary.personal?.totalInflows || 0, margin: "Receitas", color: "bg-blue-500 text-white", accent: "text-blue-500", icon: Wallet, data: [] },
    { label: "Custos Fixos", value: formatCurrency(Math.abs(summary.personal?.totalFixedCosts || 0)), rawValue: Math.abs(summary.personal?.totalFixedCosts || 0), margin: `${summary.personal?.metrics.fixedCommitment}%`, color: "bg-amber-500 text-white", accent: "text-amber-500", icon: ShieldAlert, data: [] },
    { label: "Despesas Variáveis", value: formatCurrency(Math.abs(summary.personal?.totalVariableExpenses || 0)), rawValue: Math.abs(summary.personal?.totalVariableExpenses || 0), margin: "Variável", color: "bg-red-500 text-white", accent: "text-red-500", icon: TrendingDown, data: [] },
    { label: "Resultado (Poupança)", value: formatCurrency(summary.personal?.personalResult || 0), rawValue: summary.personal?.personalResult || 0, margin: `${summary.personal?.metrics.savingsCapacity}%`, color: "bg-emerald-500 text-white", accent: "text-emerald-500", icon: PiggyBank, data: [] }
  ] : [
    { label: "Faturamento", value: formatCurrency(summary.grossRevenue), rawValue: summary.grossRevenue, margin: "Bruto", color: "bg-blue-500 text-white", accent: "text-blue-500", icon: DollarSign, data: [] },
    { label: "Receita Líquida", value: formatCurrency(summary.netRevenue), rawValue: summary.netRevenue, margin: "Líq.", color: "bg-emerald-500 text-white", accent: "text-emerald-500", icon: BarChart3, data: [] },
    { label: "Custos e Despesas", value: formatCurrency(Math.abs(summary.costs + summary.opExpenses)), rawValue: Math.abs(summary.costs + summary.opExpenses), margin: "Op.", color: "bg-amber-500 text-white", accent: "text-amber-500", icon: TrendingDown, data: [] },
    { label: "Lucro Líquido", value: formatCurrency(summary.netIncome), rawValue: summary.netIncome, margin: `${summary.netMargin}%`, color: "bg-slate-900 text-white", accent: "text-slate-900", icon: TrendingUp, data: [] }
  ];

  // Show preloader only during initial load
  if (isInitialLoad) return <Preloader />;

  if (!session) {
    return <AuthManager t={t} theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />;
  }

  // Show loading after login while user profile is being fetched
  if (session && !user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-500 dark:text-slate-400 font-bold">Carregando seu perfil...</p>
        </div>
      </div>
    );
  }

  if (user && !user.is_authorized && user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-xl border border-slate-200 dark:border-slate-800 space-y-8">
          <ShieldAlert size={48} className="mx-auto text-amber-500" />
          <h2 className="text-2xl font-black uppercase tracking-tighter">Acesso Restrito</h2>
          <p className="text-slate-500 font-bold">{t.notAuthorizedDesc}</p>
          <button onClick={handleLogout} className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl">Sair da Conta</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex min-h-screen font-sans transition-colors duration-500 ${monitoringUser ? 'bg-slate-900' : 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50'}`}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} user={effectiveUser} onLogout={handleLogout} t={t} />
      <MobileMenu activeTab={activeTab} setActiveTab={setActiveTab} user={effectiveUser} onLogout={handleLogout} t={t} />

      <main className={`flex-1 p-4 md:p-12 overflow-y-auto no-scrollbar`}>
        {monitoringUser && (
          <div className="mb-6 flex items-center justify-between bg-blue-600 text-white p-4 rounded-2xl shadow-lg">
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Monitoração</p>
              <h3 className="text-sm font-bold truncate flex items-center gap-2">
                {monitoringUser.full_name}
                <span className="px-2 py-0.5 bg-white/20 rounded-lg text-[9px] uppercase font-black">
                  {FINANCIAL_PROFILES.find(p => p.id === monitoringUser.financial_profile_preset)?.name || 'Padrão'}
                </span>
              </h3>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={toggleDashboardBlock} className={cn("px-4 py-2 rounded-xl text-[10px] font-black uppercase", monitoringUser.is_dashboard_blocked ? "bg-amber-500" : "bg-white/20")}>
                {monitoringUser.is_dashboard_blocked ? "Desbloquear" : "Bloquear"}
              </button>
              <button onClick={() => setMonitoringUser(null)} className="px-4 py-2 bg-red-500 rounded-xl text-[10px] font-black uppercase">Sair</button>
            </div>
          </div>
        )}

        <div className="mb-8">
          <Header title={t[activeTab] || activeTab} selectedPeriod={selectedPeriod} setSelectedPeriod={setSelectedPeriod} t={t} showPeriodSelector={!['settings', 'admin', 'profile'].includes(activeTab)} />
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-10 animate-fade-in">
            {effectiveUser?.is_dashboard_blocked && !monitoringUser && !isMonthClosed ? (
              <div className="flex flex-col items-center justify-center p-20 text-center space-y-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-[2.5rem] border-2 border-dashed border-blue-200">
                <Loader2 size={40} className="animate-spin text-blue-600" />
                <h3 className="text-xl font-black uppercase">Dados em Processamento</h3>
                <p className="text-slate-500 font-bold">Estamos processando seus dados, iremos atualizar ao final do mês!</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {summaryCards.map(item => <SummaryCard key={item.label} {...item} />)}
                </div>
                <div className="min-h-[350px] md:min-h-[450px]">
                  <DashboardCharts
                    userId={effectiveUser?.id}
                    isPersonal={APP_CONFIG.dre_type === 'pessoal'}
                    grossRevenue={APP_CONFIG.dre_type === 'pessoal' ? (summary.personal?.totalInflows || 0) : summary.grossRevenue}
                    netRevenue={APP_CONFIG.dre_type === 'pessoal' ? (summary.personal?.totalInflows || 0) : summary.netRevenue}
                    costs={APP_CONFIG.dre_type === 'pessoal' ? Math.abs(summary.personal?.totalFixedCosts || 0) : Math.abs(summary.costs)}
                    opExpenses={APP_CONFIG.dre_type === 'pessoal' ? Math.abs(summary.personal?.totalVariableExpenses || 0) : Math.abs(summary.opExpenses)}
                    deductions={APP_CONFIG.dre_type === 'pessoal' ? Math.abs(summary.personal?.totalInvestments || 0) : Math.abs(summary.deductions)} // Mapping Investments to "Deductions/Other" slot in chart
                    taxProfit={APP_CONFIG.dre_type === 'pessoal' ? 0 : Math.abs(summary.taxProfit)}
                    netIncome={APP_CONFIG.dre_type === 'pessoal' ? (summary.personal?.personalResult || 0) : summary.netIncome}
                    netMargin={APP_CONFIG.dre_type === 'pessoal' ? (summary.personal?.metrics.savingsCapacity || '0.0') : summary.netMargin}
                    salesProducts={summary.salesProducts}
                    services={summary.services}
                    otherIncome={summary.otherIncome}
                    marginSeries={summary.marginSeries} // Note: This series uses generic categories, might need update if we want personal margin daily
                    costBreakdown={APP_CONFIG.dre_type === 'pessoal' ? {
                      taxes: 0,
                      costs: Math.abs(summary.personal?.totalFixedCosts || 0),
                      opExpenses: Math.abs(summary.personal?.totalVariableExpenses || 0),
                      investments: Math.abs(summary.personal?.totalInvestments || 0)
                    } : summary.expenseBreakdown}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'detailed_dashboard' && (
          <DetailedDashboard
            user={effectiveUser}
            selectedPeriod={selectedPeriod}
            currentTransactions={transactions}
          />
        )}

        {activeTab === 'dre' && (
          <DRE
            data={buildDREData()}
            t={t}
            userName={effectiveUser?.full_name}
            isAdmin={user?.role === 'admin'}
            activePreset={activePreset}
            presets={presets}
            userOverrides={effectiveUser?.dre_overrides?.items}
            isMonitoring={!!monitoringUser}
            onSwitchPreset={handleSwitchPreset}
            onUpdatePreset={handleUpdatePreset}
            onPreviewChange={setDrePreviewConfig}
            isSaving={isSavingPreset}
          />
        )}

        {activeTab === 'atlas_ia' && (
          <AtlasIA
            summary={summary}
            user={effectiveUser}
            profileId={effectiveUser?.financial_profile_preset}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'transactions' && (
          <Transactions
            user={effectiveUser}
            adminUser={user}
            selectedPeriod={selectedPeriod}
            isMonthClosed={isMonthClosed}
            onToggleClosure={toggleMonthClosure}
            isMonitoring={!!monitoringUser}
            activePreset={activePreset}
            userOverrides={effectiveUser?.dre_overrides?.items}
          />
        )}

        {activeTab === 'settings' && <Settings theme={theme} setTheme={setTheme} language="pt" setLanguage={() => { }} />}
        {activeTab === 'admin' && user?.role === 'admin' && !monitoringUser && <AdminPanel onMonitor={(u) => { setMonitoringUser(u); setActiveTab('dashboard'); }} />}
        {activeTab === 'profile' && <UserProfile user={effectiveUser} onUpdate={() => fetchProfile(session?.user)} />}
      </main>
    </div>
  );
};

export default App;
