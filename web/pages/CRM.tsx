import type { Metrics, PageProps } from "../shared/page";
import type { DrawerField } from "../ui/Drawer";
import type { CrmEntry } from "./models/crm";

type CrmState = {
  crm: CrmEntry[];
  lots: { name: string; p: Record<string, number | null> }[];
  cats: { id: string }[];
  prac: { p: number | null }[];
  ambCfg: { discType: string; disc: number | null };
  channels: { name: string }[];
  amb: { name: string }[];
  fees: { methods: { name: string }[] };
  occ: { cats: { kind: string; name: string }[] };
  checkout: { platforms: string; status: string };
};
type FilterKey = "prod" | "amb" | "stage";
import { useState } from "react";
import { createCollection } from "../shared/collection";
import { N, today, isWs, isPr } from "../../src/calculations";
import { iso, brl, pct } from "../shared/format";
import { PRODS, CRMST } from "../shared/options";
import { PageHeading } from "../ui/Layout";
import { Kpi } from "../ui/Indicators";
import { Field } from "../ui/Fields";
import { Kanban } from "../ui/Kanban";
import { EditableTable } from "../ui/Table";
import { Drawer } from "../ui/Drawer";

function CRM({
  S,
  P,
  mut,
}: PageProps<
  CrmState,
  Pick<Metrics, "crmLeads" | "soldWs" | "soldPr" | "salesNet" | "cPaid" | "convRate">
>) {
  const [view, setView] = useState("Kanban"),
    [op, setOp] = useState<string | null>(null),
    [fl, setFl] = useState({ prod: "", amb: "", stage: "" });
  const c = createCollection(mut, (n) => n.crm);
  const lotP = (n: string | undefined) => {
      const l = S.lots.find((x) => x.name === n);
      return l ? N(l.p[S.cats[0]?.id ?? ""]) : 0;
    },
    prP = N(S.prac[0]?.p);
  const blank = (st?: string) => ({
    date: iso(today()),
    name: "Novo contato",
    contact: "",
    city: "",
    perfil: "",
    origem: "",
    amb: "",
    prod: "Workshop",
    lot: S.lots[0]?.name || "",
    qty: 1,
    vWs: lotP(S.lots[0]?.name),
    vPr: 0,
    disc: 0,
    paid: null,
    refund: 0,
    forma: "",
    stage: st || "Lead captado",
    next: "",
    resp: "",
    due: "",
    occCat: "",
    bsId: "",
    notes: "",
  });
  const setR = <K extends keyof CrmEntry>(id: string, k: K, v: CrmEntry[K]) =>
    mut((n) => {
      const r = n.crm.find((x) => x.id === id);
      if (!r) return;
      r[k] = v;
      if (k === "prod" || k === "lot") {
        r.vWs = isWs(r) ? lotP(r.lot) : 0;
        r.vPr = isPr(r) ? prP : 0;
        if (r.prod === "Cortesia") {
          r.vWs = 0;
          r.vPr = 0;
          r.occCat = r.occCat || "conv";
        }
      }
      if (
        k === "amb" &&
        v &&
        r.prod !== "Cortesia" &&
        !N(r.disc) &&
        n.ambCfg.discType === "Fixo (R$)"
      ) {
        r.disc = N(n.ambCfg.disc) * (N(r.qty) || 1);
      }
    });
  const list = S.crm.filter(
    (r) =>
      (!fl.prod || r.prod === fl.prod) &&
      (!fl.amb || r.amb === fl.amb) &&
      (!fl.stage || r.stage === fl.stage),
  );
  const tot = (r: CrmEntry) => (N(r.qty) || 1) * (N(r.vWs) + N(r.vPr)) - N(r.disc);
  const fields: DrawerField<CrmEntry>[] = [
    { k: "name", l: "Nome" },
    { k: "contact", l: "Contato" },
    { k: "city", l: "Cidade" },
    { k: "perfil", l: "Perfil profissional" },
    {
      k: "origem",
      l: "Origem",
      t: "sel",
      o: [
        "",
        ...S.channels.map((x) => x.name),
        "BarberScore",
        "Instagram",
        "WhatsApp",
        "Ronan Mendes",
      ],
    },
    { k: "amb", l: "Embaixador responsável", t: "sel", o: ["", ...S.amb.map((a) => a.name)] },
    { k: "prod", l: "Produto", t: "sel", o: PRODS },
    { k: "lot", l: "Lote", t: "sel", o: ["", ...S.lots.map((x) => x.name)] },
    { k: "qty", l: "Quantidade", t: "n" },
    { k: "vWs", l: "Valor nominal do workshop (R$)", t: "n", step: 10 },
    { k: "vPr", l: "Valor nominal do prático (R$)", t: "n", step: 50 },
    { k: "disc", l: "Desconto total (R$)", t: "n", step: 10 },
    { k: "paid", l: "Valor pago (R$)", t: "n", step: 10 },
    { k: "refund", l: "Estorno (R$)", t: "n", step: 10 },
    {
      k: "forma",
      l: "Forma de pagamento",
      t: "sel",
      o: ["", ...S.fees.methods.map((m) => m.name)],
    },
    { k: "stage", l: "Etapa", t: "sel", o: CRMST },
    { k: "next", l: "Próxima ação" },
    { k: "due", l: "Data da próxima ação ou vencimento", t: "d" },
    { k: "resp", l: "Responsável comercial", t: "combo" },
    {
      k: "occCat",
      l: "Cortesia: categoria de ocupação",
      t: "sel",
      o: ["", ...S.occ.cats.filter((x) => x.kind !== "pay").map((x) => x.name)],
    },
    { k: "date", l: "Data do registro", t: "d" },
    { k: "notes", l: "Observações", t: "area" },
  ];
  return (
    <>
      <PageHeading
        t="CRM"
        a="comercial."
        p="Cada venda confirmada aqui atualiza receita, estoque do lote, ocupação, ranking dos embaixadores e caixa."
      />
      <div className="g g4">
        <Kpi l="Leads no CRM" v={P.crmLeads} />
        <Kpi
          tone={P.soldWs ? "" : "none"}
          l="Ingressos confirmados"
          v={P.soldWs}
          sub={P.soldPr + " no prático"}
        />
        <Kpi l="Receita confirmada" v={brl(P.salesNet)} sub={"Recebido " + brl(P.cPaid)} />
        <Kpi l="Conversão" v={pct(P.convRate)} />
      </div>
      <div className="card">
        <h3>
          Checkout <small>{S.checkout.platforms}</small>
        </h3>
        <div className="g g2">
          <Field l="Plataformas">
            <input
              value={S.checkout.platforms}
              onChange={(e) => mut((n) => (n.checkout.platforms = e.target.value))}
            />
          </Field>
          <Field l="Situação da integração">
            <input
              value={S.checkout.status}
              onChange={(e) => mut((n) => (n.checkout.status = e.target.value))}
            />
          </Field>
        </div>
        <p className="small muted">
          Não há sincronização automática com BarbSuite ou Asaas neste painel. Lance as vendas aqui.
        </p>
      </div>
      <div className="card">
        <div className="row" style={{ marginBottom: "12px" }}>
          <div className="pills">
            {["Kanban", "Tabela"].map((v) => (
              <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
          {(
            [
              ["prod", "Produto", PRODS],
              ["amb", "Embaixador", S.amb.map((a) => a.name)],
              ["stage", "Etapa", CRMST],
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
          <button onClick={() => c.add(blank())}>+ Contato</button>
        </div>
        {view === "Kanban" ? (
          <Kanban
            items={list}
            stages={CRMST}
            k="stage"
            move={(id, st) => setR(id, "stage", st)}
            open={setOp}
            add={(st) => c.add(blank(st))}
            card={(r) => (
              <>
                <b>{r.name}</b>
                <small>
                  {r.prod}
                  {N(r.qty) > 1 ? " × " + r.qty : ""}
                  {r.lot && isWs(r) ? " · " + r.lot : ""}
                </small>
                <small>
                  {brl(tot(r))}
                  {N(r.paid) ? " · pago " + brl(N(r.paid)) : ""}
                </small>
                {r.amb ? <small>Embaixador: {r.amb}</small> : null}
                {r.next ? <small>→ {r.next}</small> : null}
              </>
            )}
          />
        ) : (
          <EditableTable
            rows={list}
            set={setR}
            del={c.del}
            open={setOp}
            cols={[
              { k: "date", l: "Data", t: "d" },
              { k: "name", l: "Nome", w: "150px" },
              { k: "prod", l: "Produto", t: "sel", o: PRODS },
              { k: "lot", l: "Lote", t: "sel", o: ["", ...S.lots.map((x) => x.name)] },
              { k: "qty", l: "Qtd", t: "n", n: 1 },
              { l: "Nominal", n: 1, calc: (r) => brl((N(r.qty) || 1) * (N(r.vWs) + N(r.vPr))) },
              { k: "disc", l: "Desconto", t: "n", n: 1, step: 10 },
              { k: "paid", l: "Pago", t: "n", n: 1, step: 10 },
              {
                k: "forma",
                l: "Pagamento",
                t: "sel",
                o: ["", ...S.fees.methods.map((m) => m.name)],
              },
              { k: "amb", l: "Embaixador", t: "sel", o: ["", ...S.amb.map((a) => a.name)] },
              { k: "stage", l: "Etapa", t: "sel", o: CRMST },
              { k: "resp", l: "Responsável", t: "combo" },
            ]}
          />
        )}
      </div>
      <Drawer
        title="Contato"
        rec={S.crm.find((x) => x.id === op)}
        fields={fields}
        set={setR}
        close={() => setOp(null)}
        del={c.del}
      />
    </>
  );
}

export default CRM;
