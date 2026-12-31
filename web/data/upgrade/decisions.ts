import { uid } from "../../shared/format";

type Decision = {
  id: string;
  date?: string;
  subj?: string;
  dec?: string;
  notes?: string;
  by?: string;
  st?: string;
  src?: string;
  [key: string]: unknown;
};
export function upgradeDecisions(
  d: { decisions?: Decision[]; _legacyLots?: string },
  prev: string[],
) {
  /* decisões */
  d.decisions = (d.decisions || []).map((x) =>
    "subj" in x
      ? x
      : {
          id: x.id,
          date: x.date || "",
          subj: x.dec || "",
          prev: "",
          dec: x.dec || "",
          why: x.notes || "",
          resp: x.by || "",
          fin: "",
          st: x.st === "Aprovada" ? "Aprovada" : x.st === "Revogada" ? "Revogada" : "Proposta",
          src: "",
          next: "",
        },
  );
  const decisions = d.decisions;
  if (!decisions.some((x) => x.src === "Última reunião analisada")) {
    const pv = (s: string) => prev.find((x) => x.startsWith(s)) || "";
    (
      [
        [
          "Local do evento",
          "Vasto: orçamento-base pendente de validação",
          "Escolha definitiva do Vasto Fortaleza por R$ 25.000",
          "Valor negociado",
          "Roberto",
          "R$ 25.000 no orçamento",
          "Aprovada",
          "Cadastrar sinal e parcelas",
        ],
        [
          "Contratação de Ronan",
          "Pacote em negociação",
          "Manter workshop e prático no pacote de R$ 27.500",
          "Pacote completo cabe no plano",
          "Roberto e Ricardo",
          "R$ 27.500 no orçamento",
          "Em validação",
          "Formalizar contrato",
        ],
        [
          "Estrutura de ingressos",
          "Categorias Prata e Ouro" + (d._legacyLots ? " — " + d._legacyLots : ""),
          "Categoria única",
          "Simplificar a oferta",
          "Diretoria",
          "Ticket médio de referência R$ 550",
          "Aprovada",
          "",
        ],
        [
          "Lotes",
          "Três lotes por categoria",
          "Lotes progressivos de R$ 450 a R$ 650",
          "Escassez real e pré-venda via barbeiros",
          "Diretoria",
          "Ver Ingressos e precificação",
          "Aprovada",
          "Definir quantidades finais",
        ],
        [
          "Patrocínio",
          pv("Cotas anteriores"),
          "Proposta de 7 patrocinadores × R$ 2.000",
          "Cotas acessíveis com exclusividade por categoria",
          "Diretoria",
          "R$ 14.000 potencial",
          "Proposta",
          "Aprovar modelo",
        ],
        [
          "Tráfego pago",
          pv("Tráfego"),
          "Novo investimento proposto de R$ 3.900",
          "Concentrar captação em janeiro",
          "Gian",
          "R$ 3.900",
          "Proposta",
          "Revisar após a primeira semana",
        ],
        [
          "Comunicação",
          "",
          "Centralizar a comunicação na Over Barber Academy",
          "A Over Barber amplifica e distribui",
          "Diretoria",
          "",
          "Aprovada",
          "",
        ],
        [
          "Canal de vendas",
          "",
          "Usar barbeiros como embaixadores",
          "Distribuição pela rede Over Barber",
          "Diretoria",
          "Descontos de referência R$ 50",
          "Aprovada",
          "Definir regras",
        ],
        [
          "Cortesias do prático",
          "",
          "Sem cortesias para o prático",
          "Produto independente com 12 vagas",
          "Diretoria",
          "Protege R$ 24.000 de potencial",
          "Aprovada",
          "",
        ],
        [
          "Capacidade",
          "100 pessoas tratadas como 100 ingressos",
          "Revisar a capacidade comercializável",
          "Staff e patrocinadores ocupam vagas",
          "Diretoria",
          "Potencial de 78 vagas comercializáveis",
          "Em validação",
          "Confirmar com o Vasto",
        ],
      ] satisfies [string, string, string, string, string, string, string, string][]
    ).forEach(([subj, prv, dec, why, resp, fin, st, next]) =>
      decisions.push({
        id: uid(),
        date: "",
        subj,
        prev: prv,
        dec,
        why,
        resp,
        fin,
        st,
        src: "Última reunião analisada",
        next,
      }),
    );
  }
  delete d._legacyLots;
}
