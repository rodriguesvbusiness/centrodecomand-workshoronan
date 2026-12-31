import type { CSSProperties } from "react";
import type { PageProps } from "../shared/page";
import type { CrmEntry } from "./models/crm";

type BsLead = {
  id: string;
  date: string;
  name: string;
  contact: string;
  region: string;
  exp: string;
  spec: string;
  diff: string;
  visag: string;
  edu: string;
  pot: string;
  origin: string;
  consent: boolean;
  academy: boolean;
  crmId: string;
  interest?: string;
};
type FunnelState = {
  crm: CrmEntry[];
  bsLeads: BsLead[];
  bowtie: { id: string; name: string; items: string[] }[];
  funnels: { id: string; name: string; steps: string[] }[];
  lots: { name: string }[];
};
import { createCollection } from "../shared/collection";
import { CRMST } from "../shared/options";
import { CONF, today } from "../../src/calculations";
import { uid, iso, brd, num } from "../shared/format";
import { PageHeading, Chain } from "../ui/Layout";
import React from "react";
import { InlineInput, TextList } from "../ui/Fields";
import { Bars, Kpi } from "../ui/Indicators";
import { EditableTable } from "../ui/Table";

function Funnel({ S, mut, go }: PageProps<FunnelState>) {
  const b = createCollection(mut, (n) => n.bowtie),
    bl = createCollection(mut, (n) => n.bsLeads),
    fu = createCollection(mut, (n) => n.funnels);
  const idx = (s: string) => CRMST.indexOf(s),
    live = S.crm.filter((r) => r.stage !== "Cancelado" && r.prod !== "Cortesia");
  const cnt = [
    live.length,
    live.filter((r) => idx(r.stage) >= 1).length,
    live.filter((r) => CONF.includes(r.stage)).length,
    live.filter((r) => idx(r.stage) >= idx("Comparecimento")).length,
    live.filter((r) => idx(r.stage) >= idx("Pós-evento")).length,
    live.filter((r) => r.stage === "Nova oportunidade").length +
      S.bsLeads.filter((x) => x.academy).length,
  ];
  const W = [100, 78, 56, 56, 78, 100];
  const toCrm = (id: string) =>
    mut((n) => {
      const x = n.bsLeads.find((y) => y.id === id);
      if (!x || x.crmId) return;
      const rid = uid();
      n.crm.push({
        id: rid,
        date: iso(today()),
        name: x.name || "Lead BarberScore",
        contact: x.contact || "",
        city: x.region || "",
        perfil: x.spec || "",
        origem: "BarberScore",
        amb: "",
        prod: x.interest === "Prático" ? "Prático" : "Workshop",
        lot: n.lots[0]?.name || "",
        qty: 1,
        vWs: 0,
        vPr: 0,
        disc: 0,
        paid: null,
        refund: 0,
        forma: "",
        stage: "Lead qualificado",
        next: "",
        resp: "",
        due: "",
        occCat: "",
        bsId: x.id,
        notes: "Criado a partir do BarberScore.",
      });
      x.crmId = rid;
    });
  const conv = (x: BsLead) => {
    const r = S.crm.find((y) => y.id === x.crmId);
    return r && CONF.includes(r.stage) ? r.prod : "";
  };
  const bsl = S.bsLeads,
    cw = bsl.filter((x) => /Workshop/.test(conv(x))).length,
    cp = bsl.filter((x) => /prático|Prático/.test(conv(x))).length;
  return (
    <>
      <PageHeading
        t="Funil de vendas"
        a="e Revenue Architecture."
        p="Modelo Bowtie: o evento é o ponto de conversão e o começo de uma nova jornada de relacionamento."
      />
      <div className="card">
        <h3>
          Bowtie <small>contagens vêm do CRM</small>
        </h3>
        <div className="bowtie">
          {S.bowtie.map((s, i) => (
            <React.Fragment key={s.id}>
              {i === 3 ? (
                <div className="knot">
                  <b>{S.meta.name}</b>
                  <small>
                    {brd(S.meta.dateWs)}
                    {S.meta.dateStatus !== "Confirmada" ? " (a validar)" : ""}
                  </small>
                </div>
              ) : null}
              <div className="bt" style={{ "--h": W[i] + "%" } as CSSProperties}>
                <div className="bt-shape">
                  <em>{cnt[i]}</em>
                </div>
                <InlineInput
                  label="Etapa"
                  v={s.name}
                  on={(v) => b.set(s.id, "name", v)}
                  style={{ font: '500 15px "Instrument Sans"', textAlign: "center" }}
                />
                <details className="ed">
                  <summary>{s.items.length} itens</summary>
                  <TextList items={s.items} on={(v) => b.set(s.id, "items", v)} />
                </details>
              </div>
            </React.Fragment>
          ))}
        </div>
        <p className="small muted">
          Aquisição: todos os leads. Qualificação: passaram da captação. Conversão: vendas
          confirmadas. Entrega: compareceram. Retenção: pós-evento. Expansão: novas oportunidades e
          conversões em produtos futuros.
        </p>
      </div>
      <div className="card">
        <h3>Etapas do CRM</h3>
        <Bars
          fmt={num}
          items={CRMST.filter((s) => s !== "Cancelado").map((s) => ({
            l: s,
            v: S.crm.filter((r) => r.stage === s).length,
          }))}
        />
        <button className="ghost" style={{ marginTop: "10px" }} onClick={() => go("crm")}>
          Abrir CRM
        </button>
      </div>
      <div className="card">
        <h3>
          BarberScore{" "}
          <small>
            inteligência comercial e diagnóstico; preenchimento opcional para quem já quer comprar
          </small>
        </h3>
        <div className="g g4">
          <Kpi l="Diagnósticos realizados" v={bsl.length} />
          <Kpi l="Convertidos no workshop" v={cw} />
          <Kpi l="Convertidos no prático" v={cp} />
          <Kpi l="Convertidos em produtos da Academy" v={bsl.filter((x) => x.academy).length} />
        </div>
        <div style={{ marginTop: "12px" }}>
          <EditableTable
            rows={bsl}
            set={bl.set}
            del={bl.del}
            add={() =>
              bl.add({
                date: iso(today()),
                name: "",
                contact: "",
                region: "",
                exp: "",
                spec: "",
                diff: "",
                visag: "Alto",
                edu: "Sim",
                pot: "Médio",
                origin: "",
                consent: false,
                academy: false,
                crmId: "",
              })
            }
            empty="Nenhum diagnóstico registrado."
            cols={[
              { k: "date", l: "Data", t: "d" },
              { k: "name", l: "Nome", w: "140px" },
              { k: "region", l: "Região" },
              {
                k: "exp",
                l: "Experiência",
                t: "sel",
                o: ["", "Até 1 ano", "1 a 3 anos", "3 a 5 anos", "Mais de 5 anos"],
              },
              { k: "spec", l: "Especialização" },
              { k: "diff", l: "Principal dificuldade", w: "160px" },
              { k: "visag", l: "Interesse em visagismo", t: "sel", o: ["Alto", "Médio", "Baixo"] },
              { k: "edu", l: "Educação continuada", t: "sel", o: ["Sim", "Talvez", "Não"] },
              { k: "pot", l: "Potencial de compra", t: "sel", o: ["Alto", "Médio", "Baixo"] },
              { k: "origin", l: "Origem do lead" },
              { k: "consent", l: "Consentimento", t: "chk" },
              { k: "academy", l: "Comprou na Academy", t: "chk" },
              {
                l: "CRM",
                calc: (r) =>
                  r.crmId ? (
                    <small>{conv(r) || "No CRM"}</small>
                  ) : (
                    <button
                      className="ghost small"
                      onClick={() => toCrm(r.id)}
                      disabled={!r.consent}
                    >
                      Enviar ao CRM
                    </button>
                  ),
              },
            ]}
          />
        </div>
        <p className="small muted">
          Dados pessoais só com finalidade transparente e consentimento. O botão Enviar ao CRM fica
          bloqueado sem consentimento.
        </p>
      </div>
      <div className="g g2">
        {S.funnels.map((f) => (
          <div className="card box" key={f.id}>
            <button className="x" aria-label="Remover funil" onClick={() => fu.del(f.id)}>
              ×
            </button>
            <InlineInput
              label="Nome do funil"
              v={f.name}
              on={(v) => fu.set(f.id, "name", v)}
              style={{ font: '500 17px "Instrument Sans"' }}
            />
            <Chain items={f.steps} />
            <details className="ed">
              <summary>Editar etapas</summary>
              <TextList items={f.steps} on={(v) => fu.set(f.id, "steps", v)} />
            </details>
          </div>
        ))}
        <button className="ghost" onClick={() => fu.add({ name: "Novo funil", steps: [] })}>
          + Funil
        </button>
      </div>
    </>
  );
}

export default Funnel;
