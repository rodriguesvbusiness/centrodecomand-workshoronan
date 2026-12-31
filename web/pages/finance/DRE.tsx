import type { FinanceProps } from "./types";
import { brl, pct } from "../../shared/format";
import { N } from "../../../src/calculations";

function DRE({ S, P }: Pick<FinanceProps, "S" | "P">) {
  const a = P.plan,
    b = P.real,
    line = (n: number, l: string, x: number | null, y: number | null, o?: { b: number }) => (
      <tr key={n} style={o && o.b ? { fontWeight: 600 } : undefined}>
        <td>
          {n}. {l}
        </td>
        <td className="num">{x == null ? "—" : brl(x || 0)}</td>
        <td className="num">{y == null ? "—" : brl(y || 0)}</td>
      </tr>
    );
  const { projected: ct, realized: cc } = P.costTotals;
  const lp = P.profit,
    lr = P.realProfit;
  return (
    <div className="card">
      <h3>
        DRE gerencial{" "}
        <small>projetado pelo plano × realizado com vendas confirmadas e custos contratados</small>
      </h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Linha</th>
              <th className="num">Projetado</th>
              <th className="num">Realizado</th>
            </tr>
          </thead>
          <tbody>
            {line(1, "Receita bruta de ingressos", a.g.ws, b.g.ws)}
            {line(2, "Receita bruta do prático", a.g.pr, b.g.pr)}
            {line(3, "Receita de patrocínios (somente dinheiro)", a.g.sp, b.g.sp)}
            {line(4, "Outras receitas cadastradas", a.g.ot, b.g.ot)}
            {line(5, "(−) Descontos", -a.disc, -b.disc)}
            {line(6, "(−) Estornos", -a.ref, -b.ref)}
            {line(7, "(−) Impostos", -a.imp, -b.imp)}
            {line(
              8,
              S.fees.mode === "consolidado"
                ? "(−) Taxas e impostos (provisão consolidada " + pct(N(S.fees.total)) + ")"
                : "(−) Taxas de pagamento e plataforma",
              -a.tax,
              -b.tax,
            )}
            {line(9, "Receita líquida", a.net, b.net, { b: 1 })}
            {line(10, "(−) Custos fixos", -ct("Custo fixo"), -cc("Custo fixo"))}
            {line(11, "(−) Custos variáveis", -ct("Custo variável"), -cc("Custo variável"))}
            {line(
              12,
              "(−) Despesas comerciais",
              -ct("Despesa comercial"),
              -cc("Despesa comercial"),
            )}
            {line(
              13,
              "(−) Despesas operacionais",
              -ct("Despesa operacional"),
              -cc("Despesa operacional"),
            )}
            {line(14, "Lucro operacional", lp, lr, { b: 1 })}
            <tr>
              <td>15. Margem operacional</td>
              <td className="num">{pct(P.margin)}</td>
              <td className="num">{pct(P.realMargin)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Permuta de patrocínio não entra como receita: reduz a despesa que substitui. Descontos de
        lote entram só na linha 5, e a provisão de taxas incide sobre a receita já descontada, para
        não contar duas vezes.{" "}
        {S.fees.validated ? "" : "A provisão de taxas ainda não foi validada."}
      </p>
    </div>
  );
}
export { DRE };
