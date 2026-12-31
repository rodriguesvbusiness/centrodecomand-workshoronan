import { BCOMMIT, dreCostTotals } from "./dre";
import type { PanelCalculations, Lot, CrmRecord, OccContext, Numeric } from "./calculation-types";
const N = (v: Numeric | undefined) => (v === "" || v == null || isNaN(+v) ? 0 : +v);
const sum = <T>(a: readonly T[], f: (value: T) => Numeric | undefined) =>
  a.reduce((t, x) => t + N(f(x)), 0);
const pD = (s: string | null | undefined) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const today = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};
const CONF = ["Venda confirmada", "Comparecimento", "Pós-evento", "Nova oportunidade"];
const SPWON = ["Fechado", "Acompanhamento de entrega", "Pós-evento"];
const isWs = (r: CrmRecord) => r.prod === "Workshop" || r.prod === "Workshop + prático",
  isPr = (r: CrmRecord) => r.prod === "Prático" || r.prod === "Workshop + prático";

function occCalc(S: Pick<PanelCalculations, "sp" | "crm" | "occ" | "meta">, ctx: OccContext) {
  const A = ctx.ambC,
    spPlan = sum(S.sp.quotas, (q) => N(q.q) * N(q.tk ?? 1)),
    spWon =
      S.sp.leads.filter((l) => SPWON.includes(l.stage)).length * N((S.sp.quotas[0] || {}).tk ?? 1);
  const courtBy = (c: PanelCalculations["occ"]["cats"][number]) =>
    sum(
      S.crm.filter(
        (r) =>
          r.prod === "Cortesia" &&
          CONF.includes(r.stage) &&
          ((r.occCat || "conv") === c.id || r.occCat === c.name),
      ),
      (r) => N(r.qty) || 1,
    );
  const rows = S.occ.cats.map((c) => {
    let auto = null,
      val;
    if (c.kind === "pay") {
      auto = Math.max(ctx.lotsQ, ctx.soldWs + ctx.resvWs);
      val = auto;
    } else if (c.kind === "sp") {
      auto = Math.max(spPlan, spWon);
      val = auto + N(c.qty);
    } else if (c.kind === "amb") {
      auto = Math.max(A, courtBy(c));
      val = auto + N(c.qty);
    } else val = N(c.qty) + courtBy(c);
    return { ...c, auto, val };
  });
  const ov = N(S.occ.overlap);
  const phys =
      sum(
        rows.filter((r) => r.phys),
        (r) => r.val,
      ) - ov,
    food =
      sum(
        rows.filter((r) => r.food),
        (r) => r.val,
      ) - ov;
  const nonPay =
    sum(
      rows.filter((r) => r.phys && r.kind !== "pay"),
      (r) => r.val,
    ) - ov;
  const commercial = Math.max(0, N(S.meta.physLimit) - nonPay);
  const excess = Math.max(0, food - N(S.meta.foodLimit)),
    billable = sum(
      rows.filter((r) => r.food && r.charge && !r.exempt),
      (r) => r.val,
    );
  const excessBill = Math.min(excess, Math.max(0, billable - ov)),
    excessCost = excessBill * N(S.meta.extraCost);
  const court = sum(
    S.crm.filter((r) => r.prod === "Cortesia" && CONF.includes(r.stage)),
    (r) => N(r.qty) || 1,
  );
  return {
    rows,
    phys,
    food,
    nonPay,
    commercial,
    excess,
    excessBill,
    excessCost,
    overPhys: phys > N(S.meta.physLimit),
    remaining: commercial - ctx.soldWs - ctx.resvWs,
    court,
    courtTot: court + A,
  };
}
function ambCalc(S: Pick<PanelCalculations, "ambCfg" | "amb" | "crm">) {
  const cfg = S.ambCfg;
  const L = S.amb.map((a) => {
    const mine = S.crm.filter((r) => a.name && r.amb === a.name),
      conf = mine.filter((r) => CONF.includes(r.stage) && r.prod !== "Cortesia");
    const sales = sum(conf.filter(isWs), (r) => N(r.qty) || 1),
      gross = sum(conf, (r) => (N(r.qty) || 1) * (N(r.vWs) + N(r.vPr))),
      disc = sum(conf, (r) => r.disc);
    const leads = Math.max(N(a.leads), mine.length);
    return {
      ...a,
      pos: 0,
      sales,
      gross,
      disc,
      net: gross - disc,
      leads,
      conv: leads ? (sales / leads) * 100 : null,
      ok: sales >= N(cfg.min),
    };
  });
  const rank = [...L].sort((a, b) => b.sales - a.sales || b.net - a.net);
  rank.forEach((a, i) => (a.pos = i + 1));
  const contemplated = Math.min(
    L.filter((a) => a.ok).length,
    cfg.maxCourt == null || cfg.maxCourt === "" ? Infinity : N(cfg.maxCourt),
  );
  return { L: rank, contemplated };
}
function feeRates(S: Pick<PanelCalculations, "fees" | "meta">) {
  const f = S.fees;
  if (f.mode === "consolidado") {
    const r = N(f.total) / 100;
    return {
      ws: { imp: 0, tax: r },
      pr: { imp: 0, tax: r },
      sp: { imp: 0, tax: S.meta.feeOnSponsor ? r : 0 },
      ot: { imp: 0, tax: r },
    };
  }
  const o = {} as Record<"ws" | "pr" | "sp" | "ot", { imp: number; tax: number }>;
  (["ws", "pr", "sp", "ot"] as const).forEach((k) => {
    o[k] = { imp: N(f.src[k].imp) / 100, tax: N(f.src[k].tax) / 100 };
  });
  return o;
}
function calculateTickets(S: Pick<PanelCalculations, "cats" | "lots" | "prac">) {
  const catP = S.cats.map((c) => {
    const q = sum(S.lots, (l) => l.q && l.q[c.id]),
      rev = sum(S.lots, (l) => N(l.q && l.q[c.id]) * N(l.p && l.p[c.id]));
    return { id: c.id, name: c.name, q, rev, avg: q ? rev / q : 0 };
  });
  const lotsQ = sum(catP, (x) => x.q),
    lotsRev = sum(catP, (x) => x.rev),
    lotsDisc = sum(S.lots, (l) => lotQ(S, l) * N(l.disc));
  const prQ = sum(S.prac, (l) => l.q),
    prRev = sum(S.prac, (l) => N(l.q) * N(l.p));
  return { catP, lotsQ, lotsRev, lotsDisc, prQ, prRev };
}
function calculateCrm(S: Pick<PanelCalculations, "crm" | "cats" | "lots">) {
  /* CRM */
  const q = (r: CrmRecord) => N(r.qty) || 1,
    conf = S.crm.filter((r) => CONF.includes(r.stage)),
    pend = S.crm.filter((r) => r.stage === "Pagamento pendente");
  const paidC = conf.filter((r) => r.prod !== "Cortesia");
  const soldWs = sum(paidC.filter(isWs), q),
    soldPr = sum(paidC.filter(isPr), q),
    resvWs = sum(pend.filter(isWs), q),
    resvPr = sum(pend.filter(isPr), q);
  const gWs = sum(paidC, (r) => q(r) * N(r.vWs)),
    gPr = sum(paidC, (r) => q(r) * N(r.vPr)),
    cDisc = sum(paidC, (r) => r.disc),
    cRef = sum(paidC, (r) => r.refund),
    cPaid = sum(paidC, (r) => r.paid);
  const both = sum(
    paidC.filter((r) => r.prod === "Workshop + prático"),
    q,
  );
  /* lote: vendidos e reservas */
  const lotStat = S.lots.map((l) => {
    const m = paidC.filter((r) => isWs(r) && r.lot === l.name),
      rs = pend.filter((r) => isWs(r) && r.lot === l.name),
      sold = sum(m, q),
      resv = sum(rs, q),
      rev = sum(m, (r) => q(r) * N(r.vWs) - N(r.disc));
    return {
      id: l.id,
      sold,
      resv,
      rev,
      avail: lotQ(S, l) - sold - resv,
      eff: sold ? rev / sold : null,
    };
  });
  return { paidC, soldWs, soldPr, resvWs, resvPr, gWs, gPr, cDisc, cRef, cPaid, both, lotStat };
}
function calculateSponsors(S: Pick<PanelCalculations, "sp" | "otherRev">) {
  /* patrocínio */
  const fin = S.sp.leads.filter((l) => l.type !== "Permuta"),
    won = fin.filter((l) => SPWON.includes(l.stage));
  const spC = sum(won, (l) => l.contr),
    spR = sum(fin, (l) => l.recv),
    spPerm = sum(
      S.sp.leads.filter((l) => SPWON.includes(l.stage) && l.type !== "Dinheiro"),
      (l) => l.permuta,
    );
  const spOpen = fin.filter(
      (l) => !SPWON.includes(l.stage) && !["Perdido", "Mapeado"].includes(l.stage),
    ),
    lv = (l: PanelCalculations["sp"]["leads"][number]) => N(l.neg) || N(l.prop);
  const spNeg = sum(spOpen, lv),
    spW = sum(spOpen, (l) => (lv(l) * N(l.prob)) / 100),
    spPlan = sum(S.sp.quotas, (x) => N(x.q) * N(x.v));
  /* outras receitas */
  const otPlan = sum(S.otherRev, (x) => x.v),
    otR = sum(S.otherRev, (x) => x.recv);
  return { spC, spR, spPerm, spNeg, spW, spPlan, otPlan, otR };
}
function calculateCosts(S: Pick<PanelCalculations, "costs" | "sp" | "cash">, excessLine: number) {
  /* custos */
  const costs = S.costs.map((c) => ({
    ...c,
    val: c.status === "Cancelado" ? 0 : c.contr != null && c.contr !== "" ? N(c.contr) : N(c.orc),
    permuta: 0,
    saldo: 0,
  }));
  S.sp.leads
    .filter((l) => l.type !== "Dinheiro" && SPWON.includes(l.stage) && l.costId && N(l.saving) > 0)
    .forEach((l) => {
      const c = costs.find((c) => c.id === l.costId);
      if (c) {
        const s = Math.min(N(l.saving), c.val);
        c.permuta += s;
        c.val -= s;
      }
    });
  costs.forEach((c) => {
    const lk = sum(
      S.cash.filter((x) => x.ref === c.id && x.type === "Saída" && x.st === "Realizado"),
      (x) => x.v,
    );
    c.pago = Math.max(N(c.pago), lk) || c.pago;
    c.saldo = Math.max(0, c.val - N(c.pago));
  });
  const costTotals = dreCostTotals(costs, excessLine);
  const byType = costTotals.projected;
  const costTot = sum(costs, (c) => c.val) + excessLine,
    cC = costTotals.realizedTotal,
    cP = sum(costs, (c) => c.pago),
    orcTot = sum(S.costs, (c) => c.orc);
  return { costs, byType, costTotals, costTot, cC, cP, orcTot };
}
function calculateMarketing(
  S: Pick<PanelCalculations, "tasks" | "mkt" | "crm">,
  ctx: {
    paidC: CrmRecord[];
    costs: ReturnType<typeof calculateCosts>["costs"];
    soldWs: number;
    soldPr: number;
    both: number;
    cDisc: number;
  },
) {
  const { paidC, costs, soldWs, soldPr, both, cDisc } = ctx;
  const q = (r: CrmRecord) => N(r.qty) || 1;
  /* tarefas */
  const tDone = S.tasks.filter((t) => t.status === "Concluído").length;
  /* marketing */
  const mk = S.mkt,
    inv = sum(mk, (x) => x.inv),
    mSales = sum(mk, (x) => x.sales),
    mRev = sum(mk, (x) => x.rev);
  const crmLeads = S.crm.filter((r) => r.prod !== "Cortesia").length,
    convRate = crmLeads ? (sum(paidC, q) / crmLeads) * 100 : null;
  const commExp = sum(
      costs.filter((c) => c.tipo === "Despesa comercial"),
      (c) => N(c.pago),
    ),
    cacMedia = mSales ? inv / mSales : null,
    soldAll = soldWs + soldPr - both;
  const cacTot = soldAll ? (Math.max(inv, commExp) + cDisc) / soldAll : null,
    roas = inv ? mRev / inv : null;
  return { tDone, inv, mSales, mRev, crmLeads, convRate, cacMedia, cacTot, roas };
}
function calculateFinance(
  S: Pick<PanelCalculations, "fees" | "meta">,
  ctx: Pick<ReturnType<typeof calculateTickets>, "lotsRev" | "prRev" | "lotsDisc"> &
    Pick<ReturnType<typeof calculateCrm>, "paidC" | "gWs" | "gPr" | "cDisc" | "cRef"> &
    Pick<ReturnType<typeof calculateSponsors>, "spPlan" | "spC" | "otPlan" | "otR"> &
    Pick<ReturnType<typeof calculateCosts>, "costTot" | "cC">,
) {
  const {
    lotsRev,
    prRev,
    lotsDisc,
    paidC,
    gWs,
    gPr,
    cDisc,
    cRef,
    spPlan,
    spC,
    otPlan,
    otR,
    costTot,
    cC,
  } = ctx;
  const q = (r: CrmRecord) => N(r.qty) || 1;
  /* DRE projetada */
  const R = feeRates(S);
  const dre = (g: Record<"ws" | "pr" | "sp" | "ot", number>, disc: number, ref: number) => {
    const base = {
      ws: Math.max(0, g.ws - disc - ref),
      pr: g.pr,
      sp: g.sp,
      ot: g.ot,
    };
    const imp = sum(["ws", "pr", "sp", "ot"] as const, (k) => base[k] * R[k].imp),
      tax = sum(["ws", "pr", "sp", "ot"] as const, (k) => base[k] * R[k].tax);
    const gross = g.ws + g.pr + g.sp + g.ot,
      net = gross - disc - ref - imp - tax;
    return { g, gross, disc, ref, imp, tax, net };
  };
  const plan = dre({ ws: lotsRev, pr: prRev, sp: spPlan, ot: otPlan }, lotsDisc, 0);
  /* realizado: métodos de pagamento substituem a taxa da fonte no modo detalhado */
  const real0 = dre({ ws: gWs, pr: gPr, sp: spC, ot: otR }, cDisc, cRef);
  if (S.fees.mode === "detalhado") {
    let adj = 0;
    paidC.forEach((r) => {
      const m = S.fees.methods.find((x) => x.name === r.forma);
      if (m && m.rate != null && m.rate !== "") {
        const v = q(r) * (N(r.vWs) + N(r.vPr)) - N(r.disc) - N(r.refund),
          src =
            (q(r) * N(r.vWs) * R.ws.tax + q(r) * N(r.vPr) * R.pr.tax) *
            (v / Math.max(1, q(r) * (N(r.vWs) + N(r.vPr))));
        adj += (v * N(m.rate)) / 100 - src;
      }
    });
    real0.tax += adj;
    real0.net -= adj;
  }
  const profit = plan.net - costTot,
    margin = plan.gross ? (profit / plan.gross) * 100 : null;
  const fr = plan.gross ? (plan.disc + plan.imp + plan.tax) / plan.gross : 0;
  const be = fr < 1 ? costTot / (1 - fr) : null,
    need = fr < 1 ? (costTot + N(S.meta.profitGoal)) / (1 - fr) : null,
    sponNeed = need != null ? Math.max(0, need - lotsRev - prRev - otPlan) : null;
  const realProfit = real0.net - cC;
  return { R, plan, real: real0, profit, margin, fr, be, need, sponNeed, realProfit };
}
export function eventDays(meta: Pick<PanelCalculations["meta"], "dateStatus" | "dateWs">) {
  const date = meta.dateStatus === "Confirmada" ? pD(meta.dateWs) : null;
  return date ? Math.round((date.getTime() - today().getTime()) / 864e5) : null;
}
function compute(input: unknown) {
  const S = input as PanelCalculations;
  const { catP, lotsQ, lotsRev, lotsDisc, prQ, prRev } = calculateTickets(S);
  const { paidC, soldWs, soldPr, resvWs, resvPr, gWs, gPr, cDisc, cRef, cPaid, both, lotStat } =
    calculateCrm(S);
  const { spC, spR, spPerm, spNeg, spW, spPlan, otPlan, otR } = calculateSponsors(S);
  /* embaixadores e ocupação */
  const AM = ambCalc(S);
  const O = occCalc(S, { ambC: AM.contemplated, lotsQ, soldWs, resvWs });
  const excessLine = O.excessCost;
  const { costs, byType, costTotals, costTot, cC, cP, orcTot } = calculateCosts(S, excessLine);
  const {
    R,
    plan,
    real: real0,
    profit,
    margin,
    fr,
    be,
    need,
    sponNeed,
    realProfit,
  } = calculateFinance(S, {
    lotsRev,
    prRev,
    lotsDisc,
    paidC,
    gWs,
    gPr,
    cDisc,
    cRef,
    spPlan,
    spC,
    otPlan,
    otR,
    costTot,
    cC,
  });
  const days = eventDays(S.meta);
  const { tDone, inv, mSales, mRev, crmLeads, convRate, cacMedia, cacTot, roas } =
    calculateMarketing(S, { paidC, costs, soldWs, soldPr, both, cDisc });
  return {
    catP,
    lotsQ,
    lotsRev,
    lotsDisc,
    wsQ: lotsQ,
    wsRev: lotsRev,
    prQ,
    prRev,
    avgWs: lotsQ ? lotsRev / lotsQ : 0,
    avgPr: prQ ? prRev / prQ : 0,
    lotStat,
    soldWs,
    soldPr,
    resvWs,
    resvPr,
    both,
    gWs,
    gPr,
    cDisc,
    cRef,
    cPaid,
    salesNet: gWs + gPr - cDisc - cRef,
    spC,
    spR,
    spPerm,
    spNeg,
    spW,
    spPlan,
    spon: spPlan,
    otPlan,
    otR,
    AM,
    O,
    costs,
    costTot,
    excessLine,
    byType,
    costTotals,
    cC,
    cP,
    orcTot,
    R,
    plan,
    real: real0,
    rev: plan.gross,
    fees: plan.imp + plan.tax,
    profit,
    margin,
    fr,
    be,
    need,
    sponNeed,
    realProfit,
    realMargin: real0.gross ? (realProfit / real0.gross) * 100 : null,
    days,
    tDone,
    tTot: S.tasks.length,
    inv,
    mSales,
    mRev,
    crmLeads,
    convRate,
    cacMedia,
    cacTot,
    roas,
    sold: { Prático: soldPr },
  };
}
const lotQ = (S: Pick<PanelCalculations, "cats">, l: Lot) => sum(S.cats, (c) => l.q && l.q[c.id]);

export {
  N,
  sum,
  pD,
  today,
  CONF,
  SPWON,
  BCOMMIT,
  isWs,
  isPr,
  occCalc,
  ambCalc,
  feeRates,
  compute,
  calculateTickets,
  calculateCrm,
  calculateSponsors,
  calculateCosts,
  calculateMarketing,
  calculateFinance,
  lotQ,
};
