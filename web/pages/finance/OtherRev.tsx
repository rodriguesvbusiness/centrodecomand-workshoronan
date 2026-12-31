import type { FinanceProps } from "./types";
import { createCollection } from "../../shared/collection";
import { EditableTable } from "../../ui/Table";

function OtherRev({ S, P, mut }: FinanceProps) {
  const c = createCollection(mut, (n) => n.otherRev);
  return (
    <div className="card">
      <h3>
        Outras receitas <small>só entram no plano quando cadastradas aqui</small>
      </h3>
      <EditableTable
        rows={S.otherRev}
        set={c.set}
        del={c.del}
        add={() =>
          c.add({ desc: "Nova receita", v: null, recv: null, date: "", status: "Previsto" })
        }
        empty="Nenhuma outra receita cadastrada."
        cols={[
          { k: "desc", l: "Descrição", w: "240px" },
          { k: "v", l: "Valor previsto", t: "n", n: 1, step: 100 },
          { k: "recv", l: "Recebido", t: "n", n: 1, step: 100 },
          { k: "date", l: "Data", t: "d" },
          {
            k: "status",
            l: "Status",
            t: "sel",
            o: ["Previsto", "Confirmado", "Realizado", "Cancelado"],
          },
        ]}
      />
    </div>
  );
}

export { OtherRev };
