import type { Panel, PanelState } from "../../src/client";
import { diff, type State, type Change } from "../../src/changes";

// Ao navegar, conserve apenas os dados da tela atual e os campos com alterações pendentes.
export function mergeView(base: Panel, local: PanelState, incoming: Panel) {
  const changed = new Set(diff(base.state, local).map((change) => change.module));
  if (!changed.size) return { base: incoming, state: incoming.state };
  const nextBase = { ...incoming.state },
    next = { ...incoming.state };
  for (const key of changed) {
    if (Object.hasOwn(base.state, key)) nextBase[key] = base.state[key];
    else delete nextBase[key];
    if (Object.hasOwn(local, key)) next[key] = local[key];
    else delete next[key];
  }
  return { base: { state: nextBase, revision: base.revision }, state: next };
}

// Apply local edits for export even when a server value has changed in the meantime.
export function overlay(state: State, changes: Change[]): State {
  const result = structuredClone(state);
  for (const change of changes) {
    const parent =
      change.path && result.sp && typeof result.sp === "object" && !Array.isArray(result.sp)
        ? (result.sp as State)
        : result;
    const key = change.path ?? change.module;
    if (change.id !== undefined && Array.isArray(parent[key])) {
      const list = parent[key] as { id: string }[];
      const i = list.findIndex((item) => item.id === change.id);
      if (i >= 0) list.splice(i, 1);
      if (change.afterExists)
        list.splice(i < 0 ? list.length : i, 0, structuredClone(change.after) as { id: string });
    } else if (change.id === undefined) {
      if (change.afterExists) parent[key] = structuredClone(change.after);
      else delete parent[key];
    }
  }
  return result;
}
