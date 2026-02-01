import { Summary } from './calculations';
import { FINANCIAL_PROFILES } from './financial_profiles';

export interface Insight {
    id: string;
    type: 'alerta' | 'insight' | 'recomendacao' | 'positivo';
    title: string;
    message: string;
    category: 'rentabilidade' | 'custos' | 'despesas' | 'reserva' | 'geral';
    severity: 'baixo' | 'medio' | 'alto';
}

export const generateInsights = (
    summary: Summary,
    profileId: string = 'clt',
    customSettings?: any
): Insight[] => {
    const insights: Insight[] = [];
    const profile = FINANCIAL_PROFILES.find(p => p.id === profileId) || FINANCIAL_PROFILES[1]; // Default to CLT

    // Limits
    const thresholds = {
        ...profile.config.thresholds,
        ...(customSettings?.custom_limits || {})
    };

    const isPersonal = summary.personal !== undefined;

    if (isPersonal) {
        const personal = summary.personal!;
        const income = personal.totalInflows || 0;
        const fixedCosts = personal.totalFixedCosts || 0;
        const variableExpenses = personal.totalVariableExpenses || 0;
        const savings = personal.totalInvestments || 0;
        const savingsRate = income > 0 ? (savings / income) * 100 : 0;
        const fixedRatio = income > 0 ? (fixedCosts / income) * 100 : 0;
        const variableRatio = income > 0 ? (variableExpenses / income) * 100 : 0;

        // 1. Analise de Renda vs Custos Fixos
        if (fixedRatio > thresholds.fixedCostMax) {
            insights.push({
                id: 'excessive_fixed_costs',
                type: 'alerta',
                title: 'Custos Fixos Elevados',
                message: `Seus custos fixos representam ${fixedRatio.toFixed(1)}% da sua renda. Para o perfil ${profile.name}, o ideal seria manter abaixo de ${thresholds.fixedCostMax}%. Isso reduz sua margem de segurança.`,
                category: 'custos',
                severity: 'alto'
            });
        } else if (fixedRatio < thresholds.fixedCostMax * 0.7 && income > 0) {
            insights.push({
                id: 'healthy_fixed_costs',
                type: 'positivo',
                title: 'Estrutura Enxuta',
                message: `Parabéns! Seus custos fixos estão em ${fixedRatio.toFixed(1)}%, bem abaixo do limite de ${thresholds.fixedCostMax}%. Você tem uma excelente base para investir mais.`,
                category: 'custos',
                severity: 'baixo'
            });
        }

        // 2. Despesas Variáveis
        if (variableRatio > thresholds.variableExpenseMax) {
            insights.push({
                id: 'high_variable_expenses',
                type: 'alerta',
                title: 'Atenção aos Gastos Variáveis',
                message: `Você gastou ${variableRatio.toFixed(1)}% com despesas variáveis este mês. O limite sugerido para seu perfil é ${thresholds.variableExpenseMax}%. Considere revisar gastos com lazer e compras supérfluas.`,
                category: 'despesas',
                severity: 'medio'
            });
        }

        // 3. Taxa de Poupança / Investimento
        if (savingsRate < thresholds.idealSavingsRate) {
            insights.push({
                id: 'low_savings_rate',
                type: 'recomendacao',
                title: 'Potencialize seus Investimentos',
                message: `Sua taxa de investimento atual é de ${savingsRate.toFixed(1)}%. Para alcançar seus objetivos no perfil ${profile.name}, tente atingir a meta de ${thresholds.idealSavingsRate}%.`,
                category: 'reserva',
                severity: 'medio'
            });
        } else if (savingsRate >= thresholds.idealSavingsRate) {
            insights.push({
                id: 'excellent_savings',
                type: 'positivo',
                title: 'Meta de Investimento Atingida',
                message: `Excelente! Você investiu ${savingsRate.toFixed(1)}% da sua renda, superando a meta de ${thresholds.idealSavingsRate}%. Continue assim para acelerar sua liberdade financeira.`,
                category: 'reserva',
                severity: 'baixo'
            });
        }

        // 4. Saldo Final (Saúde Geral)
        const netMargin = parseFloat(summary.personal?.metrics.savingsCapacity || '0');
        if (netMargin < 0) {
            insights.push({
                id: 'negative_result',
                type: 'alerta',
                title: 'Resultado Negativo Detectado',
                message: `Este mês suas despesas superaram suas receitas. É crítico identificar onde o orçamento estourou para evitar endividamento.`,
                category: 'geral',
                severity: 'alto'
            });
        }

    } else {
        // Business Rules (DRE Empresarial)
        const netMargin = parseFloat(summary.netMargin || '0');
        const grossMargin = summary.revenue > 0 ? (summary.grossProfit / summary.revenue) * 100 : 0;

        if (netMargin < 5) {
            insights.push({
                id: 'low_profitability',
                type: 'alerta',
                title: 'Baixa Lucratividade Líquida',
                message: `Sua margem líquida de ${netMargin}% está abaixo da saúde ideal para operações comerciais. Revise suas despesas operacionais ou considere um ajuste de precificação.`,
                category: 'rentabilidade',
                severity: 'alto'
            });
        }

        if (grossMargin < 30) {
            insights.push({
                id: 'critical_gross_margin',
                type: 'recomendacao',
                title: 'Revisão de Custos (CPV)',
                message: `Sua margem bruta está em ${grossMargin.toFixed(1)}%. Seus custos diretos (produtos/serviços) estão consumindo muito da receita. Onde é possível negociar com fornecedores?`,
                category: 'custos',
                severity: 'medio'
            });
        }
    }

    return insights;
};
