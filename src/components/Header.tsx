import React from 'react';
import { Calendar } from 'lucide-react';

interface HeaderProps {
    title: string;
    selectedPeriod: { month: number; year: number };
    setSelectedPeriod: (period: { month: number; year: number }) => void;
    t: any;
    showPeriodSelector?: boolean;
}

const Header: React.FC<HeaderProps> = ({ title, selectedPeriod, setSelectedPeriod, showPeriodSelector = true }) => {
    const months = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

    return (
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
            <div>
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    {title}
                </h1>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">
                    Monitorando o desempenho financeiro do seu negócio.
                </p>
            </div>

            {showPeriodSelector && (
                <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm z-30 relative">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-lg">
                        <Calendar size={18} />
                    </div>

                    <CustomSelect
                        value={selectedPeriod.month}
                        options={months.map((m, i) => ({ label: m, value: i }))}
                        onChange={(val) => setSelectedPeriod({ ...selectedPeriod, month: val })}
                    />

                    <div className="w-px h-4 bg-slate-200 dark:bg-slate-800"></div>

                    <CustomSelect
                        value={selectedPeriod.year}
                        options={years.map((y) => ({ label: y.toString(), value: y }))}
                        onChange={(val) => setSelectedPeriod({ ...selectedPeriod, year: val })}
                    />
                </div>
            )}
        </header>
    );
};

// Internal Custom Select Component
const CustomSelect = ({ value, options, onChange }: { value: any, options: { label: string, value: any }[], onChange: (val: any) => void }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const dropdownRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedLabel = options.find(o => o.value === value)?.label;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 py-1 rounded-lg transition-colors"
            >
                {selectedLabel}
                <div className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 md:right-0 md:left-auto mt-2 w-40 max-h-60 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-40 animate-in fade-in zoom-in-95 duration-100">
                    <div className="p-1">
                        {options.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 text-sm font-medium rounded-lg transition-colors ${value === option.value
                                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Header;
