import type { PageProps } from "../shared/page";
import type { DrawerField } from "../ui/Drawer";

export type Task = {
  id: string;
  code: string;
  name: string;
  desc?: string;
  fr: string;
  resp: string;
  pri: string;
  dm: number | null;
  due?: string;
  status: string;
  dep: string;
  ent: string;
  ind: string;
  obs: string;
  sprint?: string;
};
type TasksState = {
  tasks: Task[];
  team: { id: string; name: string; role: string; contact: string; email: string }[];
  frentes: string[];
  raci: Record<string, Record<string, string>>;
};
type FilterKey = "fr" | "pri" | "resp" | "status";
import { PRI, TST, MONTHS } from "../shared/options";
import { useState } from "react";
import { createCollection } from "../shared/collection";
import { iso, addD, pct, brd } from "../shared/format";
import { today, pD, N } from "../../src/calculations";
import { ModuleTabs } from "../ui/ModuleTabs";
import { PageHeading } from "../ui/Layout";
import { Kpi, ProgressBar, Tag } from "../ui/Indicators";
import { Field, TextList } from "../ui/Fields";
import { Kanban } from "../ui/Kanban";
import { EditableTable } from "../ui/Table";
import { Drawer } from "../ui/Drawer";

function Tasks({ S, mut }: PageProps<TasksState>) {
  const FRENTES = S.frentes,
    ROLES = S.roles;
  const [op, setOp] = useState<string | null>(null),
    [f, setF] = useState({ fr: "", pri: "", resp: "", status: "" });
  const t = createCollection(mut, (n) => n.tasks),
    tm = createCollection(mut, (n) => n.team);
  const tl = S.tasks.filter((x) =>
    (Object.keys(f) as FilterKey[]).every((k) => !f[k] || x[k] === f[k]),
  );
  const blank = (st?: string) => ({
    code: "T" + String(S.tasks.length + 1).padStart(2, "0"),
    name: "Nova tarefa",
    desc: "",
    fr: f.fr || FRENTES[0] || "",
    resp: "",
    pri: "P2",
    dm: null,
    due: "",
    status: st || "Backlog",
    dep: "",
    ent: "",
    ind: "",
    obs: "",
    sprint: "",
  });
  const tf: DrawerField<Task>[] = [
    { k: "code", l: "Código" },
    { k: "name", l: "Título" },
    { k: "desc", l: "Descrição", t: "area" },
    { k: "fr", l: "Frente", t: "sel", o: FRENTES },
    { k: "resp", l: "Responsável", t: "combo" },
    { k: "due", l: "Prazo", t: "d" },
    { k: "pri", l: "Prioridade", t: "sel", o: PRI },
    { k: "dep", l: "Dependência" },
    { k: "status", l: "Status", t: "sel", o: TST },
    { k: "ent", l: "Entregável" },
    { k: "sprint", l: "Sprint" },
    { k: "obs", l: "Observações", t: "area" },
  ];
  const done = S.tasks.filter((x) => x.status === "Concluído").length,
    late = S.tasks.filter((x) => x.status !== "Concluído" && x.due && x.due < iso(today()));
  const dueOf = (x: Task) =>
    x.due || (x.dm != null && pD(S.meta.dateWs) ? iso(addD(pD(S.meta.dateWs)!, -N(x.dm))) : "");
  return (
    <>
      <PageHeading
        t="Cronograma"
        a="e tarefas."
        p="Prioridades P0 (crítico) a P3. Tarefas planejadas não são entregas realizadas."
      />
      <div className="g g4">
        <div>
          <Kpi
            l="Progresso"
            v={pct(S.tasks.length ? (done / S.tasks.length) * 100 : 0)}
            sub={done + " de " + S.tasks.length + " concluídas"}
          />
          <ProgressBar v={done} max={S.tasks.length} />
        </div>
        <Kpi tone={late.length ? "bad" : ""} l="Atrasadas" v={late.length} />
        <Kpi
          l="P0 abertas"
          v={S.tasks.filter((x) => x.pri === "P0" && x.status !== "Concluído").length}
        />
        <Kpi l="Bloqueadas" v={S.tasks.filter((x) => x.status === "Bloqueado").length} />
      </div>
      <ModuleTabs
        beforePanel={(tab) =>
          ["Kanban", "Backlog", "Cronograma"].includes(tab) ? (
            <div className="card">
              <div className="row">
                {(
                  [
                    ["fr", "Frente", FRENTES],
                    ["pri", "Prioridade", PRI],
                    [
                      "resp",
                      "Responsável",
                      [...new Set(S.tasks.map((x) => x.resp).filter(Boolean))],
                    ],
                    ["status", "Status", TST],
                  ] as [FilterKey, string, string[]][]
                ).map(([k, l, o]) => (
                  <Field key={k} l={l}>
                    <select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
                      <option value="">Todos</option>
                      {o.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                ))}
                <button onClick={() => t.add(blank())}>+ Tarefa</button>
              </div>
            </div>
          ) : null
        }
        panels={{
          Kanban: () => (
            <div className="card">
              <Kanban
                items={tl}
                stages={TST}
                k="status"
                move={(id, st) => t.set(id, "status", st)}
                open={setOp}
                add={(st) => t.add(blank(st))}
                card={(x) => (
                  <>
                    <b>{x.name}</b>
                    <small>
                      <Tag s={x.pri} /> {x.fr}
                    </small>
                    <small>
                      {x.resp || "Sem responsável"} · {dueOf(x) ? brd(dueOf(x)) : "sem prazo"}
                    </small>
                    {x.dep ? <small>Depende de: {x.dep}</small> : null}
                  </>
                )}
              />
            </div>
          ),
          Backlog: () => (
            <div className="card">
              <EditableTable
                rows={[...tl].sort(
                  (a, b) =>
                    PRI.indexOf(a.pri) - PRI.indexOf(b.pri) ||
                    (dueOf(a) || "9").localeCompare(dueOf(b) || "9"),
                )}
                set={t.set}
                del={t.del}
                open={setOp}
                cols={[
                  { k: "pri", l: "Prior.", t: "sel", o: PRI },
                  { k: "name", l: "Título", w: "240px" },
                  { k: "fr", l: "Frente", t: "sel", o: FRENTES },
                  { k: "resp", l: "Responsável", t: "combo" },
                  { k: "due", l: "Prazo", t: "d" },
                  { k: "dep", l: "Dependência", w: "150px" },
                  { k: "status", l: "Status", t: "sel", o: TST },
                  { k: "ent", l: "Entregável", w: "160px" },
                ]}
              />
            </div>
          ),
          Cronograma: () => (
            <div className="card">
              {[...MONTHS, ["", "Sem prazo"]].map(([k, l]) => {
                const it = tl
                  .filter((x) => (k ? (dueOf(x) || "").startsWith(k) : !dueOf(x)))
                  .sort((a, b) => dueOf(a).localeCompare(dueOf(b)));
                return it.length ? (
                  <div key={l} className="phase" style={{ marginBottom: "18px" }}>
                    <h4>
                      {l} <small className="muted">{it.length}</small>
                    </h4>
                    {it.map((x) => (
                      <div key={x.id} className="gantt-row">
                        <span>{dueOf(x) ? brd(dueOf(x)).slice(0, 5) : "—"}</span>
                        <span>
                          <Tag s={x.pri} /> {x.name}
                        </span>
                        <span className="muted small">{x.resp || "—"}</span>
                        <Tag s={x.status} />
                      </div>
                    ))}
                  </div>
                ) : null;
              })}
            </div>
          ),
          Equipe: () => (
            <>
              <div className="card">
                <h3>
                  Pessoas do projeto{" "}
                  <small>nomes aparecem como sugestão nos campos de responsável</small>
                </h3>
                <EditableTable
                  rows={S.team}
                  set={tm.set}
                  del={tm.del}
                  add={() => tm.add({ name: "", role: "", contact: "", email: "" })}
                  empty="Nenhuma pessoa cadastrada."
                  cols={[
                    { k: "name", l: "Nome", w: "180px" },
                    { k: "role", l: "Função", t: "combo" },
                    { k: "contact", l: "WhatsApp" },
                    { k: "email", l: "E-mail" },
                    {
                      l: "Tarefas abertas",
                      n: 1,
                      calc: (r) =>
                        r.name
                          ? S.tasks.filter(
                              (x) => (x.resp || "").includes(r.name) && x.status !== "Concluído",
                            ).length
                          : 0,
                    },
                  ]}
                />
              </div>
              <div className="g g2">
                <div className="card">
                  <h3>Funções</h3>
                  <TextList
                    items={S.roles}
                    on={(v) =>
                      mut((n) => {
                        n.roles = v;
                      })
                    }
                  />
                </div>
                <div className="card">
                  <h3>Frentes</h3>
                  <TextList
                    items={S.frentes}
                    on={(v) =>
                      mut((n) => {
                        n.frentes = v;
                      })
                    }
                  />
                </div>
              </div>
            </>
          ),
          Responsabilidades: () => (
            <div className="card">
              <h3>
                Matriz RACI <small>R executa · A aprova · C consultado · I informado</small>
              </h3>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Frente</th>
                      {ROLES.map((r) => (
                        <th key={r} style={{ whiteSpace: "normal", minWidth: "90px" }}>
                          {r}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {FRENTES.map((fr) => (
                      <tr key={fr}>
                        <td>{fr}</td>
                        {ROLES.map((r) => (
                          <td key={r}>
                            <select
                              aria-label={fr + " · " + r}
                              value={S.raci[fr]?.[r] || ""}
                              onChange={(e) =>
                                mut((n) => {
                                  n.raci[fr] = n.raci[fr] || {};
                                  n.raci[fr]![r] = e.target.value;
                                })
                              }
                            >
                              {["", "R", "A", "C", "I"].map((o) => (
                                <option key={o} value={o}>
                                  {o || "—"}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ),
        }}
      />
      <Drawer
        title="Tarefa"
        rec={S.tasks.find((x) => x.id === op)}
        fields={tf}
        set={t.set}
        close={() => setOp(null)}
        del={t.del}
      />
    </>
  );
}

export default Tasks;
