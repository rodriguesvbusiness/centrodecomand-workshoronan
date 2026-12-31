import { useRef, useState, type ChangeEvent } from "react";
import type { State } from "../../src/changes";
import { confirmImport, type ImportMode } from "../data/importPanel";

type Props = {
  mode: ImportMode;
  onImport: (state: State) => Promise<void>;
};

export function ImportJson({ mode, onImport }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = "";
    setError("");
    setBusy(true);
    try {
      const data = await confirmImport(file, mode);
      if (data) await onImport(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível importar o arquivo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input ref={input} type="file" hidden accept="application/json,.json" onChange={selectFile} />
      <button className="pri" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Importando…" : "Importar JSON"}
      </button>
      {error && (
        <div role="alert" className="import-error">
          {error}
        </div>
      )}
    </>
  );
}
