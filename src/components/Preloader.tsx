import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from './Logo';

const Preloader: React.FC<{ onFinish?: () => void }> = ({ onFinish }) => {
    // Always show the preloader animation
    const [isVisible, setIsVisible] = useState(true);
    const [greeting, setGreeting] = useState("");

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 5) setGreeting("Boa madrugada");
        else if (hour < 12) setGreeting("Bom dia");
        else if (hour < 18) setGreeting("Boa tarde");
        else setGreeting("Boa noite");

        // Simulate loading time
        const timer = setTimeout(() => {
            setIsVisible(false);
            if (onFinish) onFinish();
        }, 4500); // 4.5s duration

        return () => clearTimeout(timer);
    }, [onFinish]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 1.05, filter: "blur(20px)" }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                    className="fixed inset-0 bg-slate-950 z-[9999] flex flex-col items-center justify-center overflow-hidden"
                >
                    {/* Background Subtle Gradient */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 opacity-80" />

                    {/* Ambient Glow */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0.3, 0.5, 0.3], scale: [1, 1.2, 1] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none"
                    />

                    <div className="relative z-10 flex flex-col items-center">
                        {/* Logo */}
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="mb-8 p-6 rounded-full bg-slate-900/50 border border-slate-800/50 backdrop-blur-sm shadow-2xl"
                        >
                            <Logo size={64} className="drop-shadow-[0_0_15px_rgba(13,148,136,0.3)]" />
                        </motion.div>

                        {/* Text Animations */}
                        <div className="text-center space-y-2">
                            <motion.h2
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="text-3xl md:text-4xl font-black text-white tracking-tight"
                            >
                                ATLAS
                            </motion.h2>

                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1, duration: 0.8 }}
                                className="h-0.5 w-12 bg-blue-500 mx-auto rounded-full my-4"
                            />

                            <motion.p
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 1.5, duration: 0.8 }}
                                className="text-lg md:text-xl font-medium text-slate-300 italic"
                            >
                                {greeting}.
                            </motion.p>

                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 0.5 }}
                                transition={{ delay: 2.2, duration: 0.8 }}
                                className="text-xs uppercase tracking-[0.2em] text-slate-500 mt-2"
                            >
                                Preparando seu ambiente
                            </motion.p>
                        </div>
                    </div>

                    {/* Minimal Progress Bar */}
                    <div className="absolute bottom-20 w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: "0%" }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 4.5, ease: "easeInOut" }}
                            className="h-full bg-blue-500"
                        />
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default Preloader;
