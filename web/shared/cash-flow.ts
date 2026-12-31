import type { Numeric } from "../../src/calculation-types";
import type { Metrics } from "./page";
import type { CrmEntry } from "../pages/models/crm";
import type { Lead } from "../pages/Sponsors";
import type { FinanceFields } from "../pages/finance/types";

type CashEntry = {
  id: string;
  date: string;
  desc: string;
  kind: string;
  ref: string;
  type: string;
  st: string;
  v: number | null;
};
export type CashFlowFields = Pick<FinanceFields, "costs" | "otherRev"> & {
  cash: CashEntry[];
  crm: CrmEntry[];
  sp: { leads: Lead[] };
};
type CashLine = {
  date: string;
  k: "P" | "R";
  io: "in" | "out";
  v: number;
  desc: string;
  src: string;
};
type CashTotals = Record<"inP" | "inR" | "outP" | "outR", number>;
import { N, CONF, SPWON } from "../../src/calculations";
import { MONTHS } from "./options";

function cashFlow(S: CashFlowFields, P: Pick<Metrics, "costs">) {
  const rows: CashLine[] = [],
    refd = new Set(S.cash.filter((c) => c.ref).map((c) => c.ref));
  const push = (
    date: string,
    k: CashLine["k"],
    io: CashLine["io"],
    v: Numeric,
    desc: string,
    src: string,
  ) => {
    if (!N(v)) return;
    rows.push({ date, k, io, v: N(v), desc, src });
  };
  S.cash.forEach((c) =>
    push(
      c.date,
      c.st === "Realizado" ? "R" : "P",
      c.type === "Entrada" ? "in" : "out",
      c.v,
      c.desc || c.kind,
      "Lançamento manual",
    ),
  );
  P.costs.forEach((c) => {
    if (refd.has(c.id)) return;
    push(c.venc || "", "R", "out", c.pago, c.cat ?? "", "Orçamento (pago)");
    push(c.venc || "", "P", "out", c.saldo, c.cat ?? "", "Orçamento (a pagar)");
  });
  S.crm
    .filter((r) => CONF.includes(r.stage) && r.prod !== "Cortesia")
    .forEach((r) => {
      const tot = (N(r.qty) || 1) * (N(r.vWs) + N(r.vPr)) - N(r.disc) - N(r.refund);
      push(r.date, "R", "in", r.paid, r.name, "CRM (recebido)");
      push(r.due || r.date, "P", "in", Math.max(0, tot - N(r.paid)), r.name, "CRM (a receber)");
    });
  S.sp.leads
    .filter((l) => l.type !== "Permuta")
    .forEach((l) => {
      push(l.recvDate || l.ncontact || "", "R", "in", l.recv, l.name, "Patrocínio (recebido)");
      if (SPWON.includes(l.stage))
        push(
          l.ncontact || "",
          "P",
          "in",
          Math.max(0, N(l.contr) - N(l.recv)),
          l.name,
          "Patrocínio (a receber)",
        );
    });
  S.otherRev.forEach((o) => {
    push(o.date, "R", "in", o.recv, o.desc, "Outras receitas");
    push(o.date, "P", "in", Math.max(0, N(o.v) - N(o.recv)), o.desc, "Outras receitas (previsto)");
  });
  const keys = [...MONTHS.map((m) => m[0])],
    m: Record<string, CashTotals> = {};
  keys.concat(["out", "none"]).forEach((k) => (m[k] = { inP: 0, inR: 0, outP: 0, outR: 0 }));
  rows.forEach((r) => {
    const k = !r.date ? "none" : keys.includes(r.date.slice(0, 7)) ? r.date.slice(0, 7) : "out";
    m[k]![`${r.io}${r.k}`] += r.v;
  });
  let acc = 0,
    min = 0,
    worst = "";
  const list = keys.map((k, i) => {
    const x = m[k]!,
      bal = x.inP + x.inR - x.outP - x.outR;
    acc += bal;
    if (acc < min) {
      min = acc;
      worst = MONTHS[i]![1];
    }
    return { k, l: MONTHS[i]![1], ...x, bal, acc };
  });
  return { rows, list, none: m.none!, out: m.out!, need: -min, worst };
}

export { cashFlow };
