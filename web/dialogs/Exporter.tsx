import { useEffect, useMemo, useState } from "react";
import { compute } from "../../src/calculations";
import { useToast } from "../hooks/useToast";
import { exportFiles, type ExportFile } from "../data/exportFiles";
import { ImportJson } from "../ui/ImportJson";
import type { PanelState } from "../../src/client";
import type { State } from "../../src/changes";

type Props = {
  load: () => Promise<PanelState>;
  close: () => void;
  onImport: (state: State) => Promise<void>;
};

export function Exporter({ load, close, onImport }: Props) {
  const [snapshot, setSnapshot] = useState<PanelState>();
  const [error, setError] = useState("");
  const { message, toast } = useToast();
  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (active) setSnapshot(data);
      },
      (cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Falha ao exportar.");
      },
    );
    return () => {
      active = false;
    };
  }, [load]);
  const files = useMemo(
    () => (snapshot ? exportFiles(snapshot, compute(snapshot)) : []),
    [snapshot],
  );
  if (error)
    return (
      <div role="alert" className="import-error">
        {error}
      </div>
    );
  if (!snapshot) return <div aria-busy="true">Carregando arquivos…</div>;
  const save = (f: ExportFile) => {
    const data = f[2]();
    try {
      const u = URL.createObjectURL(new Blob([data], { type: f[3] + ";charset=utf-8" })),
        a = document.createElement("a");
      a.href = u;
      a.download = f[1];
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast("Download iniciado: " + f[1]);
    } catch (e) {
      toast("Não foi possível baixar.");
    }
  };
  return (
    <>
      <div className="row">
        <ImportJson
          mode="replace"
          onImport={async (data) => {
            close();
            await onImport(data);
          }}
        />
        <span className="small muted">
          A importação substitui os dados compartilhados. A versão anterior fica no histórico.
        </span>
      </div>
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
      <div className="stack-list">
        {files.map((f) => (
          <div key={f[1]} className="row">
            <span>{f[0]}</span>
            <div className="row">
              <button onClick={() => save(f)}>Baixar</button>
              <button
                className="ghost"
                onClick={() =>
                  navigator.clipboard.writeText(f[2]()).then(
                    () => toast("Copiado."),
                    () => toast("Cópia recusada pelo navegador."),
                  )
                }
              >
                Copiar
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
