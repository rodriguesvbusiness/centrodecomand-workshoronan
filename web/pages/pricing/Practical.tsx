import type { PricingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { Kpi } from "../../ui/Indicators";
import { brl } from "../../shared/format";
import { N } from "../../../src/calculations";
import { EditableTable } from "../../ui/Table";
import { Field, NumberInput } from "../../ui/Fields";

function Practical({ S, P, mut }: PricingProps) {
  const p = createCollection(mut, (n) => n.prac),
    I = S.pracInfo;
  return (
    <>
      <div className="g g4">
        <Kpi l="Capacidade" v={S.meta.pracCap + " alunos"} />
        <Kpi l="Potencial bruto" v={brl(P.prRev)} sub={P.prQ + " vagas × " + brl(P.avgPr)} />
        <Kpi
          tone={P.soldPr ? "" : "none"}
          l="Inscritos"
          v={P.soldPr}
          sub={P.resvPr + " pendentes · " + P.both + " compraram workshop + prático"}
        />
        <Kpi l="Vagas restantes" v={N(S.meta.pracCap) - P.soldPr - P.resvPr} />
      </div>
      <div className="card">
        <h3>Turmas</h3>
        <EditableTable
          rows={S.prac}
          set={p.set}
          del={p.del}
          add={() => p.add({ name: "Segunda turma", q: 0, p: 2000, turn: "" })}
          cols={[
            { k: "name", l: "Turma", w: "180px" },
            { k: "q", l: "Vagas", t: "n", n: 1 },
            { k: "p", l: "Ticket (R$)", t: "n", n: 1, step: 50 },
            { l: "Potencial", n: 1, calc: (r) => brl(N(r.q) * N(r.p)) },
          ]}
        />
        <div className="g g2" style={{ marginTop: "12px" }}>
          <Field l="Capacidade do prático">
            <NumberInput v={S.meta.pracCap} on={(v) => mut((n) => (n.meta.pracCap = v))} />
          </Field>
        </div>
      </div>
      <div className="card">
        <h3>Condições do produto</h3>
        <div className="g g2">
          {(
            [
              ["local", "Local"],
              ["food", "Alimentação"],
              ["court", "Cortesias"],
              ["second", "Segunda turma"],
            ] as const
          ).map(([k, l]) => (
            <Field key={k} l={l}>
              <input value={I[k]} onChange={(e) => mut((n) => (n.pracInfo[k] = e.target.value))} />
            </Field>
          ))}
        </div>
        <p className="small muted">
          Produto comercial independente. Um mesmo cliente compra workshop e prático num único
          registro do CRM (produto “Workshop + prático”), sem duplicar cadastro.
        </p>
      </div>
    </>
  );
}

export { Practical };
