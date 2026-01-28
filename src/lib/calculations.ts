export interface Transaction {
    id: string;
    user_id: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    description?: string;
    date: string;
}

export const getSummaryFromTransactions = (transactions: Transaction[]) => {
    const calculateTotal = (categories: string[]) => {
        return transactions
            .filter(t => categories.includes(t.category))
            .reduce((sum, t) => sum + (t.type === 'expense' ? -t.amount : t.amount), 0);
    };

    const salesProducts = calculateTotal(['sales_products']);
    const services = calculateTotal(['services']);
    const otherIncome = calculateTotal(['other_income']);

    const grossRevenue = salesProducts + services + otherIncome;

    const taxesIcmsIss = calculateTotal(['tax_icms_iss']);
    const taxesPisCofins = calculateTotal(['tax_pis_cofins']);
    const deductions = taxesIcmsIss + taxesPisCofins;

    const netRevenue = grossRevenue + deductions;

    const costSuppliers = calculateTotal(['cost_suppliers_1', 'cost_suppliers_2', 'cost_suppliers_3']);
    const costOtherVar = calculateTotal(['cost_other_variable']);
    const costDepreciationStore = calculateTotal(['cost_depreciation_store']);
    const costMaterial = costSuppliers + costOtherVar;
    const costLabor = calculateTotal(['cost_labor']);
    const costs = costMaterial + costLabor + costDepreciationStore;

    const grossProfit = netRevenue + costs;

    const expFacilities = calculateTotal(['exp_rent', 'exp_water', 'exp_energy', 'exp_internet']);
    const expPersonnel = calculateTotal(['exp_salary', 'exp_clt', 'exp_prolabore']);
    const expAdmin = calculateTotal(['exp_accounting', 'exp_software', 'exp_insurance', 'exp_admin_general']);
    const expSales = calculateTotal(['exp_sales']);
    const opExpenses = expFacilities + expPersonnel + expAdmin + expSales;

    const ebitda = grossProfit + opExpenses;

    const depreciation = calculateTotal(['depreciation']);
    const ebit = ebitda + depreciation;

    const taxProfit = calculateTotal(['tax_profit_income', 'tax_csll', 'tax_irpj']);

    const netIncome = ebit + taxProfit;

    const netMargin = grossRevenue !== 0 ? ((netIncome / grossRevenue) * 100).toFixed(1) : '0.0';

    return {
        grossRevenue,
        netRevenue,
        costs,
        opExpenses,
        deductions,
        taxProfit,
        netIncome,
        netMargin,
        salesProducts,
        services,
        otherIncome,
        taxesIcmsIss,
        taxesPisCofins,
        costMaterial,
        costLabor,
        costDepreciationStore,
        expFacilities,
        expPersonnel,
        expAdmin,
        depreciation,
        grossProfit,
        ebitda,
        ebit,
        expenseBreakdown: {
            taxes: Math.abs(deductions + taxProfit),
            costs: Math.abs(costs),
            opExpenses: Math.abs(opExpenses),
            investments: Math.abs(depreciation)
        }
    };
};
