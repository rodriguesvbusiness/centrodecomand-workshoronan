import type { Simulation } from "../shared/simulation";
import type { SimulatorProps } from "./pricing/types";
import { simFull, PRESETS, simRun } from "../shared/simulation";
import { N, compute, sum } from "../../src/calculations";
import { createCollection } from "../shared/collection";
import { Slider, Field, NumberInput } from "../ui/Fields";
import { PageHeading } from "../ui/Layout";
import { brl, pct } from "../shared/format";
import { StatusLabel, Kpi, Bars } from "../ui/Indicators";

function Simulator({ S, P, mut }: SimulatorProps) {
  const m = S.sim,
    R = simFull(m),
    goal = N(m.goal);
  const set = (k: keyof Simulation, v: number | null) =>
    mut((n) => {
      n.sim[k] = v;
      n.sim.preset = "personalizado";
    });
  const pre = (k: string) =>
    mut((n) => {
      const preset = PRESETS[k];
      if (!preset) return;
      Object.assign(n.sim, preset[1]);
      n.sim.preset = k;
    });
  const fromPlan = () =>
    mut((n) => {
      const p = compute(n);
      const sp = n.sp.quotas;
      Object.assign(n.sim, {
        tickets: p.lotsQ,
        ticket: Math.round(p.avgWs),
        prac: p.prQ,
        pPrac: Math.round(p.avgPr),
        nSp: sum(sp, (x) => x.q),
        quota: sum(sp, (x) => x.q) ? p.spPlan / sum(sp, (x) => x.q) : 0,
        limit: N(n.meta.foodLimit),
        extraCost: N(n.meta.extraCost),
        traffic: N((n.costs.find((c) => c.id === "trafego") || {}).orc),
        fixed: p.costTot - p.excessLine - N((n.costs.find((c) => c.id === "trafego") || {}).orc),
        fee: n.fees.mode === "consolidado" ? N(n.fees.total) : p.fr * 100,
        goal: N(n.meta.profitGoal),
        staff: sum(
          p.O.rows.filter((r) => r.kind !== "pay" && r.kind !== "sp"),
          (r) => r.val,
        ),
        court: 0,
        disc: p.lotsDisc,
        preset: "personalizado",
      });
    });
  const sc = createCollection(mut, (n) => n.scens);
  const comp = [
    ...Object.entries(PRESETS).map(([k, [l, o]]) => ({ l, r: simRun(m, o) })),
    ...S.scens.map((s) => ({ l: s.name, r: simRun(s.vals) })),
  ];
  const sl = (
    k: keyof Simulation,
    l: string,
    min: number,
    max: number,
    step?: number,
    fmt?: (value: number) => string,
  ) => (
    <Slider
      id={"sim-" + k}
      l={l}
      v={m[k] as number}
      min={min}
      max={max}
      step={step || 1}
      fmt={fmt}
      on={(v) => set(k, v)}
    />
  );
  const nm = (k: keyof Simulation, l: string, step?: number) => (
    <Field l={l}>
      <NumberInput
        v={m[k] == null ? null : Math.round((m[k] as number) * 100) / 100}
        step={step || 1}
        on={(v) => set(k, v)}
      />
    </Field>
  );
  return (
    <>
      <PageHeading
        t="Simulador"
        a="de viabilidade."
        p="Simulações não são previsões nem vendas. Nada aqui altera o CRM, os lotes ou o orçamento."
      />
      <div className="row">
        <div className="pills">
          {Object.entries(PRESETS).map(([k, [l]]) => (
            <button key={k} className={m.preset === k ? "on" : ""} onClick={() => pre(k)}>
              {l}
            </button>
          ))}
          <button className={m.preset === "personalizado" ? "on" : ""} disabled>
            Personalizado
          </button>
        </div>
        <button className="ghost" onClick={fromPlan}>
          Carregar do plano atual
        </button>
      </div>
      <div className="g g2">
        <div className="card">
          <h3>Variáveis</h3>
          <div className="g" style={{ gap: "16px" }}>
            {sl("tickets", "Ingressos vendidos", 0, 200)}
            {sl("ticket", "Ticket médio", 0, 1200, 5, brl)}
            {sl("prac", "Alunos do prático", 0, 30)}
            {sl("pPrac", "Ingresso do prático", 0, 5000, 50, brl)}
            {sl("nSp", "Patrocinadores", 0, 20)}
            {sl("quota", "Valor médio da cota", 0, 15000, 100, brl)}
            {sl("traffic", "Investimento em tráfego", 0, 20000, 100, brl)}
            <div className="g g3" style={{ gap: "10px" }}>
              {nm("limit", "Limite de pessoas contratadas")}
              {nm("staff", "Equipe operacional")}
              {nm("tk", "Ingressos por patrocinador")}
              {nm("court", "Cortesias")}
              {nm("extraCost", "Custo por excedente (R$)", 10)}
              {nm("disc", "Descontos comerciais (R$)", 50)}
              {nm("fixed", "Custos fixos (R$)", 100)}
              {nm("varPer", "Custo variável por pessoa (R$)", 5)}
              {nm("fee", "Taxas e impostos (%)", 0.5)}
              {nm("goal", "Meta de lucro (R$)", 500)}
            </div>
          </div>
        </div>
        <div className="card">
          <h3>
            Resultado <StatusLabel t="Simulação" />
          </h3>
          {R.excess ? (
            <div className="alert bad" style={{ marginBottom: "12px" }}>
              {R.people} pessoas para um limite de {m.limit}: {R.excess} excedentes custam{" "}
              {brl(R.exCost)}.
            </div>
          ) : null}
          {R.minGoal == null ? (
            <div className="alert bad" style={{ marginBottom: "12px" }}>
              Meta de {brl(goal)} incompatível com estas variáveis: nem 400 ingressos chegam lá.
            </div>
          ) : null}
          <div className="g g2" style={{ gap: "10px" }}>
            <Kpi
              tone={R.profit >= goal ? "ok" : R.profit >= 0 ? "warn" : "bad"}
              l="Lucro"
              v={brl(R.profit)}
              sub={"Margem " + pct(R.margin) + " · ROI " + pct(R.roi)}
            />
            <Kpi
              l="Faturamento bruto"
              v={brl(R.gross)}
              sub={
                "Ingressos " +
                brl(R.tRev) +
                " · prático " +
                brl(R.prRev) +
                " · patrocínio " +
                brl(R.spRev)
              }
            />
            <Kpi
              l="Receita líquida"
              v={brl(R.net)}
              sub={"Descontos " + brl(N(m.disc)) + " · taxas " + brl(R.fees)}
            />
            <Kpi
              l="Despesas"
              v={brl(R.costs)}
              sub={R.people + " pessoas · excedentes " + brl(R.exCost)}
            />
            <Kpi
              l="Ponto de equilíbrio"
              v={brl(R.be)}
              sub={"Mínimo de " + (R.minBe ?? "—") + " ingressos"}
            />
            <Kpi
              tone={R.gap != null && R.gap > 0 ? "bad" : "ok"}
              l="Receita para a meta"
              v={brl(R.need)}
              sub={R.gap != null && R.gap > 0 ? "Faltam " + brl(R.gap) : "Meta atingida"}
            />
            <Kpi
              l="Ingressos mínimos para a meta"
              v={R.minGoal ?? "Inatingível"}
              sub="Mantendo as demais variáveis"
            />
            <Kpi l="Patrocínio adicional necessário" v={brl(R.spNeed)} />
            <Kpi
              l="Impacto das cortesias"
              v={brl(R.courtInc)}
              sub={"Custo incremental. Custo de oportunidade (informativo): " + brl(R.courtOpp)}
            />
          </div>
          <div className="row" style={{ marginTop: "14px" }}>
            <button
              onClick={() => sc.add({ name: "Cenário " + (S.scens.length + 1), vals: { ...m } })}
            >
              Salvar como cenário personalizado
            </button>
          </div>
        </div>
      </div>
      <div className="card">
        <h3>
          Comparativo de cenários{" "}
          <small>lucro de cada cenário com as demais variáveis atuais</small>
        </h3>
        <Bars
          items={comp.map((c) => ({
            l: c.l,
            v: c.r.profit,
            m: goal,
            c: c.r.profit < 0 ? "var(--bad)" : undefined,
          }))}
        />
        <div className="scroll" style={{ marginTop: "14px" }}>
          <table>
            <thead>
              <tr>
                <th>Cenário</th>
                <th className="num">Ingressos</th>
                <th className="num">Ticket</th>
                <th className="num">Prático</th>
                <th className="num">Patrocínio</th>
                <th className="num">Pessoas</th>
                <th className="num">Bruto</th>
                <th className="num">Lucro</th>
              </tr>
            </thead>
            <tbody>
              {comp.map((c) => (
                <tr key={c.l}>
                  <td>{c.l}</td>
                  <td className="num">{c.r.x.tickets}</td>
                  <td className="num">{brl(N(c.r.x.ticket))}</td>
                  <td className="num">{c.r.x.prac}</td>
                  <td className="num">{brl(c.r.spRev)}</td>
                  <td className="num" style={{ color: c.r.excess ? "var(--bad)" : "" }}>
                    {c.r.people}
                  </td>
                  <td className="num">{brl(c.r.gross)}</td>
                  <td
                    className="num"
                    style={{
                      color: c.r.profit < 0 ? "var(--bad)" : c.r.profit >= goal ? "var(--ok)" : "",
                    }}
                  >
                    {brl(c.r.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {S.scens.length ? (
          <>
            <h4 style={{ margin: "16px 0 6px" }}>Cenários personalizados</h4>
            {S.scens.map((s) => (
              <div className="row" key={s.id}>
                <input
                  aria-label="Nome do cenário"
                  value={s.name}
                  onChange={(e) => sc.set(s.id, "name", e.target.value)}
                />
                <button
                  onClick={() =>
                    mut((n) => {
                      Object.assign(n.sim, s.vals);
                      n.sim.preset = "personalizado";
                    })
                  }
                >
                  Carregar
                </button>
                <button className="x" aria-label="Apagar cenário" onClick={() => sc.del(s.id)}>
                  ×
                </button>
              </div>
            ))}
          </>
        ) : null}
      </div>
    </>
  );
}

export default Simulator;
