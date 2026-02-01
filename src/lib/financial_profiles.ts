import {
    GraduationCap,
    Briefcase,
    User,
    Users,
    Zap
} from 'lucide-react';

export interface FinancialProfile {
    id: string;
    name: string;
    description: string;
    icon: any;
    config: {
        hiddenCategories: string[];
        thresholds: {
            fixedCostMax: number; // Max % of income
            variableExpenseMax: number; // Max % of income
            idealSavingsRate: number; // Min % of income
        };
    };
}

export const FINANCIAL_PROFILES: FinancialProfile[] = [
    {
        id: 'estudante',
        name: 'Estudante',
        description: 'Foco em gastos essenciais e controle simplificado.',
        icon: GraduationCap,
        config: {
            hiddenCategories: [
                'inc_passive', 'inc_benefits',
                'fix_rent', 'fix_health',
                'var_travel', 'inv_investments'
            ],
            thresholds: {
                fixedCostMax: 40,
                variableExpenseMax: 30,
                idealSavingsRate: 10
            }
        }
    },
    {
        id: 'clt',
        name: 'CLT / Assalariado',
        description: 'Foco em renda fixa e organização mensal padrão.',
        icon: Briefcase,
        config: {
            hiddenCategories: [
                'inc_freelance'
            ],
            thresholds: {
                fixedCostMax: 50,
                variableExpenseMax: 30,
                idealSavingsRate: 20
            }
        }
    },
    {
        id: 'autonomo',
        name: 'Autônomo / Freelancer',
        description: 'Ideal para rendas variáveis e meses irregulares.',
        icon: User,
        config: {
            hiddenCategories: [
                'inc_salary', 'inc_benefits'
            ],
            thresholds: {
                fixedCostMax: 45,
                variableExpenseMax: 25,
                idealSavingsRate: 30
            }
        }
    },
    {
        id: 'familia',
        name: 'Família',
        description: 'Gestão completa para gastos compartilhados e planejamento.',
        icon: Users,
        config: {
            hiddenCategories: [],
            thresholds: {
                fixedCostMax: 60,
                variableExpenseMax: 20,
                idealSavingsRate: 20
            }
        }
    },
    {
        id: 'minimalista',
        name: 'Minimalista',
        description: 'Foco no essencial com visual limpo e poucas categorias.',
        icon: Zap,
        config: {
            hiddenCategories: [
                'inc_freelance', 'inc_benefits', 'inc_passive', 'inc_others',
                'var_subscriptions', 'var_shopping', 'var_delivery', 'var_travel',
                'inv_emergency', 'inv_goals'
            ],
            thresholds: {
                fixedCostMax: 30,
                variableExpenseMax: 10,
                idealSavingsRate: 60
            }
        }
    }
];
