import React from 'react';
import {
    LayoutGrid,
    BarChart3,
    Receipt,
    Settings,
    User,
    LogOut,
    ChevronRight,
    Activity,
    Brain
} from 'lucide-react';
import { cn } from '../lib/utils';
import Logo from './Logo';

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    user: any;
    onLogout: () => void;
    t: any;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, user, onLogout, t }) => {
    const menuItems = [
        { id: 'dashboard', icon: LayoutGrid, label: t.dashboard || 'Dashboard' },
        { id: 'detailed_dashboard', icon: Activity, label: t.detailed_dashboard || 'Dashboard Detalhado' },
        { id: 'dre', icon: BarChart3, label: t.dre || 'DRE' },
        { id: 'atlas_ia', icon: Brain, label: t.atlas_ia || 'Atlas IA' },
        { id: 'transactions', icon: Receipt, label: t.transactions || 'Lançamentos' },
        { id: 'settings', icon: Settings, label: t.settings || 'Configurações' },
    ];

    if (user?.role === 'admin') {
        menuItems.push({ id: 'admin', icon: User, label: t.admin || 'Administradores' });
    }

    return (
        <aside className="hidden md:flex w-72 bg-slate-950 text-slate-400 flex-col shrink-0 border-r border-slate-800/50 relative overflow-hidden h-screen sticky top-0">
            <div className="p-8 pb-12 flex items-center gap-4 relative z-10">
                <div className="w-12 h-12 flex items-center justify-center group overflow-hidden">
                    <Logo size={48} className="transition-transform duration-500 group-hover:scale-110" />
                </div>
                <span className="text-white font-black text-xl tracking-tighter uppercase">ATLAS</span>
            </div>

            <nav className="flex-1 px-4 space-y-2 relative z-10">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={cn(
                            "w-full flex items-center justify-between px-6 py-4 rounded-2xl text-sm transition-all duration-300 group",
                            activeTab === item.id
                                ? "bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/20"
                                : "hover:bg-white/5 hover:text-white"
                        )}
                    >
                        <div className="flex items-center gap-4">
                            <item.icon size={20} className={cn(
                                "transition-colors",
                                activeTab === item.id ? "text-white" : "text-slate-500 group-hover:text-blue-400"
                            )} />
                            {item.label}
                        </div>
                        {activeTab === item.id && <ChevronRight size={16} />}
                    </button>
                ))}
            </nav>

            <div className="p-4 mt-auto relative z-10">
                <div className="p-4 rounded-[2rem] bg-slate-900/50 border border-slate-800/50">
                    <button
                        onClick={() => setActiveTab('profile')}
                        className="w-full flex items-center gap-4 p-2 rounded-xl hover:bg-white/5 transition-all text-left"
                    >
                        <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                            {user.avatar_url || user.photoUrl ? (
                                <img src={user.avatar_url || user.photoUrl} alt={user.name} className="w-full h-full object-cover" />
                            ) : (
                                user.name?.charAt(0) || 'U'
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-white truncate">{user.name}</p>
                            <p className="text-[10px] text-slate-500 font-medium truncate">{user.email}</p>
                        </div>
                    </button>

                    <button
                        onClick={onLogout}
                        className="w-full mt-2 flex items-center gap-4 px-4 py-3 rounded-xl text-xs font-bold text-red-400 hover:bg-red-400/10 transition-all"
                    >
                        <LogOut size={16} />
                        {t.logout || 'Sair'}
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
