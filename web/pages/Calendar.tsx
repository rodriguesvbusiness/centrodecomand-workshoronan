import type { CSSProperties } from "react";
import type { PageProps } from "../shared/page";
import type { DrawerField } from "../ui/Drawer";

type Post = {
  id: string;
  date: string;
  time: string;
  pilar: string;
  fmt: string;
  obj: string;
  etapa: string;
  canal: string;
  head: string;
  copy: string;
  cta: string;
  ref: string;
  resp: string;
  prod: string;
  status: string;
  appr: string;
};
type FilterKey = "pilar" | "status" | "canal";
import { useState } from "react";
import { iso, brd, num } from "../shared/format";
import { today } from "../../src/calculations";
import { MONTHS, PILL2, FMTS, FUN, POSTST, APPR, PILL2C } from "../shared/options";
import { createCollection } from "../shared/collection";
import { PageHeading } from "../ui/Layout";
import { Field } from "../ui/Fields";
import { EditableTable } from "../ui/Table";
import { Kanban } from "../ui/Kanban";
import { Bars } from "../ui/Indicators";
import { Drawer } from "../ui/Drawer";

function Calendar({ S, mut }: PageProps<{ posts: Post[] }>) {
  const [view, setView] = useState("Calendário"),
    [mo, setMo] = useState(() => {
      const t = iso(today()).slice(0, 7);
      return MONTHS.some((m) => m[0] === t) ? t : (MONTHS[0]?.[0] ?? "");
    }),
    [op, setOp] = useState<string | null>(null),
    [fl, setFl] = useState({ pilar: "", status: "", canal: "" });
  const c = createCollection(mut, (n) => n.posts),
    list = S.posts.filter((p) =>
      (Object.keys(fl) as FilterKey[]).every((k) => !fl[k] || p[k] === fl[k]),
    );
  const fields: DrawerField<Post>[] = [
    { k: "head", l: "Título" },
    { k: "pilar", l: "Pilar", t: "sel", o: PILL2.map((p) => p[0]) },
    { k: "fmt", l: "Formato", t: "sel", o: FMTS },
    { k: "obj", l: "Objetivo" },
    { k: "etapa", l: "Etapa do funil", t: "sel", o: FUN },
    { k: "canal", l: "Canal" },
    { k: "copy", l: "Copy", t: "area" },
    { k: "cta", l: "CTA" },
    { k: "ref", l: "Referência visual" },
    { k: "resp", l: "Responsável", t: "combo" },
    { k: "prod", l: "Data de produção", t: "d" },
    { k: "date", l: "Data de publicação", t: "d" },
    { k: "time", l: "Horário" },
    { k: "status", l: "Status", t: "sel", o: POSTST },
    { k: "appr", l: "Aprovação da equipe de Ronan", t: "sel", o: APPR },
  ];
  const blank = (date: string, st?: string) => ({
    date,
    time: "12:00",
    pilar: PILL2[0]?.[0] ?? "",
    fmt: "Reel",
    obj: "",
    etapa: "Topo",
    canal: "Instagram Academy",
    head: "Novo conteúdo",
    copy: "",
    cta: "",
    ref: "",
    resp: "",
    prod: "",
    status: st || "Ideia",
    appr: "Não se aplica",
  });
  const [y = 2026, m = 12] = mo.split("-").map(Number),
    first = new Date(y, m - 1, 1),
    off = (first.getDay() + 6) % 7,
    dim = new Date(y, m, 0).getDate();
  const cells = [
    ...Array(off).fill(null),
    ...Array.from({ length: dim }, (_, i) => iso(new Date(y, m - 1, i + 1))),
  ];
  const dist = PILL2.map(([n, col]) => ({
    l: n,
    v: S.posts.filter((p) => p.pilar === n).length,
    c: col,
  }));
  return (
    <>
      <PageHeading
        t="Calendário"
        a="editorial."
        p="Dezembro de 2026 a abril de 2027. Comunicação centralizada na Over Barber Academy; a Over Barber amplifica e distribui."
      >
        <div className="pills">
          {["Calendário", "Lista", "Kanban"].map((v) => (
            <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
              {v}
            </button>
          ))}
        </div>
      </PageHeading>
      <div className="card">
        <h3>Filtros</h3>
        <div className="row">
          {(
            [
              ["pilar", "Pilar", PILL2.map((p) => p[0])],
              ["status", "Status", POSTST],
              ["canal", "Canal", [...new Set(S.posts.map((p) => p.canal).filter(Boolean))]],
            ] as [FilterKey, string, string[]][]
          ).map(([k, l, o]) => (
            <Field key={k} l={l}>
              <select value={fl[k]} onChange={(e) => setFl({ ...fl, [k]: e.target.value })}>
                <option value="">Todos</option>
                {o.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
          ))}
        </div>
      </div>
      {view === "Calendário" ? (
        <div className="card">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: "12px" }}>
            <div className="pills">
              {MONTHS.map(([k, l]) => (
                <button key={k} className={mo === k ? "on" : ""} onClick={() => setMo(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="week month">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
              <b key={d} className="wd">
                {d}
              </b>
            ))}
            {cells.map((d, i) =>
              d ? (
                <div key={d} className={d === S.meta.dateWs ? "evday" : ""}>
                  <b>
                    {+d.slice(8)}
                    {d === S.meta.dateWs
                      ? " · Workshop"
                      : d === S.meta.datePr
                        ? " · Prático"
                        : d === "2026-12-31"
                          ? " · Anúncio"
                          : ""}
                  </b>
                  {list
                    .filter((p) => p.date === d)
                    .map((p) => (
                      <button
                        key={p.id}
                        className="post"
                        style={
                          { "--c": (PILL2C as Record<string, string>)[p.pilar] } as CSSProperties
                        }
                        onClick={() => setOp(p.id)}
                      >
                        <small className="muted">
                          {p.time || ""} {p.fmt}
                        </small>
                        <br />
                        {p.head}
                      </button>
                    ))}
                  <button
                    className="ghost small"
                    style={{ minHeight: "26px", padding: "2px" }}
                    aria-label={"Novo conteúdo em " + brd(d)}
                    onClick={() => c.add(blank(d))}
                  >
                    +
                  </button>
                </div>
              ) : (
                <div key={"e" + i} className="empty-d" />
              ),
            )}
          </div>
        </div>
      ) : view === "Lista" ? (
        <div className="card">
          <EditableTable
            rows={[...list].sort((a, b) => (a.date || "").localeCompare(b.date || ""))}
            set={c.set}
            del={c.del}
            open={setOp}
            add={() => c.add(blank(iso(today())))}
            cols={[
              { k: "date", l: "Publicação", t: "d" },
              { k: "fmt", l: "Formato", t: "sel", o: FMTS },
              { k: "pilar", l: "Pilar", t: "sel", o: PILL2.map((p) => p[0]) },
              { k: "head", l: "Título", w: "240px" },
              { k: "etapa", l: "Funil", t: "sel", o: FUN },
              { k: "resp", l: "Responsável", t: "combo" },
              { k: "status", l: "Status", t: "sel", o: POSTST },
              { k: "appr", l: "Aprovação Ronan", t: "sel", o: APPR },
            ]}
          />
        </div>
      ) : (
        <div className="card">
          <Kanban
            items={list}
            stages={POSTST}
            k="status"
            move={(id, st) => c.set(id, "status", st)}
            open={setOp}
            add={(st) => c.add(blank(iso(today()), st))}
            card={(p) => (
              <>
                <b>{p.head}</b>
                <small>
                  {brd(p.date)} · {p.fmt}
                </small>
                <small style={{ color: (PILL2C as Record<string, string>)[p.pilar] }}>
                  {p.pilar}
                </small>
                {p.appr === "Pendente" ? (
                  <small className="t-warn">Aprovação de Ronan pendente</small>
                ) : null}
              </>
            )}
          />
        </div>
      )}
      <div className="card">
        <h3>
          Pilares editoriais <small>quantidade de conteúdos planejados</small>
        </h3>
        <Bars fmt={num} items={dist} />
      </div>
      <Drawer
        title="Conteúdo"
        rec={S.posts.find((x) => x.id === op)}
        fields={fields}
        set={c.set}
        close={() => setOp(null)}
        del={c.del}
      />
    </>
  );
}

export default Calendar;
