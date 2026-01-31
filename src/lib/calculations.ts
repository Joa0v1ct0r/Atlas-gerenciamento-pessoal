export interface Transaction {
    id: string;
    user_id: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    description?: string;
    date: string;
    payment_method?: string;
}

export const getSummaryFromTransactions = (transactions: Transaction[]) => {
    const calculateTotal = (categories: string[]) => {
        return transactions
            .filter(t => categories.includes(t.category))
            .reduce((sum, t) => sum + (t.type === 'expense' ? -t.amount : t.amount), 0);
    };

    // --- REVENUE ---
    const salesProducts = calculateTotal(['sales_products']);
    const services = calculateTotal(['services']);
    const otherIncome = calculateTotal(['other_income']);
    const grossRevenue = salesProducts + services + otherIncome;

    // --- DEDUCTIONS ---
    const taxesPisCofins = calculateTotal(['tax_pis_cofins']);
    const taxIcms = calculateTotal(['tax_icms']);
    const taxIss = calculateTotal(['tax_iss']);
    const taxSimples = calculateTotal(['tax_simples']);
    const taxOthers = calculateTotal(['tax_others']);

    const deductions = taxesPisCofins + taxIcms + taxIss + taxSimples + taxOthers;
    const netRevenue = grossRevenue + deductions;

    // --- COSTS (CPV) ---
    const costSuppliers1 = calculateTotal(['cost_suppliers_1']);
    const costSuppliers2 = calculateTotal(['cost_suppliers_2']);
    const costSuppliers3 = calculateTotal(['cost_suppliers_3']);
    const costOtherVar = calculateTotal(['cost_other_variable']);
    const costDepreciationStore = calculateTotal(['cost_depreciation_store']);
    const costLabor = calculateTotal(['cost_labor']);

    const costSuppliersTotal = costSuppliers1 + costSuppliers2 + costSuppliers3 + costOtherVar;
    const costs = costSuppliersTotal + costLabor + costDepreciationStore;

    const grossProfit = netRevenue + costs;

    // --- OPERATING EXPENSES ---
    const expRent = calculateTotal(['exp_rent']);
    const expWater = calculateTotal(['exp_water']);
    const expEnergy = calculateTotal(['exp_energy']);
    const expInternet = calculateTotal(['exp_internet']);
    const taxIptu = calculateTotal(['tax_iptu']);

    const expSalary = calculateTotal(['exp_salary']);
    const expClt = calculateTotal(['exp_clt']);
    const expProlabore = calculateTotal(['exp_prolabore']);
    const taxInss = calculateTotal(['tax_inss']);
    const taxFgts = calculateTotal(['tax_fgts']);

    const expAccounting = calculateTotal(['exp_accounting']);
    const expSoftware = calculateTotal(['exp_software']);
    const expInsurance = calculateTotal(['exp_insurance']);
    const expAdminGeneral = calculateTotal(['exp_admin_general']);
    const expSales = calculateTotal(['exp_sales']);

    const totalFacilities = expRent + expWater + expEnergy + expInternet + taxIptu;
    const totalPersonnel = expSalary + expClt + expProlabore + taxInss + taxFgts;
    const totalAdmin = expAccounting + expSoftware + expInsurance + expAdminGeneral;

    const opExpenses = totalFacilities + totalPersonnel + totalAdmin + expSales;

    // --- EBITDA / EBIT ---
    const ebitda = grossProfit + opExpenses;
    const depreciation = calculateTotal(['depreciation']);
    const ebit = ebitda + depreciation;

    // --- TAXES ON PROFIT ---
    const taxIrpj = calculateTotal(['tax_irpj']);
    const taxCsll = calculateTotal(['tax_csll']);
    const taxProfitIncome = calculateTotal(['tax_profit_income']);
    const taxProfit = taxIrpj + taxCsll + taxProfitIncome;

    // --- NET INCOME ---
    const netIncome = ebit + taxProfit;
    const netMargin = grossRevenue !== 0 ? ((netIncome / grossRevenue) * 100).toFixed(1) : '0.0';

    // --- CATEGORY SUMS (for dynamic items) ---
    const categorySums: Record<string, number> = {};
    transactions.forEach(t => {
        if (!categorySums[t.category]) categorySums[t.category] = 0;
        categorySums[t.category] += (t.type === 'expense' ? -t.amount : t.amount);
    });

    return {
        categorySums,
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
        taxesPisCofins,
        taxIcms,
        taxIss,
        taxSimples,
        taxOthers,
        taxIptu,
        taxInss,
        taxFgts,
        taxIrpj,
        taxCsll,
        taxProfitIncome,
        costSuppliers1,
        costSuppliers2,
        costSuppliers3,
        costSuppliersTotal,
        costOtherVar,
        costLabor,
        costDepreciationStore,
        expRent,
        expWater,
        expEnergy,
        expInternet,
        expSalary,
        expClt,
        expProlabore,
        expAccounting,
        expSoftware,
        expInsurance,
        expAdminGeneral,
        expFacilities: totalFacilities,
        expPersonnel: totalPersonnel,
        expAdmin: totalAdmin,
        depreciation,
        grossProfit,
        ebitda,
        ebit,
        marginSeries: Array.from({ length: 31 }, (_, i) => {
            const day = i + 1;
            const dayTransactions = transactions.filter(t => new Date(t.date).getDate() <= day);

            const dayRevenue = dayTransactions
                .filter(t => ['sales_products', 'services', 'other_income'].includes(t.category))
                .reduce((sum, t) => sum + t.amount, 0);

            const dayOutflow = dayTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);

            const dayInflow = dayTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);

            const dayMargin = dayRevenue !== 0 ? ((dayInflow - dayOutflow) / dayRevenue) * 100 : 0;

            return {
                day,
                margin: Number(dayMargin.toFixed(1))
            };
        }),
        expenseBreakdown: {
            taxes: Math.abs(deductions + taxProfit),
            costs: Math.abs(costs),
            opExpenses: Math.abs(opExpenses),
            investments: Math.abs(depreciation)
        }
    };
};
