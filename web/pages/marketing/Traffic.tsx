import type { MarketingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { N } from "../../../src/calculations";
import { useState } from "react";
import { Slider, Field, NumberInput } from "../../ui/Fields";
import { brl, pct, num } from "../../shared/format";
import { StatusLabel, Kpi } from "../../ui/Indicators";
import { CRST } from "../../shared/options";
import { EditableTable } from "../../ui/Table";
import { Drawer } from "../../ui/Drawer";

function Traffic({ S, P, mut, only }: MarketingProps & { only?: "sim" | "cr" }) {
  const T = S.traffic,
    ts = T.sim,
    set = <K extends keyof typeof ts>(k: K, v: (typeof ts)[K]) =>
      mut((n) => (n.traffic.sim[k] = v)),
    cr = createCollection(mut, (n) => n.creatives);
  const leads = ts.cpl > 0 ? ts.inv / ts.cpl : null,
    sales = leads != null ? (leads * ts.conv) / 100 : null,
    cac = sales != null && sales > 0 ? ts.inv / sales : null,
    cacT = sales != null && sales > 0 ? (ts.inv + N(ts.extra)) / sales : null;
  const [flt, setF] = useState({ camp: "", fmt: "", etapa: "", status: "" }),
    [op, setOp] = useState<string | null>(null);
  const list = S.creatives.filter((x) =>
      (Object.keys(flt) as (keyof typeof flt)[]).every((k) => !flt[k] || x[k] === flt[k]),
    ),
    opts = (k: keyof typeof flt) => ["", ...new Set(S.creatives.map((x) => x[k]))];
  if (only === "sim")
    return (
      <div className="g g2">
        <div className="card">
          <h3>
            Simulador de aquisição <small>hipótese, não resultado</small>
          </h3>
          <div className="g" style={{ gap: "16px" }}>
            <Slider
              id="t-inv"
              l="Investimento"
              v={ts.inv}
              min={0}
              max={20000}
              step={100}
              fmt={brl}
              on={(v) => set("inv", v)}
            />
            <Slider
              id="t-cpl"
              l="Custo por lead"
              v={ts.cpl}
              min={0}
              max={60}
              fmt={brl}
              on={(v) => set("cpl", v)}
            />
            <Slider
              id="t-conv"
              l="Conversão de leads (%)"
              v={ts.conv}
              min={0}
              max={40}
              step={0.5}
              fmt={pct}
              on={(v) => set("conv", v)}
            />
            <Slider
              id="t-org"
              l="Vendas de outros canais"
              v={ts.org}
              min={0}
              max={150}
              on={(v) => set("org", v)}
            />
            <Slider
              id="t-tk"
              l="Ticket médio"
              v={ts.ticket}
              min={0}
              max={1500}
              step={10}
              fmt={brl}
              on={(v) => set("ticket", v)}
            />
            <Field l="Outros custos comerciais (R$)">
              <NumberInput v={ts.extra} step={100} on={(v) => set("extra", v)} />
            </Field>
          </div>
        </div>
        <div className="card">
          <h3>
            Resultado <StatusLabel t="Simulação" />
          </h3>
          <div className="g g2" style={{ gap: "10px" }}>
            <Kpi l="Leads" v={num(leads)} />
            <Kpi l="Vendas atribuídas" v={num(sales)} />
            <Kpi l="CAC de mídia" v={brl(cac)} />
            <Kpi l="CAC total" v={brl(cacT)} />
            <Kpi l="Vendas totais" v={num(sales != null ? sales + N(ts.org) : null)} />
            <Kpi l="Receita atribuída" v={brl(sales != null ? sales * ts.ticket : null)} />
          </div>
        </div>
      </div>
    );
  return (
    <>
      <div className="card">
        <h3>
          Banco de criativos{" "}
          <small>
            {list.length} de {S.creatives.length}
          </small>
        </h3>
        <div className="row" style={{ marginBottom: "10px" }}>
          {(
            [
              ["camp", "Campanha"],
              ["fmt", "Formato"],
              ["etapa", "Etapa"],
              ["status", "Status"],
            ] as const
          ).map(([k, l]) => (
            <Field key={k} l={l}>
              <select value={flt[k]} onChange={(e) => setF({ ...flt, [k]: e.target.value })}>
                {(k === "status" ? ["", ...CRST] : opts(k)).map((o) => (
                  <option key={o} value={o}>
                    {o || "Todos"}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
        <EditableTable
          rows={list}
          set={cr.set}
          del={cr.del}
          open={setOp}
          add={() =>
            cr.add({
              head: "Novo criativo",
              obj: "",
              etapa: "Topo",
              fmt: "Reel",
              camp: "Revelação",
              pub: "",
              hook: "",
              rot: "",
              copy: "",
              cta: "",
              status: "Ideia",
              resp: "",
              inv: null,
              res: "",
            })
          }
          cols={[
            { k: "head", l: "Headline", w: "260px" },
            {
              k: "camp",
              l: "Campanha",
              t: "sel",
              o: [
                "Antecipação",
                "Revelação",
                "Lançamento comercial",
                "Conversão",
                "Última chamada",
                "Pré-lançamento",
                "Abertura",
                "Tração",
                "Fechamento",
              ],
            },
            { k: "etapa", l: "Etapa", t: "sel", o: ["Topo", "Meio", "Fundo", "Remarketing"] },
            {
              k: "fmt",
              l: "Formato",
              t: "sel",
              o: ["Reel", "Vídeo", "Carrossel", "Imagem", "Story"],
            },
            { k: "status", l: "Status", t: "sel", o: CRST },
            { k: "resp", l: "Responsável", t: "combo" },
            { k: "inv", l: "Investido", t: "n", n: 1, step: 50 },
            { k: "res", l: "Resultado", w: "140px" },
          ]}
        />
      </div>
      <Drawer
        title="Criativo"
        rec={S.creatives.find((x) => x.id === op)}
        set={cr.set}
        close={() => setOp(null)}
        del={cr.del}
        fields={[
          { k: "head", l: "Headline" },
          { k: "obj", l: "Objetivo" },
          {
            k: "etapa",
            l: "Etapa do funil",
            t: "sel",
            o: ["Topo", "Meio", "Fundo", "Remarketing"],
          },
          {
            k: "fmt",
            l: "Formato",
            t: "sel",
            o: ["Reel", "Vídeo", "Carrossel", "Imagem", "Story"],
          },
          { k: "camp", l: "Campanha" },
          { k: "pub", l: "Público" },
          { k: "hook", l: "Hook" },
          { k: "rot", l: "Roteiro", t: "area" },
          { k: "copy", l: "Copy", t: "area" },
          { k: "cta", l: "CTA" },
          { k: "status", l: "Status de produção", t: "sel", o: CRST },
          { k: "resp", l: "Responsável", t: "combo" },
          { k: "inv", l: "Investimento realizado (R$)", t: "n", step: 50 },
          { k: "res", l: "Resultado", t: "area" },
        ]}
      />
    </>
  );
}
export { Traffic };
