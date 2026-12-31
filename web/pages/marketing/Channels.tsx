import type { MarketingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { sum, CONF, isWs, N } from "../../../src/calculations";
import { EditableTable } from "../../ui/Table";
import { pct, num } from "../../shared/format";
import { Bars } from "../../ui/Indicators";

function Channels({ S, P, mut }: MarketingProps) {
  const c = createCollection(mut, (n) => n.channels),
    real = (ch: string) =>
      sum(
        S.crm.filter((r) => CONF.includes(r.stage) && r.origem === ch && isWs(r)),
        (r) => N(r.qty) || 1,
      );
  return (
    <div className="card">
      <h3>
        Metas por canal <small>realizado vem da origem registrada no CRM</small>
      </h3>
      <EditableTable
        rows={S.channels}
        set={c.set}
        del={c.del}
        add={() => c.add({ name: "Novo canal", goal: 0 })}
        cols={[
          { k: "name", l: "Canal", w: "220px" },
          { k: "goal", l: "Meta de vendas", t: "n", n: 1 },
          { l: "Realizado", n: 1, calc: (r) => real(r.name) },
          {
            l: "% da meta",
            n: 1,
            calc: (r) => pct(N(r.goal) ? (real(r.name) / N(r.goal)) * 100 : null),
          },
        ]}
      />
      <div style={{ marginTop: "16px" }}>
        <Bars
          fmt={num}
          items={S.channels.map((x) => ({ l: x.name, m: N(x.goal), v: real(x.name) }))}
        />
      </div>
    </div>
  );
}

export { Channels };
