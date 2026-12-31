import type { PageProps } from "../shared/page";
import type { AlertFields, AlertMetrics } from "../shared/alerts";
import { createCollection } from "../shared/collection";
import { alerts } from "../shared/alerts";
import { PageHeading } from "../ui/Layout";
import { EditableTable } from "../ui/Table";
import { Tag } from "../ui/Indicators";
import React from "react";
import { N } from "../../src/calculations";

function Risks({ S, P, mut }: PageProps<AlertFields, AlertMetrics>) {
  const rk = createCollection(mut, (n) => n.risks),
    pe = createCollection(mut, (n) => n.pend);
  const heat = (v: number) => (v >= 16 ? "var(--bad)" : v >= 9 ? "var(--warn)" : "var(--ok)");
  const al = alerts(S, P);
  return (
    <>
      <PageHeading
        t="Riscos"
        a="e pendências."
        p="Viabilidade financeira e capacidade operacional seguem como riscos prioritários até serem validadas."
      />
      <div className="card">
        <h3>Alertas automáticos</h3>
        <div className="stack-list">
          {al.map((x, i) => (
            <div key={i} className={"alert " + x[0]}>
              {x[1]}
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>Pendências</h3>
        <EditableTable
          rows={[...S.pend].sort(
            (a, b) =>
              ["Crítica", "Alta", "Média", "Baixa"].indexOf(a.crit) -
              ["Crítica", "Alta", "Média", "Baixa"].indexOf(b.crit),
          )}
          set={pe.set}
          del={pe.del}
          add={() =>
            pe.add({
              t: "Nova pendência",
              crit: "Média",
              resp: "",
              due: "",
              status: "Aberta",
              notes: "",
            })
          }
          cols={[
            { k: "t", l: "Pendência", w: "300px" },
            { k: "crit", l: "Criticidade", t: "sel", o: ["Crítica", "Alta", "Média", "Baixa"] },
            { l: "", calc: (r) => <Tag s={r.crit} /> },
            { k: "resp", l: "Responsável", t: "combo" },
            { k: "due", l: "Prazo", t: "d" },
            { k: "status", l: "Status", t: "sel", o: ["Aberta", "Em andamento", "Resolvida"] },
            { k: "notes", l: "Observações", w: "180px" },
          ]}
        />
      </div>
      <div className="g g2">
        <div className="card">
          <h3>
            Matriz de riscos <small>probabilidade × impacto</small>
          </h3>
          <div className="matrix">
            {[5, 4, 3, 2, 1].map((i) => (
              <React.Fragment key={i}>
                <b>{i}</b>
                {[1, 2, 3, 4, 5].map((p) => {
                  const it = S.risks.filter(
                    (r) => N(r.p) === p && N(r.i) === i && r.status !== "Mitigado",
                  );
                  return (
                    <div
                      key={p}
                      style={{
                        background: it.length ? heat(p * i) : "var(--sf2)",
                        color: it.length ? "#fff" : "var(--mut)",
                      }}
                      title={it.map((r) => r.name).join("\n")}
                    >
                      {it.length || ""}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
            <span />
            {[1, 2, 3, 4, 5].map((p) => (
              <b key={p}>{p}</b>
            ))}
          </div>
          <p className="small muted">
            Linhas: impacto. Colunas: probabilidade. Passe o mouse para ver os riscos.
          </p>
        </div>
        <div className="card">
          <h3>Prioritários</h3>
          <div className="stack-list">
            {S.risks
              .filter((r) => r.prio && r.status !== "Mitigado")
              .map((r) => (
                <div key={r.id} className="alert bad">
                  {r.name} · {r.own || "sem responsável"}
                </div>
              ))}
          </div>
        </div>
      </div>
      <div className="card">
        <h3>Registro de riscos</h3>
        <EditableTable
          rows={S.risks}
          set={rk.set}
          del={rk.del}
          add={() =>
            rk.add({
              name: "Novo risco",
              p: 3,
              i: 3,
              own: "",
              mit: "",
              status: "Aberta",
              prio: false,
            })
          }
          cols={[
            { k: "name", l: "Risco", w: "220px" },
            { k: "p", l: "Prob.", t: "n", n: 1 },
            { k: "i", l: "Impacto", t: "n", n: 1 },
            {
              l: "Nível",
              n: 1,
              calc: (r) => (
                <span className="heat" style={{ background: heat(N(r.p) * N(r.i)) }}>
                  {N(r.p) * N(r.i)}
                </span>
              ),
            },
            { k: "own", l: "Responsável", t: "combo" },
            { k: "mit", l: "Plano de mitigação", w: "240px" },
            { k: "status", l: "Status", t: "sel", o: ["Aberta", "Monitorar", "Mitigado"] },
            { k: "prio", l: "Prioritário", t: "chk" },
          ]}
        />
      </div>
    </>
  );
}

export default Risks;
