import type { Numeric } from "../../src/calculation-types";

export interface Simulation {
  tickets: Numeric;
  court: Numeric;
  staff: Numeric;
  nSp: Numeric;
  tk: Numeric;
  limit: Numeric;
  extraCost: Numeric;
  ticket: Numeric;
  prac: Numeric;
  pPrac: Numeric;
  quota: Numeric;
  fee: Numeric;
  disc: Numeric;
  fixed: Numeric;
  traffic: Numeric;
  varPer: Numeric;
  goal: Numeric;
}
type SimulationPreset = [label: string, values: Partial<Simulation>];

import { N } from "../../src/calculations";

const PRESETS: Record<string, SimulationPreset> = {
  conservador: ["Conservador", { tickets: 60, ticket: 500, prac: 6, nSp: 4, quota: 2000 }],
  base: ["Base", { tickets: 78, ticket: 550, prac: 12, nSp: 7, quota: 2000 }],
  lotacao: ["Lotação comercial", { tickets: 100, ticket: 550, prac: 12, nSp: 7, quota: 2000 }],
  estrategico: ["Estratégico", { tickets: 100, ticket: 575, prac: 12, nSp: 7, quota: 24000 / 7 }],
};
function simRun(m: Simulation, over?: Partial<Simulation>) {
  const x = { ...m, ...(over || {}) };
  const people = N(x.tickets) + N(x.court) + N(x.staff) + N(x.nSp) * N(x.tk),
    excess = Math.max(0, people - N(x.limit)),
    exCost = excess * N(x.extraCost);
  const tRev = N(x.tickets) * N(x.ticket),
    prRev = N(x.prac) * N(x.pPrac),
    spRev = N(x.nSp) * N(x.quota),
    gross = tRev + prRev + spRev;
  const f = N(x.fee) / 100,
    fees = Math.max(0, gross - N(x.disc)) * f,
    net = gross - N(x.disc) - fees;
  const costs = N(x.fixed) + N(x.traffic) + N(x.varPer) * people + exCost,
    profit = net - costs;
  return {
    x,
    people,
    excess,
    exCost,
    tRev,
    prRev,
    spRev,
    gross,
    fees,
    net,
    costs,
    profit,
    margin: gross ? (profit / gross) * 100 : null,
    roi: costs ? (profit / costs) * 100 : null,
    f,
  };
}
function simFull(m: Simulation) {
  const r = simRun(m),
    f = r.f,
    g = N(m.goal);
  const be = f < 1 ? r.costs / (1 - f) + N(m.disc) * 1 : null,
    need = f < 1 ? (r.costs + g) / (1 - f) + N(m.disc) : null;
  const minT = (t: number) => {
    for (let n = 0; n <= 400; n++) {
      if (simRun(m, { tickets: n }).profit >= t) return n;
    }
    return null;
  };
  const noCourt = simRun(m, { court: 0 });
  return {
    ...r,
    be,
    need,
    gap: need != null ? need - r.gross : null,
    minGoal: minT(g),
    minBe: minT(0),
    spNeed: need != null ? Math.max(0, need - r.gross) : null,
    courtInc: r.costs - noCourt.costs,
    courtOpp: N(m.court) * N(m.ticket),
  };
}
export { PRESETS, simRun, simFull };
