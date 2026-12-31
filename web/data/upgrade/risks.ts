import { uid } from "../../shared/format";
import { N } from "../../../src/calculations";

type Risk = {
  id: string;
  name: string;
  p: number | string | null;
  i: number | string | null;
  own?: string;
  prev?: string;
  resp?: string;
  mit?: string;
  status?: string;
  prio?: boolean;
  [key: string]: unknown;
};
type Pending = {
  id: string;
  t: string;
  crit: string;
  resp: string;
  due: string;
  status: string;
  notes: string;
  [key: string]: unknown;
};
export function upgradeRisks(d: { risks: Risk[]; pend?: Pending[] }) {
  /* riscos e pendências */
  const OLDR = [
    "Insuficiência de patrocínios",
    "Baixa conversão dos ingressos",
    "Venda insuficiente do prático",
    "Atraso nas definições contratuais",
    "Capacidade operacional incompatível",
    "Problemas de fluxo de caixa",
  ];
  if (!d.risks.some((r) => "mit" in r)) {
    const NR: [string, number, number, string, string, number][] = [
      [
        "Atraso na formalização de Ronan",
        3,
        5,
        "Roberto e Ricardo",
        "Prazo de assinatura antes do anúncio; anúncio só com contrato",
        1,
      ],
      [
        "Divergência de datas",
        3,
        5,
        "Roberto",
        "Validar 04/04 × 05/04 por escrito antes do lançamento",
        1,
      ],
      [
        "Vagas consumidas por staff e cortesias",
        4,
        4,
        "Diretoria",
        "Gestão de ocupação e limite de cortesias",
        1,
      ],
      [
        "Custo por excedentes",
        3,
        4,
        "Roberto",
        "Confirmar com o Vasto o custo de R$ 350 e quem conta no limite",
        1,
      ],
      ["Baixa adesão ao prático", 3, 3, "Comercial", "Venda consultiva e lista de interessados", 0],
      [
        "Patrocínios insuficientes",
        3,
        4,
        "Ricardo, Júnior e Roberto",
        "Prospecção desde 04/01 e alternativa master + oficiais",
        1,
      ],
      [
        "CAC acima da capacidade financeira",
        3,
        4,
        "Gian",
        "Revisão semanal de CPL e CAC; pausar criativos ruins",
        0,
      ],
      ["Vendas abaixo da meta", 3, 5, "Diretoria", "Embaixadores, remarketing e prova social", 1],
      [
        "Déficit de caixa",
        3,
        4,
        "Financeiro",
        "Calendário de vencimentos e sinal de patrocínios",
        1,
      ],
      ["Falhas no checkout", 2, 5, "Ramon", "Compra-teste com cupom antes da abertura", 0],
      [
        "Problemas de visibilidade no layout do Vasto",
        2,
        3,
        "Operação",
        "Validar layout e posição do LED",
        0,
      ],
      [
        "Atraso na aprovação de criativos",
        3,
        3,
        "Equipe de comunicação",
        "Calendário de aprovação com a equipe de Ronan",
        0,
      ],
      [
        "Dependência excessiva da imagem de Ronan",
        2,
        3,
        "Marketing",
        "Valorizar a Academy, o Vasto e a experiência",
        0,
      ],
      [
        "Falta de continuidade comercial após o evento",
        3,
        3,
        "Academy",
        "Plano de retenção e expansão no Bowtie",
        0,
      ],
    ];
    const keep = d.risks
      .filter((r) => !OLDR.includes(r.name) || r.own == null || N(r.p) !== 3)
      .map((r) => ({
        id: r.id,
        name: r.name,
        p: r.p,
        i: r.i,
        own: r.own || "",
        mit: [r.prev, r.resp].filter(Boolean).join(" · "),
        status: "Monitorar",
        prio: false,
      }));
    d.risks = [
      ...NR.map(([name, p, i, own, mit, prio]) => ({
        id: uid(),
        name,
        p,
        i,
        own,
        mit,
        status: "Aberta",
        prio: !!prio,
      })),
      ...keep.filter((k) => !NR.some((n) => n[0] === k.name)),
    ];
  }
  d.pend =
    d.pend ||
    (
      [
        [
          "Validar datas oficiais (05/04 e 06/04 × 04/04 da ficha de contratação)",
          "Crítica",
          "Roberto",
          "2026-12-29",
        ],
        ["Formalizar contrato de Ronan Mendes", "Crítica", "Roberto e Ricardo", "2026-12-29"],
        [
          "Confirmar se staff e equipe entram no limite contratado do Vasto",
          "Crítica",
          "Roberto",
          "2026-12-29",
        ],
        [
          "Validar com o Vasto o custo de R$ 350 por pessoa excedente",
          "Alta",
          "Roberto",
          "2026-12-29",
        ],
        ["Cadastrar sinal, parcelas e vencimentos do Vasto (dia 4)", "Alta", "Financeiro", ""],
        ["Confirmar local do prático (auditório do Fortaleza)", "Alta", "Júnior", ""],
        ["Definir desconto do embaixador: fixo ou percentual", "Média", "Diretoria", ""],
        ["Validar provisão de taxas e impostos (8% ilustrativo)", "Média", "Financeiro", ""],
        ["Aprovar modelo de patrocínio (7 × R$ 2.000)", "Alta", "Diretoria", "2027-01-03"],
        [
          "Validar materiais com a equipe de Ronan antes do anúncio",
          "Crítica",
          "Equipe de comunicação",
          "2026-12-31",
        ],
        [
          "Definir distribuição definitiva dos lotes (pré-venda, cortesias e capacidade)",
          "Alta",
          "Diretoria",
          "",
        ],
      ] satisfies [string, string, string, string][]
    ).map(([t, crit, resp, due]) => ({
      id: uid(),
      t,
      crit,
      resp,
      due,
      status: "Aberta",
      notes: "",
    }));
}
