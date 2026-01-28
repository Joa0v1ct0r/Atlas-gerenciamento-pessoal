import React from 'react';
import { motion, Variants } from 'framer-motion';

interface LogoProps {
    className?: string;
    size?: number;
    theme?: 'light' | 'dark';
}

const Logo: React.FC<LogoProps> = ({ className, size = 48, theme = 'dark' }) => {
    const isDark = theme === 'dark';

    const pathVariants: Variants = {
        hidden: { pathLength: 0, opacity: 0 },
        visible: {
            pathLength: 1,
            opacity: 1,
            transition: {
                duration: 2,
                ease: "easeInOut"
            }
        }
    };

    const circleColor = isDark ? "url(#globeGradient)" : "#0f172a";
    const strokeColor = isDark ? "white" : "white"; // actually paths would be better in white if bg is dark slate
    // If it's "em preto", maybe the user wants the whole thing black? 
    // Let's use a nice dark slate for light theme to look premium.

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <defs>
                <linearGradient id="globeGradient" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#1E40AF" />
                </linearGradient>
            </defs>

            <motion.circle
                cx="50" cy="50" r="48"
                fill={circleColor}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1, ease: [0.34, 1.56, 0.64, 1] }}
            />

            <motion.circle
                cx="50" cy="50" r="32"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.95 }}
            />

            <motion.ellipse
                cx="50" cy="50" rx="14" ry="32"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.85 }}
            />

            <motion.path
                d="M22 41 Q50 46 78 41"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.85 }} fill="none"
            />
            <motion.path
                d="M22 59 Q50 54 78 59"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.85 }} fill="none"
            />

            <motion.line
                x1="50" y1="18" x2="50" y2="82"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.95 }}
            />
            <motion.line
                x1="18" y1="50" x2="82" y2="50"
                stroke={strokeColor} strokeWidth="1.5"
                variants={pathVariants} initial="hidden" animate="visible"
                style={{ opacity: 0.95 }}
            />
        </svg>
    );
};

export default Logo;
