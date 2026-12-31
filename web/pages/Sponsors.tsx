import type { Metrics, PageProps } from "../shared/page";
import type { DrawerField } from "../ui/Drawer";

type Amount = number | null;
type Quota = { id: string; name: string; q: Amount; v: Amount; tk: Amount; ben?: string };
export type Lead = {
  id: string;
  name: string;
  seg: string;
  owner: string;
  contact: string;
  quota: string;
  prop: Amount;
  neg: Amount;
  contr: Amount;
  recv: Amount;
  recvDate: string;
  stage: string;
  prob: Amount;
  next: string;
  ncontact: string;
  ben: string;
  excl: string;
  type: string;
  permuta: Amount;
  costId: string;
  saving: Amount;
  notes: string;
};
type SponsorState = {
  sp: { leads: Lead[]; quotas: Quota[]; alt: Quota[]; model: string; territories: string[] };
  costs: { id: string }[];
  spProfiles: string[];
  decisions: {
    id: string;
    date: string;
    subj: string;
    prev: string;
    dec: string;
    why: string;
    resp: string;
    fin: string;
    st: string;
    src: string;
    next: string;
  }[];
};
import { useState } from "react";
import { createCollection } from "../shared/collection";
import { sum, N, today } from "../../src/calculations";
import { SPST2 } from "../shared/options";
import { uid, iso, brl, pct, brd } from "../shared/format";
import { PageHeading } from "../ui/Layout";
import { Kpi, Tag } from "../ui/Indicators";
import { Field, NumberInput, TextList } from "../ui/Fields";
import { EditableTable } from "../ui/Table";
import { Kanban } from "../ui/Kanban";
import { Drawer } from "../ui/Drawer";

