import type { EditableRow, SetField, FieldValue } from "./Table";

export interface DrawerField<Row> {
  k: keyof Row & string;
  l: string;
  t?: "area" | "sel" | "n" | "d" | "combo";
  o?: string[];
  step?: number | string;
}
interface DrawerProps<Row extends EditableRow> {
  title: string;
  rec: Row | null | undefined;
  fields: DrawerField<Row>[];
  set: SetField<Row>;
  close: () => void;
  del?: (id: string) => void;
}

import { useState, useEffect } from "react";
import { Field, NumberInput } from "./Fields";

function Drawer<Row extends EditableRow>({
  title,
  rec,
  fields,
  set,
  close,
  del,
}: DrawerProps<Row>) {
  const [cf, setCf] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  if (!rec) return null;
  const change = (key: keyof Row & string, value: FieldValue) =>
    set(rec.id, key, value as Row[typeof key]);
  return (
    <div className="drawer" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label={title}>
        <header>
          <h3>{title}</h3>
          <button onClick={close}>Fechar</button>
        </header>
        {fields.map((c) => (
          <Field key={c.k} l={c.l}>
            {c.t === "area" ? (
              <textarea
                value={(rec[c.k] ?? "") as string | number}
                onChange={(e) => change(c.k, e.target.value)}
              />
            ) : c.t === "sel" ? (
              <select
                value={(rec[c.k] ?? "") as string | number}
                onChange={(e) => change(c.k, e.target.value)}
              >
                {c.o!.map((o) => (
                  <option key={o} value={o}>
                    {o || "—"}
                  </option>
                ))}
              </select>
            ) : c.t === "n" ? (
              <NumberInput
                v={rec[c.k] as number | null | undefined}
                on={(x) => change(c.k, x)}
                step={c.step}
              />
            ) : c.t === "d" ? (
              <input
                type="date"
                value={(rec[c.k] || "") as string | number}
                onChange={(e) => change(c.k, e.target.value)}
              />
            ) : c.t === "combo" ? (
              <input
                list="dl-resp"
                placeholder="Nome ou função"
                value={(rec[c.k] ?? "") as string | number}
                onChange={(e) => change(c.k, e.target.value)}
              />
            ) : (
              <input
                value={(rec[c.k] ?? "") as string | number}
                onChange={(e) => change(c.k, e.target.value)}
              />
            )}
          </Field>
        ))}
        {del ? (
          cf ? (
            <div className="row">
              <button
                style={{ background: "var(--bad)", borderColor: "var(--bad)", color: "#fff" }}
                onClick={() => {
                  del(rec.id);
                  close();
                }}
              >
                Confirmar exclusão
              </button>
              <button onClick={() => setCf(false)}>Cancelar</button>
            </div>
          ) : (
            <button style={{ color: "var(--bad)", marginTop: "8px" }} onClick={() => setCf(true)}>
              Excluir registro
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}
export { Drawer };
