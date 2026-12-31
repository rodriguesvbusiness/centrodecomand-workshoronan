import { useEffect, useMemo, useState } from "react";
import type { Identity, Panel, PanelApi } from "../src/client";
import { compute } from "../src/calculations";
import { calculateViewMetrics } from "../src/view-metrics";
import { panelUpdatePolicy, type PanelRoute } from "../src/panel-views";
import type { PanelState } from "../src/client";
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
  const [modal, setModal] = useState<"premises" | "export" | null>(null);
  const [exportState, setExportState] = useState<PanelState | null>(null);
  const [exportBusy, setExportBusy] = useState(false);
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
  const exportMetrics = useMemo(() => (exportState ? compute(exportState) : null), [exportState]);
  const people = new Set(
    [...state.team.map((person) => person.name), ...state.roles].filter(Boolean),
  );
  const close = () => {
    setModal(null);
    setExportState(null);
  };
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
          <button onClick={() => setModal("premises")}>Premissas</button>
          {identity.admin && (
            <button
              disabled={exportBusy}
              onClick={async () => {
                setExportBusy(true);
                try {
                  setExportState(await exportSnapshot());
                  setModal("export");
                } catch (error) {
                  toast(error instanceof Error ? error.message : "Falha ao exportar.");
                } finally {
                  setExportBusy(false);
                }
              }}
            >
              {exportBusy ? "Carregando…" : "Exportar/Importar"}
            </button>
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
      {modal === "premises" && <Premises S={state} mut={mutate} close={close} />}
      {identity.admin && modal === "export" && exportState && exportMetrics && (
        <Exporter
          S={exportState}
          P={exportMetrics}
          close={close}
          toast={toast}
          onImport={importData}
        />
      )}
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