function Sponsors({
  S,
  P,
  mut,
}: PageProps<SponsorState, Pick<Metrics, "spPlan" | "spC" | "spR" | "spW" | "spNeg" | "spPerm">>) {
  const [op, setOp] = useState<string | null>(null),
    [view, setView] = useState("Kanban");
  const L = createCollection(mut, (n) => n.sp.leads),
    Q = createCollection(mut, (n) => n.sp.quotas),
    A = createCollection(mut, (n) => n.sp.alt);
  const altT = sum(S.sp.alt, (q) => N(q.q) * N(q.v));
  const blank = (st?: string) => ({
    name: "Nova empresa",
    seg: "",
    owner: "",
    contact: "",
    quota: S.sp.quotas[0]?.name || "",
    prop: null,
    neg: null,
    contr: null,
    recv: null,
    recvDate: "",
    stage: st || "Mapeado",
    prob: null,
    next: "",
    ncontact: "",
    ben: "",
    excl: "",
    type: "Dinheiro",
    permuta: null,
    costId: "",
    saving: null,
    notes: "",
  });
  const fields: DrawerField<Lead>[] = [
    { k: "name", l: "Empresa" },
    { k: "seg", l: "Segmento" },
    { k: "owner", l: "Responsável pelo relacionamento", t: "combo" },
    { k: "contact", l: "Contato" },
    {
      k: "quota",
      l: "Cota proposta",
      t: "sel",
      o: ["", ...S.sp.quotas.map((q) => q.name), ...S.sp.alt.map((q) => q.name)],
    },
    { k: "type", l: "Tipo", t: "sel", o: ["Dinheiro", "Permuta", "Misto"] },
    { k: "prop", l: "Valor proposto (R$)", t: "n", step: 500 },
    { k: "neg", l: "Valor negociado (R$)", t: "n", step: 500 },
    { k: "contr", l: "Valor contratado em dinheiro (R$)", t: "n", step: 500 },
    { k: "recv", l: "Valor recebido (R$)", t: "n", step: 500 },
    { k: "recvDate", l: "Data do recebimento", t: "d" },
    { k: "permuta", l: "Valor econômico da permuta (R$)", t: "n", step: 100 },
    {
      k: "costId",
      l: "Permuta: despesa que substitui",
      t: "sel",
      o: ["", ...S.costs.map((c) => c.id)],
    },
    { k: "saving", l: "Permuta: economia real (R$)", t: "n", step: 100 },
    { k: "stage", l: "Etapa", t: "sel", o: SPST2 },
    { k: "prob", l: "Probabilidade de fechamento (%)", t: "n", step: 5 },
    { k: "next", l: "Próxima ação" },
    { k: "ncontact", l: "Data do próximo contato", t: "d" },
    { k: "excl", l: "Exclusividade de categoria" },
    { k: "ben", l: "Benefícios acordados", t: "area" },
    { k: "notes", l: "Observações", t: "area" },
  ];
  const adopt = () =>
    mut((n) => {
      n.decisions.push({
        id: uid(),
        date: iso(today()),
        subj: "Modelo de patrocínio",
        prev: n.sp.quotas.map((q) => q.q + " × " + q.name + " " + brl(N(q.v))).join(", "),
        dec: n.sp.alt.map((q) => q.q + " × " + q.name + " " + brl(N(q.v))).join(", "),
        why: "",
        resp: "",
        fin: brl(sum(n.sp.alt, (q) => N(q.q) * N(q.v))),
        st: "Proposta",
        src: "Command Center",
        next: "Aprovar com a diretoria",
      });
      const a = n.sp.alt;
      n.sp.alt = n.sp.quotas.map((q) => ({ id: q.id, name: q.name, q: q.q, v: q.v, tk: q.tk }));
      n.sp.quotas = a.map((q) => ({ ...q, tk: q.tk ?? 1, ben: q.ben || n.sp.alt[0]?.ben || "" }));
      n.sp.model = "Proposto";
    });
  return (
    <>
      <PageHeading
        t="Patrocinadores"
        a="e CRM."
        p="Modelo proposto até aprovação formal. Nenhuma empresa conta como patrocinadora antes de chegar a Fechado."
      />
      <div className="g g4">
        <Kpi
          tone="hero"
          l="Potencial do modelo"
          v={brl(P.spPlan)}
          sub={S.sp.quotas.map((q) => q.q + " × " + brl(N(q.v))).join(" + ")}
        />
        <Kpi
          tone={P.spC ? "" : "none"}
          l="Contratado (dinheiro)"
          v={P.spC ? brl(P.spC) : "Nenhum"}
          sub={pct(P.spPlan ? (P.spC / P.spPlan) * 100 : null) + " do potencial"}
        />
        <Kpi
          l="Recebido · em aberto"
          v={brl(P.spR)}
          sub={"Em aberto " + brl(Math.max(0, P.spC - P.spR))}
        />
        <Kpi
          l="Pipeline ponderado"
          v={brl(P.spW)}
          sub={"Em negociação " + brl(P.spNeg) + (P.spPerm ? " · permutas " + brl(P.spPerm) : "")}
        />
      </div>
      <div className="g g2">
        <div className="card">
          <h3>
            Modelo ativo <Tag s={S.sp.model} />
          </h3>
          {S.sp.quotas.map((q) => (
            <div key={q.id} className="box" style={{ marginBottom: "10px" }}>
              <input
                aria-label="Nome da cota"
                value={q.name}
                onChange={(e) => Q.set(q.id, "name", e.target.value)}
                style={{ font: 'italic 24px "Instrument Serif"', border: 0, background: "none" }}
              />
              <div className="g g3" style={{ gap: "8px" }}>
                <Field l="Quantidade">
                  <NumberInput v={q.q} on={(v) => Q.set(q.id, "q", v)} />
                </Field>
                <Field l="Valor (R$)">
                  <NumberInput v={q.v} step={500} on={(v) => Q.set(q.id, "v", v)} />
                </Field>
                <Field l="Ingressos por empresa">
                  <NumberInput v={q.tk} on={(v) => Q.set(q.id, "tk", v)} />
                </Field>
              </div>
              <Field l="Contrapartidas (uma por linha)">
                <textarea
                  value={q.ben || ""}
                  onChange={(e) => Q.set(q.id, "ben", e.target.value)}
                  style={{ minHeight: "120px" }}
                />
              </Field>
              <button className="x" aria-label="Remover cota" onClick={() => Q.del(q.id)}>
                ×
              </button>
            </div>
          ))}
          <div className="row">
            <button
              className="ghost"
              onClick={() => Q.add({ name: "Nova cota", q: 1, v: 0, tk: 1, ben: "" })}
            >
              + Cota
            </button>
            <Field l="Status do modelo">
              <select
                value={S.sp.model}
                onChange={(e) => mut((n) => (n.sp.model = e.target.value))}
              >
                {["Proposto", "Em validação", "Aprovado"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <div className="card">
          <h3>
            Cenário alternativo <small>para avaliação, não substitui o modelo</small>
          </h3>
          <EditableTable
            rows={S.sp.alt}
            set={A.set}
            del={A.del}
            add={() => A.add({ name: "Nova cota", q: 1, v: 0, tk: 1 })}
            cols={[
              { k: "name", l: "Cota", w: "180px" },
              { k: "q", l: "Qtd", t: "n", n: 1 },
              { k: "v", l: "Valor", t: "n", n: 1, step: 500 },
              { l: "Total", n: 1, calc: (r) => brl(N(r.q) * N(r.v)) },
            ]}
          />
          <p className="small">
            Potencial: <b>{brl(altT)}</b> · diferença para o modelo: {brl(altT - P.spPlan)}
          </p>
          <button onClick={adopt}>Trocar pelo modelo ativo</button>
          <p className="small muted">
            A troca fica registrada no histórico de decisões como proposta.
          </p>
          <h4 style={{ margin: "16px 0 6px" }}>Territórios protegidos</h4>
          <TextList
            items={S.sp.territories}
            on={(v) =>
              mut((n) => {
                n.sp.territories = v;
              })
            }
          />
        </div>
      </div>
      <div className="card">
        <h3>Segmentos prioritários</h3>
        <div className="chain">
          {S.spProfiles.filter(Boolean).map((x, i) => (
            <span key={i}>{x}</span>
          ))}
        </div>
        <details className="ed">
          <summary>Editar segmentos</summary>
          <TextList
            items={S.spProfiles}
            on={(v) =>
              mut((n) => {
                n.spProfiles = v;
              })
            }
          />
        </details>
      </div>
      <div className="card">
        <h3>Pipeline</h3>
        <div className="row" style={{ marginBottom: "12px" }}>
          <div className="pills">
            {["Kanban", "Tabela"].map((v) => (
              <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={() => L.add(blank())}>+ Empresa</button>
        </div>
        {view === "Kanban" ? (
          <Kanban
            items={S.sp.leads}
            stages={SPST2}
            k="stage"
            move={(id, st) => L.set(id, "stage", st)}
            open={setOp}
            add={(st) => L.add(blank(st))}
            card={(x) => (
              <>
                <b>{x.name}</b>
                <small>
                  {x.seg}
                  {x.type !== "Dinheiro" ? " · " + x.type.toLowerCase() : ""}
                </small>
                {x.owner ? <small>Resp.: {x.owner}</small> : null}
                <small>
                  {N(x.contr) || N(x.neg) || N(x.prop)
                    ? brl(N(x.contr) || N(x.neg) || N(x.prop))
                    : "sem valor"}
                  {x.prob != null ? " · " + x.prob + "%" : ""}
                </small>
                {x.next ? (
                  <small>
                    → {x.next}
                    {x.ncontact ? " em " + brd(x.ncontact) : ""}
                  </small>
                ) : null}
              </>
            )}
          />
        ) : (
          <EditableTable
            rows={S.sp.leads}
            set={L.set}
            del={L.del}
            open={setOp}
            cols={[
              { k: "name", l: "Empresa", w: "150px" },
              { k: "seg", l: "Segmento", w: "150px" },
              { k: "type", l: "Tipo", t: "sel", o: ["Dinheiro", "Permuta", "Misto"] },
              { k: "owner", l: "Responsável", t: "combo" },
              { k: "neg", l: "Negociado", t: "n", n: 1, step: 500 },
              { k: "contr", l: "Contratado", t: "n", n: 1, step: 500 },
              { k: "recv", l: "Recebido", t: "n", n: 1, step: 500 },
              { l: "Em aberto", n: 1, calc: (r) => brl(Math.max(0, N(r.contr) - N(r.recv))) },
              { k: "stage", l: "Etapa", t: "sel", o: SPST2 },
              { k: "prob", l: "Prob. %", t: "n", n: 1, step: 5 },
              { k: "next", l: "Próxima ação", w: "150px" },
              { k: "ncontact", l: "Próximo contato", t: "d" },
              { k: "excl", l: "Exclusividade", w: "130px" },
            ]}
          />
        )}
        <p className="small muted">
          Valor contratado conta como receita em dinheiro. Permuta tem valor econômico, mas não
          entra no caixa: só reduz a despesa que substitui. Misto usa os dois campos.
        </p>
      </div>
      <Drawer
        title="Empresa"
        rec={S.sp.leads.find((x) => x.id === op)}
        fields={fields}
        set={L.set}
        close={() => setOp(null)}
        del={L.del}
      />
    </>
  );
}

export default Sponsors;
