import React, { useState } from 'react';
import {
    LayoutGrid,
    BarChart3,
    Receipt,
    Settings,
    User,
    LogOut,
    MoreVertical,
    X,
    ChevronRight,
    Activity,
    Brain
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import Logo from './Logo';

interface MobileMenuProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    user: any;
    onLogout: () => void;
    t: any;
}

const MobileMenu: React.FC<MobileMenuProps> = ({ activeTab, setActiveTab, user, onLogout, t }) => {
    const [isOpen, setIsOpen] = useState(false);

    const menuItems = [
        { id: 'dashboard', icon: LayoutGrid, label: t.dashboard || 'Dashboard' },
        { id: 'detailed_dashboard', icon: Activity, label: t.detailed_dashboard || 'D. Detalhado' },
        { id: 'dre', icon: BarChart3, label: t.dre || 'DRE' },
        { id: 'atlas_ia', icon: Brain, label: t.atlas_ia || 'Atlas IA' },
        { id: 'transactions', icon: Receipt, label: t.transactions || 'Lançamentos' },
        { id: 'settings', icon: Settings, label: t.settings || 'Config' },
    ];

    if (user?.role === 'admin') {
        menuItems.push({ id: 'admin', icon: User, label: t.admin || 'Admin' });
    }

    const handleSelect = (tabId: string) => {
        setActiveTab(tabId);
        setIsOpen(false);
    };

    return (
        <div className="md:hidden">
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="fixed top-6 right-6 z-50 p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-slate-900 dark:text-white shadow-lg active:scale-95 transition-all"
            >
                <MoreVertical size={24} />
            </button>

            {/* Backdrop & Drawer */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                        />

                        {/* Drawer */}
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed top-0 right-0 h-full w-3/4 max-w-xs bg-slate-950 border-l border-white/10 shadow-2xl z-50 flex flex-col p-6"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-3">
                                    <Logo size={32} />
                                    <span className="text-white font-black text-lg tracking-tighter uppercase">ATLAS</span>
                                </div>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-2 bg-white/5 rounded-full text-slate-400 hover:text-white transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Menu Items */}
                            <nav className="flex-1 space-y-2">
                                {menuItems.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => handleSelect(item.id)}
                                        className={cn(
                                            "w-full flex items-center justify-between px-4 py-4 rounded-xl text-sm transition-all duration-300",
                                            activeTab === item.id
                                                ? "bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/20"
                                                : "text-slate-400 hover:bg-white/5 hover:text-white"
                                        )}
                                    >
                                        <div className="flex items-center gap-4">
                                            <item.icon size={20} className={cn(
                                                "transition-colors",
                                                activeTab === item.id ? "text-white" : "text-slate-500"
                                            )} />
                                            {item.label}
                                        </div>
                                        {activeTab === item.id && <ChevronRight size={16} />}
                                    </button>
                                ))}
                            </nav>

                            {/* Footer / Profile */}
                            <div className="mt-8 pt-6 border-t border-white/10">
                                <button
                                    onClick={() => handleSelect('profile')}
                                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all text-left mb-4"
                                >
                                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-white overflow-hidden shrink-0">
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
                                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-red-400 bg-red-400/10 hover:bg-red-400/20 transition-all"
                                >
                                    <LogOut size={16} />
                                    {t.logout || 'Sair'}
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default MobileMenu;
