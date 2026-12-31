import type { PageProps, Metrics } from "../shared/page";
import type { CashFlowFields } from "../shared/cash-flow";
import { createCollection } from "../shared/collection";
import { cashFlow } from "../shared/cash-flow";
import { PageHeading } from "../ui/Layout";
import { Kpi, Bars } from "../ui/Indicators";
import { brl, brd } from "../shared/format";
import { sum } from "../../src/calculations";
import { EditableTable } from "../ui/Table";

function Cash({ S, P, mut }: PageProps<CashFlowFields, Pick<Metrics, "costs">>) {
  const c = createCollection(mut, (n) => n.cash),
    cf = cashFlow(S, P);
  const rows = [...S.cash].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  return (
    <>
      <PageHeading
        t="Fluxo"
        a="de caixa."
        p="Caixa não é faturamento nem lucro: aqui entram só recebimentos e pagamentos, com data."
      />
      <div className="g g4">
        <Kpi
          l="Entradas realizadas"
          v={brl(sum(cf.list, (x) => x.inR) + cf.none.inR + cf.out.inR)}
        />
        <Kpi
          l="Saídas realizadas"
          v={brl(sum(cf.list, (x) => x.outR) + cf.none.outR + cf.out.outR)}
        />
        <Kpi
          tone={cf.need > 0 ? "bad" : ""}
          l="Necessidade de capital de giro"
          v={brl(cf.need)}
          sub={cf.need > 0 ? "Pior mês: " + cf.worst : "Sem saldo negativo no período"}
        />
        <Kpi
          tone={cf.none.outP ? "warn" : ""}
          l="Sem data"
          v={brl(cf.none.outP + cf.none.outR)}
          sub={"Saídas sem vencimento · entradas " + brl(cf.none.inP + cf.none.inR)}
        />
      </div>
      <div className="card">
        <h3>
          Saldo por mês <small>previsto + realizado</small>
        </h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Mês</th>
                <th className="num">Entradas previstas</th>
                <th className="num">Entradas realizadas</th>
                <th className="num">Saídas previstas</th>
                <th className="num">Saídas realizadas</th>
                <th className="num">Saldo do mês</th>
                <th className="num">Acumulado</th>
              </tr>
            </thead>
            <tbody>
              {cf.list.map((m) => (
                <tr key={m.k}>
                  <td>{m.l}</td>
                  <td className="num">{brl(m.inP)}</td>
                  <td className="num">{brl(m.inR)}</td>
                  <td className="num">{brl(m.outP)}</td>
                  <td className="num">{brl(m.outR)}</td>
                  <td className="num">{brl(m.bal)}</td>
                  <td className="num" style={{ color: m.acc < 0 ? "var(--bad)" : "" }}>
                    {brl(m.acc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: "14px" }}>
          <Bars
            items={cf.list.map((m) => ({
              l: m.l,
              v: m.acc,
              c: m.acc < 0 ? "var(--bad)" : undefined,
            }))}
          />
        </div>
        {cf.none.outP ? (
          <div className="alert warn" style={{ marginTop: "10px" }}>
            {brl(cf.none.outP)} em despesas sem vencimento ficam fora do saldo mensal. Cadastre os
            vencimentos no orçamento ou parcelas abaixo.
          </div>
        ) : null}
      </div>
      <div className="card">
        <h3>
          Sinais, parcelas e lançamentos{" "}
          <small>lançamento vinculado a uma despesa substitui o vencimento único dela</small>
        </h3>
        <EditableTable
          rows={rows}
          set={c.set}
          del={c.del}
          add={() =>
            c.add({
              date: "",
              desc: "",
              type: "Saída",
              kind: "Parcela contratual",
              ref: "",
              v: null,
              st: "Previsto",
            })
          }
          empty="Nenhum lançamento manual. O Vasto prevê sinal e vencimentos no dia 4: cadastre aqui quando as condições forem definidas."
          cols={[
            { k: "date", l: "Data", t: "d" },
            { k: "desc", l: "Descrição", w: "180px" },
            { k: "type", l: "Tipo", t: "sel", o: ["Entrada", "Saída"] },
            {
              k: "kind",
              l: "Natureza",
              t: "sel",
              o: ["Sinal", "Parcela contratual", "Recebível", "Parcelamento", "Outro"],
            },
            { k: "ref", l: "Despesa vinculada", t: "sel", o: ["", ...S.costs.map((x) => x.id)] },
            { k: "v", l: "Valor", t: "n", n: 1, step: 100 },
            { k: "st", l: "Status", t: "sel", o: ["Previsto", "Realizado"] },
          ]}
        />
        <p className="small muted">
          Despesa vinculada usa o código da despesa (
          {S.costs.map((x) => x.id + " = " + x.cat.split(" — ")[0]).join(" · ")}).
        </p>
      </div>
      <div className="card">
        <h3>
          Origem automática <small>{cf.rows.length} movimentos</small>
        </h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Origem</th>
                <th>Descrição</th>
                <th>Tipo</th>
                <th className="num">Valor</th>
              </tr>
            </thead>
            <tbody>
              {cf.rows
                .slice()
                .sort((a, b) => (a.date || "z").localeCompare(b.date || "z"))
                .map((r, i) => (
                  <tr key={i}>
                    <td>{r.date ? brd(r.date) : "Sem data"}</td>
                    <td>{r.src}</td>
                    <td>{r.desc}</td>
                    <td>
                      {(r.io === "in" ? "Entrada" : "Saída") +
                        " " +
                        (r.k === "R" ? "realizada" : "prevista")}
                    </td>
                    <td className="num">{brl(r.v)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default Cash;
