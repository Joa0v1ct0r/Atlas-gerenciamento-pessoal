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

export const getDREStructure = (presetConfig?: Record<string, Partial<DREConfigItem>>) => {
    if (!presetConfig) return BASE_DRE_STRUCTURE;

    const baseItems = BASE_DRE_STRUCTURE.map(baseItem => {
        const override = presetConfig[baseItem.id];
        if (!override) return baseItem;
        return { ...baseItem, ...override };
    });

    const baseIds = new Set(BASE_DRE_STRUCTURE.map(i => i.id));
    const customItems = Object.entries(presetConfig)
        .filter(([id]) => !baseIds.has(id))
        .map(([id, config]) => ({ id, ...config } as DREConfigItem));

    return [...baseItems, ...customItems].sort((a, b) => a.order - b.order);
};
