import type { PageProps, Metrics } from "../shared/page";
import type { AlertFields } from "../shared/alerts";
import type { Task } from "./Tasks";
import { alerts } from "../shared/alerts";
import { N, CONF, isWs, pD, SPWON } from "../../src/calculations";
import { cashFlow } from "../shared/cash-flow";
import { PRI } from "../shared/options";
import { iso, addD, brd, brl, pct, num, dueTxt } from "../shared/format";
import { PageHeading } from "../ui/Layout";
import {
  Kpi,
  ProgressBar,
  Bars,
  StackedBar,
  chartColors,
  ColumnChart,
  Empty,
  Tag,
} from "../ui/Indicators";

function Overview({ S, P, go }: PageProps<AlertFields & { tasks: Task[] }, Metrics>) {
  const cf = cashFlow(S, P),
    al = alerts(S, P, cf),
    goal = N(S.meta.profitGoal),
    O = P.O;
  const next = S.tasks
    .filter((t) => t.status !== "Concluído")
    .sort(
      (a, b) =>
        PRI.indexOf(a.pri) - PRI.indexOf(b.pri) || ((a.due || "9") < (b.due || "9") ? -1 : 1),
    )
    .slice(0, 7);
  const cum = (() => {
    const m: Record<string, number> = {};
    S.crm
      .filter((r) => CONF.includes(r.stage) && r.prod !== "Cortesia" && isWs(r) && r.date)
      .forEach((r) => {
        const d = pD(r.date);
        if (!d) return;
        const mo = iso(addD(d, -((d.getDay() + 6) % 7)));
        m[mo] = (m[mo] || 0) + (N(r.qty) || 1);
      });
    let a = 0;
    return Object.keys(m)
      .sort()
      .map((k) => {
        a += m[k]!;
        return { l: brd(k).slice(0, 5), v: a };
      });
  })();
  const hist = Object.entries(S.hist || {})
    .sort()
    .slice(-12)
    .map(([k, v]) => ({ l: brd(k).slice(0, 5), v }));
  const realRev = P.real.gross,
    rz = (v: number | null) => (v ? brl(v) : "—");
  return (
    <>
      <PageHeading
        t="Dashboard"
        a="executivo."
        p="Projeção vem do plano (lotes, orçamento e modelo de patrocínio). Realizado vem só de registros feitos no CRM, nos patrocinadores, no orçamento e no caixa."
      >
        <button className="pri" onClick={() => go("simulador")}>
          Abrir simulador
        </button>
      </PageHeading>
      <div className="card">
        <h3>Onde estamos</h3>
        <div className="stack-list">
          {al.slice(0, 6).map((x, i) => (
            <div key={i} className={"alert " + x[0]}>
              {x[1]}
            </div>
          ))}
          {al.length > 6 ? (
            <button className="ghost" onClick={() => go("riscos")}>
              Ver mais {al.length - 6} alertas e pendências
            </button>
          ) : null}
          {al.length ? null : <div className="alert ok">Nenhum alerta no plano atual.</div>}
        </div>
      </div>
      <div className="g g4">
        <Kpi
          tone="hero"
          l="Lucro operacional previsto"
          v={brl(P.profit)}
          sub={"Meta " + brl(goal) + " · margem " + pct(P.margin)}
        />
        <Kpi
          tone={P.profit >= goal ? "ok" : "bad"}
          l="Diferença para a meta"
          v={brl(P.profit - goal)}
          sub={"Receita bruta para a meta: " + brl(P.need)}
        />
        <Kpi
          l="Receita projetada"
          v={brl(P.rev)}
          sub={
            "Ingressos " +
            brl(P.lotsRev) +
            " · prático " +
            brl(P.prRev) +
            " · patrocínio " +
            brl(P.spPlan)
          }
        />
        <Kpi l="Ponto de equilíbrio" v={brl(P.be)} sub="Receita bruta que zera o resultado" />
        <Kpi
          l="Custo total previsto"
          v={brl(P.costTot)}
          sub={
            P.excessLine
              ? "Inclui " + brl(P.excessLine) + " de excedentes"
              : "Orçamento de referência"
          }
        />
        <Kpi
          tone={P.cC ? "" : "none"}
          l="Custo contratado"
          v={rz(P.cC)}
          sub="Valores confirmados, contratados ou pagos"
        />
        <Kpi tone={P.cP ? "" : "none"} l="Despesas pagas" v={rz(P.cP)} />
        <Kpi
          tone={P.realProfit < 0 ? "bad" : ""}
          l="Lucro realizado até agora"
          v={brl(P.realProfit)}
          sub="Receita líquida confirmada − custos contratados"
        />
      </div>
      <div className="card">
        <h3>
          Realizado <small>vazio significa sem registro</small>
        </h3>
        <div className="g g4">
          <Kpi
            tone={realRev ? "" : "none"}
            l="Receita realizada (confirmada)"
            v={rz(realRev)}
            sub={"Recebida: " + rz(P.cPaid + P.spR + P.otR)}
          />
          <div>
            <Kpi
              tone={P.soldWs ? "" : "none"}
              l="Ingressos vendidos"
              v={P.soldWs || "Sem vendas"}
              sub={P.resvWs ? P.resvWs + " com pagamento pendente" : "Workshop, sem cortesias"}
            />
            <ProgressBar v={P.soldWs} max={O.commercial} />
          </div>
          <Kpi
            l="Vagas comercializáveis restantes"
            v={O.remaining}
            sub={"de " + O.commercial + " comercializáveis"}
          />
          <Kpi
            l="Cortesias concedidas"
            v={O.courtTot}
            sub={O.court + " no CRM · " + P.AM.contemplated + " embaixadores"}
          />
          <div>
            <Kpi
              l="Ocupação total planejada"
              v={O.phys + " de " + S.meta.physLimit}
              sub={pct((O.phys / N(S.meta.physLimit)) * 100)}
            />
            <ProgressBar v={O.phys} max={N(S.meta.physLimit)} c={O.overPhys ? "var(--bad)" : ""} />
          </div>
          <Kpi
            tone={P.soldPr ? "" : "none"}
            l="Alunos do prático"
            v={P.soldPr + " de " + S.meta.pracCap}
            sub={P.resvPr ? P.resvPr + " pendentes" : ""}
          />
          <Kpi
            tone={P.spC ? "" : "none"}
            l="Patrocínios fechados"
            v={S.sp.leads.filter((l) => SPWON.includes(l.stage)).length}
            sub={"Receita contratada " + brl(P.spC)}
          />
          <Kpi
            tone={P.inv ? "" : "none"}
            l="Investimento em tráfego"
            v={rz(P.inv)}
            sub="Registrado em Marketing"
          />
          <Kpi
            tone={P.cacTot ? "" : "none"}
            l="CAC"
            v={brl(P.cacTot)}
            sub={"Mídia: " + brl(P.cacMedia)}
          />
          <Kpi tone={P.roas ? "" : "none"} l="ROAS" v={P.roas != null ? num(P.roas) + "×" : "—"} />
          <Kpi
            tone={P.convRate != null ? "" : "none"}
            l="Taxa de conversão"
            v={pct(P.convRate)}
            sub="Vendas ÷ leads no CRM"
          />
          <Kpi
            l="Dias até o evento"
            v={P.days != null ? P.days : "—"}
            sub={S.meta.dateStatus === "Confirmada" ? brd(S.meta.dateWs) : "Após confirmar a data"}
          />
        </div>
        <div style={{ marginTop: "12px" }}>
          <small className="muted">
            Tarefas concluídas: {P.tDone} de {P.tTot}
          </small>
          <ProgressBar v={P.tDone} max={P.tTot} />
        </div>
      </div>
      <div className="g g2">
        <div className="card">
          <h3>Receita prevista × realizada</h3>
          <Bars
            items={[
              { l: "Ingressos", m: P.lotsRev, v: P.gWs },
              { l: "Prático", m: P.prRev, v: P.gPr },
              { l: "Patrocínios", m: P.spPlan, v: P.spC },
              { l: "Outras", m: P.otPlan, v: P.otR },
            ]}
          />
          <p className="small muted">Barra clara: previsto. Barra cheia: realizado.</p>
        </div>
        <div className="card">
          <h3>Custos por categoria</h3>
          <Bars
            items={[
              ...P.costs.map((c) => ({
                l: (c.cat ?? "").split(" — ")[0]!,
                v: c.val,
                m: N(c.pago) || null,
              })),
              ...(P.excessLine ? [{ l: "Excedentes no Vasto", v: P.excessLine }] : []),
            ]}
          />
        </div>
        <div className="card">
          <h3>Composição da receita projetada</h3>
          <StackedBar
            items={[
              { l: "Ingressos", v: P.lotsRev, c: chartColors[0] },
              { l: "Prático", v: P.prRev, c: chartColors[1] },
              { l: "Patrocínios", v: P.spPlan, c: chartColors[2] },
              { l: "Outras", v: P.otPlan, c: chartColors[3] },
            ]}
          />
        </div>
        <div className="card">
          <h3>Distribuição de vagas</h3>
          <StackedBar
            fmt={num}
            items={O.rows
              .filter((r) => r.phys && r.val)
              .map((r, i) => ({
                l: r.name,
                v: r.val,
                c: [
                  chartColors[0],
                  chartColors[3],
                  chartColors[1],
                  chartColors[2],
                  chartColors[4],
                  chartColors[5],
                  "#4F7CA8",
                  "#A3473A",
                ][i % 8],
              }))}
          />
          <p className="small muted">
            Limite físico {S.meta.physLimit}.{" "}
            {O.overPhys ? "Acima do limite." : "Livres: " + (N(S.meta.physLimit) - O.phys) + "."}
          </p>
        </div>
        <div className="card">
          <h3>Meta × resultado</h3>
          <Bars
            items={[
              { l: "Lucro previsto", v: P.profit, m: goal },
              { l: "Lucro realizado", v: Math.max(0, P.realProfit), m: goal },
              { l: "Ingressos vendidos (R$)", v: P.gWs, m: P.lotsRev },
            ]}
          />
        </div>
        <div className="card">
          <h3>
            Curva de vendas acumuladas <small>ingressos por semana</small>
          </h3>
          {cum.length ? <ColumnChart items={cum} /> : <Empty t="Sem vendas confirmadas no CRM." />}
        </div>
        <div className="card">
          <h3>
            Evolução do lucro projetado <small>um ponto por dia com alteração</small>
          </h3>
          {hist.length > 1 ? (
            <>
              <ColumnChart fmt={brl} items={hist.map((x) => ({ ...x, v: Math.max(0, x.v) }))} />
              <p className="small muted">Último: {brl(hist.at(-1)?.v)}.</p>
            </>
          ) : (
            <Empty t="O histórico começa a ser gravado conforme o plano muda e é salvo." />
          )}
        </div>
        <div className="card">
          <h3>Fluxo de caixa acumulado</h3>
          {cf.rows.some((r) => r.date) ? (
            <Bars
              items={cf.list.map((m) => ({
                l: m.l,
                v: m.acc,
                c: m.acc < 0 ? "var(--bad)" : undefined,
              }))}
            />
          ) : (
            <Empty t="Sem datas de recebimento ou vencimento cadastradas." />
          )}
          <button className="ghost" style={{ marginTop: "8px" }} onClick={() => go("caixa")}>
            Abrir fluxo de caixa
          </button>
        </div>
      </div>
      <div className="card">
        <h3>Próximas entregas</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Prioridade</th>
                <th>Entrega</th>
                <th>Responsável</th>
                <th>Prazo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {next.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Tag s={t.pri} />
                  </td>
                  <td>{t.name}</td>
                  <td>{t.resp || "—"}</td>
                  <td>{t.due ? brd(t.due) : dueTxt(S, t.dm)}</td>
                  <td>{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="ghost" style={{ marginTop: "10px" }} onClick={() => go("tarefas")}>
          Ver cronograma
        </button>
      </div>
    </>
  );
}
export default Overview;
