import { APP_CONFIG } from './app_config';

export interface ImportRule {
    pattern: string;
    category_id: string;
}

// Global rules for personal finance
const GLOBAL_RULES_PERSONAL: ImportRule[] = [
    { pattern: 'UBER', category_id: 'fix_transport' },
    { pattern: '99APP', category_id: 'fix_transport' },
    { pattern: 'IFOOD', category_id: 'var_delivery' },
    { pattern: 'RESTAURANTE', category_id: 'var_leisure' },
    { pattern: 'SUPERMERCADO', category_id: 'fix_food' },
    { pattern: 'ALUGUEL', category_id: 'fix_rent' },
    { pattern: 'CONDOMINIO', category_id: 'fix_rent' },
    { pattern: 'ENERGIA', category_id: 'fix_utilities' },
    { pattern: 'AGUA', category_id: 'fix_utilities' },
    { pattern: 'INTERNET', category_id: 'fix_utilities' },
    { pattern: 'SALARIO', category_id: 'inc_salary' },
    { pattern: 'PIX RECEBIDO', category_id: 'inc_others' },
    { pattern: 'POSTO', category_id: 'fix_transport' },
    { pattern: 'FARMACIA', category_id: 'fix_health' },
    { pattern: 'MEDICO', category_id: 'fix_health' },
    { pattern: 'HOSPITAL', category_id: 'fix_health' },
    { pattern: 'MERCADO', category_id: 'fix_food' },
    { pattern: 'NETFLIX', category_id: 'var_subscriptions' },
    { pattern: 'SPOTIFY', category_id: 'var_subscriptions' },
    { pattern: 'AMAZON', category_id: 'var_shopping' },
    { pattern: 'COMPRA', category_id: 'var_shopping' },
];

// Global rules for business finance
const GLOBAL_RULES_BUSINESS: ImportRule[] = [
    { pattern: 'VENDA', category_id: 'sales_products' },
    { pattern: 'SERVICO', category_id: 'services' },
    { pattern: 'FORNECEDOR', category_id: 'cost_suppliers_1' },
    { pattern: 'ALUGUEL', category_id: 'exp_rent' },
    { pattern: 'SALARIO', category_id: 'exp_salary' },
    { pattern: 'IMPOSTO', category_id: 'tax_others' },
    { pattern: 'SOFTWARE', category_id: 'exp_software' },
];

const STORAGE_KEY = 'atlas_user_import_rules';

export const getUserRules = (userId: string): ImportRule[] => {
    const stored = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    if (!stored) return [];
    try {
        return JSON.parse(stored);
    } catch (e) {
        return [];
    }
};

export const saveUserRule = (userId: string, pattern: string, category_id: string) => {
    const rules = getUserRules(userId);
    const existingIndex = rules.findIndex(r => r.pattern.toUpperCase() === pattern.toUpperCase());

    if (existingIndex > -1) {
        rules[existingIndex].category_id = category_id;
    } else {
        rules.push({ pattern: pattern.toUpperCase(), category_id });
    }

    localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(rules));
};

export const suggestCategory = (description: string, userId: string): string => {
    const userRules = getUserRules(userId);
    const globalRules = APP_CONFIG.dre_type === 'pessoal' ? GLOBAL_RULES_PERSONAL : GLOBAL_RULES_BUSINESS;
    const desc = description.toUpperCase();

    // 1. User rules (priority)
    for (const rule of userRules) {
        if (desc.includes(rule.pattern)) return rule.category_id;
    }

    // 2. Global rules
    for (const rule of globalRules) {
        if (desc.includes(rule.pattern)) return rule.category_id;
    }

    // 3. Fallback
    return APP_CONFIG.dre_type === 'pessoal' ? 'inc_others' : 'other_income';
};
