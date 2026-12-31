import type { MarketingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { useState } from "react";
import { sum, today } from "../../../src/calculations";
import { Field } from "../../ui/Fields";
import { brl, num, pct, iso } from "../../shared/format";
import { Kpi } from "../../ui/Indicators";
import { EditableTable } from "../../ui/Table";

function Perf({ S, P, mut }: MarketingProps) {
  const c = createCollection(mut, (n) => n.mkt),
    [f, setF] = useState({ from: "", to: "", camp: "", cr: "", ch: "" });
  const L = S.mkt.filter(
    (x) =>
      (!f.from || x.date >= f.from) &&
      (!f.to || x.date <= f.to) &&
      (!f.camp || x.camp === f.camp) &&
      (!f.cr || x.cr === f.cr) &&
      (!f.ch || x.ch === f.ch),
  );
  const s = (
      k:
        | "inv"
        | "impr"
        | "reach"
        | "clicks"
        | "leads"
        | "sales"
        | "rev"
        | "lq"
        | "visits"
        | "checkouts",
    ) => sum(L, (x) => x[k]),
    inv = s("inv"),
    imp = s("impr"),
    reach = s("reach"),
    clk = s("clicks"),
    leads = s("leads"),
    sales = s("sales"),
    rev = s("rev");
  const opt = (k: "camp" | "cr" | "ch") => ["", ...new Set(S.mkt.map((x) => x[k]).filter(Boolean))];
  const d = (a: number, b: number) => (b ? a / b : null);
  return (
    <>
      <div className="card">
        <h3>Filtros</h3>
        <div className="row">
          <Field l="De">
            <input
              type="date"
              value={f.from}
              onChange={(e) => setF({ ...f, from: e.target.value })}
            />
          </Field>
          <Field l="Até">
            <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
          </Field>
          {(
            [
              ["camp", "Campanha"],
              ["cr", "Criativo"],
              ["ch", "Canal"],
            ] as const
          ).map(([k, l]) => (
            <Field key={k} l={l}>
              <select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
                {opt(k).map((o) => (
                  <option key={o} value={o}>
                    {o || "Todos"}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
      </div>
      <div className="g g4">
        {[
          ["Investimento", brl(inv)],
          ["Impressões", num(imp)],
          ["Alcance", num(reach)],
          ["Frequência", num(d(imp, reach))],
          ["CTR", pct((d(clk, imp) ?? 0) * 100)],
          ["CPC", brl(d(inv, clk))],
          ["CPL", brl(d(inv, leads))],
          ["Leads qualificados", num(s("lq"))],
          ["Visitas à landing page", num(s("visits"))],
          ["Checkouts iniciados", num(s("checkouts"))],
          ["Vendas", num(sales)],
          ["CAC de mídia", brl(d(inv, sales))],
          ["CAC comercial total", brl(P.cacTot)],
          ["Receita atribuída", brl(rev)],
          ["ROAS", d(rev, inv) != null ? num(d(rev, inv)) + "×" : "—"],
          ["Conversão lead → venda", pct((d(sales, leads) ?? 0) * 100)],
        ].map(([l, v]) => (
          <Kpi key={l} tone={S.mkt.length ? "" : "none"} l={l} v={v} />
        ))}
      </div>
      <div className="card">
        <h3>
          Registro de desempenho{" "}
          <small>um registro por campanha e período; sem dados fictícios</small>
        </h3>
        <EditableTable
          rows={L}
          set={c.set}
          del={c.del}
          add={() =>
            c.add({
              date: iso(today()),
              camp: "",
              cr: "",
              ch: "Meta Ads",
              inv: null,
              impr: null,
              reach: null,
              clicks: null,
              leads: null,
              lq: null,
              visits: null,
              checkouts: null,
              sales: null,
              rev: null,
            })
          }
          empty="Nenhum resultado registrado. Lance os números do gerenciador de anúncios."
          cols={[
            { k: "date", l: "Data", t: "d" },
            { k: "camp", l: "Campanha" },
            { k: "cr", l: "Criativo" },
            { k: "ch", l: "Canal" },
            { k: "inv", l: "Invest.", t: "n", n: 1, step: 10 },
            { k: "impr", l: "Impr.", t: "n", n: 1 },
            { k: "reach", l: "Alcance", t: "n", n: 1 },
            { k: "clicks", l: "Cliques", t: "n", n: 1 },
            { k: "leads", l: "Leads", t: "n", n: 1 },
            { k: "lq", l: "Qualif.", t: "n", n: 1 },
            { k: "visits", l: "Visitas LP", t: "n", n: 1 },
            { k: "checkouts", l: "Checkouts", t: "n", n: 1 },
            { k: "sales", l: "Vendas", t: "n", n: 1 },
            { k: "rev", l: "Receita", t: "n", n: 1, step: 10 },
          ]}
        />
      </div>
    </>
  );
}
export { Perf };
