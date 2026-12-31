import type { Metrics, PageProps } from "../shared/page";

type Ambassador = {
  id: string;
  name: string;
  unit: string;
  code: string;
  link: string;
  goal: number | null;
  leads: number | null;
  ben: string;
};
type AmbState = {
  amb: Ambassador[];
  ambCfg: {
    min: number | null;
    disc: number | null;
    discType: string;
    maxCourt: number | null;
    elig: string;
    rules: string;
    status: string;
  };
  meta: { varCost: number | null };
};
type AmbMetrics = Pick<Metrics, "O" | "avgWs"> & {
  AM: {
    contemplated: number;
    L: (Ambassador & {
      pos: number;
      sales: number;
      gross: number;
      disc: number;
      net: number;
      leads: number;
      conv: number | null;
      ok: boolean;
    })[];
  };
};
import { createCollection } from "../shared/collection";
import { useState } from "react";
import { sum, N } from "../../src/calculations";
import { PageHeading } from "../ui/Layout";
import { Kpi, Tag, Bars } from "../ui/Indicators";
import { brl, num, pct } from "../shared/format";
import { Field, NumberInput } from "../ui/Fields";
import { EditableTable } from "../ui/Table";

function Ambassadors({ S, P, mut }: PageProps<AmbState, AmbMetrics>) {
  const c = createCollection(mut, (n) => n.amb),
    cfg = S.ambCfg,
    set = <K extends keyof AmbState["ambCfg"]>(k: K, v: AmbState["ambCfg"][K]) =>
      mut((n) => (n.ambCfg[k] = v)),
    AM = P.AM,
    [byU, setByU] = useState(false);
  const L = AM.L,
    units = [...new Set(L.map((a) => a.unit || "Sem unidade"))];
  const disc = sum(L, (a) => a.disc),
    gross = sum(L, (a) => a.gross),
    sales = sum(L, (a) => a.sales),
    court = AM.contemplated;
  const inc = court * N(S.meta.varCost),
    opp = P.O.remaining <= 0 ? court * P.avgWs : 0;
  return (
    <>
      <PageHeading
        t="Embaixadores"
        a="e ranking."
        p="Barbeiros da rede vendem com código próprio. Vendas vêm do CRM, pelo campo Embaixador."
      />
      <div className="g g4">
        <Kpi l="Embaixadores" v={S.amb.length} />
        <Kpi
          tone={sales ? "" : "none"}
          l="Ingressos vendidos pelo canal"
          v={sales}
          sub={"Receita bruta " + brl(gross)}
        />
        <Kpi l="Descontos concedidos" v={brl(disc)} sub={"Receita líquida " + brl(gross - disc)} />
        <Kpi l="Contemplados" v={court} sub={"Meta de " + cfg.min + " vendas"} />
      </div>
      <div className="card">
        <h3>
          Regras do incentivo <Tag s={cfg.status} />
        </h3>
        <div className="g g4">
          <Field l="Vendas mínimas para o acesso">
            <NumberInput v={cfg.min} on={(v) => set("min", v)} />
          </Field>
          <Field l="Desconto">
            <NumberInput v={cfg.disc} on={(v) => set("disc", v)} />
          </Field>
          <Field l="Tipo de desconto">
            <select value={cfg.discType} onChange={(e) => set("discType", e.target.value)}>
              {["Fixo (R$)", "Percentual (%)"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field l="Limite de cortesias">
            <NumberInput v={cfg.maxCourt} on={(v) => set("maxCourt", v)} />
          </Field>
        </div>
        <div className="g g2" style={{ marginTop: "10px" }}>
          <Field l="Critérios de elegibilidade">
            <textarea value={cfg.elig} onChange={(e) => set("elig", e.target.value)} />
          </Field>
          <Field l="Regras de premiação">
            <textarea value={cfg.rules} onChange={(e) => set("rules", e.target.value)} />
          </Field>
        </div>
        <div className="row" style={{ marginTop: "8px" }}>
          <Field l="Status das regras">
            <select value={cfg.status} onChange={(e) => set("status", e.target.value)}>
              {["Pendente de validação", "Aprovada"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
        </div>
        <p className="small muted">
          Desconto de referência de R$ 50 na pré-venda (o lote de pré-venda já sai a R$ 450).
          Validar se o definitivo será fixo ou percentual. O acesso conquistado é ao workshop, nunca
          ao prático.
        </p>
      </div>
      <div className="card">
        <h3>
          Ranking <small>{byU ? "por unidade" : "geral"}</small>
        </h3>
        <div className="pills" style={{ marginBottom: "10px" }}>
          <button className={!byU ? "on" : ""} onClick={() => setByU(false)}>
            Geral
          </button>
          <button className={byU ? "on" : ""} onClick={() => setByU(true)}>
            Por unidade
          </button>
        </div>
        {byU ? (
          <Bars
            fmt={num}
            items={units.map((u) => ({
              l: u,
              v: sum(
                L.filter((a) => (a.unit || "Sem unidade") === u),
                (a) => a.sales,
              ),
            }))}
          />
        ) : null}
        <EditableTable<(typeof L)[number], keyof Ambassador>
          rows={
            byU
              ? [...L].sort((a, b) => (a.unit || "").localeCompare(b.unit || "") || a.pos - b.pos)
              : L
          }
          set={c.set}
          del={c.del}
          add={() =>
            c.add({
              name: "",
              unit: "",
              code: "",
              link: "",
              goal: N(cfg.min),
              leads: null,
              ben: "",
            })
          }
          empty="Nenhum embaixador cadastrado. Adicione os barbeiros da rede e use o nome deles no CRM."
          cols={[
            { l: "#", n: 1, calc: (r) => r.pos },
            { k: "name", l: "Nome", w: "150px", ph: "Nome do barbeiro" },
            {
              k: "unit",
              l: "Unidade",
              t: "sel",
              o: ["", "Iguatemi", "RioMar Fortaleza", "RioMar Kennedy", "Conceito", "Benfica"],
            },
            { k: "code", l: "Cupom" },
            { k: "link", l: "Link", w: "140px" },
            { k: "goal", l: "Meta", t: "n", n: 1 },
            { k: "leads", l: "Leads", t: "n", n: 1, ph: "auto" },
            { l: "Vendas", n: 1, calc: (r) => r.sales },
            { l: "Receita", n: 1, calc: (r) => brl(r.net) },
            { l: "Desconto", n: 1, calc: (r) => brl(r.disc) },
            { l: "Conversão", n: 1, calc: (r) => pct(r.conv) },
            {
              l: "Benefício",
              calc: (r) =>
                r.ok ? (
                  <Tag s="Confirmado" />
                ) : (
                  <small className="muted">faltam {Math.max(0, N(cfg.min) - r.sales)}</small>
                ),
            },
          ]}
        />
      </div>
      <div className="card">
        <h3>Eficiência do canal</h3>
        <div className="g g4">
          <Kpi l="Receita líquida estimada" v={brl(gross - disc)} />
          <Kpi
            l="Custo incremental das cortesias"
            v={brl(inc)}
            sub={court + " × custo variável por pessoa (" + brl(N(S.meta.varCost)) + ")"}
          />
          <Kpi
            l="CAC indireto"
            v={brl(sales ? (disc + inc) / sales : null)}
            sub="(Descontos + custo incremental) ÷ vendas"
          />
          <Kpi
            l="Custo de oportunidade"
            v={brl(opp)}
            sub={
              opp
                ? "Vagas esgotadas: a cortesia tira uma venda"
                : "Zero enquanto houver vagas sobrando"
            }
          />
        </div>
        <p className="small muted">
          Só o custo incremental entra no resultado. O custo de oportunidade é informativo e só
          existe quando a vaga poderia ser vendida. Impacto na ocupação: {court} pessoas em
          Barbeiros contemplados.
        </p>
        <div className="g g2" style={{ marginTop: "10px" }}>
          <Field l="Custo variável por participante (R$)">
            <NumberInput v={S.meta.varCost} step={5} on={(v) => mut((n) => (n.meta.varCost = v))} />
          </Field>
        </div>
      </div>
    </>
  );
}

export default Ambassadors;
