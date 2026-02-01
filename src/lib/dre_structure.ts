import { APP_CONFIG } from './app_config';
import { FINANCIAL_PROFILES } from './financial_profiles';

export interface DREConfigItem {
    id: string;
    label: string;
    visible: boolean;
    order: number;
    parent_id?: string;
    is_group?: boolean;
}

export interface DREPreset {
    id: string;
    name: string;
    slug: string;
    is_active: boolean;
    config: {
        items: Record<string, Partial<DREConfigItem>>;
    };
}

export const BASE_DRE_STRUCTURE: DREConfigItem[] = [
    // --- GROUPS ---
    { id: 'group_gross_revenue', label: '(+) Receita Operacional Bruta', visible: true, order: 10, is_group: true },
    { id: 'group_deductions', label: '(-) Deduções e Tributação', visible: true, order: 20, is_group: true },
    { id: 'group_net_revenue', label: '(=) Receita Líquida', visible: true, order: 30, is_group: true },
    { id: 'group_costs', label: '(-) Custos (CPV)', visible: true, order: 40, is_group: true },
    { id: 'group_gross_profit', label: '(=) Lucro Bruto', visible: true, order: 50, is_group: true },
    { id: 'group_op_expenses', label: '(-) Despesas Operacionais (Custo Fixo)', visible: true, order: 60, is_group: true },
    { id: 'group_ebitda', label: '(=) EBITDA', visible: true, order: 70, is_group: true },
    { id: 'group_depreciation', label: '(-) Depreciação e Amortização', visible: true, order: 80, is_group: true },
    { id: 'group_ebit', label: '(=) EBIT', visible: true, order: 90, is_group: true },
    { id: 'group_taxes', label: '(-) Impostos s/ Lucro (IRPJ/CSLL)', visible: true, order: 100, is_group: true },
    { id: 'group_net_income', label: '(=) Lucro Líquido', visible: true, order: 110, is_group: true },

    // --- SUB-GROUPS (Level 2) ---
    { id: 'subgroup_facilities', label: 'Instalações', visible: true, order: 1, parent_id: 'group_op_expenses', is_group: true },
    { id: 'subgroup_personnel', label: 'Pessoal', visible: true, order: 2, parent_id: 'group_op_expenses', is_group: true },

    // --- CATEGORIES (Leaf nodes) ---
    // Under Gross Revenue
    { id: 'sales_products', label: 'Vendas de Produtos', visible: true, order: 1, parent_id: 'group_gross_revenue' },
    { id: 'services', label: 'Prestação de Serviços', visible: true, order: 2, parent_id: 'group_gross_revenue' },
    { id: 'other_income', label: 'Outras Receitas', visible: true, order: 3, parent_id: 'group_gross_revenue' },

    // Under Deductions
    { id: 'tax_pis_cofins', label: 'PIS / COFINS', visible: true, order: 1, parent_id: 'group_deductions' },
    { id: 'tax_icms', label: 'ICMS', visible: true, order: 2, parent_id: 'group_deductions' },
    { id: 'tax_iss', label: 'ISS', visible: true, order: 3, parent_id: 'group_deductions' },
    { id: 'tax_simples', label: 'Simples Nacional', visible: true, order: 4, parent_id: 'group_deductions' },
    { id: 'tax_others', label: 'Outros Impostos (Dedução)', visible: true, order: 5, parent_id: 'group_deductions' },

    // Under Costs
    { id: 'cost_suppliers_group', label: 'Fornecedores e Matéria Prima', visible: true, order: 1, parent_id: 'group_costs', is_group: true },
    { id: 'cost_suppliers_1', label: 'Fornecedores 1', visible: true, order: 1, parent_id: 'cost_suppliers_group' },
    { id: 'cost_suppliers_2', label: 'Fornecedores 2', visible: true, order: 2, parent_id: 'cost_suppliers_group' },
    { id: 'cost_suppliers_3', label: 'Fornecedores 3', visible: true, order: 3, parent_id: 'cost_suppliers_group' },
    { id: 'cost_other_variable', label: 'Outros Custos Variáveis', visible: true, order: 4, parent_id: 'cost_suppliers_group' },
    { id: 'cost_depreciation_store', label: 'Depreciações - Loja', visible: true, order: 2, parent_id: 'group_costs' },

    // Under op_expenses -> facilities
    { id: 'exp_rent', label: 'Aluguel', visible: true, order: 1, parent_id: 'subgroup_facilities' },
    { id: 'exp_water', label: 'Água', visible: true, order: 2, parent_id: 'subgroup_facilities' },
    { id: 'exp_energy', label: 'Luz', visible: true, order: 3, parent_id: 'subgroup_facilities' },
    { id: 'exp_internet', label: 'Internet', visible: true, order: 4, parent_id: 'subgroup_facilities' },
    { id: 'tax_iptu', label: 'IPTU', visible: true, order: 5, parent_id: 'subgroup_facilities' },

    // Under op_expenses -> personnel
    { id: 'exp_salary', label: 'Salários', visible: true, order: 1, parent_id: 'subgroup_personnel' },
    { id: 'exp_clt', label: 'Encargos CLT', visible: true, order: 2, parent_id: 'subgroup_personnel' },
    { id: 'exp_prolabore', label: 'Pró-labore', visible: true, order: 3, parent_id: 'subgroup_personnel' },
    { id: 'tax_inss', label: 'INSS', visible: true, order: 4, parent_id: 'subgroup_personnel' },
    { id: 'tax_fgts', label: 'FGTS', visible: true, order: 5, parent_id: 'subgroup_personnel' },

    // Under op_expenses directly
    { id: 'exp_admin_group', label: 'Administrativas', visible: true, order: 3, parent_id: 'group_op_expenses', is_group: true },
    { id: 'exp_accounting', label: 'Contabilidade', visible: true, order: 1, parent_id: 'exp_admin_group' },
    { id: 'exp_software', label: 'Licença de Software', visible: true, order: 2, parent_id: 'exp_admin_group' },
    { id: 'exp_insurance', label: 'Seguros', visible: true, order: 3, parent_id: 'exp_admin_group' },
    { id: 'exp_admin_general_leaf', label: 'Despesas Gerais', visible: true, order: 4, parent_id: 'exp_admin_group' },

    // Under Taxes
    { id: 'tax_irpj', label: 'IRPJ', visible: true, order: 1, parent_id: 'group_taxes' },
    { id: 'tax_csll', label: 'CSLL', visible: true, order: 2, parent_id: 'group_taxes' },
    { id: 'tax_profit_income', label: 'Outros Impostos s/ Lucro', visible: true, order: 3, parent_id: 'group_taxes' },

    // Under Depreciation (Optional breakdown)
    { id: 'depreciation', label: 'Depreciação e Amortização', visible: true, order: 1, parent_id: 'group_depreciation' }
];

