import { APP_CONFIG } from './app_config';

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

export interface Summary {
    categorySums: Record<string, number>;
    revenue: number;
    grossRevenue: number;
    netRevenue: number;
    costs: number;
    opExpenses: number;
    deductions: number;
    taxProfit: number;
    netIncome: number;
    netMargin: string;
    salesProducts: number;
    services: number;
    otherIncome: number;
    taxesPisCofins: number;
    taxIcms: number;
    taxIss: number;
    taxSimples: number;
    taxOthers: number;
    taxIptu: number;
    taxInss: number;
    taxFgts: number;
    taxIrpj: number;
    taxCsll: number;
    taxProfitIncome: number;
    costSuppliers1: number;
    costSuppliers2: number;
    costSuppliers3: number;
    costSuppliersTotal: number;
    costOtherVar: number;
    costLabor: number;
    costDepreciationStore: number;
    expRent: number;
    expWater: number;
    expEnergy: number;
    expInternet: number;
    expSalary: number;
    expClt: number;
    expProlabore: number;
    expAccounting: number;
    expSoftware: number;
    expInsurance: number;
    expAdminGeneral: number;
    expFacilities: number;
    expPersonnel: number;
    expAdmin: number;
    depreciation: number;
    grossProfit: number;
    ebitda: number;
    ebit: number;
    marginSeries: Array<{ day: number; margin: number }>;
    expenseBreakdown: {
        taxes: number;
        costs: number;
        opExpenses: number;
        investments: number;
    };
    personal?: {
        incSalary: number;
        incFreelance: number;
        incBenefits: number;
        incPassive: number;
        incOthers: number;
        totalInflows: number;
        fixRent: number;
        fixUtilities: number;
        fixFood: number;
        fixTransport: number;
        fixHealth: number;
        fixEducation: number;
        totalFixedCosts: number;
        varLeisure: number;
        varSubscriptions: number;
        varShopping: number;
        varDelivery: number;
        varTravel: number;
        totalVariableExpenses: number;
        invEmergency: number;
        invInvestments: number;
        invSavings: number;
        invGoals: number;
        totalInvestments: number;
        personalResult: number;
        personalFinalBalance: number;
        metrics: {
            personalMargin: string;
            fixedCommitment: string;
            savingsCapacity: string;
            incomeDependence: string;
        };
    };
}

export const getSummaryFromTransactions = (transactions: Transaction[]): Summary => {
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

    // --- PERSONAL FINANCE CALCULATIONS ---
    const incSalary = calculateTotal(['inc_salary']);
    const incFreelance = calculateTotal(['inc_freelance']);
    const incBenefits = calculateTotal(['inc_benefits']);
    const incPassive = calculateTotal(['inc_passive']);
    const incOthers = calculateTotal(['inc_others']);

    const totalInflows = incSalary + incFreelance + incBenefits + incPassive + incOthers;

    const fixRent = calculateTotal(['fix_rent']);
    const fixUtilities = calculateTotal(['fix_utilities']);
    const fixFood = calculateTotal(['fix_food']);
    const fixTransport = calculateTotal(['fix_transport']);
    const fixHealth = calculateTotal(['fix_health']);
    const fixEducation = calculateTotal(['fix_education']);

    const totalFixedCosts = fixRent + fixUtilities + fixFood + fixTransport + fixHealth + fixEducation;

    const varLeisure = calculateTotal(['var_leisure']);
    const varSubscriptions = calculateTotal(['var_subscriptions']);
    const varShopping = calculateTotal(['var_shopping']);
    const varDelivery = calculateTotal(['var_delivery']);
    const varTravel = calculateTotal(['var_travel']);

    const totalVariableExpenses = varLeisure + varSubscriptions + varShopping + varDelivery + varTravel;

    const invEmergency = calculateTotal(['inv_emergency']);
    const invInvestments = calculateTotal(['inv_investments']);
    const invSavings = calculateTotal(['inv_savings']);
    const invGoals = calculateTotal(['inv_goals']);

    const totalInvestments = invEmergency + invInvestments + invSavings + invGoals;

    const personalResult = totalInflows - Math.abs(totalFixedCosts) - Math.abs(totalVariableExpenses);
    const personalFinalBalance = personalResult - Math.abs(totalInvestments);

    // Metrics
    const personalMargin = totalInflows !== 0 ? ((personalResult / totalInflows) * 100).toFixed(1) : '0.0';
    const fixedCommitment = totalInflows !== 0 ? ((Math.abs(totalFixedCosts) / totalInflows) * 100).toFixed(1) : '0.0';
    const savingsCapacity = totalInflows !== 0 ? (((personalResult + Math.abs(totalInvestments)) / totalInflows) * 100).toFixed(1) : '0.0'; // Assuming Result is what's left for savings, so (Result) is the savings? No, Result is Surplus.
    // Actually, Result = Income - Expenses. If I save 1000, that's Result=1000. So Savings Capacity = (Result / Income). 
    // If I explicitly put money in "Investments" category, that is also savings.
    // So Savings Capacity = (Result_before_investments? / Income).
    // Let's rely on personalResult (which doesn't subtract investments) as the "Savings Capacity".
    // So (personalResult / totalInflows).
    // Wait, personalResult = Inflow - Fixed - Variable. This IS the money available for savings/investments.

    // Income Dependence (Salary / Total)
    const incomeDependence = totalInflows !== 0 ? ((incSalary / totalInflows) * 100).toFixed(1) : '0.0';

    return {
        categorySums,
        revenue: grossRevenue, // Add revenue as alias or actual field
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
            const dayTransactions = transactions.filter(t => {
                const trDate = new Date(t.date);
                // Use UTC date to match how other parts of the app handle days
                const trDay = trDate.getUTCDate();
                return trDay <= day;
            });

            // Revenue / Inflows
            const isPersonal = APP_CONFIG.dre_type === 'pessoal';
            const revenueCategories = isPersonal
                ? ['inc_salary', 'inc_freelance', 'inc_benefits', 'inc_passive', 'inc_others']
                : ['sales_products', 'services', 'other_income'];

            const dayRevenue = dayTransactions
                .filter(t => revenueCategories.includes(t.category))
                .reduce((sum, t) => sum + t.amount, 0);

            const dayOutflow = dayTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);

            const dayInflow = dayTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);

            // For personal, "Margin" is (Accumulated Income - Accumulated Expense) / Accumulated Income
            // For business, it's (Net Profit / Gross Revenue)
            const dayMargin = dayRevenue > 0 ? ((dayInflow - dayOutflow) / dayRevenue) * 100 : 0;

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
        },
        // Personal Export
        personal: {
            incSalary, incFreelance, incBenefits, incPassive, incOthers,
            totalInflows,
            fixRent, fixUtilities, fixFood, fixTransport, fixHealth, fixEducation,
            totalFixedCosts,
            varLeisure, varSubscriptions, varShopping, varDelivery, varTravel,
            totalVariableExpenses,
            invEmergency, invInvestments, invSavings, invGoals,
            totalInvestments,
            personalResult,
            personalFinalBalance,
            metrics: {
                personalMargin,
                fixedCommitment,
                savingsCapacity,
                incomeDependence
            }
        }
    };
};
