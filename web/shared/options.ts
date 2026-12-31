const INFO = [
  "Confirmado",
  "Premissa",
  "Aprovado",
  "Em negociação",
  "Pendente de validação",
  "Concluído",
];
const INFOC: Record<string, string> = {
  Confirmado: "ok",
  Aprovado: "ok",
  Concluído: "ok",
  "Em negociação": "az",
  Premissa: "mut",
  "Pendente de validação": "warn",
  Contratado: "ok",
  Pago: "ok",
};
const COSTST = [
  "Premissa",
  "Pendente de validação",
  "Em negociação",
  "Confirmado",
  "Contratado",
  "Pago",
];
const SPST = [
  "Mapeado",
  "Qualificado",
  "Contato iniciado",
  "Reunião",
  "Proposta enviada",
  "Negociação",
  "Fechado",
  "Perdido",
];
const TST = ["Backlog", "Planejado", "Em andamento", "Em validação", "Bloqueado", "Concluído"];
const CRST = ["Ideia", "Roteiro", "Em produção", "Aprovado", "No ar", "Pausado"];
const PST = ["Ideia", "Roteiro", "Produção", "Aprovado", "Publicado"];
const ROLES = [
  "Diretoria RM Group",
  "Coordenação do projeto",
  "Financeiro",
  "Comercial",
  "Marketing",
  "Consultoria de marca",
  "Tecnologia",
  "Operação de eventos",
];
const FRENTES = [
  "Estratégia e governança",
  "Financeiro",
  "Contratação de Ronan",
  "Negociação com o Vasto",
  "Operação do workshop",
  "Operação do prático",
  "Patrocínios",
  "Marketing",
  "Comercial",
  "BarberScore e tecnologia",
];
const PILL: [string, number, string][] = [
  ["Educação e visagismo", 30, "#2B2BD8"],
  ["Autoridade de Ronan", 25, "#111114"],
  ["Transformação profissional", 20, "#8A88F0"],
  ["Oferta e conversão", 15, "#B07A00"],
  ["Experiência e networking", 10, "#9C9A94"],
];
const PILLC = Object.fromEntries(PILL.map((p) => [p[0], p[2]]));
const VAL = ["Não coletado", "Coletado", "Validado"];
const PLAN_GOALS = {
  "Vendas prático": 12,
  "Receita (R$)": 119000,
  "Custos (R$)": 78100,
  "Lucro (R$)": 30000,
  "Valor contratado (R$)": 32000,
  "Investimento (R$)": 6000,
  "CPL (R$)": 12,
  "CAC de mídia (R$)": 120,
  "Empresas mapeadas": 18,
};
Object.assign(INFOC, {
  Estimativa: "warn",
  Proposto: "warn",
  Planejado: "warn",
  "Valor informado": "mut",
  "Negociado — formalização pendente": "warn",
  "Valor negociado confirmado": "ok",
  "Pago parcialmente": "az",
  Cancelado: "bad",
  Confirmada: "ok",
  Proposta: "warn",
  Aprovada: "ok",
  "Em validação": "warn",
  Substituída: "mut",
  Revogada: "bad",
  Crítica: "bad",
  Alta: "warn",
  Média: "az",
  Baixa: "mut",
  Aberta: "warn",
  Resolvida: "ok",
  "Em andamento": "az",
  Bloqueado: "bad",
  Pendente: "warn",
  Mitigado: "ok",
  Monitorar: "az",
  Previsto: "warn",
  Realizado: "ok",
  Potencial: "warn",
  "Em negociação": "az",
  Convertida: "ok",
  Descartada: "mut",
  "Não se aplica": "mut",
  "Ajustes solicitados": "bad",
});
const CRMST = [
  "Lead captado",
  "Lead qualificado",
  "Contato realizado",
  "Interessado",
  "Checkout iniciado",
  "Negociação",
  "Pagamento pendente",
  "Venda confirmada",
  "Comparecimento",
  "Pós-evento",
  "Nova oportunidade",
  "Cancelado",
];

const PRODS = ["Workshop", "Prático", "Workshop + prático", "Cortesia"];
const SPST2 = [
  "Mapeado",
  "Contato inicial",
  "Qualificado",
  "Reunião agendada",
  "Proposta enviada",
  "Negociação",
  "Fechado",
  "Acompanhamento de entrega",
  "Pós-evento",
  "Perdido",
];

const BST = [
  "Estimativa",
  "Proposto",
  "Planejado",
  "Valor informado",
  "Negociado — formalização pendente",
  "Valor negociado confirmado",
  "Contratado",
  "Pago parcialmente",
  "Pago",
  "Cancelado",
];

const BTYPE = ["Custo fixo", "Custo variável", "Despesa comercial", "Despesa operacional"];
const PRI = ["P0", "P1", "P2", "P3"];
const LOTST = ["Planejado", "Aberto", "Encerrado", "Esgotado", "Pausado"];
const PAYM = ["Pix", "Cartão à vista", "Cartão parcelado", "Boleto", "Transferência", "Permuta"];
const PILL2: [string, string][] = [
  ["Autoridade de Ronan Mendes", "#2B2BD8"],
  ["Evolução profissional do barbeiro", "#111114"],
  ["Visagismo e diferenciação de mercado", "#8A88F0"],
  ["Experiência premium no Vasto", "#B07A00"],
  ["Autoridade da Over Barber Academy", "#3E6B4F"],
  ["Transformação de carreira", "#A3473A"],
  ["Bastidores e preparação", "#7A7870"],
  ["Networking", "#4F7CA8"],
  ["Prova social", "#C08A2E"],
  ["Oferta, lotes e escassez", "#D04A2F"],
];
const PILL2C = Object.fromEntries(PILL2);
const POSTST = [
  "Ideia",
  "Roteiro",
  "Em produção",
  "Em aprovação",
  "Aprovado",
  "Agendado",
  "Publicado",
];
const FMTS = ["Reel", "Carrossel", "Stories", "Live", "Imagem", "Vídeo", "E-mail", "WhatsApp"];
const FUN = ["Topo", "Meio", "Fundo", "Remarketing", "Pós-venda"];
const APPR = ["Não se aplica", "Pendente", "Aprovado", "Ajustes solicitados"];
const MONTHS: [string, string][] = [
  ["2026-12", "Dez/2026"],
  ["2027-01", "Jan/2027"],
  ["2027-02", "Fev/2027"],
  ["2027-03", "Mar/2027"],
  ["2027-04", "Abr/2027"],
];
const DST = ["Proposta", "Aprovada", "Em validação", "Substituída", "Revogada"];
const OPST = ["Pendente", "Em andamento", "Concluído", "Bloqueado", "Não se aplica"];
const SPOLD: Record<string, string> = {
  "Contato iniciado": "Contato inicial",
  Reunião: "Reunião agendada",
};
export {
  INFO,
  INFOC,
  COSTST,
  SPST,
  TST,
  CRST,
  PST,
  ROLES,
  FRENTES,
  PILL,
  PILLC,
  VAL,
  PLAN_GOALS,
  CRMST,
  PRODS,
  SPST2,
  BST,
  BTYPE,
  PRI,
  LOTST,
  PAYM,
  PILL2,
  PILL2C,
  POSTST,
  FMTS,
  FUN,
  APPR,
  MONTHS,
  DST,
  OPST,
  SPOLD,
};
