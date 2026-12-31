import type { PageProps } from "../shared/page";

type OpsState = {
  ops: {
    id: string;
    g: string;
    t: string;
    resp: string;
    budget: number | null;
    due: string;
    status: string;
    notes: string;
  }[];
  suppliers: {
    id: string;
    name: string;
    cat: string;
    contact: string;
    resp?: string;
    quote: number | null;
    status: string;
    notes: string;
  }[];
  contracts: {
    id: string;
    name: string;
    party: string;
    resp?: string;
    v: number | null;
    sign: string;
    due: string;
    st: string;
    notes: string;
  }[];
};
import { createCollection } from "../shared/collection";
import { ModuleTabs } from "../ui/ModuleTabs";
import { PageHeading } from "../ui/Layout";
import { Kpi, ProgressBar } from "../ui/Indicators";
import { brl } from "../shared/format";
import { sum } from "../../src/calculations";
import { InlineInput } from "../ui/Fields";
import { EditableTable } from "../ui/Table";
import { OPST, INFO } from "../shared/options";

function Ops({ S, mut }: PageProps<OpsState>) {
  const o = createCollection(mut, (n) => n.ops),
    su = createCollection(mut, (n) => n.suppliers),
    ct = createCollection(mut, (n) => n.contracts);
  const gs = [...new Set(S.ops.map((x) => x.g))];
  return (
    <>
      <PageHeading
        t="Operação"
        a="e logística."
        p="Cada item tem responsável, orçamento, prazo e status."
      />
      <ModuleTabs
        panels={{
          Checklist: () => (
            <>
              <div className="g g4">
                {gs.map((g) => {
                  const it = S.ops.filter((x) => x.g === g),
                    d = it.filter((x) => x.status === "Concluído").length;
                  return (
                    <div key={g}>
                      <Kpi
                        l={g}
                        v={d + " / " + it.length}
                        sub={brl(sum(it, (x) => x.budget)) + " orçados"}
                      />
                      <ProgressBar v={d} max={it.length} />
                    </div>
                  );
                })}
              </div>
              {gs.map((g) => (
                <div className="card" key={g}>
                  <h3>
                    <InlineInput
                      label="Grupo"
                      v={g}
                      on={(v) =>
                        mut((n) =>
                          n.ops.forEach((x) => {
                            if (x.g === g) x.g = v;
                          }),
                        )
                      }
                      style={{ font: '500 17px "Instrument Sans"', maxWidth: "320px" }}
                    />
                  </h3>
                  <EditableTable
                    rows={S.ops.filter((x) => x.g === g)}
                    set={o.set}
                    del={o.del}
                    add={() =>
                      o.add({
                        g,
                        t: "Novo item",
                        resp: "",
                        budget: null,
                        due: "",
                        status: "Pendente",
                        notes: "",
                      })
                    }
                    cols={[
                      { k: "t", l: "Item", w: "220px" },
                      { k: "resp", l: "Responsável", t: "combo" },
                      { k: "budget", l: "Orçamento", t: "n", n: 1, step: 50 },
                      { k: "due", l: "Prazo", t: "d" },
                      { k: "status", l: "Status", t: "sel", o: OPST },
                      { k: "notes", l: "Observações", w: "200px" },
                    ]}
                  />
                </div>
              ))}
              <button
                className="ghost"
                onClick={() =>
                  o.add({
                    g: "Novo grupo",
                    t: "Novo item",
                    resp: "",
                    budget: null,
                    due: "",
                    status: "Pendente",
                    notes: "",
                  })
                }
              >
                + Grupo
              </button>
            </>
          ),
          Fornecedores: () => (
            <div className="card">
              <EditableTable
                rows={S.suppliers}
                set={su.set}
                del={su.del}
                add={() =>
                  su.add({
                    name: "Novo fornecedor",
                    cat: "",
                    contact: "",
                    quote: null,
                    status: "Pendente de validação",
                    notes: "",
                  })
                }
                cols={[
                  { k: "name", l: "Fornecedor", w: "180px" },
                  { k: "cat", l: "Categoria" },
                  { k: "contact", l: "Contato" },
                  { k: "resp", l: "Responsável", t: "combo" },
                  { k: "quote", l: "Orçamento (R$)", t: "n", n: 1, step: 100 },
                  { k: "status", l: "Status", t: "sel", o: INFO },
                  { k: "notes", l: "Observações", w: "200px" },
                ]}
              />
            </div>
          ),
          Contratos: () => (
            <div className="card">
              <EditableTable
                rows={S.contracts}
                set={ct.set}
                del={ct.del}
                add={() =>
                  ct.add({
                    name: "",
                    party: "",
                    v: null,
                    sign: "",
                    due: "",
                    st: "Em elaboração",
                    notes: "",
                  })
                }
                empty="Nenhum contrato registrado."
                cols={[
                  { k: "name", l: "Contrato", w: "180px" },
                  { k: "party", l: "Parte" },
                  { k: "resp", l: "Responsável", t: "combo" },
                  { k: "v", l: "Valor (R$)", t: "n", n: 1, step: 100 },
                  { k: "sign", l: "Assinatura", t: "d" },
                  { k: "due", l: "Vencimento", t: "d" },
                  {
                    k: "st",
                    l: "Status",
                    t: "sel",
                    o: ["Em elaboração", "Em revisão", "Assinado", "Encerrado"],
                  },
                  { k: "notes", l: "Observações", w: "200px" },
                ]}
              />
            </div>
          ),
        }}
      />
    </>
  );
}

export default Ops;
