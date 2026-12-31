import {
  eventDays,
  N,
  sum,
  calculateTickets,
  calculateCrm,
  calculateSponsors,
  ambCalc,
  occCalc,
  calculateCosts,
  calculateFinance,
  calculateMarketing,
} from "./calculations";
import type { PanelCalculations } from "./calculation-types";
import { panelViews, type PanelRoute } from "./panel-views";

export { eventDays } from "./calculations";

/** Calculates only the groups declared for the view. Missing inputs are errors, never defaults. */
export function calculateViewMetrics(route: PanelRoute, state: Record<string, unknown>) {
  const view = panelViews[route];
  if (!view) throw new Error(`Unknown panel route: ${route}`);
  for (const key of view.fields)
    if (!Object.hasOwn(state, key)) throw new Error(`Missing panel field: ${key}`);
  const S = state as unknown as PanelCalculations;
  const days = eventDays(S.meta);
  if (view.metrics === "none") return { days };
  if (view.metrics === "sponsor") return { days, ...calculateSponsors(S) };
  if (view.metrics === "crm") {
    const crm = calculateCrm(S);
    const crmLeads = S.crm.filter((r) => r.prod !== "Cortesia").length;
    const convRate = crmLeads ? (sum(crm.paidC, (r) => N(r.qty) || 1) / crmLeads) * 100 : null;
    return { days, ...crm, crmLeads, convRate, salesNet: crm.gWs + crm.gPr - crm.cDisc - crm.cRef };
  }
  const tickets = calculateTickets(S);
  const crm = calculateCrm(S);
  const AM = ambCalc(S);
  const O = occCalc(S, {
    ambC: AM.contemplated,
    lotsQ: tickets.lotsQ,
    soldWs: crm.soldWs,
    resvWs: crm.resvWs,
  });
  if (view.metrics === "occupancy")
    return {
      days,
      ...tickets,
      ...crm,
      AM,
      O,
      avgWs: tickets.lotsQ ? tickets.lotsRev / tickets.lotsQ : 0,
      avgPr: tickets.prQ ? tickets.prRev / tickets.prQ : 0,
    };
  const sponsors = calculateSponsors(S);
  const costs = calculateCosts(S, O.excessCost);
  const finance = calculateFinance(S, { ...tickets, ...crm, ...sponsors, ...costs });
  const basic = {
    days,
    ...tickets,
    ...crm,
    ...sponsors,
    AM,
    O,
    ...costs,
    ...finance,
    wsQ: tickets.lotsQ,
    wsRev: tickets.lotsRev,
    avgWs: tickets.lotsQ ? tickets.lotsRev / tickets.lotsQ : 0,
    avgPr: tickets.prQ ? tickets.prRev / tickets.prQ : 0,
    salesNet: crm.gWs + crm.gPr - crm.cDisc - crm.cRef,
    spon: sponsors.spPlan,
    excessLine: O.excessCost,
    rev: finance.plan.gross,
    fees: finance.plan.imp + finance.plan.tax,
    realMargin: finance.real.gross ? (finance.realProfit / finance.real.gross) * 100 : null,
    sold: { Prático: crm.soldPr },
  };
  if (view.metrics === "finance") return basic;
  const marketing = calculateMarketing(S, { ...crm, costs: costs.costs });
  return { ...basic, ...marketing, tTot: S.tasks.length };
}
