import { describe, expect, test } from "bun:test";
import { applyChanges, diff, stateSchema } from "../src/domain";
import { panelSchema } from "../src/panel-schema";
const base = {
  meta: { name: "Teste" },
  lots: [],
  costs: [],
  crm: [
    { id: "a", v: 0 },
    { id: "b", v: 1 },
  ],
  hist: {},
};
describe("alterações concorrentes", () => {
  test("mescla registros independentes e preserva zero", () => {
    const a = structuredClone(base),
      b = structuredClone(base);
    a.crm[0]!.v = 2;
    b.crm[1]!.v = 3;
    const first = applyChanges(base, diff(base, a));
    const second = applyChanges(first.state, diff(base, b));
    expect(second.conflicts).toEqual([]);
    expect(second.state.crm).toEqual([
      { id: "a", v: 2 },
      { id: "b", v: 3 },
    ]);
  });
  test("rejeita edição após exclusão e ignora histórico derivado", () => {
    const a = structuredClone(base),
      b = structuredClone(base);
    a.crm.splice(0, 1);
    b.crm[0]!.v = 4;
    b.hist = { hoje: 5 };
    expect(
      applyChanges(applyChanges(base, diff(base, a)).state, diff(base, b))
        .conflicts,
    ).toEqual(["crm/a"]);
  });
  test("valida formato e valores", () => {
    expect(stateSchema.safeParse(base).success).toBe(true);
    expect(
      stateSchema.safeParse({ meta: {}, lots: [], costs: [], x: NaN }).success,
    ).toBe(false);
  });
});

test("painel v2 exige estrutura e valida referências sem descartar campos", () => {
  const lists =
    "cats lots prac costs crm cash tasks amb otherRev mkt channels creatives posts intel risks suppliers contracts kpis weekly team roles frentes phases funnels spProfiles bsq scens bsLeads ops pend decisions bowtie".split(
      " ",
    );
  const panel: Record<string, any> = Object.fromEntries(
    lists.map((k) => [k, []]),
  );
  Object.assign(panel, {
    v: 2,
    meta: {
      name: "Teste",
      ronanStatus: "Confirmado",
      dateWs: "",
      datePr: "",
      status: "Planejamento",
      local: "",
    },
    menu: [{ id: "crm", label: "CRM", hidden: false }],
    ambCfg: {},
    sim: {},
    interviews: {},
    raci: {},
    checkout: {},
    vastoAlt: {},
    pracInfo: {},
    hist: {},
    sp: { quotas: [], alt: [], leads: [], territories: [] },
    occ: { cats: [] },
    fees: { methods: [], src: { ws: {}, pr: {}, sp: {}, ot: {} } },
    traffic: { months: [], sim: {} },
    bs: { kpis: [] },
    strategy: { chain: [], objectives: [], products: [] },
    bsText: { fin: [], funnel: [], creat: [], post: [] },
    eco: { brands: [], opps: [], logic: [] },
    extra: { preservado: 0 },
  });
  panel.cats.push({ id: "c", name: "Ingresso" });
  panel.lots.push({ id: "l", name: "Lote", q: { c: 0 }, p: { c: null } });
  panel.costs.push({ id: "custo", orc: 0, contr: null, pago: 0 });
  panel.cash.push({ id: "caixa", ref: "custo", v: 0 });
  expect(panelSchema.parse(panel)).toEqual(panel);
  expect(stateSchema.safeParse(panel).success).toBe(true);
  const invalid = structuredClone(panel);
  invalid.cash[0].ref = "ausente";
  expect(stateSchema.safeParse(invalid).success).toBe(false);
  invalid.cash[0].ref = "custo";
  invalid.lots[0].q = {};
  expect(stateSchema.safeParse(invalid).success).toBe(false);
  expect(panelSchema.safeParse({ ...panel, v: 1 }).success).toBe(false);
});

test("leads aninhados permitem edições independentes e detectam exclusão e reordenação", () => {
  const original = {
    sp: {
      leads: [
        { id: "a", value: 0 },
        { id: "b", value: 0 },
      ],
      quotas: [],
    },
  };
  const a = structuredClone(original),
    b = structuredClone(original);
  a.sp.leads[0]!.value = 1;
  b.sp.leads[1]!.value = 2;
  const merged = applyChanges(
    applyChanges(original, diff(original, a)).state,
    diff(original, b),
  );
  expect(merged.conflicts).toEqual([]);
  expect(
    (merged.state.sp as typeof original.sp).leads.map((lead) => lead.value),
  ).toEqual([1, 2]);
  const removed = structuredClone(original);
  removed.sp.leads.shift();
  expect(
    applyChanges(
      applyChanges(original, diff(original, removed)).state,
      diff(original, a),
    ).conflicts,
  ).toEqual(["sp/leads/a"]);
  const reordered = structuredClone(original);
  reordered.sp.leads.reverse();
  expect(
    applyChanges(
      applyChanges(original, diff(original, a)).state,
      diff(original, reordered),
    ).conflicts,
  ).toEqual(["sp/leads"]);
});
