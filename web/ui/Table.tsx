import type { ReactNode } from "react";

export type FieldValue = string | number | boolean | null | undefined;
export type EditableRow = { id: string };
export interface Column<
  Row extends EditableRow,
  Key extends keyof Row & string = keyof Row & string,
> {
  k?: Key;
  l: string;
  t?: "sel" | "n" | "d" | "chk" | "combo";
  o?: string[];
  step?: number | string;
  ph?: string;
  n?: boolean | number;
  w?: number | string;
  calc?: (row: Row) => ReactNode;
}
export type SetField<Row, Key extends keyof Row & string = keyof Row & string> = <K extends Key>(
  id: string,
  key: K,
  value: Row[K],
) => void;
interface TableProps<Row extends EditableRow, Key extends keyof Row & string = keyof Row & string> {
  rows: Row[];
  cols: Column<Row, Key>[];
  set: SetField<Row, Key>;
  del?: (id: string) => void;
  add?: () => void;
  foot?: ReactNode;
  empty?: string;
  open?: (id: string) => void;
}

import { NumberInput } from "./Fields";

function Cell<Row extends EditableRow, Key extends keyof Row & string = keyof Row & string>({
  c,
  r,
  set,
}: {
  c: Column<Row, Key>;
  r: Row;
  set: SetField<Row, Key>;
}) {
  if (c.calc) return c.calc(r);
  const key = c.k;
  if (!key) return null;
  const v: unknown = r[key];
  const on = (x: FieldValue) => set(r.id, key, x as Row[typeof key]);
  if (c.t === "sel")
    return (
      <select
        value={(v ?? "") as string | number}
        aria-label={c.l}
        onChange={(e) => on(e.target.value)}
      >
        {c.o!.map((o) => (
          <option key={o} value={o}>
            {o || "—"}
          </option>
        ))}
      </select>
    );
  if (c.t === "n")
    return <NumberInput v={v as number | null | undefined} on={on} step={c.step} ph={c.ph} />;
  if (c.t === "d")
    return (
      <input
        type="date"
        aria-label={c.l}
        value={(v || "") as string | number}
        onChange={(e) => on(e.target.value)}
      />
    );
  if (c.t === "chk")
    return (
      <input
        type="checkbox"
        aria-label={c.l}
        checked={!!v}
        onChange={(e) => on(e.target.checked)}
      />
    );
  if (c.t === "combo")
    return (
      <input
        list="dl-resp"
        aria-label={c.l}
        value={(v ?? "") as string | number}
        placeholder="Nome ou função"
        onChange={(e) => on(e.target.value)}
      />
    );
  return (
    <input
      aria-label={c.l}
      value={(v ?? "") as string | number}
      placeholder={c.ph || ""}
      onChange={(e) => on(e.target.value)}
    />
  );
}
function EditableTable<
  Row extends EditableRow,
  Key extends keyof Row & string = keyof Row & string,
>({ rows, cols, set, del, add, foot, empty, open }: TableProps<Row, Key>) {
  return (
    <div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th
                  key={c.l}
                  className={c.n ? "num" : ""}
                  style={c.w ? { minWidth: c.w } : undefined}
                >
                  {c.l}
                </th>
              ))}
              {open ? <th /> : null}
              {del ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((r) => (
                <tr key={r.id}>
                  {cols.map((c) => (
                    <td key={c.l} className={c.n ? "num" : ""}>
                      <Cell c={c} r={r} set={set} />
                    </td>
                  ))}
                  {open ? (
                    <td>
                      <button
                        className="x"
                        title="Abrir detalhes"
                        aria-label="Abrir detalhes"
                        onClick={() => open(r.id)}
                      >
                        ↗
                      </button>
                    </td>
                  ) : null}
                  {del ? (
                    <td>
                      <button className="x" aria-label="Remover linha" onClick={() => del(r.id)}>
                        ×
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={cols.length + 2} className="empty">
                  {empty || "Nenhum registro."}
                </td>
              </tr>
            )}
          </tbody>
          {foot ? <tfoot>{foot}</tfoot> : null}
        </table>
      </div>
      {add ? (
        <button className="ghost" style={{ marginTop: "10px" }} onClick={add}>
          + Adicionar
        </button>
      ) : null}
    </div>
  );
}
export { Cell, EditableTable };
