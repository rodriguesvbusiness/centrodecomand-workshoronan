import type { PageProps } from "../shared/page";
import type { seedStrategy } from "../data/seed/strategy";

type StrategyState = Pick<ReturnType<typeof seedStrategy>, "strategy">;
type StrategyData = StrategyState["strategy"];
type ProductItem = StrategyData["products"][number]["items"][number];
import { createCollection } from "../shared/collection";
import { PageHeading, Chain } from "../ui/Layout";
import { InlineInput, TextList } from "../ui/Fields";
import { INFO } from "../shared/options";
import { uid } from "../shared/format";
import { Tag } from "../ui/Indicators";

function Strategy({ S, mut }: PageProps<StrategyState>) {
  const st = S.strategy,
    set = <K extends "thesis" | "concept" | "value" | "chain">(k: K, v: StrategyData[K]) =>
      mut((n) => {
        n.strategy[k] = v;
      });
  const ob = createCollection(mut, (n) => n.strategy.objectives),
    pr = createCollection(mut, (n) => n.strategy.products);
  const it = (pid: string, f: (items: ProductItem[]) => void) =>
    mut((n) => {
      const p = n.strategy.products.find((x) => x.id === pid);
      if (p) f(p.items);
    });
  return (
    <>
      <PageHeading
        t="Estratégia"
        a="do evento."
        p="Todos os textos desta tela são editáveis. Clique em qualquer texto para alterar."
      />
      <div
        className="card"
        style={{ background: "#2B2BD8", color: "#fff", borderColor: "#2B2BD8" }}
      >
        <p className="small" style={{ opacity: 0.8, margin: 0 }}>
          Tese
        </p>
        <InlineInput
          area={true}
          label="Tese"
          v={st.thesis}
          on={(v) => set("thesis", v)}
          style={{
            font: '500 clamp(20px,2.6vw,30px)/1.2 "Instrument Sans"',
            minHeight: "110px",
            color: "#fff",
          }}
        />
        <p className="small" style={{ opacity: 0.8, margin: "10px 0 0" }}>
          Conceito criativo
        </p>
        <InlineInput
          label="Conceito criativo"
          v={st.concept}
          on={(v) => set("concept", v)}
          style={{ font: 'italic 22px "Instrument Serif"', color: "#fff" }}
        />
      </div>
      <div className="card">
        <h3>Arquitetura de valor</h3>
        <Chain items={st.chain} />
        <details className="ed">
          <summary>Editar etapas</summary>
          <TextList items={st.chain} on={(v) => set("chain", v)} />
        </details>
      </div>
      <div className="g g3">
        {st.objectives.map((o) => (
          <div className="card box" key={o.id}>
            <button className="x" aria-label="Remover objetivo" onClick={() => ob.del(o.id)}>
              ×
            </button>
            <InlineInput
              label="Objetivo"
              v={o.t}
              on={(v) => ob.set(o.id, "t", v)}
              style={{ font: '500 17px "Instrument Sans"' }}
            />
            <InlineInput
              area={true}
              label="Descrição"
              v={o.d}
              on={(v) => ob.set(o.id, "d", v)}
              style={{ color: "var(--mut)" }}
            />
          </div>
        ))}
        <button className="ghost" onClick={() => ob.add({ t: "Novo objetivo", d: "" })}>
          + Objetivo
        </button>
      </div>
      <div className="card">
        <h3>Proposta de valor</h3>
        <InlineInput
          area={true}
          label="Proposta de valor"
          v={st.value}
          on={(v) => set("value", v)}
        />
      </div>
      <div className="g g3">
        {st.products.map((p) => (
          <div className="card box" key={p.id}>
            <button className="x" aria-label="Remover produto" onClick={() => pr.del(p.id)}>
              ×
            </button>
            <InlineInput
              label="Produto"
              v={p.name}
              on={(v) => pr.set(p.id, "name", v)}
              style={{ font: '500 17px "Instrument Sans"' }}
            />
            <InlineInput
              label="Detalhe"
              v={p.sub}
              on={(v) => pr.set(p.id, "sub", v)}
              style={{ color: "var(--mut)", fontSize: "13px" }}
            />
            {p.items.map((b) => (
              <div
                key={b.id}
                className="row"
                style={{
                  flexWrap: "nowrap",
                  borderBottom: "1px solid var(--ln)",
                  paddingBottom: "6px",
                }}
              >
                <InlineInput
                  label="Benefício"
                  v={b.t}
                  on={(v) =>
                    it(p.id, (a) => {
                      const item = a.find((x) => x.id === b.id);
                      if (item) item.t = v;
                    })
                  }
                />
                <select
                  aria-label="Status"
                  value={b.st}
                  onChange={(e) =>
                    it(p.id, (a) => {
                      const item = a.find((x) => x.id === b.id);
                      if (item) item.st = e.target.value;
                    })
                  }
                  style={{
                    border: "1px solid var(--ln)",
                    borderRadius: "4px",
                    background: "var(--sf)",
                    padding: "4px",
                    fontSize: "12.5px",
                    maxWidth: "150px",
                  }}
                >
                  {INFO.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
                <button
                  className="x"
                  aria-label="Remover benefício"
                  onClick={() =>
                    it(p.id, (a) => {
                      a.splice(
                        a.findIndex((x) => x.id === b.id),
                        1,
                      );
                    })
                  }
                >
                  ×
                </button>
              </div>
            ))}
            <button
              className="ghost"
              onClick={() =>
                it(p.id, (a) => {
                  a.push({ id: uid(), t: "Novo benefício", st: "Premissa" });
                })
              }
            >
              + Benefício
            </button>
          </div>
        ))}
        <button
          className="ghost"
          onClick={() => pr.add({ name: "Novo produto", sub: "", items: [] })}
        >
          + Produto
        </button>
      </div>
      <div className="card">
        <h3>Legenda de status</h3>
        <div className="legend">
          {INFO.map((s) => (
            <Tag key={s} s={s} />
          ))}
        </div>
        <p className="small muted">Benefícios em negociação ou pendentes não estão confirmados.</p>
      </div>
    </>
  );
}

export default Strategy;
