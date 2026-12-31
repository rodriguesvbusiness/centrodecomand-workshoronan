import type { MarketingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { sum, N } from "../../../src/calculations";
import { Tag, ColumnChart } from "../../ui/Indicators";
import { EditableTable } from "../../ui/Table";
import { brl } from "../../shared/format";
import { Field } from "../../ui/Fields";

function Media({ S, mut }: Pick<MarketingProps, "S" | "mut">) {
  const c = createCollection(mut, (n) => n.traffic.months),
    T = S.traffic.months,
    cap = sum(T, (m) => m.cap),
    rem = sum(T, (m) => m.rem),
    tr = S.costs.find((x) => x.id === "trafego"),
    bud = tr ? N(tr.contr ?? tr.orc) : 0;
  return (
    <div className="card">
      <h3>
        Distribuição mensal <Tag s={S.traffic.status} />
      </h3>
      <EditableTable
        rows={T}
        set={c.set}
        del={c.del}
        add={() => c.add({ name: "Novo mês", cap: 0, rem: 0 })}
        cols={[
          { k: "name", l: "Mês", w: "160px" },
          { k: "cap", l: "Captação", t: "n", n: 1, step: 50 },
          { k: "rem", l: "Remarketing", t: "n", n: 1, step: 25 },
          { l: "Total", n: 1, calc: (r) => brl(N(r.cap) + N(r.rem)) },
        ]}
        foot={
          <tr>
            <td>Total</td>
            <td className="num">{brl(cap)}</td>
            <td className="num">{brl(rem)}</td>
            <td className="num" style={{ color: cap + rem !== bud ? "var(--bad)" : "" }}>
              {brl(cap + rem)}
            </td>
            <td />
          </tr>
        }
      />
      {cap + rem !== bud ? (
        <div className="alert bad" style={{ marginTop: "10px" }}>
          O plano soma {brl(cap + rem)} e a linha de tráfego no orçamento é {brl(bud)}.
        </div>
      ) : null}
      <div className="row" style={{ marginTop: "10px" }}>
        <Field l="Status">
          <select
            value={S.traffic.status}
            onChange={(e) => mut((n) => (n.traffic.status = e.target.value))}
          >
            {["Proposto", "Aprovado", "Em execução"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>
      <div style={{ marginTop: "14px" }}>
        <ColumnChart
          fmt={brl}
          items={T.map((m) => ({ l: m.name.slice(0, 3), v: N(m.cap) + N(m.rem), m: N(m.rem) }))}
          legend={[
            ["Remarketing", "var(--c4)"],
            ["Total", "var(--az)"],
          ]}
        />
      </div>
    </div>
  );
}
export { Media };
