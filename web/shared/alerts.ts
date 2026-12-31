import type { CashFlowFields } from "./cash-flow";
import type { Metrics } from "./page";
import type { PanelCalculations, Numeric } from "../../src/calculation-types";
import type { PanelState } from "../../src/client";
import type { FinanceFields } from "../pages/finance/types";
import type { MarketingFields } from "../pages/marketing/types";

export type RiskFields = {
  risks: {
    id: string;
    name: string;
    p: Numeric;
    i: Numeric;
    own: string;
    mit: string;
    status: string;
    prio: boolean;
  }[];
  pend: {
    id: string;
    t: string;
    crit: string;
    resp: string;
    due: string;
    status: string;
    notes: string;
  }[];
};
export type AlertFields = CashFlowFields &
  RiskFields &
  Pick<PanelCalculations, "lots" | "cats"> &
  Pick<FinanceFields, "fees"> &
  Pick<MarketingFields, "traffic"> & {
    meta: PanelState["meta"] & {
      profitGoal: Numeric;
      foodLimit: Numeric;
      physLimit: Numeric;
      extraStatus: string;
      pracCap: Numeric;
    };
    sp: { model: string };
  };
export type AlertMetrics = Pick<
  Metrics,
  | "O"
  | "profit"
  | "be"
  | "lotsQ"
  | "soldWs"
  | "resvWs"
  | "lotStat"
  | "soldPr"
  | "resvPr"
  | "prQ"
  | "spPlan"
  | "spC"
  | "costs"
>;
import { N, lotQ, sum, SPWON } from "../../src/calculations";
import { brd, brl, pct } from "./format";
import { cashFlow } from "./cash-flow";

