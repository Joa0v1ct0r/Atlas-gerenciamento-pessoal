import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Mail,
    Lock,
    User,
    ArrowRight,
    AlertCircle,
    Eye,
    EyeOff,
    CheckCircle2,
    Sun,
    Moon
} from 'lucide-react';
import { cn } from '../lib/utils';
import Logo from './Logo';

interface AuthManagerProps {
    t: any;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
}

const AuthManager: React.FC<AuthManagerProps> = ({ t, theme, toggleTheme }) => {
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    // Form states
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (mode === 'register') {
                const { data, error: signUpError } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        }
                    }
                });

                if (signUpError) throw signUpError;
                if (data.user) {
                    alert("Cadastro realizado! Verifique seu e-mail para confirmar a conta.");
                    setMode('login');
                }
            } else {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (signInError) throw signInError;
            }
        } catch (err: any) {
            setError(err.message || "Ocorreu um erro na autenticação.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 relative overflow-hidden bg-slate-50 dark:bg-[#020617] transition-colors duration-500">
            {/* Theme Toggle Button */}
            <button
                onClick={toggleTheme}
                className="absolute top-4 right-4 md:top-8 md:right-8 p-2 md:p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl md:rounded-2xl shadow-xl active:scale-95 transition-all text-slate-800 dark:text-yellow-400 z-50 hover:shadow-2xl hover:border-blue-500/50"
            >
                {theme === 'dark' ? (
                    <Sun size={18} className="md:w-6 md:h-6" fill="currentColor" />
                ) : (
                    <Moon size={18} className="md:w-6 md:h-6" fill="currentColor" />
                )}
            </button>

            {/* Background Decor */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>
            </div>

            <div className="max-w-md w-full relative z-10">
                <div className="bg-white dark:bg-black/90 backdrop-blur-3xl rounded-[2rem] md:rounded-[3rem] border border-slate-200/50 dark:border-white/10 p-5 md:p-10 shadow-2xl overflow-hidden shadow-black/20 dark:shadow-black/80">
                    <div className="text-center mb-3 md:mb-10">
                        <div className="w-12 h-12 md:w-24 md:h-24 mx-auto flex items-center justify-center mb-2 md:mb-6 relative group overflow-hidden">
                            <Logo size={48} theme={theme} className="md:hidden transition-transform duration-700 group-hover:scale-110" />
                            <Logo size={96} theme={theme} className="hidden md:block transition-transform duration-700 group-hover:scale-110" />
                        </div>
                        <h2 className="text-xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{t?.appName || "Atlas Finanças"}</h2>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 md:mt-2 font-black uppercase tracking-[0.2em] text-[8px] md:text-[10px]">Titã das Finanças</p>
                    </div>

                    <div className="flex p-1 bg-slate-100 dark:bg-slate-800/50 rounded-2xl mb-3 md:mb-8">
                        <button
                            onClick={() => setMode('login')}
                            className={cn(
                                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                mode === 'login' ? "bg-blue-600 text-white shadow-lg" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                            )}
                        >
                            Login
                        </button>
                        <button
                            onClick={() => setMode('register')}
                            className={cn(
                                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                mode === 'register' ? "bg-blue-600 text-white shadow-lg" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                            )}
                        >
                            Cadastro
                        </button>
                    </div>

                    <form onSubmit={handleAuth} className="space-y-2.5 md:space-y-6">
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                                <AlertCircle size={18} />
                                <p className="text-xs font-bold leading-tight">{error}</p>
                            </div>
                        )}

                        {mode === 'register' && (
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nome Completo</label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                                    <input
                                        type="text"
                                        required
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="João Silva"
                                        className="w-full pl-12 pr-6 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-slate-900 dark:text-white font-medium focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all placeholder:text-slate-400"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">E-mail</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value.toLowerCase().trim())}
                                    placeholder="seu@email.com"
                                    className="w-full pl-12 pr-6 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-slate-900 dark:text-white font-medium focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all placeholder:text-slate-400"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Senha</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-slate-900 dark:text-white font-medium focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all placeholder:text-slate-400"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-blue-500 transition-colors"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 transition-all active:scale-95 flex items-center justify-center gap-3 group disabled:opacity-50 disabled:active:scale-100"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    {mode === 'login' ? 'Entrar no Painel' : 'Criar Minha Conta'}
                                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    <p className="text-center mt-8 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                        Desenvolvido por <span className="text-blue-500">Atlas Performance BI</span>
                    </p>
                </div>

                <div className="mt-8 flex justify-center gap-8 text-slate-400 dark:text-slate-600 font-bold text-[10px] uppercase tracking-widest">
                    <span className="flex items-center gap-2 font-black"><CheckCircle2 size={12} className="text-emerald-500" /> SSL Secure</span>
                    <span className="flex items-center gap-2 font-black"><CheckCircle2 size={12} className="text-emerald-500" /> Private Cloud</span>
                </div>
            </div>
        </div>
    );
};

export default AuthManager;
