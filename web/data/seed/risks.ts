import { uid } from "../../shared/format";

export function seedRisks() {
  const risks = (
    [
      [
        "Insuficiência de patrocínios",
        3,
        4,
        "Media kit cedo e funil com 18 empresas",
        "Rever cotas e cortar custos",
        "Comercial",
      ],
      [
        "Baixa conversão dos ingressos",
        3,
        5,
        "Lista VIP e BarberScore antes da abertura",
        "Reforçar remarketing e base",
        "Marketing",
      ],
      [
        "Ticket acima da capacidade de compra do mercado",
        3,
        4,
        "Validar preço com pesquisa",
        "Parcelamento e lote de entrada",
        "Financeiro",
      ],
      [
        "Venda insuficiente do prático",
        3,
        3,
        "Venda consultiva desde a fase 2",
        "Reduzir vagas ou converter em turma futura",
        "Comercial",
      ],
      ["Aumento de custos", 3, 3, "Orçamentos por escrito", "Usar a contingência", "Financeiro"],
      [
        "Atraso nas definições contratuais",
        3,
        4,
        "Prazos de decisão claros",
        "Escalar para a diretoria",
        "Diretoria RM Group",
      ],
      [
        "Falta de material de Ronan",
        2,
        3,
        "Pedir banco de conteúdo no contrato",
        "Produzir com material da Academy",
        "Marketing",
      ],
      [
        "Ausência de validação do BarberScore",
        3,
        2,
        "Identificar como demonstrativo",
        "Revisar metodologia",
        "Tecnologia",
      ],
      [
        "Capacidade operacional incompatível",
        2,
        4,
        "Confirmar capacidade e layout",
        "Ajustar público ou espaço",
        "Operação de eventos",
      ],
      [
        "Problemas de fluxo de caixa",
        3,
        4,
        "Sinal de patrocínios e calendário de pagamentos",
        "Renegociar prazos",
        "Financeiro",
      ],
    ] satisfies [string, number, number, string, string, string][]
  ).map(([name, p, i, prev, resp, own]) => ({ id: uid(), name, p, i, prev, resp, own }));
  return {
    risks,
  };
}