function alerts(S: AlertFields, P: AlertMetrics, cf = cashFlow(S, P)) {
  const a: [string, string][] = [],
    goal = N(S.meta.profitGoal),
    O = P.O;
  if (S.meta.dateStatus !== "Confirmada")
    a.push([
      "bad",
      "Datas oficiais pendentes: workshop " +
        brd(S.meta.dateWs) +
        " e prático " +
        brd(S.meta.datePr) +
        ". A ficha de contratação indicava 04/04/2027. Validar antes do lançamento.",
    ]);
  if (S.meta.ronanStatus !== "Contrato assinado")
    a.push([
      "bad",
      "Contratação de Ronan Mendes: " +
        S.meta.ronanStatus.toLowerCase() +
        ". O anúncio de 31/12 depende da formalização.",
    ]);
  if (P.profit < goal)
    a.push([
      "bad",
      "Lucro projetado de " +
        brl(P.profit) +
        " abaixo da meta de " +
        brl(goal) +
        ". Faltam " +
        brl(goal - P.profit) +
        ".",
    ]);
  if (P.profit < 0)
    a.push([
      "bad",
      "O plano atual não cobre os custos. Receita bruta necessária para o equilíbrio: " +
        brl(P.be) +
        ".",
    ]);
  if (O.overPhys)
    a.push([
      "bad",
      "Ocupação planejada de " +
        O.phys +
        " pessoas acima do limite físico de " +
        S.meta.physLimit +
        ".",
    ]);
  if (P.lotsQ > O.commercial)
    a.push([
      "bad",
      "Os lotes somam " +
        P.lotsQ +
        " ingressos, acima das " +
        O.commercial +
        " vagas comercializáveis (limite " +
        S.meta.physLimit +
        " − " +
        O.nonPay +
        " não pagantes).",
    ]);
  if (O.excess > 0)
    a.push([
      "warn",
      "Alimentação: " +
        O.food +
        " pessoas para uma franquia de " +
        S.meta.foodLimit +
        ". Custo estimado de excedentes: " +
        brl(O.excessCost) +
        (S.meta.extraStatus !== "Confirmado" ? " (valor por pessoa pendente de validação)" : "") +
        ".",
    ]);
  if (P.soldWs + P.resvWs > O.commercial)
    a.push([
      "bad",
      "Vendas e reservas (" +
        (P.soldWs + P.resvWs) +
        ") passam das " +
        O.commercial +
        " vagas comercializáveis.",
    ]);
  S.lots.forEach((l, i) => {
    const s = P.lotStat[i];
    if (s && s.avail < 0)
      a.push([
        "bad",
        "O lote " +
          l.name +
          " tem " +
          (s.sold + s.resv) +
          " vendas e reservas para " +
          lotQ(S, l) +
          " vagas.",
      ]);
  });
  if (P.soldPr + P.resvPr > N(S.meta.pracCap))
    a.push([
      "bad",
      "O prático tem " +
        (P.soldPr + P.resvPr) +
        " vendas e reservas para " +
        S.meta.pracCap +
        " vagas.",
    ]);
  if (P.prQ > N(S.meta.pracCap))
    a.push([
      "warn",
      "As turmas do prático somam " +
        P.prQ +
        " vagas, acima da capacidade de " +
        S.meta.pracCap +
        ". Segunda turma depende de validação e renegociação.",
    ]);
  if (S.fees.mode === "consolidado" && !S.fees.validated)
    a.push([
      "warn",
      "Provisão de " +
        pct(N(S.fees.total)) +
        " para taxas e impostos é ilustrativa e não foi validada.",
    ]);
  if (S.sp.model !== "Aprovado")
    a.push([
      "warn",
      "Modelo de patrocínio (" +
        brl(P.spPlan) +
        ") ainda é " +
        S.sp.model.toLowerCase() +
        ". Contratado até agora: " +
        brl(P.spC) +
        ".",
    ]);
  const tr = S.costs.find((c) => c.id === "trafego"),
    tm = sum(S.traffic.months, (m) => N(m.cap) + N(m.rem));
  if (tr && tm !== N(tr.contr ?? tr.orc))
    a.push([
      "warn",
      "O plano de mídia soma " +
        brl(tm) +
        " e o orçamento de tráfego é " +
        brl(N(tr.contr ?? tr.orc)) +
        ".",
    ]);
  const ex: Record<string, number> = Object.create(null);
  S.sp.leads
    .filter((l) => SPWON.includes(l.stage) && l.excl)
    .forEach((l) => {
      ex[l.excl] = (ex[l.excl] || 0) + 1;
    });
  Object.entries(ex)
    .filter(([, n]) => n > 1)
    .forEach(([k, n]) =>
      a.push([
        "bad",
        "Exclusividade em conflito: " + n + " patrocinadores fechados na categoria " + k + ".",
      ]),
    );
  S.sp.leads
    .filter(
      (l) =>
        l.stage !== "Perdido" &&
        /cosm[eé]t|pomada|shampoo|software|sistema de gest|agendamento/i.test(
          (l.seg || "") + " " + (l.excl || ""),
        ),
    )
    .forEach((l) =>
      a.push([
        "warn",
        "Patrocinador " +
          l.name +
          " pode conflitar com território protegido (Falcon Men's Care ou BarbSuite).",
      ]),
    );
  if (cf.need > 0)
    a.push([
      "bad",
      "Fluxo de caixa: saldo acumulado negativo em " +
        cf.worst +
        ". Necessidade de capital de giro: " +
        brl(cf.need) +
        ".",
    ]);
  S.pend
    .filter((p) => p.status !== "Resolvida" && p.crit === "Crítica")
    .forEach((p) => {
      if (!/datas oficiais|contrato de Ronan/i.test(p.t))
        a.push([
          "bad",
          "Pendência crítica: " + p.t + (p.due ? " (prazo " + brd(p.due) + ")" : "") + ".",
        ]);
    });
  S.risks
    .filter((r) => r.status !== "Mitigado" && N(r.p) * N(r.i) >= 16)
    .forEach((r) => a.push(["warn", "Risco alto: " + r.name + " (" + r.p + " × " + r.i + ")."]));
  return a;
}
export { alerts };
