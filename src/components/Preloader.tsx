import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from './Logo';

let hasShown = false;

const Preloader: React.FC = () => {
    const [isVisible, setIsVisible] = useState(!hasShown);

    useEffect(() => {
        if (isVisible) {
            hasShown = true;
            const timer = setTimeout(() => {
                setIsVisible(false);
            }, 3500); // Slightly more time to appreciate the premium animation
            return () => clearTimeout(timer);
        }
    }, [isVisible]);

    const titleLetters = "ATLAS FINANÇAS".split("");

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
                    transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                    className="fixed inset-0 bg-[#020617] z-[9999] flex flex-col items-center justify-center overflow-hidden"
                >
                    {/* Animated Background Mesh/Blobs */}
                    <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
                        <motion.div
                            animate={{
                                scale: [1, 1.2, 1],
                                x: [0, 50, 0],
                                y: [0, -30, 0],
                                rotate: [0, 10, 0]
                            }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                            className="absolute -top-[20%] -right-[10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[120px]"
                        />
                        <motion.div
                            animate={{
                                scale: [1, 1.3, 1],
                                x: [0, -40, 0],
                                y: [0, 60, 0],
                                rotate: [0, -15, 0]
                            }}
                            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                            className="absolute -bottom-[20%] -left-[10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[100px]"
                        />
                    </div>

                    {/* Logo Section */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 1.2, ease: [0.34, 1.56, 0.64, 1] }}
                        className="relative mb-6 md:mb-10"
                    >
                        {/* Backdrop Glow */}
                        <motion.div
                            animate={{ opacity: [0.2, 0.4, 0.2], scale: [1, 1.1, 1] }}
                            transition={{ duration: 4, repeat: Infinity }}
                            className="absolute inset-0 bg-blue-500/30 blur-[40px] rounded-full scale-150"
                        />

                        <div className="w-24 h-24 md:w-40 md:h-40 flex items-center justify-center relative z-10 glass-card p-4 rounded-[2.5rem] bg-white/5 border-white/10">
                            <Logo className="w-full h-full drop-shadow-[0_0_15px_rgba(37,99,235,0.4)]" />
                        </div>
                    </motion.div>

                    {/* Title with letter animation */}
                    <div className="flex gap-[0.05em] mb-4 overflow-hidden py-2">
                        {titleLetters.map((letter, i) => (
                            <motion.span
                                key={i}
                                initial={{ y: 60, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{
                                    delay: 0.5 + (i * 0.04),
                                    duration: 0.8,
                                    ease: [0.33, 1, 0.68, 1]
                                }}
                                className={`text-white font-black text-3xl md:text-5xl tracking-tighter uppercase whitespace-pre drop-shadow-sm ${letter === " " ? "w-[0.2em]" : ""}`}
                            >
                                {letter}
                            </motion.span>
                        ))}
                    </div>

                    {/* Premium Progress Bar */}
                    <div className="relative w-40 md:w-64 h-1 bg-white/5 rounded-full overflow-hidden mt-2">
                        <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: "0%" }}
                            transition={{ delay: 1, duration: 2, ease: [0.65, 0, 0.35, 1] }}
                            className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-400"
                        />
                        <motion.div
                            animate={{ x: ["-100%", "200%"] }}
                            transition={{ delay: 1, duration: 2, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-0 bg-white/20 w-1/3 skew-x-12 blur-[4px]"
                        />
                    </div>

                    {/* Subtitle */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 0.5, y: 0 }}
                        transition={{ delay: 2, duration: 0.8 }}
                        className="flex items-center gap-3 mt-8 md:mt-12"
                    >
                        <div className="h-[1px] w-6 bg-slate-700" />
                        <p className="text-slate-400 font-bold text-[9px] md:text-[11px] uppercase tracking-[0.5em] relative z-10">
                            High Performance BI System
                        </p>
                        <div className="h-[1px] w-6 bg-slate-700" />
                    </motion.div>

                    {/* Scanlines Effect */}
                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />

                    {/* Vignette */}
                    <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.4)_100%)]" />
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default Preloader;
