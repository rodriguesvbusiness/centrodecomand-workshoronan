import type { PageProps } from "../shared/page";
import type { seedBarberScore } from "../data/seed/barberScore";

type BarberState = Omit<ReturnType<typeof seedBarberScore>, "bsq"> & {
  bsq: { id: string; d: string; rec: string; q: string[]; vis: string[] }[];
  bs: {
    profile: string;
    kpis: { id: string; k: string; goal: number | null; real: number | null }[];
  };
};
import { useState } from "react";
import { createCollection } from "../shared/collection";
import { sum } from "../../src/calculations";
import { PageHeading, Chain } from "../ui/Layout";
import { TextList, Field } from "../ui/Fields";
import { Kpi } from "../ui/Indicators";
import { EditableTable } from "../ui/Table";

function Radar({ vals }: { vals: { l: string; v: number }[] }) {
  const n = vals.length,
    R = 110,
    cx = 160,
    cy = 150,
    pt = (i: number, r: number): [number, number] => [
      cx + r * Math.sin((2 * Math.PI * i) / n),
      cy - r * Math.cos((2 * Math.PI * i) / n),
    ];
  return (
    <svg
      viewBox="0 0 320 300"
      style={{ width: "100%", maxWidth: "420px", display: "block", margin: "auto" }}
      role="img"
      aria-label="Gráfico radar do BarberScore"
    >
      {[25, 50, 75, 100].map((s) => (
        <polygon
          key={s}
          points={vals.map((_, i) => pt(i, (R * s) / 100).join(",")).join(" ")}
          fill="none"
          stroke="var(--ln)"
        />
      ))}
      {vals.map((_, i) => (
        <line key={i} x1={cx} y1={cy} x2={pt(i, R)[0]} y2={pt(i, R)[1]} stroke="var(--ln)" />
      ))}
      <polygon
        points={vals.map((v, i) => pt(i, (R * v.v) / 100).join(",")).join(" ")}
        fill="rgba(43,43,216,.25)"
        stroke="var(--az)"
        strokeWidth="2"
      />
      {vals.map((v, i) => {
        const [x, y] = pt(i, R + 22);
        return (
          <text
            key={v.l}
            x={x}
            y={y}
            fontSize="11"
            textAnchor={x < cx - 10 ? "end" : x > cx + 10 ? "start" : "middle"}
            dominantBaseline="middle"
            fill="currentColor"
          >
            {v.l} {Math.round(v.v)}
          </text>
        );
      })}
    </svg>
  );
}
function BarberScore({ S, mut, go }: PageProps<BarberState>) {
  const [ans, setAns] = useState<Record<string, number>>({}),
    [act, setAct] = useState(true),
    [done, setDone] = useState(false),
    [edit, setEdit] = useState(false);
  const D = S.bsq,
    dq = createCollection(mut, (n) => n.bsq),
    bt = (k: keyof BarberState["bsText"], v: string[]) =>
      mut((n) => {
        n.bsText[k] = v;
      });
  const qs = D.flatMap((dm, di) => [
    ...dm.q
      .filter(Boolean)
      .map((t, i) => ({ id: dm.id + "-" + i, d: dm.d, dim: dm.id, t, vis: 0 })),
    ...(act
      ? (dm.vis || [])
          .filter(Boolean)
          .map((t, i) => ({ id: dm.id + "-v" + i, d: dm.d, dim: dm.id, t, vis: 1 }))
      : []),
  ]);
  const sc = D.map((dm) => {
    const a = qs.filter((q) => q.dim === dm.id && ans[q.id]);
    return {
      l: dm.d,
      rec: dm.rec,
      v: a.length ? sum(a, (q) => (((ans[q.id] ?? 1) - 1) / 4) * 100) / a.length : 0,
    };
  });
  const tot = sc.length ? sum(sc, (x) => x.v) / sc.length : 0,
    ord = [...sc].sort((a, b) => b.v - a.v),
    ready = qs.length && qs.every((q) => ans[q.id]);
  const k = createCollection(mut, (n) => n.bs.kpis);
  return (
    <>
      <PageHeading
        t="BarberScore"
        a="diagnóstico."
        p="A inteligência por trás da sua evolução profissional. Ferramenta proprietária de aquisição, segmentação e recomendação."
      />
      <div className="g g2">
        <div className="card">
          <h3>Finalidade</h3>
          <div className="chain">
            {S.bsText.fin.filter(Boolean).map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </div>
          <details className="ed">
            <summary>Editar finalidades</summary>
            <TextList items={S.bsText.fin} on={(v) => bt("fin", v)} />
          </details>
          <h3 style={{ marginTop: "18px" }}>Funil</h3>
          <Chain items={S.bsText.funnel} />
          <details className="ed">
            <summary>Editar funil</summary>
            <TextList items={S.bsText.funnel} on={(v) => bt("funnel", v)} />
          </details>
        </div>
        <div className="card">
          <h3>Criativos específicos</h3>
          <TextList items={S.bsText.creat} on={(v) => bt("creat", v)} />
          <h3 style={{ marginTop: "18px" }}>Ativação pós-evento</h3>
          <Chain items={S.bsText.post} />
          <details className="ed">
            <summary>Editar etapas</summary>
            <TextList items={S.bsText.post} on={(v) => bt("post", v)} />
          </details>
        </div>
      </div>
      <div className="card">
        <h3>
          Teste demonstrativo{" "}
          <small>autoavaliação de 1 a 5; pontuação proposta, não validada</small>
        </h3>
        <div className="row" style={{ marginBottom: "10px" }}>
          <div className="pills">
            <button className={!edit ? "on" : ""} onClick={() => setEdit(false)}>
              Responder
            </button>
            <button
              className={edit ? "on" : ""}
              onClick={() => {
                setEdit(true);
                setDone(false);
                setAns({});
              }}
            >
              Editar perguntas
            </button>
          </div>
        </div>
        {edit ? (
          <>
            <div className="g g2">
              {D.map((dm) => (
                <div className="box" key={dm.id}>
                  <button className="x" aria-label="Remover dimensão" onClick={() => dq.del(dm.id)}>
                    ×
                  </button>
                  <Field l="Dimensão">
                    <input value={dm.d} onChange={(e) => dq.set(dm.id, "d", e.target.value)} />
                  </Field>
                  <Field l="Recomendação quando esta dimensão for fraca">
                    <input
                      value={dm.rec || ""}
                      onChange={(e) => dq.set(dm.id, "rec", e.target.value)}
                    />
                  </Field>
                  <small className="muted">Perguntas</small>
                  <TextList items={dm.q} on={(v) => dq.set(dm.id, "q", v)} />
                  <small className="muted">
                    Perguntas extras só para profissionais em atividade
                  </small>
                  <TextList items={dm.vis || []} on={(v) => dq.set(dm.id, "vis", v)} />
                </div>
              ))}
            </div>
            <button
              className="ghost"
              style={{ marginTop: "12px" }}
              onClick={() => dq.add({ d: "Nova dimensão", rec: "", q: [""], vis: [] })}
            >
              + Dimensão
            </button>
          </>
        ) : (
          <div>
            <div className="alert" style={{ marginBottom: "12px" }}>
              Demonstração da experiência. Não é certificação, avaliação clínica nem prova objetiva
              de competência. As respostas não são salvas.
            </div>
            <label className="check">
              <input type="checkbox" checked={act} onChange={(e) => setAct(e.target.checked)} /> Sou
              profissional em atividade (inclui as perguntas extras, como visagismo)
            </label>
            {!done ? (
              <div>
                {qs.map((q) => (
                  <div className="q" key={q.id}>
                    <div>
                      <small className="muted">
                        {q.d}
                        {q.vis ? " · atividade" : ""}
                      </small>
                      <br />
                      {q.t}
                    </div>
                    <div className="scale" role="radiogroup" aria-label={q.t}>
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          role="radio"
                          aria-checked={ans[q.id] === v}
                          className={ans[q.id] === v ? "on" : ""}
                          onClick={() => setAns({ ...ans, [q.id]: v })}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="row" style={{ marginTop: "14px" }}>
                  <button className="pri" disabled={!ready} onClick={() => setDone(true)}>
                    Ver meu resultado
                  </button>
                  <span className="small muted">
                    {qs.filter((q) => ans[q.id]).length} de {qs.length} respondidas · 1 = discordo
                    totalmente, 5 = concordo totalmente
                  </span>
                </div>
              </div>
            ) : (
              <div className="g g2" style={{ alignItems: "center" }}>
                <div>
                  <Radar vals={sc} />
                </div>
                <div className="stack-list">
                  <Kpi tone="hero" l="BarberScore demonstrativo" v={Math.round(tot) + " / 100"} />
                  <div>
                    <b>Pontos fortes</b>
                    <p className="muted" style={{ margin: "2px 0 0" }}>
                      {ord
                        .slice(0, 2)
                        .map((x) => x.l)
                        .join(" e ")}
                    </p>
                  </div>
                  <div>
                    <b>Oportunidades de evolução</b>
                    <p className="muted" style={{ margin: "2px 0 0" }}>
                      {ord
                        .slice(-2)
                        .map((x) => x.l)
                        .join(" e ")}
                    </p>
                  </div>
                  <div>
                    <b>Recomendações de formação</b>
                    <ul style={{ margin: "4px 0 0", paddingLeft: "18px" }}>
                      {ord
                        .slice(-2)
                        .filter((x) => x.rec)
                        .map((x) => (
                          <li key={x.l}>{x.rec}</li>
                        ))}
                    </ul>
                  </div>
                  <div className="row">
                    <button className="pri" onClick={() => go("precificacao")}>
                      CTA: Garantir vaga no workshop
                    </button>
                    <button
                      onClick={() => {
                        setDone(false);
                        setAns({});
                      }}
                    >
                      Refazer
                    </button>
                  </div>
                  <small className="muted">
                    No teste real, o CTA de workshop leva ao checkout e o de atendimento ao
                    comercial. Aqui o primeiro abre o módulo de lotes.
                  </small>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="card">
        <h3>
          Indicadores{" "}
          <small>
            meta inicial hipotética: 500 diagnósticos e 10% de conversão, cerca de 50 vendas
            potenciais
          </small>
        </h3>
        <EditableTable
          rows={S.bs.kpis}
          set={k.set}
          del={k.del}
          add={() => k.add({ k: "Novo indicador", goal: null, real: null })}
          cols={[
            { k: "k", l: "Indicador", w: "240px" },
            { k: "goal", l: "Meta", t: "n", n: 1 },
            { k: "real", l: "Realizado", t: "n", n: 1, ph: "sem dados" },
          ]}
        />
        <div style={{ marginTop: "12px", maxWidth: "420px" }}>
          <Field l="Perfil predominante">
            <input
              value={S.bs.profile}
              placeholder="Preencher com dados reais"
              onChange={(e) => mut((n) => (n.bs.profile = e.target.value))}
            />
          </Field>
        </div>
      </div>
    </>
  );
}

export default BarberScore;
