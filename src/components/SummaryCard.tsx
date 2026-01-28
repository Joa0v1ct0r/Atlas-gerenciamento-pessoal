import React from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { cn } from '../lib/utils';

interface SummaryCardProps {
    label: string;
    value: string;
    rawValue?: number;
    margin: string;
    data: any[];
    color: string;
    accent: string;
    icon: React.ElementType;
}

const SummaryCard: React.FC<SummaryCardProps> = ({ label, value, rawValue, margin, data, color, accent, icon: Icon }) => {
    const isNegative = rawValue !== undefined && rawValue < 0;
    const getDynamicFontSize = () => {
        if (rawValue === undefined) return "text-[13px]";
        const digits = Math.floor(Math.abs(rawValue)).toString().length;
        if (digits > 8) return "text-[10px]";
        if (digits > 5) return "text-[11.5px]";
        return "text-[13px]";
    };

    return (
        <div className="glass-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10 group relative overflow-hidden p-3 md:p-6">
            {/* Background Icon (Logo Effect) - Hidden on mobile */}
            <div className="absolute -bottom-6 -right-6 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500 hidden md:block">
                <Icon strokeWidth={1} size={140} className={cn("rotate-[-10deg] opacity-[0.15] dark:opacity-[0.2]", accent)} />
            </div>

            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-blue-600/10 transition-colors"></div>

            <div className="flex justify-between items-start mb-2 md:mb-6 relative z-10">
                <div className="min-w-0 flex-1 pr-1">
                    <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5 md:mb-1">{label}</p>
                    <h3 className={cn(
                        "font-black tracking-tighter transition-colors whitespace-nowrap leading-tight md:text-[1.1rem]",
                        getDynamicFontSize(),
                        isNegative ? "text-red-500" : "text-slate-900 dark:text-white"
                    )}>
                        {value}
                    </h3>
                    <p className={cn("text-[9px] md:text-xs font-black uppercase tracking-wider mt-0.5 md:mt-1", accent)}>
                        {margin}
                    </p>
                </div>

                <div className={cn("w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-110 duration-300 shrink-0 ml-1", color)}>
                    <Icon className="w-4 h-4 md:w-[18px] md:h-[18px] text-white" strokeWidth={2.5} />
                </div>
            </div>

            <div className="h-10 md:h-16 w-full opacity-60 group-hover:opacity-100 transition-opacity relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id={`gradient-${label}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={accent.includes('emerald') ? '#10b981' : '#3b82f6'} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={accent.includes('emerald') ? '#10b981' : '#3b82f6'} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey="val"
                            stroke={accent.includes('emerald') ? '#10b981' : '#3b82f6'}
                            fillOpacity={1}
                            fill={`url(#gradient-${label})`}
                            strokeWidth={2}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default SummaryCard;
