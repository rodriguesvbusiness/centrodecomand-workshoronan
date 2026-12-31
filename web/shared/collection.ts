import { uid } from "./format";

const createCollection = <State, Row extends { id: string }>(
  mut: (edit: (state: State) => void) => void,
  get: (state: State) => Row[],
) => ({
  set: <Key extends keyof Row>(id: string, k: Key, v: Row[Key]) =>
    mut((n) => {
      const r = get(n).find((x) => x.id === id);
      if (r) r[k] = v;
    }),
  del: (id: string) =>
    mut((n) => {
      const a = get(n),
        i = a.findIndex((x) => x.id === id);
      if (i >= 0) a.splice(i, 1);
    }),
  add: (o: Omit<Row, "id">) =>
    mut((n) => {
      get(n).push({ id: uid(), ...o } as Row);
    }),
});
export { createCollection };
