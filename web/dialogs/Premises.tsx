import type { PanelState } from "../../src/client";
import type { Mutate } from "../hooks/usePanel";
type EventMeta = PanelState["meta"] & {
  org?: string;
  guest?: string;
  city?: string;
  dateNote?: string;
  physLimit?: number | null;
  pracCap?: number | null;
  profitGoal?: number | null;
  extraCost?: number | null;
};
import { Field, NumberInput } from "../ui/Fields";

function Premises({ S, mut, close }: { S: PanelState; mut: Mutate; close: () => void }) {
  const M: EventMeta = S.meta,
    st = <K extends keyof EventMeta>(k: K, v: EventMeta[K]) =>
      mut((n) => {
        const meta: EventMeta = n.meta;
        meta[k] = v;
      });
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Premissas">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3>Premissas do projeto</h3>
          <button onClick={close}>Fechar</button>
        </div>
        <div className="g g2">
          <Field l="Evento">
            <input value={M.name} onChange={(e) => st("name", e.target.value)} />
          </Field>
          <Field l="Realização">
            <input value={M.org} onChange={(e) => st("org", e.target.value)} />
          </Field>
          <Field l="Convidado principal">
            <input value={M.guest} onChange={(e) => st("guest", e.target.value)} />
          </Field>
          <Field l="Contratação do convidado">
            <select value={M.ronanStatus} onChange={(e) => st("ronanStatus", e.target.value)}>
              {["Formalização pendente", "Contrato em revisão", "Contrato assinado"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field l="Local">
            <input value={M.local} onChange={(e) => st("local", e.target.value)} />
          </Field>
          <Field l="Cidade">
            <input value={M.city} onChange={(e) => st("city", e.target.value)} />
          </Field>
          <Field l="Data do workshop">
            <input
              type="date"
              value={M.dateWs || ""}
              onChange={(e) => st("dateWs", e.target.value)}
            />
          </Field>
          <Field l="Data do prático">
            <input
              type="date"
              value={M.datePr || ""}
              onChange={(e) => st("datePr", e.target.value)}
            />
          </Field>
          <Field l="Status das datas">
            <select value={M.dateStatus} onChange={(e) => st("dateStatus", e.target.value)}>
              {["Pendente de validação", "Confirmada"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field l="Status geral">
            <select value={M.status} onChange={(e) => st("status", e.target.value)}>
              {[
                "Planejamento",
                "Em validação",
                "Em execução",
                "Vendas abertas",
                "Concluído",
                "Pausado",
              ].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field l="Limite físico (pessoas)">
            <NumberInput v={M.physLimit} on={(v) => st("physLimit", v)} />
          </Field>
          <Field l="Capacidade do prático">
            <NumberInput v={M.pracCap} on={(v) => st("pracCap", v)} />
          </Field>
          <Field l="Meta de lucro (R$)">
            <NumberInput v={M.profitGoal} step={500} on={(v) => st("profitGoal", v)} />
          </Field>
          <Field l="Custo por excedente (R$)">
            <NumberInput v={M.extraCost} step={10} on={(v) => st("extraCost", v)} />
          </Field>
        </div>
        <p className="small muted">{M.dateNote || ""}</p>
      </div>
    </div>
  );
}
export { Premises };
