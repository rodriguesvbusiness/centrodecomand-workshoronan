import equal from "fast-deep-equal";
export type State = Record<string, unknown>;
export type Change = {
  module: string;
  id?: string;
  path?: "leads";
  before?: unknown;
  after?: unknown;
  beforeExists: boolean;
  afterExists: boolean;
};
export const recordList = (v: unknown): v is Array<{ id: string }> =>
  Array.isArray(v) &&
  v.every((x) => x && typeof x === "object" && typeof x.id === "string" && x.id.length > 0) &&
  new Set(v.map((x) => x.id)).size === v.length;
const has = (o: State, k: string) => Object.hasOwn(o, k);

/** List order is a module-level change; record contents can be updated independently. */
export function diff(base: State, next: State): Change[] {
  const changes: Change[] = [];
  for (const module of new Set([...Object.keys(base), ...Object.keys(next)])) {
    // Derived automatically by the interface; never use it to create a conflict.
    if (module === "hist") continue;
    const a = base[module],
      b = next[module];
    if (equal(a, b) && has(base, module) === has(next, module)) continue;
    if (
      module === "sp" &&
      a &&
      b &&
      typeof a === "object" &&
      typeof b === "object" &&
      !Array.isArray(a) &&
      !Array.isArray(b)
    ) {
      const oldSp = a as State,
        newSp = b as State;
      const oldRest = { ...oldSp },
        newRest = { ...newSp };
      delete oldRest.leads;
      delete newRest.leads;
      if (equal(oldRest, newRest) && recordList(oldSp.leads) && recordList(newSp.leads)) {
        const nested = diff({ leads: oldSp.leads }, { leads: newSp.leads });
        changes.push(...nested.map((change) => ({ ...change, module, path: "leads" as const })));
        continue;
      }
    }
    if (recordList(a) && recordList(b)) {
      const old = new Map(a.map((x) => [x.id, x])),
        now = new Map(b.map((x) => [x.id, x]));
      // Reordering existing records is a whole-module change.
      const oldCommon = a.filter((x) => now.has(x.id)).map((x) => x.id);
      const newCommon = b.filter((x) => old.has(x.id)).map((x) => x.id);
      if (
        equal(oldCommon, newCommon) &&
        equal(
          b.map((x) => x.id),
          [...oldCommon, ...b.filter((x) => !old.has(x.id)).map((x) => x.id)],
        )
      ) {
        for (const id of new Set([...old.keys(), ...now.keys()]))
          if (!equal(old.get(id), now.get(id)) || old.has(id) !== now.has(id))
            changes.push({
              module,
              id,
              before: old.get(id),
              after: now.get(id),
              beforeExists: old.has(id),
              afterExists: now.has(id),
            });
        continue;
      }
    }
    changes.push({
      module,
      before: a,
      after: b,
      beforeExists: has(base, module),
      afterExists: has(next, module),
    });
  }
  return changes;
}
export function applyChanges(
  current: State,
  changes: Change[],
): { state: State; conflicts: string[] } {
  const state = structuredClone(current);
  const conflicts: string[] = [];
  for (const c of changes) {
    const parent =
      c.path &&
      c.module === "sp" &&
      state.sp &&
      typeof state.sp === "object" &&
      !Array.isArray(state.sp)
        ? (state.sp as State)
        : state;
    const key = c.path ?? c.module;
    if (c.path && parent === state) {
      conflicts.push(`${c.module}/${c.path}`);
      continue;
    }
    if (c.id !== undefined) {
      const list = parent[key];
      if (!recordList(list)) {
        conflicts.push(`${c.module}${c.path ? `/${c.path}` : ""}/${c.id}`);
        continue;
      }
      const i = list.findIndex((x) => x.id === c.id);
      const exists = i !== -1;
      if (exists !== c.beforeExists || !equal(exists ? list[i] : undefined, c.before)) {
        conflicts.push(`${c.module}${c.path ? `/${c.path}` : ""}/${c.id}`);
        continue;
      }
      if (
        c.afterExists &&
        (!c.after || typeof c.after !== "object" || (c.after as { id?: unknown }).id !== c.id)
      ) {
        conflicts.push(`${c.module}${c.path ? `/${c.path}` : ""}/${c.id}`);
        continue;
      }
      if (c.afterExists) {
        if (i < 0) list.push(c.after as { id: string });
        else list[i] = c.after as { id: string };
      } else if (i >= 0) list.splice(i, 1);
    } else {
      if (has(parent, key) !== c.beforeExists || !equal(parent[key], c.before)) {
        conflicts.push(c.path ? `${c.module}/${c.path}` : c.module);
        continue;
      }
      if (c.afterExists) parent[key] = c.after;
      else delete parent[key];
    }
  }
  return { state, conflicts };
}
