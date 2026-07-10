/**
 * Filter option constants for list pages
 * @module lib/constants/filters
 */

/** @type {{ value: string, label: string }[]} */
export const LEAD_STATUSES = [
  { value: 'ALL', label: 'Todos os status' },
  { value: 'ASSIGNED', label: 'Atribuído' },
  { value: 'IN_PROCESS', label: 'Em processamento' },
  { value: 'CONVERTED', label: 'Convertido' },
  { value: 'RECYCLED', label: 'Reciclado' },
  { value: 'CLOSED', label: 'Fechado' }
];

/** @type {{ value: string, label: string }[]} */
export const LEAD_SOURCES = [
  { value: 'ALL', label: 'Todas as origens' },
  { value: 'call', label: 'Ligação' },
  { value: 'email', label: 'E-mail' },
  { value: 'existing customer', label: 'Cliente existente' },
  { value: 'partner', label: 'Parceiro' },
  { value: 'public relations', label: 'Relações públicas' },
  { value: 'compaign', label: 'Campanha' },
  { value: 'other', label: 'Outro' }
];

/** @type {{ value: string, label: string }[]} */
export const LEAD_RATINGS = [
  { value: 'ALL', label: 'Todas as classificações' },
  { value: 'HOT', label: 'Quente' },
  { value: 'WARM', label: 'Morno' },
  { value: 'COLD', label: 'Frio' }
];

/** @type {{ value: string, label: string }[]} */
export const CASE_STATUSES = [
  { value: 'ALL', label: 'Todos os status' },
  { value: 'New', label: 'Novo' },
  { value: 'Assigned', label: 'Atribuído' },
  { value: 'Pending', label: 'Pendente' },
  { value: 'Closed', label: 'Fechado' },
  { value: 'Rejected', label: 'Rejeitado' },
  { value: 'Duplicate', label: 'Duplicado' }
];

/** @type {{ value: string, label: string }[]} */
export const CASE_TYPES = [
  { value: '', label: 'Selecionar tipo' },
  { value: 'Question', label: 'Pergunta' },
  { value: 'Incident', label: 'Incidente' },
  { value: 'Problem', label: 'Problema' }
];

/** @type {{ value: string, label: string }[]} */
export const PRIORITIES = [
  { value: 'ALL', label: 'Todas as prioridades' },
  { value: 'High', label: 'Alta' },
  { value: 'Medium', label: 'Média' },
  { value: 'Low', label: 'Baixa' }
];

/** @type {{ value: string, label: string }[]} */
export const OPPORTUNITY_STAGES = [
  { value: 'ALL', label: 'Todas as etapas' },
  { value: 'PROSPECTING', label: 'Prospecção' },
  { value: 'QUALIFICATION', label: 'Qualificação' },
  { value: 'PROPOSAL', label: 'Proposta' },
  { value: 'NEGOTIATION', label: 'Negociação' },
  { value: 'CLOSED_WON', label: 'Fechado ganho' },
  { value: 'CLOSED_LOST', label: 'Fechado perdido' }
];

/** @type {{ value: string, label: string }[]} */
export const TASK_STATUSES = [
  { value: 'ALL', label: 'Todos os status' },
  { value: 'New', label: 'Novo' },
  { value: 'In Progress', label: 'Em andamento' },
  { value: 'Completed', label: 'Concluído' }
];

/** @type {{ value: string, label: string }[]} */
export const OPPORTUNITY_TYPES = [
  { value: '', label: 'Selecionar tipo' },
  { value: 'NEW_BUSINESS', label: 'Novo negócio' },
  { value: 'EXISTING_BUSINESS', label: 'Negócio existente' },
  { value: 'RENEWAL', label: 'Renovação' },
  { value: 'UPSELL', label: 'Venda adicional' },
  { value: 'CROSS_SELL', label: 'Venda cruzada' }
];

/** @type {{ value: string, label: string }[]} */
export const OPPORTUNITY_SOURCES = [
  { value: '', label: 'Selecionar origem' },
  { value: 'NONE', label: 'Nenhum' },
  { value: 'CALL', label: 'Ligação' },
  { value: 'EMAIL', label: 'E-mail' },
  { value: 'EXISTING CUSTOMER', label: 'Cliente existente' },
  { value: 'PARTNER', label: 'Parceiro' },
  { value: 'PUBLIC RELATIONS', label: 'Relações públicas' },
  { value: 'CAMPAIGN', label: 'Campanha' },
  { value: 'WEBSITE', label: 'Site' },
  { value: 'OTHER', label: 'Outro' }
];

/** @type {{ value: string, label: string }[]} */
export const CURRENCY_CODES = [
  { value: '', label: 'Selecionar moeda' },
  { value: 'USD', label: 'USD - Dólar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - Libra' },
  { value: 'INR', label: 'INR - Rúpia' },
  { value: 'CAD', label: 'CAD - Dólar' },
  { value: 'AUD', label: 'AUD - Dólar' },
  { value: 'JPY', label: 'JPY - Iene' },
  { value: 'CNY', label: 'CNY - Yuan' },
  { value: 'CHF', label: 'CHF - Franco' },
  { value: 'SGD', label: 'SGD - Dólar' },
  { value: 'AED', label: 'AED - Dirham' },
  { value: 'BRL', label: 'BRL - Real' },
  { value: 'MXN', label: 'MXN - Peso' }
];

/** @type {Record<string, string>} */
export const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  CAD: 'CA$',
  AUD: 'A$',
  JPY: '¥',
  CNY: '¥',
  CHF: 'CHF',
  SGD: 'S$',
  AED: 'د.إ',
  BRL: 'R$',
  MXN: 'MX$'
};
