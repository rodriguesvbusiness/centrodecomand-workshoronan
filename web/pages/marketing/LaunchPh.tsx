import type { MarketingProps } from "./types";
import { createCollection } from "../../shared/collection";
import { InlineInput, Field, TextList } from "../../ui/Fields";

function LaunchPh({ S, P, mut }: MarketingProps) {
  const ph = createCollection(mut, (n) => n.phases);
  return (
    <div className="g g3">
      {S.phases.map((f) => (
        <div className="card box" key={f.id} style={{ borderTop: "3px solid var(--az)" }}>
          <button className="x" aria-label="Remover fase" onClick={() => ph.del(f.id)}>
            ×
          </button>
          <small className="muted">{f.name}</small>
          <InlineInput
            label="Título"
            v={f.title}
            on={(v) => ph.set(f.id, "title", v)}
            style={{ font: '500 18px "Instrument Sans"' }}
          />
          <div className="g g2" style={{ gap: "8px" }}>
            <Field l="Início">
              <input
                type="date"
                value={f.start || ""}
                onChange={(e) => ph.set(f.id, "start", e.target.value)}
              />
            </Field>
            <Field l="Fim">
              <input
                type="date"
                value={f.end || ""}
                onChange={(e) => ph.set(f.id, "end", e.target.value)}
              />
            </Field>
          </div>
          <Field l="Status">
            <select value={f.status} onChange={(e) => ph.set(f.id, "status", e.target.value)}>
              {["Planejado", "Em andamento", "Concluído", "Bloqueado"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          {f.cond ? <div className="alert warn small">{f.cond}</div> : null}
          <TextList items={f.items} on={(v) => ph.set(f.id, "items", v)} />
        </div>
      ))}
      <button
        className="ghost"
        onClick={() =>
          ph.add({
            name: "Nova fase",
            title: "",
            start: "",
            end: "",
            items: [],
            cond: "",
            goal: null,
            status: "Planejado",
          })
        }
      >
        + Fase
      </button>
    </div>
  );
}
export { LaunchPh };
