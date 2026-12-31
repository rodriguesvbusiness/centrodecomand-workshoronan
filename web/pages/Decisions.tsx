import type { PageProps } from "../shared/page";
import type { DrawerField } from "../ui/Drawer";

type Decision = {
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
};
import { createCollection } from "../shared/collection";
import { useState } from "react";
import { DST } from "../shared/options";
import { PageHeading } from "../ui/Layout";
import { EditableTable } from "../ui/Table";
import { iso, brd } from "../shared/format";
import { today } from "../../src/calculations";
import { Tag } from "../ui/Indicators";
import { Drawer } from "../ui/Drawer";

function Decisions({ S, mut }: PageProps<{ decisions: Decision[] }>) {
  const dc = createCollection(mut, (n) => n.decisions),
    [op, setOp] = useState<string | null>(null);
  const fields: DrawerField<Decision>[] = [
    { k: "date", l: "Data", t: "d" },
    { k: "subj", l: "Assunto" },
    { k: "prev", l: "Decisão anterior", t: "area" },
    { k: "dec", l: "Nova decisão", t: "area" },
    { k: "why", l: "Justificativa", t: "area" },
    { k: "resp", l: "Responsável", t: "combo" },
    { k: "fin", l: "Impacto financeiro" },
    { k: "st", l: "Status", t: "sel", o: DST },
    { k: "src", l: "Fonte ou observação" },
    { k: "next", l: "Próxima ação" },
  ];
  const L = [...S.decisions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return (
    <>
      <PageHeading
        t="Histórico"
        a="de decisões."
        p="Decisões antigas ficam no histórico; só as vigentes valem como configuração."
      />
      <div className="card">
        <EditableTable
          rows={L}
          set={dc.set}
          del={dc.del}
          open={setOp}
          add={() =>
            dc.add({
              date: iso(today()),
              subj: "",
              prev: "",
              dec: "",
              why: "",
              resp: "",
              fin: "",
              st: "Proposta",
              src: "",
              next: "",
            })
          }
          cols={[
            { k: "date", l: "Data", t: "d" },
            { k: "subj", l: "Assunto", w: "150px" },
            { k: "prev", l: "Anterior", w: "200px" },
            { k: "dec", l: "Nova decisão", w: "240px" },
            { k: "resp", l: "Responsável", t: "combo" },
            { k: "fin", l: "Impacto financeiro", w: "150px" },
            { k: "st", l: "Status", t: "sel", o: DST },
            { k: "next", l: "Próxima ação", w: "150px" },
          ]}
        />
      </div>
      <div className="card">
        <h3>Linha do tempo</h3>
        <div className="timeline">
          {L.map((d) => (
            <div key={d.id}>
              <small className="muted">
                {d.date ? brd(d.date) : "Sem data"} · {d.src || ""}
              </small>
              <b>{d.subj}</b>
              <span>{d.dec}</span>
              {d.prev ? <small className="muted">Antes: {d.prev}</small> : null}
              <Tag s={d.st} />
            </div>
          ))}
        </div>
      </div>
      <Drawer
        title="Decisão"
        rec={S.decisions.find((x) => x.id === op)}
        fields={fields}
        set={dc.set}
        close={() => setOp(null)}
        del={dc.del}
      />
    </>
  );
}

export default Decisions;
