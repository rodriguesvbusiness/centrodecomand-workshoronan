import { upgrade2 } from "./upgrade";
import { defaultMenu } from "../routes";
import { seed } from "./seed";

import type { State } from "../../src/changes";
type MenuItem = ReturnType<typeof defaultMenu>[number];
type LegacyLot = {
  q?: Record<string, number | string | null>;
  p?: Record<string, number | string | null>;
  pq?: number | string | null;
  pp?: number | string | null;
  oq?: number | string | null;
  op?: number | string | null;
};
type MigrationInput = State & {
  v?: number;
  cats?: { id: string; name: string }[];
  lots?: LegacyLot[];
  menu?: MenuItem[];
  menuV2?: number;
};
function migrate(input: State): State {
  const d = input as MigrationInput;
  if (!d.cats)
    d.cats = [
      { id: "prata", name: "Prata" },
      { id: "ouro", name: "Ouro" },
    ];
  (d.lots || []).forEach((l) => {
    if (!l.q) {
      l.q = { prata: l.pq ?? 0, ouro: l.oq ?? 0 };
      l.p = { prata: l.pp ?? 0, ouro: l.op ?? 0 };
      delete l.pq;
      delete l.pp;
      delete l.oq;
      delete l.op;
    }
  });
  if ((d.v || 1) < 2) upgrade2(d as unknown as Parameters<typeof upgrade2>[0]);
  const base = defaultMenu();
  if (!d.menu || !d.menuV2) {
    const old = d.menu || [];
    d.menu = base.map((b) => {
      const o = old.find((x) => x.id === b.id);
      return o && o.hidden ? { ...b, hidden: true } : b;
    });
    d.menuV2 = 1;
  } else {
    const menu = d.menu.filter((x) => base.some((m) => m.id === x.id));
    base.forEach((b) => {
      if (!menu.some((x) => x.id === b.id)) menu.push(b);
    });
    d.menu = menu;
  }
  return input;
}
function merge(input: State): State {
  const d = input as State & { v?: number; meta: State };
  const b: State & { meta: State } = seed(),
    skip = (d.v || 1) >= 2 ? ["sales", "checklist", "vastoAlt"] : [];
  for (const k of Object.keys(b)) if (d[k] == null && !skip.includes(k)) d[k] = b[k];
  for (const k of Object.keys(b.meta)) if (d.meta[k] == null && k !== "date") d.meta[k] = b.meta[k];
  migrate(d);
  return input;
}
export { migrate, merge };
