import type { DrawerField } from "../../ui/Drawer";
import type { FinanceProps } from "./types";
import { createCollection } from "../../shared/collection";
import { useState } from "react";
import { BTYPE, PAYM, BST } from "../../shared/options";
import { Kpi, Tag } from "../../ui/Indicators";
import { brl } from "../../shared/format";
import { sum, N } from "../../../src/calculations";
import { EditableTable } from "../../ui/Table";
import { Field, NumberInput } from "../../ui/Fields";
import { Drawer } from "../../ui/Drawer";

function Budget({ S, P, mut }: FinanceProps) {
  const c = createCollection(mut, (n) => n.costs),
    [op, setOp] = useState<string | null>(null);
  const rows = S.costs.map((x) => ({ ...x, _v: P.costs.find((y) => y.id === x.id) }));
  const fields: DrawerField<(typeof S.costs)[number]>[] = [
    { k: "cat", l: "Categoria" },
    { k: "desc", l: "Descrição" },
    { k: "forn", l: "Fornecedor" },
    { k: "resp", l: "Responsável", t: "combo" },
    { k: "tipo", l: "Classificação na DRE", t: "sel", o: BTYPE },
    { k: "orc", l: "Valor orçado (R$)", t: "n", step: 100 },
    { k: "contr", l: "Valor contratado (R$)", t: "n", step: 100 },
    { k: "pago", l: "Valor pago (R$)", t: "n", step: 100 },
    { k: "venc", l: "Data de vencimento", t: "d" },
    { k: "forma", l: "Forma de pagamento", t: "sel", o: ["", ...PAYM] },
    { k: "status", l: "Status", t: "sel", o: BST },
    { k: "ref", l: "Referência do orçamento ou contrato" },
    { k: "obs", l: "Observações", t: "area" },
  ];
  return (
    <>
      <div className="g g4">
        <Kpi l="Orçado" v={brl(P.orcTot)} sub="Orçamento de referência" />
        <Kpi
          l="Considerado no plano"
          v={brl(P.costTot)}
          sub="Contratado quando houver; senão, orçado"
        />
        <Kpi l="Contratado" v={brl(P.cC)} />
        <Kpi l="Pago · a pagar" v={brl(P.cP)} sub={"Saldo " + brl(sum(P.costs, (x) => x.saldo))} />
      </div>
      <div className="card">
        <h3>
          Despesas <small>↗ abre todos os campos</small>
        </h3>
        <EditableTable<(typeof rows)[number], keyof (typeof S.costs)[number]>
          rows={rows}
          set={c.set}
          del={c.del}
          open={setOp}
          add={() =>
            c.add({
              cat: "Nova despesa",
              desc: "",
              forn: "",
              resp: "",
              orc: 0,
              contr: null,
              pago: null,
              venc: "",
              forma: "",
              status: "Estimativa",
              obs: "",
              ref: "",
              tipo: "Despesa operacional",
            })
          }
          cols={[
            { k: "cat", l: "Categoria", w: "220px" },
            { k: "forn", l: "Fornecedor", w: "130px" },
            { k: "resp", l: "Responsável", t: "combo" },
            { k: "orc", l: "Orçado", t: "n", n: 1, step: 100 },
            { k: "contr", l: "Contratado", t: "n", n: 1, step: 100, ph: "—" },
            { k: "pago", l: "Pago", t: "n", n: 1, step: 100, ph: "—" },
            {
              l: "Saldo",
              n: 1,
              calc: (r) => (
                <span>
                  {brl(r._v?.saldo)}
                  {N(r._v?.pago) > N(r.pago) ? (
                    <>
                      <br />
                      <small className="muted">
                        pago no caixa {brl(r._v?.pago as number | null | undefined)}
                      </small>
                    </>
                  ) : null}
                </span>
              ),
            },
            { k: "venc", l: "Vencimento", t: "d" },
            { k: "status", l: "Status", t: "sel", o: BST },
            { l: "", calc: (r) => <Tag s={r.status} /> },
            { k: "tipo", l: "DRE", t: "sel", o: BTYPE },
          ]}
          foot={
            <tr>
              <td>Total</td>
              <td />
              <td />
              <td className="num">{brl(P.orcTot)}</td>
              <td className="num">{brl(sum(S.costs, (x) => x.contr))}</td>
              <td className="num">{brl(P.cP)}</td>
              <td className="num">{brl(sum(P.costs, (x) => x.saldo))}</td>
              <td colSpan={6} />
            </tr>
          }
        />
        {P.excessLine ? (
          <div className="alert warn" style={{ marginTop: "10px" }}>
            Mais {brl(P.excessLine)} de excedentes no Vasto ({P.O.excessBill} pessoas ×{" "}
            {brl(N(S.meta.extraCost))}), calculados em Ingressos → Ocupação e somados como custo
            variável.
          </div>
        ) : null}
        <p className="small muted">
          Valores de status Estimativa, Proposto ou Planejado são previsões. A reserva de
          contingência entra uma vez só, como despesa planejada.
        </p>
      </div>
      <div className="card">
        <h3>
          Alternativa do Vasto <small>almoço só para uma categoria, se o Vasto oferecer</small>
        </h3>
        <div className="g g3">
          <Field l="Vasto sem almoço (R$)">
            <NumberInput
              v={S.vastoAlt.sem}
              step={500}
              ph="Aguardando orçamento"
              on={(v) => mut((n) => (n.vastoAlt.sem = v))}
            />
          </Field>
          <Field l="Almoço por pessoa (R$)">
            <NumberInput
              v={S.vastoAlt.almoco}
              step={10}
              ph="Aguardando orçamento"
              on={(v) => mut((n) => (n.vastoAlt.almoco = v))}
            />
          </Field>
        </div>
        {S.vastoAlt.sem != null && S.vastoAlt.almoco != null ? (
          <div className="alert info" style={{ marginTop: "12px" }}>
            Comparação: {brl(N(S.vastoAlt.sem) + P.O.food * N(S.vastoAlt.almoco))} para {P.O.food}{" "}
            pessoas, contra {brl(25000)} negociados. Apenas referência: o valor negociado continua
            no orçamento.
          </div>
        ) : (
          <p className="small muted">
            Valor negociado com o Vasto: R$ 25.000. Preencha para comparar só se surgir uma proposta
            alternativa.
          </p>
        )}
      </div>
      <Drawer
        title="Despesa"
        rec={S.costs.find((x) => x.id === op)}
        fields={fields}
        set={c.set}
        close={() => setOp(null)}
        del={c.del}
      />
    </>
  );
}
export { Budget };
