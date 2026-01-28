// DEPLOYMENT CHECK: 2026-01-28 00:55
import { ArrowUpRight, ArrowDownRight, DollarSign, BarChart3, TrendingUp, TrendingDown, ShieldAlert, ShieldCheck, LogOut, CheckCircle2, Loader2 } from 'lucide-react';
import { cn } from './lib/utils';
import { getSummaryFromTransactions, Transaction } from './lib/calculations';
import { supabase } from './lib/supabase';
import { Session } from '@supabase/supabase-js';
import { useState, useEffect } from 'react';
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
import Logo from './components/Logo';

// Translations
const translations = {
  pt: {
    dashboard: "Visão Geral",
    detailed_dashboard: "Dashboard Detalhado",
    dre: "DRE Analítica",
    transactions: "Lançamentos",
    settings: "Configurações",
    profile: "Perfil",
    admin: "Administradores",
    welcome: "Bem-vindo de volta",
    logout: "Sair do Sistema",
    accessDenied: "Acesso Negado",
    notAuthorizedDesc: "Sua conta ainda não foi autorizada por um administrador. Você será notificado assim que o acesso for liberado."
  },
  en: {
    dashboard: "Overview",
    detailed_dashboard: "Detailed Dashboard",
    dre: "Overview",
    transactions: "Transactions",
    settings: "Settings",
    profile: "Profile",
    admin: "Admin Panel",
    welcome: "Welcome back",
    logout: "Log Out",
    accessDenied: "Access Denied",
    notAuthorizedDesc: "Your account has not been authorized by an admin yet. You will be notified once access is granted."
  }
};

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [language, setLanguage] = useState<'pt' | 'en'>('pt');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('atlas-theme') as 'light' | 'dark') || 'dark';
  });
  const [selectedPeriod, setSelectedPeriod] = useState({ month: new Date().getMonth(), year: new Date().getFullYear() });
  const [user, setUser] = useState<any>(null);
  const [monitoringUser, setMonitoringUser] = useState<any>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);

  // Real Data State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isMonthClosed, setIsMonthClosed] = useState(false);

  const t = translations[language] as any;

  // Derived State
  const effectiveUser = monitoringUser || user;

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem('atlas-theme', theme);
  }, [theme]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch Transactions when period or user changes
  useEffect(() => {
    if (effectiveUser?.id) {
      fetchTransactions();
      checkMonthClosure();
    }
  }, [effectiveUser?.id, selectedPeriod.month, selectedPeriod.year, activeTab]);


  const checkMonthClosure = async () => {
    if (!effectiveUser?.id) return;
    const { data } = await supabase
      .from('closed_months')
      .select('id')
      .eq('user_id', effectiveUser.id)
      .eq('month', selectedPeriod.month)
      .eq('year', selectedPeriod.year)
      .single();

    setIsMonthClosed(!!data);
  };

  const toggleMonthClosure = async () => {
    if (!effectiveUser?.id || !user?.role?.includes('admin')) return;

    if (isMonthClosed) {
      await supabase
        .from('closed_months')
        .delete()
        .eq('user_id', effectiveUser.id)
        .eq('month', selectedPeriod.month)
        .eq('year', selectedPeriod.year);
    } else {
      await supabase
        .from('closed_months')
        .insert({
          user_id: effectiveUser.id,
          month: selectedPeriod.month,
          year: selectedPeriod.year,
          closed_by: user?.full_name || user?.email
        });
    }
    checkMonthClosure();
  };

  const toggleDashboardBlock = async () => {
    if (!effectiveUser?.id || !user?.role?.includes('admin')) return;

    const newStatus = !effectiveUser.is_dashboard_blocked;
    const { error } = await supabase
      .from('users')
      .update({ is_dashboard_blocked: newStatus })
      .eq('id', effectiveUser.id);

    if (!error) {
      if (monitoringUser) {
        setMonitoringUser({ ...monitoringUser, is_dashboard_blocked: newStatus });
      } else {
        setUser({ ...user, is_dashboard_blocked: newStatus });
      }
    }
  };

  const fetchProfile = async (sessionUser: any) => {
    setIsLoadingUser(true);
    const emailToNormalize = (sessionUser.email || "").toLowerCase().trim();
    const isRootAdmin = emailToNormalize === 'joaovictorbarrosmaia31@gmail.com';

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', sessionUser.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error("Error fetching user data:", error);
      }

      let dbUser = data;

      if (!dbUser) {
        // User should exist via Trigger. If not, we wait or handle error.
        // The Trigger on auth.users is responsible for creating public.users.
        console.warn("User profile not found immediately. Trigger might be delayed.");
        // We could add a retry mechanism here if needed, but for now we assume trigger works.
      }

      if (dbUser) {
        let authorized = false;
        if (isRootAdmin || dbUser.role === 'admin') authorized = true;
        else if (dbUser.is_authorized) authorized = true;

        setUser({
          ...dbUser,
          is_authorized: authorized
        });
      } else {
        setUser({
          id: sessionUser.id,
          email: emailToNormalize,
          role: isRootAdmin ? 'admin' : 'user',
          is_authorized: isRootAdmin ? true : false
        });
      }
    } catch (err) {
      console.error("Critical error in fetchProfile:", err);
    } finally {
      setIsLoadingUser(false);
    }
  };

  const fetchTransactions = async () => {
    const startDate = new Date(selectedPeriod.year, selectedPeriod.month, 1).toISOString();
    const endDate = new Date(selectedPeriod.year, selectedPeriod.month + 1, 0).toISOString();

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', effectiveUser.id)
      .gte('date', startDate)
      .lte('date', endDate);

    if (error) {
      console.error('Error fetching transactions:', error);
    } else {
      setTransactions(data || []);
    }
  };

  const handleLogout = async () => {
    try {
      // 1. Clear local states immediately for UI responsiveness
      setSession(null);
      setUser(null);
      setMonitoringUser(null);

      // 2. Clear all storage to prevent auto-login on refresh
      localStorage.clear();
      sessionStorage.clear();

      // 3. Attempt sign out from Supabase (this clears cookies/server session)
      // We use { scope: 'local' } if we wanted to be local-only, but standard signOut is better.
      // We wrap it to ensure it doesn't block the redirect if it hangs.
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 1000)) // Timeout if it takes too long
      ]);

      // 4. Hard redirect to the home page (login)
      window.location.href = window.location.origin;
    } catch (err) {
      console.error("Logout error:", err);
      // Fallback: clear and redirect anyway
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = window.location.origin;
    }
  };

  const handleMonitorUser = (targetUser: any) => {
    setMonitoringUser(targetUser);
    setActiveTab('dashboard'); // Reset to dashboard when entering monitor mode
  };

  const exitMonitoring = () => {
    setMonitoringUser(null);
    setActiveTab('admin'); // Return to admin panel
  };

  // --- Dynamic Calculations ---
  const {
    grossRevenue,
    netRevenue,
    costs,
    opExpenses,
    deductions,
    taxProfit,
    netIncome,
    netMargin,
    salesProducts,
    services,
    otherIncome,
    expenseBreakdown,
    taxesIcmsIss,
    taxesPisCofins,
    costMaterial,
    costDepreciationStore,
    expFacilities,
    expPersonnel,
    expAdmin,
    depreciation,
    grossProfit,
    ebitda,
    ebit
  } = getSummaryFromTransactions(transactions);

  const dreData = [
    {
      id: "1",
      label: "(+) Receita Operacional Bruta",
      value: grossRevenue,
      highlight: true,
      info: "Soma de todas as vendas de produtos e serviços realizadas no período, antes de qualquer desconto ou imposto.",
      children: [
        { id: "1.1", label: "Vendas de Produtos", value: salesProducts },
        { id: "1.2", label: "Prestação de Serviços", value: services },
        { id: "1.3", label: "Outras Receitas", value: otherIncome },
      ]
    },
    {
      id: "2",
      label: "(-) Deduções e Tributação",
      value: deductions,
      info: "Impostos que incidem diretamente sobre a nota fiscal (PIS, COFINS, ISS, ICMS) e reduzem o faturamento bruto.",
      children: [
        { id: "2.1", label: "ICMS / ISS", value: taxesIcmsIss },
        { id: "2.2", label: "PIS / COFINS", value: taxesPisCofins },
      ]
    },
    { id: "3", label: "(=) Receita Líquida", value: netRevenue, highlight: true },
    {
      id: "4",
      label: "(-) Custos (CPV)",
      value: costs,
      info: "Custo direto para produzir ou adquirir os bens e serviços vendidos (Matéria-prima, Fornecedores, Depreciação de Máquinas).",
      children: [
        { id: "4.1", label: "Fornecedores / Custos Variáveis", value: costMaterial },
        { id: "4.2", label: "Depreciações - Loja", value: costDepreciationStore },
      ]
    },
    { id: "5", label: "(=) Lucro Bruto", value: grossProfit, highlight: true },
    {
      id: "6",
      label: "(-) Despesas Operacionais (Custo Fixo)",
      value: opExpenses,
      info: "Gastos necessários para manter a empresa funcionando, independente do volume de vendas (Aluguel, Folha, Software).",
      children: [
        { id: "6.1", label: "Instalações (Aluguel, Luz...)", value: expFacilities },
        { id: "6.2", label: "Pessoal (Salários, Pró-labore...)", value: expPersonnel },
        { id: "6.3", label: "Administrativas (Software, Contab...)", value: expAdmin },
      ]
    },
    { id: "7", label: "(=) EBITDA", value: ebitda, highlight: true, info: "Lucro antes de juros, impostos, depreciação e amortização. Indica o potencial de geração de caixa operacional da empresa." },
    { id: "8", label: "(-) Depreciação e Amortização", value: depreciation },
    { id: "9", label: "(=) EBIT", value: ebit, highlight: true, info: "Lucro Operacional após descontar a depreciação e amortização dos ativos da empresa." },
    {
      id: "10",
      label: "(-) Impostos s/ Lucro (IRPJ/CSLL)",
      value: taxProfit,
      info: "Tributos federais (IRPJ e CSLL) cobrados diretamente sobre o lucro da empresa.",
      children: [
        { id: "10.1", label: "Impostos sobre Lucro", value: taxProfit }
      ]
    },
    { id: "11", label: "(=) Lucro Líquido", value: netIncome, highlight: true, info: "O que sobra efetivamente para os sócios após pagar todas as obrigações operacionais, fiscais e financeiras." },
  ];

  // Dashboard Data
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const summaryData = [
    { label: "Faturamento", value: formatCurrency(grossRevenue), rawValue: grossRevenue, margin: "Bruto", color: "bg-blue-500 text-white", accent: "text-blue-500", icon: DollarSign, data: [] },
    { label: "Receita Líquida", value: formatCurrency(netRevenue), rawValue: netRevenue, margin: "Líq.", color: "bg-emerald-500 text-white", accent: "text-emerald-500", icon: BarChart3, data: [] },
    {
      label: "Lucro Líquido",
      value: formatCurrency(netIncome),
      rawValue: netIncome,
      margin: "Final",
      color: netIncome >= 0 ? "bg-blue-500 text-white" : "bg-red-500 text-white",
      accent: netIncome >= 0 ? "text-blue-500" : "text-red-500",
      icon: netIncome >= 0 ? TrendingUp : TrendingDown,
      data: []
    },
    {
      label: "Margem Líquida",
      value: `${netMargin}%`,
      rawValue: parseFloat(netMargin),
      margin: parseFloat(netMargin) >= 0 ? "Saudável" : "Crítico",
      color: parseFloat(netMargin) >= 0 ? "bg-emerald-500 text-white" : "bg-red-500 text-white",
      accent: parseFloat(netMargin) >= 0 ? "text-emerald-500" : "text-red-500",
      icon: parseFloat(netMargin) >= 0 ? ArrowUpRight : ArrowDownRight,
      data: []
    },
  ];

  // Calculate Daily Margin Series (Cumulative for the month)
  const daysInMonth = new Date(selectedPeriod.year, selectedPeriod.month + 1, 0).getDate();
  const marginSeries = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateLimit = new Date(selectedPeriod.year, selectedPeriod.month, day, 23, 59, 59);

    const dayTrans = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate <= dateLimit;
    });

    const { netMargin } = getSummaryFromTransactions(dayTrans as Transaction[]);

    return {
      day: day,
      margin: parseFloat(netMargin)
    };
  });

  if (!session) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950">
        <Preloader />
        <AuthManager t={t} theme={theme} toggleTheme={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')} />
      </div>
    );
  }

  if (isLoadingUser) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center">
        <Preloader />
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Sincronizando Acesso...</p>
        </div>
      </div>
    );
  }

  if (user && !user.is_authorized && !monitoringUser) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#020617] flex items-center justify-center p-6 text-center relative overflow-hidden transition-colors duration-500">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] bg-red-600/5 rounded-full blur-[120px] animate-pulse"></div>
        </div>
        <div className="max-w-md w-full glass-card relative z-10">
          <div className="w-24 h-24 bg-red-100 dark:bg-red-900/10 text-red-500 rounded-[2rem] flex items-center justify-center mx-auto mb-8 animate-bounce border border-red-500/10">
            <ShieldAlert size={48} />
          </div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-4 uppercase tracking-tighter">{t.accessDenied}</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-10 px-4">
            {t.notAuthorizedDesc}
          </p>
          <div className="flex flex-col gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl flex items-center gap-4 text-left border border-blue-100/50 dark:border-blue-900/20">
              <div className="p-2 bg-blue-500 text-white rounded-lg"><CheckCircle2 size={16} /></div>
              <div>
                <p className="text-[10px] font-black uppercase text-blue-500">Status da Conta</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Aguardando Autorização</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-2xl hover:opacity-90 transition-all active:scale-95 mt-4"
            >
              <LogOut size={20} />
              {t.logout}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Main Render (Inlined) ---
  return (
    <div className={`flex min-h-screen font-sans transition-colors duration-500 ${monitoringUser ? 'bg-slate-900' : 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50'}`}>
      <Preloader />

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={effectiveUser}
        onLogout={handleLogout}
        t={t}
      />

      <MobileMenu
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={effectiveUser}
        onLogout={handleLogout}
        t={t}
      />

      <main className={`flex-1 ${monitoringUser ? 'p-2 md:p-12' : 'p-4 md:p-12'} overflow-y-auto no-scrollbar ${monitoringUser ? 'flex items-center justify-center' : ''}`}>

        <div className={monitoringUser ? "w-full max-w-7xl h-[85vh] md:h-[90vh] bg-white dark:bg-slate-950 rounded-2xl md:rounded-[3rem] shadow-2xl border-[6px] md:border-4 border-blue-500/50 relative flex overflow-hidden ring-4 md:ring-4 ring-blue-500/20" : "h-full"}>

          {monitoringUser && (
            <div className="absolute bottom-4 md:bottom-auto left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:top-6 md:right-6 z-[60] flex flex-wrap items-center justify-center gap-2 md:gap-4 bg-slate-900/95 backdrop-blur-xl p-2 px-3 md:p-2 md:pl-6 rounded-2xl md:rounded-2xl shadow-2xl border border-white/10 animate-in slide-in-from-bottom-4 md:slide-in-from-top-4">
              <div className="flex flex-col items-center md:items-end md:mr-2">
                <p className="hidden md:block text-[10px] font-black uppercase tracking-widest text-blue-400">Modo de Monitoração</p>
                <p className="text-[9px] md:text-xs font-bold text-white whitespace-nowrap">
                  <span className="md:hidden text-blue-400 font-black">LIVE: </span>{monitoringUser.full_name}
                </p>
              </div>

              {/* Toggle Bloqueio Dashboard */}
              <button
                onClick={toggleDashboardBlock}
                className={cn(
                  "px-3 py-1.5 md:py-3 rounded-xl font-bold text-[9px] md:text-xs transition-all active:scale-95 flex items-center gap-2 shadow-lg",
                  monitoringUser.is_dashboard_blocked
                    ? "bg-amber-500 text-white shadow-amber-500/20"
                    : "bg-slate-800 text-slate-300 hover:text-white border border-white/10"
                )}
                title={monitoringUser.is_dashboard_blocked ? "Desbloquear Dashboard" : "Bloquear Dashboard"}
              >
                {monitoringUser.is_dashboard_blocked ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
                <span className="hidden md:inline">{monitoringUser.is_dashboard_blocked ? "Dashboard Bloqueado" : "Bloquear Dashboard"}</span>
                <span className="md:hidden">{monitoringUser.is_dashboard_blocked ? "Bloqueado" : "Bloquear"}</span>
              </button>

              <button
                onClick={exitMonitoring}
                className="bg-red-500/90 hover:bg-red-600 text-white px-3 py-1.5 md:p-3 rounded-xl font-bold text-[9px] md:text-xs flex items-center gap-1 md:gap-2 transition-all active:scale-95 shadow-lg shadow-red-500/20"
              >
                <LogOut size={12} className="md:w-4 md:h-4" />
                <span className="md:inline">Parar Live</span>
              </button>
            </div>
          )}

          <div className={`w-full h-full overflow-y-auto no-scrollbar ${monitoringUser ? "p-3 pt-4 pb-20 md:p-8 md:pt-20 md:pb-8" : "p-5 pt-3 md:p-8 pb-20 md:pb-8"}`}>
            {/* Mobile Branding Header */}
            {!monitoringUser && (
              <div className="flex md:hidden items-center gap-3 mb-6 animate-in fade-in slide-in-from-top-2 duration-500">
                <div className="bg-blue-600 p-1.5 rounded-xl shadow-lg shadow-blue-500/20">
                  <Logo size={24} />
                </div>
                <span className="text-lg font-black tracking-tighter text-slate-900 dark:text-white">ATLAS DRE</span>
              </div>
            )}
            {!monitoringUser && (
              <Header
                title={t[activeTab] || activeTab}
                selectedPeriod={selectedPeriod}
                setSelectedPeriod={setSelectedPeriod}
                t={t}
                showPeriodSelector={!['settings', 'admin', 'profile'].includes(activeTab)}
              />
            )}

            {monitoringUser && (
              <div className="mb-4 md:mb-8">
                <Header
                  title={t[activeTab] || activeTab}
                  selectedPeriod={selectedPeriod}
                  setSelectedPeriod={setSelectedPeriod}
                  t={t}
                  showPeriodSelector={!['settings', 'admin', 'profile'].includes(activeTab)}
                />
              </div>
            )}

            {activeTab === 'dashboard' && (
              <div className="space-y-10 animate-fade-in">
                {effectiveUser?.is_dashboard_blocked && !monitoringUser && !isMonthClosed ? (
                  <div className="flex flex-col items-center justify-center p-8 md:p-20 text-center space-y-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-[2.5rem] border-2 border-dashed border-blue-200 dark:border-blue-900/30">
                    <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-3xl flex items-center justify-center animate-pulse">
                      <Loader2 size={40} className="animate-spin" />
                    </div>
                    <div className="max-w-md space-y-2">
                      <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Dados em Processamento</h3>
                      <p className="text-slate-500 dark:text-slate-400 font-bold leading-relaxed">
                        Estamos processando seus dados, iremos atualizar ao final do mês!
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
                      {summaryData.map(item => (
                        <SummaryCard key={item.label} {...item} />
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      <div className="lg:col-span-2">
                        <DashboardCharts
                          userId={effectiveUser?.id}
                          grossRevenue={grossRevenue}
                          netRevenue={netRevenue}
                          costs={costs}
                          opExpenses={opExpenses}
                          deductions={deductions}
                          taxProfit={taxProfit}
                          netIncome={netIncome}
                          netMargin={netMargin}
                          salesProducts={salesProducts}
                          services={services}
                          otherIncome={otherIncome}
                          marginSeries={marginSeries}
                          costBreakdown={expenseBreakdown}
                        />
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-4 md:p-8 rounded-2xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h3 className="text-base md:text-lg font-black tracking-tight mb-4 md:mb-8">Fluxo Detalhado</h3>
                        <div className="space-y-3 md:space-y-6">
                          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl"><DollarSign size={20} /></div>
                              <div>
                                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Total Receitas</p>
                                <p className="text-sm font-bold">{formatCurrency(grossRevenue)}</p>
                              </div>
                            </div>
                            <ArrowUpRight className="text-emerald-500" />
                          </div>

                          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-xl"><BarChart3 size={20} /></div>
                              <div>
                                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Total Despesas</p>
                                <p className="text-sm font-bold">{formatCurrency(Math.abs(costs + opExpenses + deductions))}</p>
                              </div>
                            </div>
                            <ArrowDownRight className="text-red-500" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'dre' && (
              <div className="animate-fade-in">
                {effectiveUser?.is_dashboard_blocked && !monitoringUser && !isMonthClosed ? (
                  <div className="flex flex-col items-center justify-center p-8 md:p-20 text-center space-y-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-[2.5rem] border-2 border-dashed border-blue-200 dark:border-blue-900/30">
                    <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-3xl flex items-center justify-center animate-pulse">
                      <Loader2 size={40} className="animate-spin" />
                    </div>
                    <div className="max-w-md space-y-2">
                      <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">DRE em Análise</h3>
                      <p className="text-slate-500 dark:text-slate-400 font-bold leading-relaxed">
                        Estamos processando seus dados, iremos atualizar ao final do mês!
                      </p>
                    </div>
                  </div>
                ) : (
                  <DRE data={dreData} t={t} userName={effectiveUser?.full_name} />
                )}
              </div>
            )}

            {activeTab === 'detailed_dashboard' && (
              <div className="animate-fade-in">
                {effectiveUser?.is_dashboard_blocked && !monitoringUser && !isMonthClosed ? (
                  <div className="flex flex-col items-center justify-center p-8 md:p-20 text-center space-y-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-[2.5rem] border-2 border-dashed border-blue-200 dark:border-blue-900/30">
                    <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-3xl flex items-center justify-center animate-pulse">
                      <Loader2 size={40} className="animate-spin" />
                    </div>
                    <div className="max-w-md space-y-2">
                      <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Dashboard Detalhado em Análise</h3>
                      <p className="text-slate-500 dark:text-slate-400 font-bold leading-relaxed">
                        Estamos processando seus dados, iremos atualizar ao final do mês!
                      </p>
                    </div>
                  </div>
                ) : (
                  <DetailedDashboard
                    user={effectiveUser}
                    selectedPeriod={selectedPeriod}
                    currentTransactions={transactions}
                  />
                )}
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className="animate-fade-in">
                <Transactions
                  user={effectiveUser}
                  adminUser={user}
                  selectedPeriod={selectedPeriod}
                  isMonthClosed={isMonthClosed}
                  onToggleClosure={toggleMonthClosure}
                  isMonitoring={!!monitoringUser}
                />
              </div>
            )}

            {activeTab === 'settings' && (
              <Settings
                theme={theme}
                setTheme={setTheme}
                language={language}
                setLanguage={setLanguage}
              />
            )}

            {activeTab === 'admin' && user?.role === 'admin' && !monitoringUser && (
              <div className="animate-fade-in">
                <AdminPanel onMonitor={handleMonitorUser} />
              </div>
            )}

            {activeTab === 'profile' && (
              <UserProfile
                user={effectiveUser}
                onUpdate={() => {
                  if (monitoringUser) {
                    // Optional: refetch monitoring user if needed
                  } else {
                    session?.user && fetchProfile(session.user)
                  }
                }}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
