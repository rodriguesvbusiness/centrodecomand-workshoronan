import equal from "fast-deep-equal";
import { z } from "zod";
import { panelSchema } from "./panel-schema";

const json: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number().finite(),
    z.string(),
    z.array(json),
    z.record(
      z
        .string()
        .refine((k) => !["__proto__", "constructor", "prototype"].includes(k)),
      json,
    ),
  ]),
);
export const stateSchema = z
  .record(
    z
      .string()
      .refine((k) => !["__proto__", "constructor", "prototype"].includes(k)),
    json,
  )
  .superRefine((s, ctx) => {
    if (
      !s.meta ||
      typeof s.meta !== "object" ||
      !Array.isArray(s.lots) ||
      !Array.isArray(s.costs)
    )
      ctx.addIssue({ code: "custom", message: "Formato do painel inválido" });
    for (const key of ["lots", "costs", "crm", "cash", "tasks"]) {
      const value = s[key];
      if (value !== undefined && !recordList(value))
        ctx.addIssue({
          code: "custom",
          message: `Registros inválidos: ${key}`,
        });
    }
    if (Object.hasOwn(s, "v")) {
      const result = panelSchema.safeParse(s);
      if (!result.success)
        for (const issue of result.error.issues)
          ctx.addIssue({
            code: "custom",
            path: issue.path,
            message: issue.message,
          });
    }
    if (JSON.stringify(s).length > 2_000_000)
      ctx.addIssue({
        code: "custom",
        message: "Painel excede o limite de tamanho",
      });
  });
export type State = Record<string, unknown>;
export type Change = {
  module: string;
  id?: string;
  before?: unknown;
  after?: unknown;
  beforeExists: boolean;
  afterExists: boolean;
};
const recordList = (v: unknown): v is Array<{ id: string }> =>
  Array.isArray(v) &&
  v.every(
    (x) =>
      x && typeof x === "object" && typeof x.id === "string" && x.id.length > 0,
  ) &&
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
    if (c.id !== undefined) {
      const list = state[c.module];
      if (!recordList(list)) {
        conflicts.push(`${c.module}/${c.id}`);
        continue;
      }
      const i = list.findIndex((x) => x.id === c.id);
      const exists = i !== -1;
      if (
        exists !== c.beforeExists ||
        !equal(exists ? list[i] : undefined, c.before)
      ) {
        conflicts.push(`${c.module}/${c.id}`);
        continue;
      }
      if (
        c.afterExists &&
        (!c.after ||
          typeof c.after !== "object" ||
          (c.after as { id?: unknown }).id !== c.id)
      ) {
        conflicts.push(`${c.module}/${c.id}`);
        continue;
      }
      if (c.afterExists) {
        if (i < 0) list.push(c.after as { id: string });
        else list[i] = c.after as { id: string };
      } else if (i >= 0) list.splice(i, 1);
    } else {
      if (
        has(state, c.module) !== c.beforeExists ||
        !equal(state[c.module], c.before)
      ) {
        conflicts.push(c.module);
        continue;
      }
      if (c.afterExists) state[c.module] = c.after;
      else delete state[c.module];
    }
  }
  return { state, conflicts };
}
