// DEPLOYMENT CHECK: 2026-01-31
import { DollarSign, BarChart3, TrendingUp, TrendingDown, ShieldAlert, Loader2 } from 'lucide-react';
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
import { getDREStructure, DREPreset, DREConfigItem } from './lib/dre_structure';

// Translations
const translations = {
  pt: {
    appName: "Atlas Finanças",
    dashboard: "Dashboard",
    detailed_dashboard: "Dashboard Detalhado",
    transactions: "Lançar Dados",
    dre: "DRE",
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
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [isPreloaderDone, setIsPreloaderDone] = useState(false);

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
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user);
      } else {
        setIsLoadingUser(false);
      }
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setIsLoadingUser(false);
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
    const { data } = await supabase.from('closed_months').select('*').eq('user_id', effectiveUser.id).eq('month', selectedPeriod.month).eq('year', selectedPeriod.year);
    setIsMonthClosed(!!data && data.length > 0);
  };

  const toggleMonthClosure = async () => {
    if (!effectiveUser?.id) return;
    if (isMonthClosed) {
      await supabase.from('closed_months').delete().eq('user_id', effectiveUser.id).eq('month', selectedPeriod.month).eq('year', selectedPeriod.year);
      setIsMonthClosed(false);
    } else {
      await supabase.from('closed_months').insert({ user_id: effectiveUser.id, month: selectedPeriod.month, year: selectedPeriod.year, closed_by: user?.full_name || user?.email });
      setIsMonthClosed(true);
    }
  };

  const toggleDashboardBlock = async () => {
    if (!effectiveUser?.id || !user?.role?.includes('admin')) return;
    const newStatus = !effectiveUser.is_dashboard_blocked;
    const { error } = await supabase.from('users').update({ is_dashboard_blocked: newStatus }).eq('id', effectiveUser.id);
    if (!error) {
      if (monitoringUser) setMonitoringUser({ ...monitoringUser, is_dashboard_blocked: newStatus });
      else setUser({ ...user, is_dashboard_blocked: newStatus });
    }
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
    setIsLoadingUser(false);
  };

  const fetchTransactions = async () => {
    const start = new Date(selectedPeriod.year, selectedPeriod.month, 1).toISOString();
    const end = new Date(selectedPeriod.year, selectedPeriod.month + 1, 0).toISOString();
    const { data } = await supabase.from('transactions').select('*, categories(*)').eq('user_id', effectiveUser.id).gte('date', start).lte('date', end);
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
    const structure = getDREStructure(configToUse);
    const mapToDREItem = (item: any): any => {
      const children = structure.filter(child => child.parent_id === item.id).map(mapToDREItem).filter(Boolean);
      let value = 0;
      if (item.is_group) {
        value = children.reduce((sum, child) => sum + child.value, 0);
        if (item.id === 'group_gross_profit') value = summary.grossProfit;
        if (item.id === 'group_ebitda') value = summary.ebitda;
        if (item.id === 'group_ebit') value = summary.ebit;
        if (item.id === 'group_net_income') value = summary.netIncome;
        if (item.id === 'group_net_revenue') value = summary.netRevenue;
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
          default: value = summary.categorySums[item.id] || 0;
        }
      }
      return { id: item.id, parentId: item.parent_id, label: item.label, value, visible: item.visible, isGroup: item.is_group, highlight: item.is_group && !item.parent_id, children: children.length > 0 ? children : undefined };
    };
    return structure.filter(item => !item.parent_id).map(mapToDREItem).filter(Boolean);
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  const summaryCards = [
    { label: "Faturamento", value: formatCurrency(summary.grossRevenue), rawValue: summary.grossRevenue, margin: "Bruto", color: "bg-blue-500 text-white", accent: "text-blue-500", icon: DollarSign, data: [] },
    { label: "Receita Líquida", value: formatCurrency(summary.netRevenue), rawValue: summary.netRevenue, margin: "Líq.", color: "bg-emerald-500 text-white", accent: "text-emerald-500", icon: BarChart3, data: [] },
    { label: "Custos e Despesas", value: formatCurrency(Math.abs(summary.costs + summary.opExpenses)), rawValue: Math.abs(summary.costs + summary.opExpenses), margin: "Op.", color: "bg-amber-500 text-white", accent: "text-amber-500", icon: TrendingDown, data: [] },
    { label: "Lucro Líquido", value: formatCurrency(summary.netIncome), rawValue: summary.netIncome, margin: `${summary.netMargin}%`, color: "bg-slate-900 text-white", accent: "text-slate-900", icon: TrendingUp, data: [] }
  ];

  // Preloader Management
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isLoadingUser) setIsPreloaderDone(true);
    }, 2500); // Garante que o preloader seja visto por pelo menos 2.5s
    return () => clearTimeout(timer);
  }, [isLoadingUser]);

  if (!isPreloaderDone) return <Preloader />;

  if (!session) {
    return <AuthManager t={t} theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />;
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
              <h3 className="text-sm font-bold truncate">{monitoringUser.full_name}</h3>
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
                    grossRevenue={summary.grossRevenue}
                    netRevenue={summary.netRevenue}
                    costs={Math.abs(summary.costs)}
                    opExpenses={Math.abs(summary.opExpenses)}
                    deductions={Math.abs(summary.deductions)}
                    taxProfit={Math.abs(summary.taxProfit)}
                    netIncome={summary.netIncome}
                    netMargin={summary.netMargin}
                    salesProducts={summary.salesProducts}
                    services={summary.services}
                    otherIncome={summary.otherIncome}
                    marginSeries={summary.marginSeries}
                    costBreakdown={summary.expenseBreakdown}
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

        {activeTab === 'transactions' && (
          <Transactions user={effectiveUser} adminUser={user} selectedPeriod={selectedPeriod} isMonthClosed={isMonthClosed} onToggleClosure={toggleMonthClosure} isMonitoring={!!monitoringUser} activePreset={activePreset} />
        )}

        {activeTab === 'settings' && <Settings theme={theme} setTheme={setTheme} language="pt" setLanguage={() => { }} />}
        {activeTab === 'admin' && user?.role === 'admin' && !monitoringUser && <AdminPanel onMonitor={(u) => { setMonitoringUser(u); setActiveTab('dashboard'); }} />}
        {activeTab === 'profile' && <UserProfile user={effectiveUser} onUpdate={() => fetchProfile(session?.user)} />}
      </main>
    </div>
  );
};

export default App;
