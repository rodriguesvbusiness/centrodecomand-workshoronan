import type { Numeric } from "../../src/calculation-types";

import { pD, N } from "../../src/calculations";

const uid = (): string => crypto.randomUUID();

const brl = (v: number | null | undefined) => {
  if (v == null || !isFinite(v)) return "—";
  const d = Math.abs(Math.round(v * 100) % 100) ? 2 : 0;
  return v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
};
const num = (v: number | null | undefined) =>
  v == null || !isFinite(v) ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const pct = (v: number | null | undefined) =>
  v == null || !isFinite(v) ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";

const iso = (d: Date) =>
  d.getFullYear() +
  "-" +
  String(d.getMonth() + 1).padStart(2, "0") +
  "-" +
  String(d.getDate()).padStart(2, "0");
const brd = (s: string | Date | null | undefined) => {
  const d = typeof s === "string" ? pD(s) : s;
  return d ? d.toLocaleDateString("pt-BR") : "—";
};
const addD = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const tone = (v: number) => (v > 0 ? "ok" : v < 0 ? "bad" : "");
function dueTxt(S: { meta: { dateWs: string } }, dm: Numeric | undefined) {
  if (dm == null || dm === "") return "—";
  const d = pD(S.meta.dateWs);
  const lbl = N(dm) > 0 ? "D-" + dm : N(dm) < 0 ? "D+" + -dm : "Dia D";
  return d ? lbl + " · " + brd(addD(d, -N(dm))) : lbl;
}
export { uid, brl, num, pct, iso, brd, addD, tone, dueTxt };
