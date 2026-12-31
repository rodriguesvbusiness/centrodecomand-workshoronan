import { uid } from "../../shared/format";
import { FRENTES, ROLES } from "../../shared/options";

export function seedOperations() {
  return {
    checklist: (
      [
        ["Pré-evento", "Contrato de Ronan assinado"],
        ["Pré-evento", "Orçamento do Vasto fechado"],
        ["Pré-evento", "Layout e setores definidos"],
        ["Pré-evento", "LED, som e microfones confirmados"],
        ["Pré-evento", "Credenciamento e lista de presença"],
        ["Pré-evento", "Kits e brindes recebidos"],
        ["Pré-evento", "Passagens e hospedagem dos convidados"],
        ["Pré-evento", "Roteiro do mestre de cerimônias"],
        ["Dia do evento", "Montagem e teste técnico"],
        ["Dia do evento", "Recepção e welcome coffee"],
        ["Dia do evento", "Ativações dos patrocinadores"],
        ["Dia do evento", "Cobertura de foto e vídeo"],
        ["Dia do evento", "Almoço e jantar conforme escopo"],
        ["Pós-evento", "Pesquisa de satisfação (NPS)"],
        ["Pós-evento", "Relatório para patrocinadores"],
        ["Pós-evento", "Reavaliação BarberScore D+30"],
      ] satisfies [string, string][]
    ).map(([g, t]) => ({ id: uid(), g, t, done: false })),
    raci: Object.fromEntries(
      FRENTES.map((f) => [f, Object.fromEntries(ROLES.map((r) => [r, ""]))]),
    ),
    decisions: [],
    suppliers: (
      [
        ["Vasto", "Espaço e alimentação"],
        ["Equipe de Ronan Mendes", "Conteúdo"],
        ["Fornecedor de LED", "Audiovisual"],
        ["Companhia aérea ou agência", "Passagens"],
        ["Hotel", "Hospedagem"],
        ["Espaço do prático", "Espaço"],
      ] satisfies [string, string][]
    ).map(([name, cat]) => ({
      id: uid(),
      name,
      cat,
      contact: "",
      quote: null,
      status: "Pendente de validação",
      notes: "",
    })),
    contracts: [],
    kpis: (
      [
        [
          "Marketing",
          [
            "Alcance",
            "Impressões",
            "CTR (%)",
            "CPM (R$)",
            "CPC (R$)",
            "CPL (R$)",
            "Leads qualificados",
            "CAC de mídia (R$)",
            "CAC total (R$)",
            "Conversão (%)",
            "Investimento (R$)",
          ],
        ],
        [
          "Comercial",
          [
            "Vendas Prata",
            "Vendas Ouro",
            "Vendas prático",
            "Ticket médio (R$)",
            "Receita contratada (R$)",
            "Receita recebida (R$)",
            "Vagas restantes",
            "Conversão para o prático (%)",
          ],
        ],
        [
          "Patrocínio",
          [
            "Empresas mapeadas",
            "Reuniões realizadas",
            "Propostas enviadas",
            "Valor em negociação (R$)",
            "Valor contratado (R$)",
            "Valor recebido (R$)",
            "Percentual da meta (%)",
          ],
        ],
        [
          "Financeiro",
          [
            "Receita (R$)",
            "Custos (R$)",
            "Taxas (R$)",
            "Margem (%)",
            "Lucro (R$)",
            "Ponto de equilíbrio (R$)",
          ],
        ],
        [
          "Pós-evento",
          [
            "Comparecimento (%)",
            "NPS",
            "Satisfação",
            "Impacto percebido",
            "Leads consentidos para patrocinadores",
            "Resultados informados pelos parceiros",
            "Interesse em próximas formações (%)",
            "Conversão para novos produtos da Academy (%)",
            "Interesse de renovação dos patrocinadores (%)",
          ],
        ],
      ] satisfies [string, string[]][]
    ).flatMap(([g, ks]) => ks.map((k) => ({ id: uid(), g, k, goal: null, real: null }))),
    weekly: [],
    team: [],
    roles: [...ROLES],
    frentes: [...FRENTES],
  };
}
