import type { PanelState } from "../../src/client";
import { brd } from "../shared/format";

const tones: Record<string, string> = {
  Planejamento: "az",
  "Em validação": "warn",
  "Em execução": "ok",
  "Vendas abertas": "ok",
  Concluído: "ok",
  Pausado: "bad",
};
function countdown(days: number) {
  if (days === 0) return "É hoje";
  return days > 0 ? days + " dias para o evento" : "Realizado há " + -days + " dias";
}

type Props = {
  meta: PanelState["meta"];
  days: number | null;
  menuOpen: boolean;
  openMenu: () => void;
  children: React.ReactNode;
};
export function Header({ meta, days, menuOpen, openMenu, children }: Props) {
  return (
    <header className="top">
      <button
        className="burger"
        aria-label="Abrir menu"
        aria-expanded={menuOpen}
        aria-controls="menu"
        onClick={openMenu}
      >
        ☰
      </button>
      <h2>{meta.name}</h2>
      <div className="meta">
        <span>
          <b>{brd(meta.dateWs)}</b> workshop · <b>{brd(meta.datePr)}</b> prático{" "}
          {meta.dateStatus !== "Confirmada" && <span className="tag t-bad">datas a validar</span>}
        </span>
        <span>
          Ronan Mendes: <b>{meta.ronanStatus.toLowerCase()}</b>
        </span>
        {days != null && (
          <span>
            <b>{countdown(days)}</b>
          </span>
        )}
        <span>{meta.local}</span>
        <span className={"tag t-" + (tones[meta.status] || "mut")}>{meta.status}</span>
      </div>
      <div className="acts">{children}</div>
    </header>
  );
}
