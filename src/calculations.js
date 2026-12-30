const N = (v) => (v === "" || v == null || isNaN(+v) ? 0 : +v);
const sum = (a, f) => a.reduce((t, x) => t + N(f(x)), 0);
const pD = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const today = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};
const CONF = [
  "Venda confirmada",
  "Comparecimento",
  "Pós-evento",
  "Nova oportunidade",
];
const SPWON = ["Fechado", "Acompanhamento de entrega", "Pós-evento"];
const BCOMMIT = [
  "Valor negociado confirmado",
  "Contratado",
  "Pago parcialmente",
  "Pago",
];
const isWs = (r) => r.prod === "Workshop" || r.prod === "Workshop + prático",
  isPr = (r) => r.prod === "Prático" || r.prod === "Workshop + prático";

function occCalc(S, ctx) {
  const A = ctx.ambC,
    spPlan = sum(S.sp.quotas, (q) => N(q.q) * N(q.tk ?? 1)),
    spWon =
      S.sp.leads.filter((l) => SPWON.includes(l.stage)).length *
      N((S.sp.quotas[0] || {}).tk ?? 1);
  const courtBy = (c) =>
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
function ambCalc(S) {
  const cfg = S.ambCfg;
  const L = S.amb.map((a) => {
    const mine = S.crm.filter((r) => a.name && r.amb === a.name),
      conf = mine.filter(
        (r) => CONF.includes(r.stage) && r.prod !== "Cortesia",
      );
    const sales = sum(conf.filter(isWs), (r) => N(r.qty) || 1),
      gross = sum(conf, (r) => (N(r.qty) || 1) * (N(r.vWs) + N(r.vPr))),
      disc = sum(conf, (r) => r.disc);
    const leads = Math.max(N(a.leads), mine.length);
    return {
      ...a,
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
function feeRates(S) {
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
  const o = {};
  ["ws", "pr", "sp", "ot"].forEach((k) => {
    o[k] = { imp: N(f.src[k].imp) / 100, tax: N(f.src[k].tax) / 100 };
  });
  return o;
}
function compute(S) {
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
  /* CRM */
  const q = (r) => N(r.qty) || 1,
    live = S.crm.filter((r) => r.stage !== "Cancelado"),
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
  /* patrocínio */
  const fin = S.sp.leads.filter((l) => l.type !== "Permuta"),
    won = fin.filter((l) => SPWON.includes(l.stage));
  const spC = sum(won, (l) => l.contr),
    spR = sum(fin, (l) => l.recv),
    spPerm = sum(
      S.sp.leads.filter(
        (l) => SPWON.includes(l.stage) && l.type !== "Dinheiro",
      ),
      (l) => l.permuta,
    );
  const spOpen = fin.filter(
      (l) =>
        !SPWON.includes(l.stage) && !["Perdido", "Mapeado"].includes(l.stage),
    ),
    lv = (l) => N(l.neg) || N(l.prop);
  const spNeg = sum(spOpen, lv),
    spW = sum(spOpen, (l) => (lv(l) * N(l.prob)) / 100),
    spPlan = sum(S.sp.quotas, (x) => N(x.q) * N(x.v));
  /* outras receitas */
  const otPlan = sum(S.otherRev, (x) => x.v),
    otR = sum(S.otherRev, (x) => x.recv);
  /* embaixadores e ocupação */
  const AM = ambCalc(S);
  const O = occCalc(S, { ambC: AM.contemplated, lotsQ, soldWs, resvWs });
  /* custos */
  const costs = S.costs.map((c) => ({
    ...c,
    val:
      c.status === "Cancelado"
        ? 0
        : c.contr != null && c.contr !== ""
          ? N(c.contr)
          : N(c.orc),
    permuta: 0,
  }));
  S.sp.leads
    .filter(
      (l) =>
        l.type !== "Dinheiro" &&
        SPWON.includes(l.stage) &&
        l.costId &&
        N(l.saving) > 0,
    )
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
      S.cash.filter(
        (x) => x.ref === c.id && x.type === "Saída" && x.st === "Realizado",
      ),
      (x) => x.v,
    );
    c.pago = Math.max(N(c.pago), lk) || c.pago;
    c.saldo = Math.max(0, c.val - N(c.pago));
  });
  const excessLine = O.excessCost;
  const byType = (t) =>
    sum(
      costs.filter((c) => c.tipo === t),
      (c) => c.val,
    ) + (t === "Custo variável" ? excessLine : 0);
  const costTot = sum(costs, (c) => c.val) + excessLine,
    cC = sum(
      costs.filter((c) => BCOMMIT.includes(c.status) || N(c.pago) > 0),
      (c) => c.val,
    ),
    cP = sum(costs, (c) => c.pago),
    orcTot = sum(S.costs, (c) => c.orc);
  /* DRE projetada */
  const R = feeRates(S);
  const dre = (g, disc, ref) => {
    const base = {
      ws: Math.max(0, g.ws - disc - ref),
      pr: g.pr,
      sp: g.sp,
      ot: g.ot,
    };
    const imp = sum(Object.keys(base), (k) => base[k] * R[k].imp),
      tax = sum(Object.keys(base), (k) => base[k] * R[k].tax);
    const gross = g.ws + g.pr + g.sp + g.ot,
      net = gross - disc - ref - imp - tax;
    return { g, gross, disc, ref, imp, tax, net };
  };
  const plan = dre(
    { ws: lotsRev, pr: prRev, sp: spPlan, ot: otPlan },
    lotsDisc,
    0,
  );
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
    sponNeed =
      need != null ? Math.max(0, need - lotsRev - prRev - otPlan) : null;
  const realProfit = real0.net - cC;
  const ds = S.meta.dateStatus === "Confirmada" ? pD(S.meta.dateWs) : null,
    days = ds ? Math.round((ds - today()) / 864e5) : null;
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
const lotQ = (S, l) => sum(S.cats, (c) => l.q && l.q[c.id]);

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
  lotQ,
};
