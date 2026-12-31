import type { Metrics, PageProps } from "../shared/page";

type Opportunity = {
  id: string;
  brand: string;
  opp: string;
  type: string;
  v: number | null;
  prob: number | null;
  status: string;
  resp: string;
};
type EcoState = {
  eco: {
    logic: string[];
    brands: { id: string; name: string; role: string }[];
    opps: Opportunity[];
  };
};
import { createCollection } from "../shared/collection";
import { sum, N } from "../../src/calculations";
import { PageHeading } from "../ui/Layout";
import React from "react";
import { TextList, InlineInput } from "../ui/Fields";
import { Kpi } from "../ui/Indicators";
import { brl } from "../shared/format";
import { EditableTable } from "../ui/Table";

function Eco({ S, P, mut }: PageProps<EcoState, Pick<Metrics, "rev" | "real">>) {
  const E = S.eco,
    b = createCollection(mut, (n) => n.eco.brands),
    o = createCollection(mut, (n) => n.eco.opps);
  const pot = sum(
      E.opps.filter((x) => x.status !== "Descartada"),
      (x) => x.v,
    ),
    w = sum(
      E.opps.filter((x) => x.status !== "Descartada"),
      (x) => (N(x.v) * N(x.prob)) / 100,
    );
  return (
    <>
      <PageHeading
        t="Ecossistema"
        a="e Revenue Architecture."
        p="Oportunidades futuras ficam separadas do resultado do evento e nunca entram no lucro atual."
      />
      <div
        className="card"
        style={{ background: "#2B2BD8", color: "#fff", borderColor: "#2B2BD8" }}
      >
        <div className="chain eco">
          {E.logic.map((t, i) => (
            <React.Fragment key={i}>
              {i ? <b style={{ color: "#fff" }}>→</b> : null}
              <span
                style={{
                  background: "rgba(255,255,255,.12)",
                  borderColor: "rgba(255,255,255,.3)",
                  color: "#fff",
                }}
              >
                {t}
              </span>
            </React.Fragment>
          ))}
        </div>
        <details className="ed">
          <summary style={{ color: "#fff" }}>Editar lógica</summary>
          <TextList
            items={E.logic}
            on={(v) =>
              mut((n) => {
                n.eco.logic = v;
              })
            }
          />
        </details>
      </div>
      <div className="g g3">
        {E.brands.map((x) => (
          <div className="card box" key={x.id}>
            <button className="x" aria-label="Remover" onClick={() => b.del(x.id)}>
              ×
            </button>
            <InlineInput
              label="Marca"
              v={x.name}
              on={(v) => b.set(x.id, "name", v)}
              style={{ font: 'italic 26px "Instrument Serif"' }}
            />
            <InlineInput
              area={true}
              label="Papel"
              v={x.role}
              on={(v) => b.set(x.id, "role", v)}
              style={{ color: "var(--mut)" }}
            />
          </div>
        ))}
        <button className="ghost" onClick={() => b.add({ name: "Nova marca", role: "" })}>
          + Marca
        </button>
      </div>
      <div className="g g4">
        <Kpi
          l="Receita do evento (projetada)"
          v={brl(P.rev)}
          sub={"Confirmada: " + brl(P.real.gross)}
        />
        <Kpi l="Potencial futuro mapeado" v={brl(pot)} sub="Não entra no lucro atual" />
        <Kpi l="Potencial ponderado" v={brl(w)} />
        <Kpi
          l="Oportunidades convertidas"
          v={E.opps.filter((x) => x.status === "Convertida").length}
        />
      </div>
      <div className="card">
        <h3>Oportunidades pós-evento</h3>
        <EditableTable
          rows={E.opps}
          set={o.set}
          del={o.del}
          add={() =>
            o.add({
              brand: "Over Barber Academy",
              opp: "",
              type: "Educação",
              v: null,
              prob: null,
              status: "Potencial",
              resp: "",
            })
          }
          empty="Nenhuma oportunidade registrada."
          cols={[
            { k: "brand", l: "Marca", t: "sel", o: E.brands.map((x) => x.name) },
            { k: "opp", l: "Oportunidade", w: "220px" },
            {
              k: "type",
              l: "Tipo",
              t: "sel",
              o: ["Educação", "Produto", "Tecnologia", "B2B", "Evento", "Outro"],
            },
            { k: "v", l: "Potencial (R$)", t: "n", n: 1, step: 500 },
            { k: "prob", l: "Prob. %", t: "n", n: 1, step: 5 },
            {
              k: "status",
              l: "Status",
              t: "sel",
              o: ["Potencial", "Em negociação", "Convertida", "Descartada"],
            },
            { k: "resp", l: "Responsável", t: "combo" },
          ]}
        />
      </div>
    </>
  );
}

export default Eco;
