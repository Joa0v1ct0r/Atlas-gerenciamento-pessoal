export const APP_CONFIG = {
    // 'empresa' | 'pessoal'
    dre_type: 'pessoal' as 'empresa' | 'pessoal',
    
    // Labels based on type
    labels: {
        pessoal: {
            revenue: 'Entradas',
            netRevenue: 'Entradas Líquidas',
            costs: 'Despesas Fixas',
            opExpenses: 'Despesas Variáveis',
            netIncome: 'Resultado Líquido',
            netMargin: 'Margem de Poupança'
        },
        empresa: {
            revenue: 'Receita Bruta',
            netRevenue: 'Receita Líquida',
            costs: 'Custos (CPV)',
            opExpenses: 'Despesas Operacionais',
            netIncome: 'Lucro Líquido',
            netMargin: 'Margem Líquida'
        }
    }
};
