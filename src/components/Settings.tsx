import React from 'react';
import { Moon, Sun, Globe } from 'lucide-react';
import { cn } from '../lib/utils';

interface SettingsProps {
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
    language: 'pt' | 'en';
    setLanguage: (lang: 'pt' | 'en') => void;
}

const Settings: React.FC<SettingsProps> = ({ theme, setTheme, language, setLanguage }) => {
    return (
        <div className="space-y-4 md:space-y-8 animate-fade-in text-slate-900 dark:text-white max-w-4xl mx-auto">
            <div className="bg-white dark:bg-slate-900 p-4 md:p-8 rounded-xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-base md:text-xl font-black mb-4 md:mb-8 flex items-center gap-2 md:gap-3">
                    <span className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-blue-100 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center">
                        <Globe size={16} className="md:w-5 md:h-5" />
                    </span>
                    Personalização
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
                    {/* Theme Section */}
                    <div className="space-y-2 md:space-y-4">
                        <label className="text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500">Aparência</label>
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl md:rounded-2xl border border-slate-200 dark:border-slate-700">
                            <button
                                onClick={() => setTheme('light')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-3 rounded-lg md:rounded-xl text-[11px] md:text-sm font-bold transition-all duration-300",
                                    theme === 'light'
                                        ? "bg-white text-blue-600 shadow-md transform scale-[1.01]"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                )}
                            >
                                <Sun size={14} className="md:w-4 md:h-4" />
                                Claro
                            </button>
                            <button
                                onClick={() => setTheme('dark')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-3 rounded-lg md:rounded-xl text-[11px] md:text-sm font-bold transition-all duration-300",
                                    theme === 'dark'
                                        ? "bg-slate-700 text-white shadow-md transform scale-[1.01]"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                )}
                            >
                                <Moon size={14} className="md:w-4 md:h-4" />
                                Escuro
                            </button>
                        </div>
                    </div>

                    {/* Language Section */}
                    <div className="space-y-2 md:space-y-4">
                        <label className="text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500">Idioma</label>
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl md:rounded-2xl border border-slate-200 dark:border-slate-700">
                            <button
                                onClick={() => setLanguage('pt')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-3 rounded-lg md:rounded-xl text-[11px] md:text-sm font-bold transition-all duration-300",
                                    language === 'pt'
                                        ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-md transform scale-[1.01]"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                )}
                            >
                                <span className="text-sm md:text-lg">🇧🇷</span>
                                Português
                            </button>
                            <button
                                onClick={() => setLanguage('en')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-3 rounded-lg md:rounded-xl text-[11px] md:text-sm font-bold transition-all duration-300",
                                    language === 'en'
                                        ? "bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-md transform scale-[1.01]"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                )}
                            >
                                <span className="text-sm md:text-lg">🇺🇸</span>
                                English
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
