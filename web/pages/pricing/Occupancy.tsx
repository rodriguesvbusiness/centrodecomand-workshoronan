import type { PricingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { Kpi, StackedBar, chartColors } from "../../ui/Indicators";
import { brl, num } from "../../shared/format";
import { Field, NumberInput } from "../../ui/Fields";
import { N } from "../../../src/calculations";

function Occupancy({ S, P, mut }: PricingProps) {
  const O = P.O,
    c = createCollection(mut, (n) => n.occ.cats),
    M = S.meta;
  const flag = (
    r: (typeof O.rows)[number],
    k: "phys" | "food" | "charge" | "exempt",
    l: string,
  ) => (
    <label className="check small">
      <input type="checkbox" checked={!!r[k]} onChange={(e) => c.set(r.id, k, e.target.checked)} />
      {l}
    </label>
  );
  return (
    <>
      <div className="g g4">
        <Kpi
          tone={O.overPhys ? "bad" : ""}
          l="Ocupação física"
          v={O.phys + " / " + M.physLimit}
          sub="Pessoas que ocupam o espaço"
        />
        <Kpi l="Vagas comercializáveis" v={O.commercial} />
        <Kpi l="Vagas restantes para venda" v={O.remaining} />
        <Kpi
          tone={O.excess ? "warn" : ""}
          l="Excedentes na alimentação"
          v={O.excess}
          sub={brl(O.excessCost) + " estimados"}
        />
      </div>
      <div className="card">
        <h3>Limites do contrato</h3>
        <div className="g g4">
          <Field l="Limite físico (pessoas)">
            <NumberInput v={M.physLimit} on={(v) => mut((n) => (n.meta.physLimit = v))} />
          </Field>
          <Field l="Franquia de alimentação">
            <NumberInput v={M.foodLimit} on={(v) => mut((n) => (n.meta.foodLimit = v))} />
          </Field>
          <Field l="Custo por excedente (R$)">
            <NumberInput v={M.extraCost} step={10} on={(v) => mut((n) => (n.meta.extraCost = v))} />
          </Field>
          <Field l="Status do custo">
            <select
              value={M.extraStatus}
              onChange={(e) => mut((n) => (n.meta.extraStatus = e.target.value))}
            >
              {["Pendente de validação", "Confirmado"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
        </div>
        <p className="small muted">
          Ainda é preciso confirmar com o Vasto se staff e equipe entram no limite contratado.
          Desmarque “Ocupa espaço” ou “Consome alimentação” conforme o contrato.
        </p>
      </div>
      <div className="card">
        <h3>Categorias de participantes</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Categoria</th>
                <th className="num">Automático</th>
                <th className="num">Manual</th>
                <th className="num">Total</th>
                <th>Regras</th>
                <th>Observação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {O.rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <input
                      aria-label="Categoria"
                      value={r.name}
                      onChange={(e) => c.set(r.id, "name", e.target.value)}
                    />
                  </td>
                  <td className="num">{r.auto == null ? "—" : r.auto}</td>
                  <td className="num">
                    {r.kind === "pay" ? (
                      "—"
                    ) : (
                      <NumberInput v={r.qty as number | null} on={(v) => c.set(r.id, "qty", v)} />
                    )}
                  </td>
                  <td className="num">
                    <b>{r.val}</b>
                  </td>
                  <td>
                    <div className="row" style={{ gap: "4px 10px" }}>
                      {flag(r, "phys", "Ocupa espaço")}
                      {flag(r, "food", "Consome alimentação")}
                      {flag(r, "charge", "Gera cobrança se exceder")}
                      {flag(r, "exempt", "Isento")}
                    </div>
                  </td>
                  <td>
                    <input
                      aria-label="Observação"
                      value={S.occ.cats.find((x) => x.id === r.id)?.note || ""}
                      onChange={(e) => c.set(r.id, "note", e.target.value)}
                    />
                  </td>
                  <td>
                    {r.kind === "manual" ? (
                      <button className="x" aria-label="Remover" onClick={() => c.del(r.id)}>
                        ×
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
              <tr>
                <td>Pessoas contadas em duas categorias</td>
                <td />
                <td className="num">
                  <NumberInput v={S.occ.overlap} on={(v) => mut((n) => (n.occ.overlap = v))} />
                </td>
                <td className="num">−{N(S.occ.overlap)}</td>
                <td colSpan={3} className="small muted">
                  Desconta quem aparece em mais de uma categoria (ex.: barbeiro contemplado que
                  também é staff).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          className="ghost"
          style={{ marginTop: "10px" }}
          onClick={() =>
            c.add({
              name: "Nova categoria",
              kind: "manual",
              qty: 0,
              phys: true,
              food: true,
              charge: true,
              exempt: false,
              note: "",
            })
          }
        >
          + Categoria
        </button>
        <p className="small muted">
          Cortesias do CRM entram na categoria escolhida em cada registro. Barbeiros contemplados
          usam o maior valor entre embaixadores que bateram a meta e cortesias registradas, para não
          contar a mesma pessoa duas vezes.
        </p>
      </div>
      <div className="card">
        <h3>Ocupação segmentada</h3>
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
        {O.overPhys ? (
          <div className="alert bad" style={{ marginTop: "10px" }}>
            Superlotação: {O.phys} pessoas para {M.physLimit}.
          </div>
        ) : null}
      </div>
    </>
  );
}
export { Occupancy };
