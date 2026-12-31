import { useEffect, useMemo, useState } from "react";
import type { Identity, Panel, PanelApi } from "../src/client";
import { Settings } from "./dialogs/Settings";
import { calculateViewMetrics } from "../src/view-metrics";
import { panelUpdatePolicy, type PanelRoute } from "../src/panel-views";

import { Exporter } from "./dialogs/Exporter";
import { Premises } from "./dialogs/Premises";
import { Sidebar } from "./layout/Sidebar";
import { Header } from "./layout/Header";
import { usePanel } from "./hooks/usePanel";
import { useToast } from "./hooks/useToast";
import { PanelRoutes } from "./PanelRoutes";

type Props = { api: PanelApi; identity: Identity; initial: Panel; route: PanelRoute };
export function App({ api, identity, initial, route }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [premisesOpen, setPremisesOpen] = useState(false);
  const { message, toast } = useToast();
  const {
    state,
    mutate,
    dirty,
    busy,
    save,
    draft,
    discard,
    restore,
    importData,
    refresh,
    refreshing,
    refreshError,
    exportSnapshot,
    retryLoad,
    ready,
  } = usePanel(api, identity, route, initial, toast);
  const metrics = useMemo(
    () => (ready ? calculateViewMetrics(route, state) : null),
    [ready, route, state],
  );
  const people = new Set(
    [...state.team.map((person) => person.name), ...state.roles].filter(Boolean),
  );
  useEffect(() => {
    if (!menuOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [menuOpen]);

  if (!metrics)
    return refreshError ? (
      <main role="alert">
        {refreshError} <button onClick={retryLoad}>Tentar novamente</button>
      </main>
    ) : (
      <main aria-busy="true">Carregando…</main>
    );

  return (
    <div className={menuOpen ? "app menu" : "app"}>
      <div className="scrim" onClick={() => setMenuOpen(false)} />
      <Sidebar items={state.menu} mutate={mutate} close={() => setMenuOpen(false)} />
      <div>
        <Header
          meta={state.meta}
          days={metrics.days}
          menuOpen={menuOpen}
          openMenu={() => setMenuOpen(true)}
        >
          <button
            onClick={async () => {
              await api.logout();
              location.reload();
            }}
          >
            Sair
          </button>
          <button onClick={() => setPremisesOpen(true)}>Premissas</button>
          {identity.admin && (
            <Settings api={api}>
              {(close) => <Exporter load={exportSnapshot} close={close} onImport={importData} />}
            </Settings>
          )}
          {panelUpdatePolicy[route] === "manual" && (
            <button
              disabled={refreshing || busy}
              onClick={() => {
                void refresh().catch(() => {});
              }}
            >
              {refreshing ? "Atualizando…" : "Atualizar"}
            </button>
          )}
          <button
            className="pri"
            onClick={save}
            disabled={busy || !dirty || !!draft}
            title="Salva os dados compartilhados"
          >
            {busy ? "Salvando…" : dirty ? "Salvar" : "Salvo"}
          </button>
        </Header>
        {refreshError && <div role="alert">Não foi possível atualizar: {refreshError}</div>}
        {draft && (
          <div className="banner">
            Há alterações locais não salvas de {new Date(draft.at).toLocaleString("pt-BR")}.
            <button onClick={restore}>Restaurar</button>
            <button className="ghost" onClick={discard}>
              Descartar
            </button>
          </div>
        )}
        <PanelRoutes route={route} state={state} metrics={metrics} mutate={mutate} />
      </div>
      {premisesOpen && <Premises S={state} mut={mutate} close={() => setPremisesOpen(false)} />}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      <datalist id="dl-resp">
        {[...people].map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  );
}
