import type { FinanceProps } from "./types";
import { createCollection } from "../../shared/collection";
import { Field, NumberInput } from "../../ui/Fields";
import { pct, brl } from "../../shared/format";
import { N } from "../../../src/calculations";
import { EditableTable } from "../../ui/Table";
import { Kpi } from "../../ui/Indicators";

function Fees({ S, P, mut }: FinanceProps) {
  const f = S.fees,
    set = <K extends "mode" | "total" | "validated">(k: K, v: (typeof f)[K]) =>
      mut((n) => (n.fees[k] = v)),
    M = createCollection(mut, (n) => n.fees.methods);
  const SRC = [
    ["ws", "Ingressos"],
    ["pr", "Prático"],
    ["sp", "Patrocínios"],
    ["ot", "Outras receitas"],
  ] as const;
  return (
    <div className="card">
      <h3>Taxas e impostos</h3>
      <div className="pills" style={{ marginBottom: "14px" }}>
        {(
          [
            ["consolidado", "Provisão consolidada"],
            ["detalhado", "Por fonte e meio de pagamento"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} className={f.mode === k ? "on" : ""} onClick={() => set("mode", k)}>
            {l}
          </button>
        ))}
      </div>
      {f.mode === "consolidado" ? (
        <>
          <div className="g g3">
            <Field l="Provisão sobre a receita (%)">
              <NumberInput v={f.total} step={0.5} on={(v) => set("total", v)} />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={S.meta.feeOnSponsor}
                onChange={(e) => mut((n) => (n.meta.feeOnSponsor = e.target.checked))}
              />{" "}
              Aplicar também sobre patrocínios
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={!!f.validated}
                onChange={(e) => set("validated", e.target.checked)}
              />{" "}
              Percentual validado pelo financeiro
            </label>
          </div>
          <div className={"alert " + (f.validated ? "ok" : "warn")} style={{ marginTop: "12px" }}>
            {f.validated
              ? "Provisão validada."
              : "Provisão ilustrativa de " + pct(N(f.total)) + ", não validada."}
          </div>
        </>
      ) : (
        <>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Fonte</th>
                  <th className="num">Impostos (%)</th>
                  <th className="num">Taxas (%)</th>
                </tr>
              </thead>
              <tbody>
                {SRC.map(([k, l]) => (
                  <tr key={k}>
                    <td>{l}</td>
                    <td className="num">
                      <NumberInput
                        step={0.1}
                        v={f.src[k].imp}
                        on={(v) => mut((n) => (n.fees.src[k].imp = v))}
                      />
                    </td>
                    <td className="num">
                      <NumberInput
                        step={0.1}
                        v={f.src[k].tax}
                        on={(v) => mut((n) => (n.fees.src[k].tax = v))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 style={{ margin: "18px 0 8px" }}>
            Taxa por meio de pagamento{" "}
            <small className="muted">
              usada nas vendas confirmadas do CRM no lugar da taxa da fonte
            </small>
          </h4>
          <EditableTable
            rows={f.methods}
            set={M.set}
            del={M.del}
            add={() => M.add({ name: "Novo meio", rate: null })}
            cols={[
              { k: "name", l: "Meio de pagamento", w: "200px" },
              { k: "rate", l: "Taxa (%)", t: "n", n: 1, step: 0.1, ph: "usar taxa da fonte" },
            ]}
          />
        </>
      )}
      <div className="g g3" style={{ marginTop: "14px" }}>
        <Kpi l="Impostos projetados" v={brl(P.plan.imp)} />
        <Kpi l="Taxas projetadas" v={brl(P.plan.tax)} />
        <Kpi l="Lucro previsto" v={brl(P.profit)} />
      </div>
    </div>
  );
}
export { Fees };
