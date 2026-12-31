import type { PageProps, Metrics } from "../shared/page";
import type { MarketingFields } from "./marketing/types";
type Indicator = { id: string; g: string; k: string; goal: number | null; real: number | null };
type Weekly = {
  id: string;
  date: string;
  notes: string;
  inv: number | null;
  leads: number | null;
  sales: number | null;
  rev: number | null;
};
type KpiFields = Pick<MarketingFields, "traffic"> & {
  sp: { leads: { stage: string }[] };
  meta: { pracCap: number | null; profitGoal: number | null };
  kpis: Indicator[];
  weekly: Weekly[];
};
import { createCollection } from "../shared/collection";
import { SPWON, N, sum, today } from "../../src/calculations";
import { pct, brl, num, iso } from "../shared/format";
import { PageHeading } from "../ui/Layout";
import { InlineInput, NumberInput } from "../ui/Fields";
import { EditableTable } from "../ui/Table";

function KPIs({ S, P, mut }: PageProps<KpiFields, Metrics>) {
  const k = createCollection(mut, (n) => n.kpis),
    wl = createCollection(mut, (n) => n.weekly);
  const auto: Record<string, number | null> = {
    "Ingressos vendidos": P.soldWs,
    "Vendas prático": P.soldPr,
    "Receita contratada (R$)": P.salesNet + P.spC,
    "Receita recebida (R$)": P.cPaid + P.spR,
    "Vagas restantes": P.O.remaining,
    "Empresas mapeadas": S.sp.leads.length,
    "Propostas enviadas": S.sp.leads.filter((l) =>
      ["Proposta enviada", "Negociação", ...SPWON].includes(l.stage),
    ).length,
    "Valor em negociação (R$)": P.spNeg,
    "Valor contratado (R$)": P.spC,
    "Valor recebido (R$)": P.spR,
    "Percentual da meta (%)": P.spPlan ? (P.spC / P.spPlan) * 100 : null,
    "Ticket médio (R$)": P.soldWs ? P.gWs / P.soldWs : null,
    "Receita (R$)": P.rev,
    "Custos (R$)": P.costTot,
    "Lucro (R$)": P.profit,
    "Investimento (R$)": P.inv || null,
    "CAC de mídia (R$)": P.cacMedia,
    "CAC total (R$)": P.cacTot,
  };
  const G: Record<string, number | null> = {
    "Ingressos vendidos": P.lotsQ,
    "Vendas prático": N(S.meta.pracCap),
    "Lucro (R$)": N(S.meta.profitGoal),
    "Valor contratado (R$)": P.spPlan,
    "Investimento (R$)": sum(S.traffic.months, (m) => N(m.cap) + N(m.rem)),
    "Receita (R$)": P.need,
    "Custos (R$)": P.orcTot,
    "Empresas mapeadas": 18,
  };
  const gs = [...new Set(S.kpis.map((x) => x.g))],
    goal = (r: Indicator) => r.goal ?? G[r.k] ?? null,
    real = (r: Indicator) => (r.k in auto ? auto[r.k] : r.real);
  const sig = (r: Indicator) => {
    const g = goal(r),
      v = real(r);
    if (g == null || v == null || (v === 0 && !(r.k in auto)))
      return <span className="muted small">—</span>;
    const lb = /CP|CAC|Custos|Vagas/.test(r.k),
      ratio = lb ? (v ? g / v : 1) : v / g;
    return (
      <span className={"tag t-" + (ratio >= 1 ? "ok" : ratio >= 0.7 ? "warn" : "bad")}>
        {pct(ratio * 100)}
      </span>
    );
  };
  return (
    <>
      <PageHeading
        t="Indicadores"
        a="e metas."
        p="Indicadores automáticos vêm dos módulos; os demais são preenchidos à mão."
      />
      {gs.map((g) => (
        <div className="card" key={g}>
          <h3>{g}</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Indicador</th>
                  <th className="num">Meta</th>
                  <th className="num">Realizado</th>
                  <th>Situação</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {S.kpis
                  .filter((x) => x.g === g)
                  .map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="row" style={{ flexWrap: "nowrap" }}>
                          <InlineInput label="Indicador" v={r.k} on={(v) => k.set(r.id, "k", v)} />
                          {r.k in auto ? <small className="muted">automático</small> : null}
                        </div>
                      </td>
                      <td className="num">
                        <NumberInput v={goal(r)} on={(v) => k.set(r.id, "goal", v)} />
                      </td>
                      <td className="num">
                        {r.k in auto ? (
                          <span>{/R\$/.test(r.k) ? brl(auto[r.k]) : num(auto[r.k])}</span>
                        ) : (
                          <NumberInput
                            v={r.real}
                            ph="sem dados"
                            on={(v) => k.set(r.id, "real", v)}
                          />
                        )}
                      </td>
                      <td>{sig(r)}</td>
                      <td>
                        <button
                          className="x"
                          aria-label="Remover indicador"
                          onClick={() => k.del(r.id)}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <button
            className="ghost"
            style={{ marginTop: "10px" }}
            onClick={() => k.add({ g, k: "Novo indicador", goal: null, real: null })}
          >
            + Indicador
          </button>
        </div>
      ))}
      <div className="card">
        <h3>Acompanhamento semanal</h3>
        <EditableTable
          rows={S.weekly}
          set={wl.set}
          del={wl.del}
          add={() =>
            wl.add({
              date: iso(today()),
              inv: null,
              leads: null,
              sales: null,
              rev: null,
              notes: "",
            })
          }
          empty="Nenhuma semana registrada."
          cols={[
            { k: "date", l: "Semana de", t: "d" },
            { k: "inv", l: "Investimento (R$)", t: "n", n: 1, step: 50 },
            { k: "leads", l: "Leads", t: "n", n: 1 },
            { k: "sales", l: "Vendas", t: "n", n: 1 },
            { k: "rev", l: "Receita (R$)", t: "n", n: 1, step: 100 },
            { k: "notes", l: "Observações", w: "200px" },
          ]}
        />
      </div>
    </>
  );
}

export default KPIs;
