import type { PricingProps } from "./types";
import { createCollection } from "../../shared/collection";
import React, { useState } from "react";
import { uid, brl } from "../../shared/format";
import { Kpi, ProgressBar } from "../../ui/Indicators";
import { EditableTable } from "../../ui/Table";
import { NumberInput, Field } from "../../ui/Fields";
import { LOTST } from "../../shared/options";
import { lotQ, N } from "../../../src/calculations";

function Lots({ S, P, mut }: PricingProps) {
  const l = createCollection(mut, (n) => n.lots),
    [delC, setDelC] = useState<string | null>(null),
    O = P.O;
  const setLot = (id: string, k: "q" | "p", cid: string, v: number | null) =>
    mut((n) => {
      const r = n.lots.find((x) => x.id === id);
      if (r) {
        r[k] = r[k] || {};
        r[k][cid] = v;
      }
    });
  const addCat = () =>
    mut((n) => {
      const id = uid();
      n.cats.push({ id, name: "Nova categoria " + (n.cats.length + 1) });
      n.lots.forEach((x) => {
        x.q[id] = 0;
        x.p[id] = 0;
      });
    });
  const delCat = (id: string) =>
    mut((n) => {
      n.cats = n.cats.filter((x) => x.id !== id);
      n.lots.forEach((x) => {
        delete x.q[id];
        delete x.p[id];
      });
    });
  const st = (id: string): Partial<PricingProps["P"]["lotStat"][number]> =>
    P.lotStat.find((x) => x.id === id) ?? {};
  const over = P.lotsQ > O.commercial;
  return (
    <>
      <div className="g g4">
        <Kpi
          l="Vagas comercializáveis"
          v={O.commercial}
          sub={"Limite " + S.meta.physLimit + " − " + O.nonPay + " não pagantes"}
        />
        <Kpi
          tone={over ? "bad" : ""}
          l="Estoque dos lotes"
          v={P.lotsQ}
          sub={over ? "Acima das vagas comercializáveis" : "Dentro do limite"}
        />
        <Kpi
          tone={P.soldWs ? "" : "none"}
          l="Vendidos · reservados"
          v={P.soldWs + " · " + P.resvWs}
          sub={"Restam " + O.remaining + " vagas"}
        />
        <Kpi
          l="Faturamento potencial"
          v={brl(P.lotsRev - P.lotsDisc)}
          sub={"Ticket médio " + brl(P.avgWs)}
        />
      </div>
      <div className="card">
        <h3>
          Lotes <small>quantidades e preços de referência; ajuste a distribuição definitiva</small>
        </h3>
        <EditableTable
          rows={S.lots}
          set={l.set}
          del={l.del}
          add={() =>
            l.add({
              name: "Novo lote",
              q: Object.fromEntries(S.cats.map((c) => [c.id, 0])),
              p: Object.fromEntries(S.cats.map((c) => [c.id, 0])),
              disc: 0,
              open: "",
              close: "",
              status: "Planejado",
              crit: "",
            })
          }
          cols={[
            { k: "name", l: "Lote", w: "170px" },
            ...S.cats.flatMap((c) => [
              {
                l: (S.cats.length > 1 ? c.name + " " : "") + "Qtd",
                n: 1,
                calc: (r: PricingProps["S"]["lots"][number]) => (
                  <NumberInput v={r.q && r.q[c.id]} on={(v) => setLot(r.id, "q", c.id, v)} />
                ),
              },
              {
                l: (S.cats.length > 1 ? c.name + " " : "") + "Valor",
                n: 1,
                calc: (r: PricingProps["S"]["lots"][number]) => (
                  <NumberInput
                    step={10}
                    v={r.p && r.p[c.id]}
                    on={(v) => setLot(r.id, "p", c.id, v)}
                  />
                ),
              },
            ]),
            { k: "disc", l: "Desconto (R$)", t: "n", n: 1, step: 10 },
            { l: "Vendidos", n: 1, calc: (r) => st(r.id).sold },
            { l: "Reservados", n: 1, calc: (r) => st(r.id).resv },
            {
              l: "Disponíveis",
              n: 1,
              calc: (r) => (
                <span style={{ color: (st(r.id).avail ?? NaN) < 0 ? "var(--bad)" : "" }}>
                  {st(r.id).avail}
                </span>
              ),
            },
            { l: "Receita gerada", n: 1, calc: (r) => brl(st(r.id).rev) },
            { l: "Ticket efetivo", n: 1, calc: (r) => brl(st(r.id).eff) },
            { k: "open", l: "Abertura", t: "d" },
            { k: "close", l: "Encerramento", t: "d" },
            { k: "status", l: "Status", t: "sel", o: LOTST },
            { k: "crit", l: "Critério de virada", w: "200px" },
          ]}
          foot={
            <tr>
              <td>Total</td>
              {P.catP.map((c) => (
                <React.Fragment key={c.id}>
                  <td className="num" style={{ color: over ? "var(--bad)" : "" }}>
                    {c.q}
                  </td>
                  <td className="num small muted">{c.q ? "média " + brl(c.avg) : ""}</td>
                </React.Fragment>
              ))}
              <td />
              <td className="num">{P.soldWs}</td>
              <td className="num">{P.resvWs}</td>
              <td className="num">{P.lotsQ - P.soldWs - P.resvWs}</td>
              <td colSpan={7} />
            </tr>
          }
        />
        {over ? (
          <div className="alert bad" style={{ marginTop: "10px" }}>
            Estoque de {P.lotsQ} ingressos acima das {O.commercial} vagas comercializáveis. Reduza
            os lotes em vez de somar pré-venda e lotes como vagas extras.
          </div>
        ) : null}
        <p className="small muted">
          A quantidade inicial (25 por lote) foi ajustada para caber nas 78 vagas comercializáveis:
          10 + 20 + 20 + 18 + 10. Revise conforme pré-venda e cortesias.
        </p>
      </div>
      <div className="card">
        <h3>Progressão de lotes</h3>
        <div className="lotbar">
          {S.lots.map((x, i) => {
            const s = st(x.id),
              q = lotQ(S, x);
            return (
              <div key={x.id} style={{ flex: Math.max(q, 1) }}>
                <b>{x.name}</b>
                <small>
                  {brl(N(x.p && x.p[S.cats[0]?.id ?? ""]))} · {q} vagas
                </small>
                <ProgressBar v={s.sold as number} max={q} />
                <small>
                  {s.sold} vendidos · {brl(q * N(x.p && x.p[S.cats[0]?.id ?? ""]) - q * N(x.disc))}{" "}
                  potencial
                </small>
              </div>
            );
          })}
        </div>
      </div>
      <details className="card">
        <summary>Categorias de ingresso (avançado)</summary>
        <p className="small muted">
          A estratégia atual usa categoria única. Criar outra categoria adiciona colunas aos lotes.
        </p>
        <div className="g g3">
          {S.cats.map((c) => (
            <div className="box" key={c.id}>
              <Field l="Nome">
                <input
                  value={c.name}
                  onChange={(e) =>
                    mut((n) => {
                      const cat = n.cats.find((x) => x.id === c.id);
                      if (cat) cat.name = e.target.value;
                    })
                  }
                />
              </Field>
              {S.cats.length > 1 ? (
                delC === c.id ? (
                  <div className="row">
                    <button
                      style={{ background: "var(--bad)", borderColor: "var(--bad)", color: "#fff" }}
                      onClick={() => {
                        delCat(c.id);
                        setDelC(null);
                      }}
                    >
                      Apagar coluna
                    </button>
                    <button onClick={() => setDelC(null)}>Cancelar</button>
                  </div>
                ) : (
                  <button style={{ color: "var(--bad)" }} onClick={() => setDelC(c.id)}>
                    Apagar categoria
                  </button>
                )
              ) : null}
            </div>
          ))}
          <button className="ghost" onClick={addCat}>
            + Categoria
          </button>
        </div>
      </details>
    </>
  );
}
export { Lots };
