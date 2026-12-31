import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Panel, PanelApi, Identity, PanelState } from "../../src/client";
import { diff, type State } from "../../src/changes";
import { mergeView, overlay } from "../data/viewEdits";
import { projectViewState, type PanelRoute } from "../../src/panel-views";
import { confirmImport } from "../data/importPanel";
import { useDraft } from "./useDraft";
import { useLivePanel } from "./useLivePanel";

export type Mutate = (edit: (next: PanelState) => void) => void;

export function usePanel(
  api: PanelApi,
  identity: Identity,
  route: PanelRoute,
  incoming: Panel,
  toast: (message: string) => void,
) {
  const [base, setBase] = useState(incoming);
  const [state, setState] = useState(incoming.state);
  const [loaded, setLoaded] = useState({ route, incoming });
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [retryLoad, setRetryLoad] = useState(0);
  const saved = useMemo(() => JSON.stringify(base.state), [base]);
  const json = useMemo(() => JSON.stringify(state), [state]);
  const dirty = json !== saved;
  const { draft, clearDraft } = useDraft(identity.user, base, json, saved);
  const current = useRef({ base, state, route, busy, draft, dirty });
  current.current = { base, state, route, busy, draft, dirty };
  const requestId = useRef(0);
  useLayoutEffect(() => {
    const id = ++requestId.current;
    current.current.route = route;
    setRefreshError("");
    setRefreshing(false);
    const accept = (panel: Panel) => {
      if (id !== requestId.current) return;
      const next = mergeView(current.current.base, current.current.state, panel);
      current.current = { ...current.current, ...next, route };
      setBase(next.base);
      setState(next.state);
      setLoaded({ route, incoming });
    };
    if (incoming.revision >= current.current.base.revision) accept(incoming);
    else {
      // A navigation loader can finish with a snapshot older than a concurrent save.
      void api
        .readView(route)
        .then((panel) => {
          if (!panel || panel.revision < current.current.base.revision)
            throw new Error("A projeção recebida está desatualizada.");
          accept(panel);
        })
        .catch((error: unknown) => {
          if (id === requestId.current)
            setRefreshError(error instanceof Error ? error.message : "Falha ao carregar.");
        });
    }
  }, [api, route, incoming, retryLoad]);

  const mutate: Mutate = (edit) => {
    const now = current.current;
    if (now.busy || now.draft) return;
    const next = structuredClone(now.state);
    edit(next);
    current.current = { ...now, state: next, dirty: true };
    setState(next);
  };

  async function refresh() {
    const id = ++requestId.current;
    const requestedRoute = route;
    setRefreshing(true);
    setRefreshError("");
    try {
      const panel = await api.readView(requestedRoute);
      if (!panel) throw new Error("Painel não inicializado.");
      if (id !== requestId.current || current.current.route !== requestedRoute) return;
      const now = current.current;
      if (panel.revision < now.base.revision) return;
      // Do not replace a focused input or a local edit that began during the request.
      if (
        document.activeElement?.matches("input,textarea,select,[contenteditable=true]") ||
        now.busy ||
        now.draft
      )
        throw new Error("Atualização adiada durante a edição.");
      const next = mergeView(now.base, now.state, panel);
      current.current = { ...now, ...next };
      setBase(next.base);
      setState(next.state);
    } catch (error) {
      if (id === requestId.current)
        setRefreshError(error instanceof Error ? error.message : "Falha ao atualizar.");
      throw error;
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }
  const ready = loaded.route === route && loaded.incoming === incoming;
  useLivePanel(route, base.revision, !ready || dirty || busy || !!draft, refresh);

  function restore() {
    if (!draft) return;
    const local = JSON.parse(draft.json) as PanelState;
    const next = mergeView(draft.base, local, incoming);
    setState(next.state);
    setBase(next.base);
    clearDraft();
  }
  async function persist(imported?: State) {
    const now = current.current;
    if (now.busy) return;
    requestId.current++;
    setRefreshing(false);
    current.current = { ...now, busy: true };
    setBusy(true);
    try {
      const panel = imported
        ? await api.replace(now.base, imported)
        : await api.save(now.base, now.state, now.route);
      const currentNow = current.current;
      const combined = imported ? panel.state : { ...currentNow.state, ...panel.state };
      const finalState = projectViewState(currentNow.route, combined) as PanelState;
      const nextBase = { state: finalState, revision: panel.revision };
      current.current = { ...currentNow, base: nextBase, state: finalState, dirty: false };
      setBase(nextBase);
      setState(finalState);
      toast(imported ? "Dados importados." : "Alterações salvas.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha de comunicação";
      toast(
        imported
          ? "Importação não concluída: " + message
          : "Não foi possível salvar: " + message + ". Seu rascunho foi preservado.",
      );
    } finally {
      current.current.busy = false;
      setBusy(false);
    }
  }
  function importData(data: State) {
    if (!identity.admin) return toast("Somente administradores podem importar.");
    if (dirty || draft || busy)
      return toast("Resolva o rascunho ou o salvamento pendente antes de importar.");
    try {
      const imported = confirmImport(data);
      if (imported) void persist(imported);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Arquivo inválido.");
    }
  }
  async function exportSnapshot() {
    const panel = await api.read();
    if (!panel) throw new Error("Painel não inicializado.");
    const now = current.current;
    return overlay(panel.state, diff(now.base.state, now.state)) as PanelState;
  }
  return {
    state,
    mutate,
    dirty,
    busy,
    save: () => persist(),
    importData,
    draft,
    discard: clearDraft,
    restore,
    refresh,
    refreshing,
    refreshError,
    exportSnapshot,
    retryLoad: () => setRetryLoad((n) => n + 1),
    ready,
  };
}
