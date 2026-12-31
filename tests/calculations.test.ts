import { expect, test } from "bun:test";
import { calculateTickets, calculateCrm, calculateCosts, compute } from "../src/calculations";
import type { PanelCalculations } from "../src/calculation-types";

function panel(): PanelCalculations {
  return {
    cats: [{ id: "a", name: "A" }],
    lots: [{ id: "l", name: "Lote", q: { a: 10 }, p: { a: 100 }, disc: 5 }],
    prac: [{ q: 2, p: 200 }],
    crm: [
      {
        prod: "Workshop",
        stage: "Venda confirmada",
        occCat: "",
        qty: 2,
        amb: "",
        vWs: 100,
        vPr: 0,
        disc: 10,
        refund: 0,
        paid: 100,
        lot: "Lote",
        forma: "",
      },
    ],
    sp: { quotas: [], leads: [] },
    occ: { cats: [], overlap: 0 },
    meta: {
      physLimit: 100,
      foodLimit: 100,
      extraCost: 0,
      profitGoal: 0,
      feeOnSponsor: false,
      dateStatus: "",
      dateWs: "",
    },
    ambCfg: { min: 1, maxCourt: 0 },
    amb: [],
    costs: [
      {
        id: "c",
        tipo: "Despesa operacional",
        status: "Estimativa",
        contr: null,
        orc: 100,
        pago: 25,
      },
    ],
    cash: [],
    otherRev: [],
    fees: {
      mode: "consolidado",
      total: 10,
      src: {
        ws: { imp: 0, tax: 0 },
        pr: { imp: 0, tax: 0 },
        sp: { imp: 0, tax: 0 },
        ot: { imp: 0, tax: 0 },
      },
      methods: [],
    },
    tasks: [],
    mkt: [],
  };
}

test("domínios de ingressos e CRM calculam quantidades, receitas e descontos", () => {
  const state = panel();
  expect(calculateTickets(state)).toMatchObject({
    lotsQ: 10,
    lotsRev: 1000,
    lotsDisc: 50,
    prQ: 2,
    prRev: 400,
  });
  expect(calculateCrm(state)).toMatchObject({
    soldWs: 2,
    gWs: 200,
    cDisc: 10,
    lotStat: [{ sold: 2, avail: 8, rev: 190 }],
  });
});

test("custos combinam pagamento vinculado e permuta sem mutar a entrada", () => {
  const state = panel();
  state.cash.push({ ref: "c", type: "Saída", st: "Realizado", v: 40 });
  state.sp.leads.push({
    type: "Permuta",
    stage: "Fechado",
    costId: "c",
    saving: 30,
    contr: 0,
    recv: 0,
    permuta: 0,
    neg: 0,
    prop: 0,
    prob: 0,
  });
  const result = calculateCosts(state, 10);
  expect(result.costs[0]).toMatchObject({ val: 70, permuta: 30, pago: 40, saldo: 30 });
  expect(result.costTot).toBe(80);
  expect(result.cC).toBe(70);
  expect(state.costs[0]?.pago).toBe(25);
});

test("DRE usa a mesma regra para linhas e lucros projetado e realizado", () => {
  const result = compute(panel());
  expect(result.plan.net).toBe(1215);
  expect(result.profit).toBe(1115);
  expect(result.real.net).toBe(171);
  expect(result.cC).toBe(100);
  expect(result.realProfit).toBe(71);
  expect(result.costTotals.realized("Despesa operacional")).toBe(100);
  expect(result.byType("Despesa operacional")).toBe(100);
});