export const PERSONAL_DRE_STRUCTURE: DREConfigItem[] = [
    // --- GROUPS ---
    { id: 'group_inflows', label: '(+) Receitas', visible: true, order: 10, is_group: true },
    { id: 'group_fixed_costs', label: '(-) Custos Fixos', visible: true, order: 20, is_group: true },
    { id: 'group_variable_expenses', label: '(-) Despesas Variáveis', visible: true, order: 30, is_group: true },
    { id: 'group_investments', label: '(-) Investimentos / Reservas', visible: true, order: 40, is_group: true },
    { id: 'group_result', label: '(=) Resultado Mensal', visible: true, order: 50, is_group: true },

    // --- LEAF NODES ---
    // Receitas
    { id: 'inc_salary', label: 'Salário', visible: true, order: 1, parent_id: 'group_inflows' },
    { id: 'inc_freelance', label: 'Renda Extra / Freelance', visible: true, order: 2, parent_id: 'group_inflows' },
    { id: 'inc_benefits', label: 'Auxílios', visible: true, order: 3, parent_id: 'group_inflows' },
    { id: 'inc_passive', label: 'Renda Passiva', visible: true, order: 4, parent_id: 'group_inflows' },
    { id: 'inc_others', label: 'Outros', visible: true, order: 5, parent_id: 'group_inflows' },

    // Custos Fixos
    { id: 'fix_rent', label: 'Aluguel / Financiamento', visible: true, order: 1, parent_id: 'group_fixed_costs' },
    { id: 'fix_utilities', label: 'Água, Luz, Internet', visible: true, order: 2, parent_id: 'group_fixed_costs' },
    { id: 'fix_food', label: 'Alimentação', visible: true, order: 3, parent_id: 'group_fixed_costs' },
    { id: 'fix_transport', label: 'Transporte', visible: true, order: 4, parent_id: 'group_fixed_costs' },
    { id: 'fix_health', label: 'Saúde', visible: true, order: 5, parent_id: 'group_fixed_costs' },
    { id: 'fix_education', label: 'Educação', visible: true, order: 6, parent_id: 'group_fixed_costs' },

    // Despesas Variáveis
    { id: 'var_leisure', label: 'Lazer', visible: true, order: 1, parent_id: 'group_variable_expenses' },
    { id: 'var_subscriptions', label: 'Assinaturas', visible: true, order: 2, parent_id: 'group_variable_expenses' },
    { id: 'var_shopping', label: 'Compras não essenciais', visible: true, order: 3, parent_id: 'group_variable_expenses' },
    { id: 'var_delivery', label: 'Delivery', visible: true, order: 4, parent_id: 'group_variable_expenses' },
    { id: 'var_travel', label: 'Viagens', visible: true, order: 5, parent_id: 'group_variable_expenses' },

    // Investimentos
    { id: 'inv_emergency', label: 'Reserva de Emergência', visible: true, order: 1, parent_id: 'group_investments' },
    { id: 'inv_investments', label: 'Investimentos', visible: true, order: 2, parent_id: 'group_investments' },
    { id: 'inv_savings', label: 'Poupança', visible: true, order: 3, parent_id: 'group_investments' },
    { id: 'inv_goals', label: 'Metas Financeiras', visible: true, order: 4, parent_id: 'group_investments' }
];

export const getDREStructure = (
    presetConfig?: Record<string, Partial<DREConfigItem>>,
    financialProfileId?: string
) => {
    const activeStructure = APP_CONFIG.dre_type === 'pessoal' ? PERSONAL_DRE_STRUCTURE : BASE_DRE_STRUCTURE;
    const profile = FINANCIAL_PROFILES.find(p => p.id === financialProfileId);
    const hiddenByProfile = new Set(profile?.config?.hiddenCategories || []);

    const processItems = (baseItems: DREConfigItem[]) => {
        return baseItems.map(baseItem => {
            let item = { ...baseItem };

            // Apply profile defaults first
            if (hiddenByProfile.has(item.id)) {
                item.visible = false;
            }

            // Apply specific overrides
            if (presetConfig && presetConfig[item.id]) {
                item = { ...item, ...presetConfig[item.id] };
            }

            return item;
        });
    };

    const baseItems = processItems(activeStructure);

    if (!presetConfig) return baseItems.sort((a, b) => a.order - b.order);

    const baseIds = new Set(activeStructure.map(i => i.id));
    const customItems = Object.entries(presetConfig)
        .filter(([id]) => !baseIds.has(id))
        .map(([id, config]) => ({ id, ...config } as DREConfigItem));

    return [...baseItems, ...customItems].sort((a, b) => a.order - b.order);
};
